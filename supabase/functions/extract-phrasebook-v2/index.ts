import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

// ═══════════════════════════════════════════════════════════════════════════
// EXTRACT-PHRASEBOOK-V2 (PR 2.5)
//
// Standalone extraction of verbatim signature phrases into phrasebook_v2.
//
// WHY THIS IS ITS OWN FUNCTION: this pass used to run inline at the tail of
// analyze-voice, after that function's 5 core analysis passes. The combined
// work overran analyze-voice's isolate — the worker was shut down before the
// final voice_profiles upsert, so the whole analysis was lost silently. This
// pass now gets its own isolate with its own budget, and analyze-voice triggers
// it fire-and-forget once its own work is durably written.
//
// This function OWNS:
//   - phrasebook_v2 rows for the user (UPSERT, never delete)
//   - voice_profiles.phrasebook_v2_confidence
//   - one appended voice_profiles.analysis_log entry carrying phrasebook_v2_stats
// It writes nothing else on voice_profiles, so it can never clobber the core
// analysis analyze-voice just wrote.
//
// Helpers below (respond/getErrorMessage/extractJSON/repairTruncatedJSON/
// safeParseJSON/wait) are intentionally DUPLICATED from analyze-voice rather
// than hoisted into _shared/. _shared/ holds domain content (doctrinal-voice,
// preaching-styles), not utilities, and each edge function deploys
// independently — duplicating ~90 lines keeps this split self-contained.
// ═══════════════════════════════════════════════════════════════════════════

// ═══════ MODEL ROUTING — ANTHROPIC API (DIRECT) ═══════
const ANTHROPIC_API_URL = "https://api.anthropic.com/v1/messages";
const ANTHROPIC_VERSION = "2023-06-01";
const MODEL_DEEP = "claude-sonnet-4-5";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

// NOTE: ONENESS_DOCTRINE is deliberately NOT imported or applied here. Phrasebook
// extraction must stay tradition-agnostic — it reports the phrases that are
// literally in the user's own material and must never be steered by doctrinal
// framing. The doctrinal guardrails remain fully in force in analyze-voice and
// every generation path; this function generates no user-facing content.

function respond(ok: boolean, payload: Record<string, unknown> = {}) {
  return new Response(JSON.stringify({ ok, ...payload }), {
    status: 200,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (typeof error === "string") return error;
  try {
    return JSON.stringify(error);
  } catch {
    return "Unknown error";
  }
}

function extractJSON(text: string): string {
  let clean = text.trim();
  if (clean.startsWith("```")) {
    clean = clean.replace(/^```(?:json)?\s*/, "").replace(/\s*```$/, "");
  }

  const starts = [clean.indexOf("{"), clean.indexOf("[")]
    .filter((index) => index >= 0)
    .sort((a, b) => a - b);

  if (starts.length > 0) {
    const start = starts[0];
    const end = Math.max(clean.lastIndexOf("}"), clean.lastIndexOf("]"));
    if (end > start) return clean.slice(start, end + 1);
  }

  return clean;
}

function repairTruncatedJSON(text: string): string {
  let value = text.trim();
  let braces = 0;
  let brackets = 0;
  let inString = false;
  let escape = false;

  for (const char of value) {
    if (escape) {
      escape = false;
      continue;
    }
    if (char === "\\") {
      escape = true;
      continue;
    }
    if (char === '"') {
      inString = !inString;
      continue;
    }
    if (inString) continue;
    if (char === "{") braces++;
    else if (char === "}") braces--;
    else if (char === "[") brackets++;
    else if (char === "]") brackets--;
  }

  if (inString) value += '"';
  value = value.replace(/,\s*$/, "");
  while (brackets > 0) {
    value += "]";
    brackets--;
  }
  while (braces > 0) {
    value += "}";
    braces--;
  }

  return value;
}

function safeParseJSON<T>(text: string, label: string): T {
  const candidate = extractJSON(text);
  try {
    return JSON.parse(candidate);
  } catch {
    try {
      return JSON.parse(candidate.replace(/,\s*([\]}])/g, "$1"));
    } catch {
      try {
        return JSON.parse(repairTruncatedJSON(candidate));
      } catch {
        throw new Error(`${label} returned invalid JSON`);
      }
    }
  }
}


function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}


const PHRASEBOOK_V2_CATEGORIES = [
  "opener",
  "burden_declaration",
  "transition",
  "call_response",
  "drumbeat",
  "scripture_intro",
  "altar_call_opener",
  "stage_direction",
  "closing",
] as const;

// Per-batch INPUT budget. ~4 chars/token; reserve ~32k chars (~8k tokens) for the
// system prompt so each batch's corpus stays comfortably under ~120k input tokens.
const PB2_INPUT_TOKEN_BUDGET = 120_000;
const PB2_CHARS_PER_TOKEN = 4;
const PB2_BATCH_CHAR_BUDGET = PB2_INPUT_TOKEN_BUDGET * PB2_CHARS_PER_TOKEN - 32_000;
const PB2_MAX_PER_CATEGORY = 10;

// The extraction prompt. Deliberately tradition-AGNOSTIC: it names NO example
// wording, makes NO assumption about denomination/style, forbids paraphrase and
// fabrication, and treats an empty category as the correct answer. Categories are
// defined purely by the FUNCTION a phrase performs.
const PHRASEBOOK_V2_SYSTEM = `You are a linguistic extraction engine. You are given one person's own sermon or teaching material. Your only task is to extract the VERBATIM recurring phrases THIS person uses, grouped by the FUNCTION each phrase performs in their delivery.

ABSOLUTE RULES — follow every one:
1. VERBATIM ONLY. Return phrases exactly as they appear in the material — same words, same order, same form. Never paraphrase, summarize, normalize, translate, correct, or "clean up" a phrase. If you cannot quote it exactly from the text, do not return it.
2. NO FABRICATION. Extract only what is literally present in the material provided. Never invent a phrase, never infer what this person "would" say, and never import a phrase from any other speaker, tradition, or your own expectations. If you are unsure whether a phrase is genuinely in the text, leave it out.
3. EMPTY IS CORRECT. If a function category has no recurring phrase for this person, return an empty array for it. Many people will leave several categories empty — that is the right answer. Never pad a category to fill it.
4. RECURRENCE. Prefer phrases that recur — that appear more than once, ideally across more than one place in the material. A one-off line is usually not a signature phrase.
5. CLEAN THE PHRASE, NOT THE VOICE. Ignore disfluency and false starts (filler sounds, stutters, a word accidentally repeated) and capture the actual phrase the person lands on. Do NOT improve their grammar or wording — preserve their real cadence exactly.
6. FUNCTION IS BY USE. Assign each phrase to a category based on how THIS person actually uses it in THIS material, judging from the surrounding context you are reading. The same phrase may be listed under more than one category if the person genuinely uses it for more than one function.
7. NO ASSUMPTIONS ABOUT TRADITION. Make no assumption about this person's denomination, theology, region, or style, and do not look for any particular kind of phrasing. Report only the recurring phrases that are actually there, whatever they happen to be.

THE NINE FUNCTION CATEGORIES — each defined by the JOB the phrase does, never by any expected wording:
- opener: how this person begins a message, or begins a new section within it.
- burden_declaration: how this person states their purpose, or the thing they have set out to say.
- transition: how this person moves from one part of the message to the next. Also include any literal pause, breath, or beat notations written into the text as movement cues.
- call_response: a phrase that directly invites the listeners to respond, react, agree, or participate.
- drumbeat: a short phrase the person repeats as a refrain to build momentum or pressure across a stretch of the message.
- scripture_intro: how this person introduces, frames, or hands off to a quoted text or passage.
- altar_call_opener: how this person begins an invitation or appeal for a response or decision.
- stage_direction: a literal written cue in the text directing music, posture, movement, or staging — not spoken content.
- closing: how this person signals that the message, or a section of it, is coming to an end.

For EACH phrase, return an object:
- "phrase_text": the exact verbatim phrase.
- "function_category": one of the nine category names above.
- "occurrence_count": your integer estimate of how many times it appears in the material you were given (a rough estimate is fine — it is recounted exactly afterward).
- "example": one short verbatim excerpt from the material containing the phrase, showing it in use.

Return at most the 15 most clearly recurring phrases in any single category.

Return ONLY valid JSON, with ALL NINE keys present and an array (possibly empty) for each:
{
  "opener": [],
  "burden_declaration": [],
  "transition": [],
  "call_response": [],
  "drumbeat": [],
  "scripture_intro": [],
  "altar_call_opener": [],
  "stage_direction": [],
  "closing": []
}
No preamble, no commentary, no markdown fences.`;

function pb2NormalizeForMatch(s: string): string {
  return (s || "").toLowerCase().replace(/\s+/g, " ").trim();
}

// Deterministic count of non-overlapping occurrences of `phrase` across entries.
// Returns the total count and the deduped list of entry ids that contain it.
//
// Takes entries whose content is ALREADY normalized (see pb2NormalizeEntries).
// The inline version of this in analyze-voice re-normalized the whole corpus on
// every call — once per candidate phrase, so ~135x for a full run — allocating a
// fresh lowercased copy of every sermon each time. Normalizing once up front is
// behaviourally identical and removes that CPU/allocation spike, which is a prime
// suspect for the isolate being killed mid-run.
function pb2CountPhrase(
  phrase: string,
  entries: Array<{ id: string; normalized: string }>,
): { total: number; entryIds: string[] } {
  const needle = pb2NormalizeForMatch(phrase);
  if (needle.length < 2) return { total: 0, entryIds: [] };
  let total = 0;
  const entryIds: string[] = [];
  for (const e of entries) {
    const hay = e.normalized;
    if (!hay) continue;
    let count = 0;
    let idx = hay.indexOf(needle);
    while (idx !== -1) {
      count++;
      idx = hay.indexOf(needle, idx + needle.length);
    }
    if (count > 0) {
      total += count;
      entryIds.push(e.id);
    }
  }
  return { total, entryIds };
}

// Pack entries into batches whose combined content stays within the char budget,
// so each extraction call stays under the input-token target. A single oversized
// entry is sliced for the LLM input only — the deterministic count below always
// scans full content, so source_entry_ids and counts stay accurate either way.
function pb2BatchEntries<T extends { content: string | null }>(entries: T[], budget: number): T[][] {
  const batches: T[][] = [];
  let cur: T[] = [];
  let curChars = 0;
  for (const e of entries) {
    const c = e.content?.length ?? 0;
    if (c === 0) continue;
    if (curChars + c > budget && cur.length) {
      batches.push(cur);
      cur = [];
      curChars = 0;
    }
    cur.push(e);
    curChars += c;
  }
  if (cur.length) batches.push(cur);
  return batches;
}

// Dedicated Claude call for extraction. Like callAI but WITHOUT the ONENESS_DOCTRINE
// append — phrasebook extraction must stay tradition-agnostic and cannot be steered
// by any doctrinal framing.
async function callExtractor(apiKey: string, systemPrompt: string, userPrompt: string, model = MODEL_DEEP): Promise<string> {
  const maxAttempts = 4;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 120_000);
    try {
      const response = await fetch(ANTHROPIC_API_URL, {
        method: "POST",
        headers: {
          "x-api-key": apiKey,
          "anthropic-version": ANTHROPIC_VERSION,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model,
          max_tokens: 16000,
          system: systemPrompt,
          messages: [{ role: "user", content: userPrompt }],
        }),
        signal: controller.signal,
      });
      const responseText = await response.text();
      const retryAfterSeconds = Number.parseFloat(response.headers.get("retry-after") || "");
      const retryAfterMs = Number.isFinite(retryAfterSeconds) ? retryAfterSeconds * 1000 : 0;
      if (!response.ok) {
        if ((response.status === 429 || response.status === 529) && attempt < maxAttempts) {
          await wait(Math.max(retryAfterMs, attempt * 2500));
          continue;
        }
        if (response.status >= 500 && attempt < maxAttempts) {
          await wait(attempt * 2000);
          continue;
        }
        throw new Error(`Claude extraction failed (${response.status})`);
      }
      const result = safeParseJSON<any>(responseText, "Claude extraction response");
      let text = String(result.content?.map((b: { type: string; text?: string }) => b.type === "text" ? (b.text ?? "") : "").join("") || "").trim();
      if (text.startsWith("```")) text = text.replace(/^```(?:json)?\s*/, "").replace(/\s*```$/, "");
      return text;
    } catch (error) {
      const message = getErrorMessage(error).toLowerCase();
      const retryable = attempt < maxAttempts && (
        message.includes("abort") || message.includes("network") || message.includes("rate limited")
      );
      if (retryable) {
        await wait(attempt * 1500);
        continue;
      }
      throw error instanceof Error ? error : new Error(getErrorMessage(error));
    } finally {
      clearTimeout(timeoutId);
    }
  }
  throw new Error("Claude extraction request failed after retries");
}

// One extraction call over a batch → flattened candidate phrases (counts discarded;
// recounted deterministically across the full corpus afterward).
async function pb2ExtractBatch(
  apiKey: string,
  batch: Array<{ title: string; content: string | null }>,
): Promise<Array<{ phrase_text: string; function_category: string; example: string }>> {
  const corpus = batch
    .map((e, i) => `--- ENTRY ${i + 1}: ${e.title} ---\n${(e.content ?? "").slice(0, PB2_BATCH_CHAR_BUDGET)}`)
    .join("\n\n");
  const userPrompt = `Here is the person's own material. Extract verbatim recurring phrases by function, following the rules exactly.\n\n${corpus}`;
  const raw = await callExtractor(apiKey, PHRASEBOOK_V2_SYSTEM, userPrompt, MODEL_DEEP);
  const parsed = safeParseJSON<Record<string, any>>(raw, "Phrasebook v2 extraction");
  const out: Array<{ phrase_text: string; function_category: string; example: string }> = [];
  for (const cat of PHRASEBOOK_V2_CATEGORIES) {
    const arr = Array.isArray(parsed?.[cat]) ? parsed[cat] : [];
    for (const item of arr) {
      const phrase = typeof item?.phrase_text === "string" ? item.phrase_text.trim() : "";
      if (!phrase) continue;
      out.push({
        phrase_text: phrase,
        function_category: cat,
        example: typeof item?.example === "string" ? item.example : "",
      });
    }
  }
  return out;
}

// Normalize every entry's content exactly once, so pb2CountPhrase can scan the
// corpus per candidate without re-lowercasing megabytes of text each time.
function pb2NormalizeEntries(
  entries: Array<{ id: string; content: string | null }>,
): Array<{ id: string; normalized: string }> {
  return entries.map((e) => ({ id: e.id, normalized: pb2NormalizeForMatch(e.content ?? "") }));
}

// Orchestrates extract → dedupe candidates → deterministic count/threshold/confidence
// → cap → UPSERT. Returns the profile-level confidence + stats for the caller to
// write onto voice_profiles. Throws on failure; the request handler catches and
// reports the real error rather than dying silently.
async function runPhrasebookV2Extraction(
  apiKey: string,
  adminSupabase: any,
  userId: string,
  allEntries: Array<{ id: string; title: string; content: string | null; register?: string | null }>,
): Promise<{ confidence: string | null; stats: Record<string, unknown> }> {
  // Exclude voice_direction entries (those are PR 6's job) and empties.
  const entries = allEntries.filter(
    (e) => e.register !== "voice_direction" && (e.content?.length ?? 0) > 0,
  );
  const N = entries.length;
  const emptyStats = (note: string) => ({
    total_phrases_extracted: 0,
    by_category: Object.fromEntries(PHRASEBOOK_V2_CATEGORIES.map((c) => [c, 0])),
    confidence: "sparse",
    entries_scanned: N,
    note,
  });
  if (N === 0) return { confidence: "sparse", stats: emptyStats("no extractable entries (all empty or voice_direction)") };

  // 1) LLM extraction over token-budgeted batches; union candidates by (category, phrase).
  //    Per-batch counts are intentionally ignored — counting happens once over the
  //    full corpus below, so results aggregate correctly however batches were split.
  const batches = pb2BatchEntries(entries, PB2_BATCH_CHAR_BUDGET);
  const candidates = new Map<string, { phrase_text: string; function_category: string; example: string }>();
  for (const batch of batches) {
    const found = await pb2ExtractBatch(apiKey, batch);
    for (const c of found) {
      const key = `${c.function_category}\n${pb2NormalizeForMatch(c.phrase_text)}`;
      if (!candidates.has(key)) candidates.set(key, c);
    }
  }
  console.log(`[PB2] extraction produced ${candidates.size} unique candidates across ${batches.length} batch(es)`);

  // 2) Deterministic count + threshold + confidence per candidate, over the FULL corpus.
  const normalizedEntries = pb2NormalizeEntries(entries);
  const half = Math.ceil(N * 0.5);
  type Scored = {
    phrase_text: string;
    function_category: string;
    occurrence_count: number;
    source_entry_ids: string[];
    confidence: string;
  };
  const byCat: Record<string, Scored[]> = {};
  for (const c of candidates.values()) {
    const { total, entryIds } = pb2CountPhrase(c.phrase_text, normalizedEntries);
    const entryCount = entryIds.length;

    let qualifies: boolean;
    let confidence: string;
    if (N <= 1) {
      // Single-entry library: still extract, but flag clearly.
      qualifies = total >= 1;
      confidence = "insufficient";
    } else if (N < 5) {
      // Sparse library fallback: lower threshold, flagged emerging.
      qualifies = total >= 2 || entryCount >= 2;
      confidence = "emerging";
    } else {
      // Normal threshold: 3+ total OR across 3+ entries.
      qualifies = total >= 3 || entryCount >= 3;
      confidence = entryCount >= half ? "verified" : "extracted";
    }
    if (!qualifies) continue;

    (byCat[c.function_category] ??= []).push({
      phrase_text: c.phrase_text,
      function_category: c.function_category,
      occurrence_count: total,
      source_entry_ids: entryIds,
      confidence,
    });
  }

  // 3) Cap each category at the top N by occurrence.
  const rows: Scored[] = [];
  for (const cat of PHRASEBOOK_V2_CATEGORIES) {
    const list = (byCat[cat] ?? [])
      .sort((a, b) => b.occurrence_count - a.occurrence_count)
      .slice(0, PB2_MAX_PER_CATEGORY);
    rows.push(...list);
  }

  // 4) UPSERT. Omit first_seen_at so INSERT uses default now() and ON CONFLICT leaves
  //    it untouched (preserving accumulated voice memory). Below-threshold phrases
  //    from earlier runs are never deleted.
  const nowIso = new Date().toISOString();
  if (rows.length) {
    const payload = rows.map((r) => ({
      user_id: userId,
      phrase_text: r.phrase_text,
      function_category: r.function_category,
      occurrence_count: r.occurrence_count,
      source_entry_ids: r.source_entry_ids,
      confidence: r.confidence,
      last_seen_at: nowIso,
    }));
    const { error } = await adminSupabase
      .from("phrasebook_v2")
      .upsert(payload, { onConflict: "user_id,phrase_text,function_category" });
    if (error) throw error;
  }

  // 5) Profile-level confidence + stats.
  const total = rows.length;
  const confidence = total < 3 ? "sparse" : total < 15 ? "emerging" : total < 40 ? "moderate" : "strong";
  const by_category: Record<string, number> = {};
  for (const cat of PHRASEBOOK_V2_CATEGORIES) by_category[cat] = rows.filter((r) => r.function_category === cat).length;

  return {
    confidence,
    stats: { total_phrases_extracted: total, by_category, confidence, batches: batches.length, entries_scanned: N },
  };
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  let userId = "unknown";
  try {
    const ANTHROPIC_API_KEY = Deno.env.get("ANTHROPIC_API_KEY");
    const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!ANTHROPIC_API_KEY) throw new Error("ANTHROPIC_API_KEY not configured");
    if (!SUPABASE_SERVICE_ROLE_KEY) throw new Error("SUPABASE_SERVICE_ROLE_KEY not configured");

    const authHeader = req.headers.get("authorization") || "";
    if (!authHeader.startsWith("Bearer ")) {
      return respond(false, { error: "Unauthorized", diagnostics: { stage: "authenticate" } });
    }
    const token = authHeader.replace("Bearer ", "").trim();

    const adminSupabase = createClient(SUPABASE_URL!, SUPABASE_SERVICE_ROLE_KEY, {
      auth: { persistSession: false },
    });

    const body = await req.json().catch(() => ({} as Record<string, unknown>));

    // Two callers, two auth shapes:
    //  a) analyze-voice hands off with the service-role key and an explicit user_id.
    //  b) a user (or a manual re-run) calls with their own JWT; user_id comes from it.
    // verify_jwt is off for this function so (a) is possible, so BOTH paths are
    // verified here — an anon key or a bad JWT resolves to no user and is rejected.
    if (token === SUPABASE_SERVICE_ROLE_KEY) {
      const requested = typeof (body as any)?.user_id === "string" ? (body as any).user_id.trim() : "";
      if (!requested) {
        return respond(false, {
          error: "user_id is required when calling with the service role key",
          diagnostics: { stage: "authenticate_service_role" },
        });
      }
      userId = requested;
    } else {
      const { data: userData, error: userError } = await adminSupabase.auth.getUser(token);
      if (userError || !userData.user) {
        return respond(false, { error: "Unauthorized", diagnostics: { stage: "authenticate_user" } });
      }
      userId = userData.user.id;
    }

    // Same corpus analyze-voice reads. The admin client bypasses RLS, so scope to
    // the user explicitly — there is no user JWT on the service-role handoff path.
    const { data: entries, error: dbError } = await adminSupabase
      .from("knowledge_base_entries")
      .select("id, title, content, register, created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });

    if (dbError) throw dbError;
    if (!entries || entries.length === 0) {
      return respond(false, {
        error: "No entries found. Upload content to your Knowledge Base first.",
        diagnostics: { stage: "load_entries", user_id: userId },
      });
    }

    console.log(`[PB2] Starting phrasebook v2 extraction for user ${userId} — ${entries.length} entries`);
    const startedAt = Date.now();

    const pb2 = await runPhrasebookV2Extraction(ANTHROPIC_API_KEY, adminSupabase, userId, entries as any);
    const durationMs = Date.now() - startedAt;
    console.log(`[PB2] Extraction complete for user ${userId} in ${durationMs}ms: ${JSON.stringify(pb2.stats)}`);

    // Write confidence + APPEND a log entry. Only these two columns are touched, so
    // the core analysis analyze-voice wrote moments ago is never overwritten.
    const { data: profile, error: profileError } = await adminSupabase
      .from("voice_profiles")
      .select("id, analysis_log")
      .eq("user_id", userId)
      .maybeSingle();

    if (profileError) throw profileError;

    const logEntry = {
      timestamp: new Date().toISOString(),
      source: "extract-phrasebook-v2",
      duration_ms: durationMs,
      entries_analyzed: entries.length,
      phrasebook_v2_stats: pb2.stats,
    };

    if (profile?.id) {
      const existingLog = Array.isArray(profile.analysis_log) ? profile.analysis_log : [];
      const { error: updateError } = await adminSupabase
        .from("voice_profiles")
        .update({
          phrasebook_v2_confidence: pb2.confidence,
          analysis_log: [...existingLog, logEntry],
        })
        .eq("id", profile.id);
      if (updateError) throw updateError;
    } else {
      // No profile row yet (extraction ran before any analysis completed). Seed one
      // rather than dropping the result on the floor; analyze-voice will fill in the
      // rest of the columns on its next successful run.
      const { error: insertError } = await adminSupabase
        .from("voice_profiles")
        .insert({
          user_id: userId,
          phrasebook_v2_confidence: pb2.confidence,
          analysis_log: [logEntry],
        });
      if (insertError) throw insertError;
      console.log(`[PB2] No existing voice_profiles row for user ${userId} — seeded one`);
    }

    return respond(true, {
      user_id: userId,
      duration_ms: durationMs,
      phrasebook_v2_confidence: pb2.confidence,
      phrasebook_v2_stats: pb2.stats,
    });

  } catch (e) {
    // Deliberately a 200 with an error body: this function is normally invoked
    // fire-and-forget, so the only place a failure becomes visible is this log line
    // and the response body of a manual re-run. Make both say what actually broke.
    const message = getErrorMessage(e);
    console.error(`[PB2] Extraction FAILED for user ${userId}:`, message, e);
    return respond(false, {
      error: message,
      diagnostics: { stage: "extract_phrasebook_v2_handler", user_id: userId },
    });
  }
});
