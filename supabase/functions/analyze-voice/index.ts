import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

// ═══════ MODEL ROUTING — ANTHROPIC API (DIRECT) ═══════
const ANTHROPIC_API_URL = "https://api.anthropic.com/v1/messages";
const ANTHROPIC_VERSION = "2023-06-01";
const MODEL_DEEP = "claude-sonnet-4-5";
const MODEL_LIGHT = "claude-haiku-4-5-20251001";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

// ═══════ ONENESS DOCTRINE — NON-NEGOTIABLE ═══════
const ONENESS_DOCTRINE = `

ONENESS DOCTRINE — NON-NEGOTIABLE:
- NEVER use the word "Trinity" or "triune"
- NEVER use "three persons" language
- NEVER reference Father, Son, Holy Ghost as three separate beings or persons
- NEVER say "within the Trinity", "communion within the Trinity", or "God the Son" as separate from Jesus
- NEVER frame John 1:1 as two beings in face-to-face relationship — the Word was WITH God AND WAS God — one God, not two persons
- NEVER present baptism in the titles Father Son Holy Ghost as valid or equivalent to Jesus Name baptism
- ALWAYS present Jesus Christ as the full and complete manifestation of the Godhead — Father, Son, and Holy Ghost are not three persons but one God revealed in three dimensions
- ALWAYS present Acts 2:38 as the complete salvation pattern: repentance + baptism in Jesus Name + Holy Ghost with tongues
- ALWAYS align with Oneness Pentecostal / Apostolic theology in every output
- When handling John 1:1, ALWAYS interpret "the Word was with God" as God's eternal self-expression, not as a second person alongside God
- When handling any Christology passage, ALWAYS maintain the Oneness position: Jesus IS the Father, Son, and Holy Ghost — not a member of a trinity
- These rules override any default theology the model might generate.
`;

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

function computeConfidenceStage(score: number): string {
  if (score < 15) return "insufficient_evidence";
  if (score < 30) return "early_pattern";
  if (score < 50) return "emerging";
  if (score < 70) return "moderate";
  if (score < 85) return "strong";
  return "deeply_verified";
}

function computeOverallConfidence(
  uploadCount: number,
  totalWords: number,
  categoryResults: Record<string, any>
): { score: number; stage: string; categoryConfidence: Record<string, string> } {
  const uploadPenalty = uploadCount < 3 ? 0.4 : uploadCount < 5 ? 0.6 : uploadCount < 8 ? 0.8 : uploadCount < 12 ? 0.9 : 1.0;
  const wordPenalty = totalWords < 5000 ? 0.3 : totalWords < 15000 ? 0.5 : totalWords < 30000 ? 0.7 : totalWords < 60000 ? 0.85 : 1.0;
  const volumeMultiplier = Math.min(uploadPenalty, wordPenalty);

  const categoryConfidence: Record<string, string> = {};
  let totalCategoryScore = 0;
  let categoryCount = 0;

  for (const [key, val] of Object.entries(categoryResults)) {
    const rawScore = val?.confidence_score ?? 0;
    const adjusted = Math.round(rawScore * volumeMultiplier);
    categoryConfidence[key] = computeConfidenceStage(adjusted);
    totalCategoryScore += adjusted;
    categoryCount++;
  }

  const overallScore = categoryCount > 0 ? Math.round(totalCategoryScore / categoryCount) : 0;
  const cappedScore = uploadCount < 5 ? Math.min(overallScore, 49) : uploadCount < 8 ? Math.min(overallScore, 69) : overallScore;

  return {
    score: cappedScore,
    stage: computeConfidenceStage(cappedScore),
    categoryConfidence,
  };
}

function generateUploadGuidance(
  uploadCount: number,
  totalWords: number,
  entries: any[],
  categoryConfidence: Record<string, string>
): string[] {
  const guidance: string[] = [];
  if (uploadCount < 5) guidance.push("Upload more sermon manuscripts or transcripts (aim for at least 8-10 total)");
  if (uploadCount < 10) guidance.push("Upload sermons from different seasons of ministry for better pattern detection");
  if (totalWords < 20000) guidance.push("Upload longer, full-length sermon manuscripts — outlines alone don't capture enough voice data");

  const tones = entries.map(e => e.tone).filter(Boolean);
  const uniqueTones = new Set(tones);
  if (uniqueTones.size < 3) guidance.push("Upload messages with different tones (pastoral, evangelistic, teaching, prophetic) for better profiling");

  const hasAltarContent = entries.some(e =>
    e.content?.toLowerCase().includes("altar") ||
    e.content?.toLowerCase().includes("come forward") ||
    e.content?.toLowerCase().includes("respond")
  );
  if (!hasAltarContent) guidance.push("Upload sermons that include your altar call/invitation sections");

  if (categoryConfidence.intensity_curve === "insufficient_evidence") guidance.push("Upload full-length sermons so the system can study how you build intensity across a message");
  if (categoryConfidence.revelation_style === "insufficient_evidence") guidance.push("Upload sermons with clear revelation moments — where truth unfolds or redefines understanding");

  return guidance;
}

function hasUsableFallback(value: unknown): boolean {
  if (value == null) return false;
  if (Array.isArray(value)) return value.length > 0;
  if (typeof value === "object") return Object.keys(value as Record<string, unknown>).length > 0;
  if (typeof value === "string") return value.trim().length > 0;
  return true;
}

function isTransientAnalysisError(message: string): boolean {
  const normalized = message.toLowerCase();
  return (
    normalized.includes("rate limited") ||
    normalized.includes("network") ||
    normalized.includes("abort") ||
    normalized.includes("invalid json") ||
    normalized.includes("timed out") ||
    normalized.includes("failed after retries") ||
    normalized.includes("request failed (5")
  );
}

function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function callAI(apiKey: string, systemPrompt: string, userPrompt: string, model = MODEL_DEEP): Promise<string> {
  const maxAttempts = 4;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 90_000);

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
          max_tokens: 8192,
          system: `${systemPrompt}${ONENESS_DOCTRINE}`,
          messages: [{ role: "user", content: userPrompt }],
        }),
        signal: controller.signal,
      });

      const responseText = await response.text();
      const retryAfterSeconds = Number.parseFloat(response.headers.get("retry-after") || "");
      const retryAfterMs = Number.isFinite(retryAfterSeconds) ? retryAfterSeconds * 1000 : 0;

      if (!response.ok) {
        console.error("Claude error:", response.status, responseText);
        if ((response.status === 429 || response.status === 529) && attempt < maxAttempts) {
          await wait(Math.max(retryAfterMs, attempt * 2500));
          continue;
        }
        if (response.status >= 500 && attempt < maxAttempts) {
          await wait(attempt * 2000);
          continue;
        }
        if (response.status === 429) throw new Error("Claude rate limited this analysis. Please try again in a moment.");
        if (response.status === 402) throw new Error("Claude usage limit reached — please add credits.");
        throw new Error(`Claude request failed (${response.status})`);
      }

      const result = safeParseJSON<any>(responseText, "Claude response");
      let text = String(result.content?.map((b: { type: string; text?: string }) => b.type === "text" ? (b.text ?? "") : "").join("") || "").trim();
      if (text.startsWith("```")) {
        text = text.replace(/^```(?:json)?\s*/, "").replace(/\s*```$/, "");
      }
      return text;
    } catch (error) {
      const message = getErrorMessage(error).toLowerCase();
      const retryable = attempt < maxAttempts && (
        message.includes("abort") ||
        message.includes("network") ||
        message.includes("rate limited")
      );

      if (retryable) {
        await wait(message.includes("rate limited") ? attempt * 2500 : attempt * 1500);
        continue;
      }

      throw error instanceof Error ? error : new Error(getErrorMessage(error));
    } finally {
      clearTimeout(timeoutId);
    }
  }

  throw new Error("Claude request failed after retries");
}


// ═══════ PHRASEBOOK V2 — VERBATIM SIGNATURE-PHRASE EXTRACTION (PR 2) ═══════
// ADDITIVE pass. The legacy Pass-3 signature_language extraction is unchanged and
// still writes voice_profiles.phrasebook. This pass extracts VERBATIM phrases by
// function category from the user's FULL corpus, then counts them DETERMINISTICALLY
// in code (the model finds candidates; code does the counting, distribution, and
// thresholds) and UPSERTs into phrasebook_v2. The whole thing is wrapped in
// try/catch at the call site so a failure here can never abort the main analysis.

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
function pb2CountPhrase(
  phrase: string,
  entries: Array<{ id: string; content: string | null }>,
): { total: number; entryIds: string[] } {
  const needle = pb2NormalizeForMatch(phrase);
  if (needle.length < 2) return { total: 0, entryIds: [] };
  let total = 0;
  const entryIds: string[] = [];
  for (const e of entries) {
    const hay = pb2NormalizeForMatch(e.content ?? "");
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

// Orchestrates extract → dedupe candidates → deterministic count/threshold/confidence
// → cap → UPSERT. Returns the profile-level confidence + stats to fold into the
// voice_profiles row and analysis_log. NEVER throws to the caller's happy path:
// the caller wraps this so the existing 5-pass analysis is unaffected on failure.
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

  // 2) Deterministic count + threshold + confidence per candidate, over the FULL corpus.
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
    const { total, entryIds } = pb2CountPhrase(c.phrase_text, entries);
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

  try {
    const ANTHROPIC_API_KEY = Deno.env.get("ANTHROPIC_API_KEY");
    const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
    const SUPABASE_ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY");
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!ANTHROPIC_API_KEY) throw new Error("ANTHROPIC_API_KEY not configured");
    if (!SUPABASE_SERVICE_ROLE_KEY) throw new Error("SUPABASE_SERVICE_ROLE_KEY not configured");

    const authHeader = req.headers.get("authorization") || "";
    if (!authHeader.startsWith("Bearer ")) {
      return respond(false, { error: "Unauthorized", diagnostics: { stage: "authenticate" } });
    }

    const token = authHeader.replace("Bearer ", "");
    const adminSupabase = createClient(SUPABASE_URL!, SUPABASE_SERVICE_ROLE_KEY, {
      auth: { persistSession: false },
    });
    const { data: userData, error: userError } = await adminSupabase.auth.getUser(token);
    if (userError || !userData.user) {
      return respond(false, { error: "Unauthorized", diagnostics: { stage: "authenticate_user" } });
    }
    const userId = userData.user.id;

    const supabase = createClient(SUPABASE_URL!, SUPABASE_ANON_KEY!, {
      global: { headers: { authorization: authHeader } },
    });

    const body = await req.json();
    const { action, topic, previewMode } = body;

    // ═══ ACTION: GET_PROFILE — Return stored voice profile from DB ═══
    if (action === "get_profile") {
      const { data: vp, error: vpErr } = await adminSupabase
        .from("voice_profiles")
        .select("*")
        .eq("user_id", userId)
        .maybeSingle();

      if (vpErr) throw vpErr;
      if (!vp) {
        return respond(true, { exists: false });
      }

      return respond(true, {
        exists: true,
        core_identity: vp.core_identity,
        structural_profile: vp.structural_profile,
        tone_profile: vp.tone_profile,
        cadence_profile: vp.cadence_profile,
        phrasebook: vp.phrasebook,
        theme_map: vp.theme_map,
        emotional_arc: vp.emotional_arc,
        application_style: vp.application_style,
        altar_call_profile: vp.altar_call_profile,
        delivery_variation: vp.delivery_variation,
        context_coverage: vp.context_coverage,
        preaching_mind: vp.preaching_mind || {},
        category_confidence: vp.category_confidence,
        overall_confidence: vp.overall_confidence,
        confidence_stage: vp.confidence_stage,
        total_uploads_analyzed: vp.total_uploads_analyzed,
        total_words_analyzed: vp.total_words_analyzed,
        upload_guidance: vp.upload_guidance || [],
        analysis_log: vp.analysis_log || [],
      });
    }

    // Handle analyze_tone early
    if (action === "analyze_tone") {
      const textToAnalyze = body.content || "";
      if (!textToAnalyze || textToAnalyze.length < 50) {
        return respond(false, {
          error: "Not enough content to analyze tone.",
          diagnostics: { action: "analyze_tone", stage: "validate" },
        });
      }
      const toneResult = await callAI(
        ANTHROPIC_API_KEY,
        `You are a preaching tone classifier. Analyze and return ONE tone from: teaching, revival, pastoral, prophetic, evangelistic. Return ONLY JSON: {"tone": "<one>", "reason": "<one sentence>"}`,
        `Classify:\n\n${textToAnalyze.slice(0, 4000)}`,
        MODEL_LIGHT
      );
      let parsed: Record<string, unknown>;
      try { parsed = safeParseJSON<Record<string, unknown>>(toneResult, "Tone analysis"); } catch { parsed = { tone: "teaching", reason: "Could not determine tone" }; }
      return respond(true, parsed);
    }

    // Fetch all KB entries
    const { data: entries, error: dbError } = await supabase
      .from("knowledge_base_entries")
      .select("id, title, content, tags, scripture_refs, tone, date_preached, register, created_at")
      .order("created_at", { ascending: false });

    if (dbError) throw dbError;
    if (!entries || entries.length === 0) {
      return respond(false, {
        error: "No entries found. Upload content to your Knowledge Base first.",
        diagnostics: { action, stage: "load_entries" },
      });
    }

    // Build compact content digest to stay well under OpenAI TPM limits
    const MAX_ENTRY_CHARS = 2800;
    const MAX_DIGEST_CHARS = 18000;
    let wordCount = 0;
    let digestChars = 0;
    const digest: string[] = [];
    for (const entry of entries) {
      const snippet = entry.content?.slice(0, MAX_ENTRY_CHARS) || "";
      const words = snippet.split(/\s+/).length;
      const block = `--- SERMON: "${entry.title}" ${entry.tone ? `(tone: ${entry.tone})` : ""} ${entry.tags?.length ? `[tags: ${entry.tags.join(", ")}]` : ""} ${entry.scripture_refs?.length ? `[scriptures: ${entry.scripture_refs.join(", ")}]` : ""}\n${snippet}`;
      if (digestChars + block.length > MAX_DIGEST_CHARS) break;
      wordCount += words;
      digestChars += block.length;
      digest.push(block);
    }
    const contentDigest = digest.join("\n\n");
    const totalWords = entries.reduce((sum: number, e: any) => sum + (e.content?.split(/\s+/).length || 0), 0);

    // ═══════════════════════════════════════════
    // ACTION: ANALYZE — Deep 3-pass voice analysis
    // ═══════════════════════════════════════════
    if (action === "analyze" || action === "recalibrate") {
      console.log(`Starting ${action === "recalibrate" ? "RECALIBRATION" : "deep"} voice analysis: ${entries.length} uploads, ~${totalWords} total words`);

      // ═══ PASS 1: Opening Style + Burden Pattern + Revelation Style + Scripture Handling ═══
      const pass1System = `You are a forensic preaching analyst studying UNIVERSAL PREACHING DIMENSIONS and mapping THIS SPECIFIC PREACHER'S expression within each dimension.

IMPORTANT FRAMING:
These dimensions are UNIVERSAL — every preacher has an opening style, burden pattern, revelation style, and scripture handling approach. Your job is NOT to compare this preacher to any default or ideal. Your job is to discover HOW THIS INDIVIDUAL expresses each dimension.

Example: "Opening Style" is universal. "Context-first opening" is one preacher's specific expression. Another might be "story-first" or "scripture-first." All are valid — you are MAPPING, not grading.

Be skeptical and evidence-based. Only claim patterns you see repeated. Mark anything seen once as "observed_once".

Return ONLY valid JSON:
{
  "opening_style": {
    "confidence_score": <0-100>,
    "dominant_pattern": "<scripture_first|doctrinal_declaration|problem_exposure|contrast_opening|pastoral_burden|story_entry|question_driven|context_first|testimony_first|tension_first>",
    "observed_patterns": [{"pattern": "<description>", "evidence_count": <number>, "status": "verified|emerging|observed_once", "examples": ["<brief example from text>"]}],
    "typical_warmup_length": "<short|medium|long — how long before main content begins>",
    "audience_connection_method": "<how they establish rapport>"
  },
  "burden_pattern": {
    "confidence_score": <0-100>,
    "recurring_burdens": [{"burden": "<identity|transformation|faith|repentance|carnality|spiritual_stagnation|doctrinal_clarity|holiness|victory|pursuit_of_God|surrender|obedience|conviction|restoration|encouragement|warfare>", "frequency": "<primary|secondary|occasional>", "evidence_count": <number>}],
    "burden_introduction_style": "<how/when the weight of the message appears>",
    "burden_resolution_style": "<how they resolve or direct the listener through the burden>"
  },
  "revelation_style": {
    "confidence_score": <0-100>,
    "dominant_method": "<concept_unfolding|contrast_based_revelation|doctrinal_unpacking|hidden_meaning_discovery|practical_truth_exposure|progressive_layering|dramatic_unveiling|redefines_familiar_concepts>",
    "observed_methods": [{"method": "<description>", "evidence_count": <number>, "status": "verified|emerging|observed_once"}],
    "revelation_pacing": "<gradual_build|sudden_insight|wave_pattern|layered_deepening>",
    "thought_discovery_style": "<arrives_at_ideas_live|announces_conclusions|builds_through_questions|uses_story_to_reveal>"
  },
  "scripture_handling": {
    "confidence_score": <0-100>,
    "primary_approach": "<one_anchor_plus_support|multiple_woven_texts|expository|doctrinal_synthesis|narrative_development|practical_exposition>",
    "observed_approaches": [{"approach": "<description>", "evidence_count": <number>}],
    "scripture_placement": "<opens_with|weaves_throughout|anchoring_at_key_moments|clusters_at_revelation>",
    "explanation_depth": "<brief_reference|moderate_exposition|deep_exegesis|contextual_immersion>",
    "translation_preference": "<KJV|mixed|modern>"
  }
}

CRITICAL: If you only have 1-3 sermons, keep confidence_score LOW (under 40). You are mapping THIS preacher's unique expression — do NOT default to any single preaching style as the norm.`;

      const pass1User = `Analyze these ${entries.length} sermons for opening style, burden patterns, revelation style, and scripture handling:\n\n${contentDigest}`;

      // ═══ PASS 2: Transition Style + Application Style + Intensity Curve ═══
      const pass2System = `You are a forensic preaching movement analyst studying UNIVERSAL PREACHING DIMENSIONS and mapping THIS SPECIFIC PREACHER'S expression within each dimension.

IMPORTANT FRAMING:
Transition style, application style, and intensity curve are UNIVERSAL dimensions — every preacher transitions, applies truth, and builds intensity. Your job is to discover HOW THIS INDIVIDUAL does each. Do NOT compare to any default preacher or assume one style is correct.

Return ONLY valid JSON:
{
  "transition_style": {
    "confidence_score": <0-100>,
    "dominant_pattern": "<smooth_narrative|doctrinal_pivots|contrast_turns|question_led|declarative_turns|explanation_to_confrontation|doctrine_to_application|tension_to_revelation|story_to_principle>",
    "observed_patterns": [{"pattern": "<description>", "evidence_count": <number>, "status": "verified|emerging|observed_once"}],
    "transition_smoothness": "<seamless|distinct_breaks|bridging_phrases|rhetorical_questions>",
    "section_linking_method": "<how they connect major sections>"
  },
  "application_style": {
    "confidence_score": <0-100>,
    "dominant_approach": "<direct|pastoral|instructional|confrontational|invitational|identity_centered|inclusive|exposing|urgent>",
    "observed_approaches": [{"approach": "<description>", "evidence_count": <number>, "status": "verified|emerging|observed_once"}],
    "pronoun_tendency": "<we|you|I|mixed>",
    "pressure_method": "<conviction|invitation|identity_reminder|practical_challenge|emotional_appeal>",
    "listener_experience": "<seen|challenged|comforted|confronted|invited|convicted>"
  },
  "intensity_curve": {
    "confidence_score": <0-100>,
    "dominant_pattern": "<slow_progressive|wave_based|steady_teaching|early_intensity|late_climax|controlled_release_and_rerise|explosive_peaks>",
    "observed_patterns": [{"pattern": "<description>", "evidence_count": <number>}],
    "opening_energy": "<calm|warm|moderate|strong>",
    "peak_placement": "<early|middle|late|multiple_peaks>",
    "deceleration_style": "<gradual_wind_down|sudden_shift_to_tender|sustained_intensity|quiet_landing>",
    "wave_description": "<detailed description of how intensity moves through their sermons>"
  }
}

CRITICAL: If only 1-3 sermons, keep confidence_score under 40. Map THIS preacher's natural patterns — do not impose any default style.`;

      const pass2User = `Analyze these ${entries.length} sermons for transition style, application style, and intensity curve:\n\n${contentDigest}`;

      // ═══ PASS 3: Altar Call Pattern + Tone Profile + Signature Language (low priority) ═══
      const pass3System = `You are a forensic preaching analyst studying UNIVERSAL PREACHING DIMENSIONS and mapping THIS SPECIFIC PREACHER'S expression within each dimension.

IMPORTANT FRAMING:
Closing/altar style and tone are UNIVERSAL dimensions — every preacher closes and has a tone. Your job is to discover HOW THIS INDIVIDUAL expresses these. Do NOT assume one closing style or tone family is the default. Map what you actually observe.

IMPORTANT: Signature language is the LOWEST priority category (5% weight). Do NOT treat repeated phrases as the main signal of the preacher's voice. The preacher's voice is defined by structure, revelation flow, tension-building, scripture handling, application weight, and intensity progression — NOT catchphrases.

Return ONLY valid JSON:
{
  "altar_call_pattern": {
    "confidence_score": <0-100>,
    "has_altar_content": <true|false>,
    "dominant_style": "<direct_altar_call|worship_release|reflective_invitation|confrontational_to_invitation|faith_activation|urgent_appeal|praise_release|identity_invitation|mercy_appeal|mixed>",
    "observed_patterns": [{"pattern": "<description>", "evidence_count": <number>, "status": "verified|emerging|observed_once"}],
    "deceleration_before_call": "<true|false — do they slow down before the altar?>",
    "burden_revisited": "<true|false — do they circle back to the core burden?>",
    "categories_addressed": "<true|false — do they identify specific listener groups?>",
    "draw_method": "<hope|hunger|remembrance|surrender|urgency|brokenness|mixed>"
  },
  "tone_profile": {
    "confidence_score": <0-100>,
    "warmth": <1-10>,
    "urgency": <1-10>,
    "tenderness": <1-10>,
    "directness": <1-10>,
    "confrontation": <1-10>,
    "posture": "<invitational|confrontational|balanced>",
    "delivery": "<conversational|declarative|mixed>",
    "audience_position": "<speaks_among|speaks_above|shifts>",
    "tone_family": "<revelatory|doctrinal|pastoral|prophetic|exhortational|teaching_heavy>"
  },
  "signature_language": {
    "confidence_score": <0-100>,
    "note": "This is LOW PRIORITY (5% weight). Phrases must never dominate generation.",
    "verified_phrases": [{"phrase": "<exact quote>", "occurrences": <number>, "contexts": ["<which sermons>"]}],
    "emerging_phrases": [{"phrase": "<exact quote>", "occurrences": 1}],
    "audience_address_patterns": ["<exact ways they address congregation>"],
    "phrases_to_avoid": ["<generic/AI-sounding phrases NOT native to this voice>"],
    "vocabulary_level": "<formal_theological|conversational|street_level|mixed>"
  }
}

CRITICAL: Only mark phrases as "verified" if in MULTIPLE sermons. If no altar content, set confidence to 0. You are mapping THIS preacher's unique expressions — do NOT default to any single style.`;

      const pass3User = `Analyze these ${entries.length} sermons for altar call patterns, tone profile, and signature language:\n\n${contentDigest}`;

      // ═══ PASS 4: Preaching Mind Engine — HOW the user THINKS and BUILDS truth ═══
      const pass4System = `You are a forensic preaching COGNITION analyst. You study HOW a preacher THINKS and BUILDS truth — not just how they sound.

IMPORTANT FRAMING:
These are COGNITIVE DIMENSIONS — every preacher has an entry pattern, revelation development style, concept expansion habit, interpretive habit, burden framing pattern, application logic, and governing metaphor system.
Your job is to discover HOW THIS INDIVIDUAL thinks through truth. This is deeper than voice — this is the preacher's MIND.

Be skeptical and evidence-based. Only claim patterns you see repeated. Mark anything seen once as "observed_once".

Return ONLY valid JSON:
{
  "entry_pattern": {
    "confidence_score": <0-100>,
    "dominant_pattern": "<context_first|revelation_first|doctrine_first|story_first|tension_first|question_first|observation_first>",
    "observed_patterns": [{"pattern": "<description>", "evidence_count": <number>, "status": "verified|emerging|observed_once"}],
    "how_burden_enters": "<description of how the preacher's thinking enters a message — what kind of thought comes first?>"
  },
  "revelation_development": {
    "confidence_score": <0-100>,
    "dominant_method": "<parallel_systems|law_principle|contrast|doctrinal_synthesis|progressive_unveiling|analogy_chains|redefines_concepts|cause_effect_logic>",
    "observed_methods": [{"method": "<description>", "evidence_count": <number>, "status": "verified|emerging|observed_once"}],
    "how_truth_unfolds": "<description of the natural rhythm — does the preacher build one layer at a time, or jump between parallels, or use law/principle logic?>"
  },
  "concept_expansion": {
    "confidence_score": <0-100>,
    "dominant_style": "<deepens_one_idea|moves_quickly_multiple|repeats_reinforces|expands_by_structure|expands_by_law_logic|circles_and_deepens>",
    "observed_styles": [{"style": "<description>", "evidence_count": <number>, "status": "verified|emerging|observed_once"}],
    "dwell_time": "<long|moderate|short — how long does the preacher stay inside one concept before moving?>",
    "expansion_method": "<description of HOW concepts grow — by structure, by repetition, by analogy, by scripture layering?>"
  },
  "interpretive_habit": {
    "confidence_score": <0-100>,
    "dominant_approach": "<defines_terms|connects_verses|context_to_doctrine|doctrine_to_formation|identifies_governing_laws|word_study_driven|narrative_immersion>",
    "observed_approaches": [{"approach": "<description>", "evidence_count": <number>, "status": "verified|emerging|observed_once"}],
    "scripture_reasoning": "<description of how the preacher reasons FROM scripture — do they define words first? Connect references? Build doctrinal chains?>"
  },
  "burden_framing": {
    "confidence_score": <0-100>,
    "dominant_frame": "<by_revelation|by_problem|by_structure|by_tension|by_formation_goal|by_question|by_principle>",
    "observed_frames": [{"frame": "<description>", "evidence_count": <number>, "status": "verified|emerging|observed_once"}],
    "how_burden_crystallizes": "<description of how the preacher moves from raw input to a clear message direction>"
  },
  "application_logic": {
    "confidence_score": <0-100>,
    "dominant_method": "<confrontation|diagnosis|identity_shift|exhortation|invitation|practical_structure|exposure|conviction_then_invitation>",
    "observed_methods": [{"method": "<description>", "evidence_count": <number>, "status": "verified|emerging|observed_once"}],
    "how_truth_becomes_personal": "<description of how the preacher bridges from revelation to the listener's life>"
  },
  "governing_metaphors": {
    "confidence_score": <0-100>,
    "recurring_frameworks": [{"framework": "<seed_harvest|source_flow|root_fruit|architecture_structure|cause_effect|connection_production|pressure_exposure|corruption_formation|promise_participation|other>", "description": "<how this framework appears in sermons>", "evidence_count": <number>, "status": "verified|emerging|observed_once"}],
    "dominant_framework": "<the most frequent governing metaphor or law pattern>",
    "how_systems_are_used": "<description of how the preacher uses systems/laws/metaphors to organize truth>"
  }
}

CRITICAL: If you only have 1-3 sermons, keep confidence_score LOW (under 40). You are mapping THIS preacher's cognitive patterns — do NOT default to any generic preaching style.`;

      const pass4User = `Analyze these ${entries.length} sermons for THINKING PATTERNS — how the preacher enters messages, develops revelation, expands concepts, interprets scripture, frames burdens, applies truth, and uses governing metaphors/laws:\n\n${contentDigest}`;

      // ═══ PASS 5: Cadence + Delivery Modeling — HOW the voice MOVES ═══
      const pass5System = `You are a forensic preaching CADENCE analyst. You study HOW a preacher's voice MOVES — not what they say or think, but the micro-mechanics of delivery: sentence rhythm, repetition mechanics, clause stacking, emphasis placement, pressure curves, pacing control, and delivery mode shifts.

IMPORTANT FRAMING:
These are DELIVERY MECHANICS. Every preacher has a rhythm, pacing style, and pressure curve. Your job is to map THIS INDIVIDUAL'S specific movement patterns with forensic precision.

Analyze SEQUENCES, not isolated labels. How sentence 1 leads into sentence 2. How pressure develops across lines. How repetition escalates.

Return ONLY valid JSON:
{
  "sentence_rhythm": {
    "confidence_score": <0-100>,
    "avg_sentence_length": "<short|medium|long|varied>",
    "short_long_ratio": "<mostly_short|balanced|mostly_long|high_variation>",
    "impact_shortening": <true|false — do they shorten sentences for impact?>,
    "flowing_layered": <true|false — do they use flowing multi-clause sentences?>,
    "variation_frequency": "<constant|moderate|high>",
    "dominant_rhythm": "<staccato|flowing|wave|mixed>",
    "micro_patterns": [{"pattern": "<e.g. short-short-long, long-then-impact, triple-build>", "evidence_count": <number>, "status": "verified|emerging|observed_once"}]
  },
  "repetition_mechanics": {
    "confidence_score": <0-100>,
    "repetition_frequency": "<rare|moderate|heavy>",
    "repetition_type": "<phrase_repeat|structure_repeat|concept_repeat|escalating_repeat|mixed>",
    "escalation_pattern": "<none|gradual|sharp|wave>",
    "repetition_purpose": "<rhythm|doctrine|conviction|response|emphasis|mixed>",
    "spacing": "<tight|moderate|spread>",
    "observed_patterns": [{"pattern": "<description>", "evidence_count": <number>, "status": "verified|emerging|observed_once"}]
  },
  "clause_stacking": {
    "confidence_score": <0-100>,
    "uses_multi_clause": <true|false>,
    "stacking_style": "<cascading|linked|parallel|layered|minimal>",
    "long_to_short_shift": <true|false — does the user move from layered thought to short striking statements?>,
    "typical_stack_depth": "<shallow_2_3|moderate_3_5|deep_5_plus>",
    "observed_patterns": [{"pattern": "<description>", "evidence_count": <number>, "status": "verified|emerging|observed_once"}]
  },
  "emphasis_placement": {
    "confidence_score": <0-100>,
    "declarative_frequency": "<rare|moderate|heavy>",
    "emphasis_position": "<early|mid|late|distributed>",
    "emphasis_style": "<this_is|you_cannot|it_is|imperative|question_then_answer|mixed>",
    "emphasis_interaction_with_repetition": "<independent|coupled|alternating>",
    "observed_patterns": [{"pattern": "<description>", "evidence_count": <number>, "status": "verified|emerging|observed_once"}]
  },
  "pressure_curve": {
    "confidence_score": <0-100>,
    "paragraph_build": "<steady|escalating|wave|plateau_then_surge|immediate>",
    "section_pattern": "<establish_build_press_release|one_long_climb|wave_pattern|steady_teaching_then_press|multiple_peaks>",
    "release_style": "<gradual|sudden|tender_shift|sustained|worship_release>",
    "build_method": "<through_repetition|through_stacking|through_volume|through_revelation|through_application|mixed>",
    "observed_patterns": [{"pattern": "<description>", "evidence_count": <number>, "status": "verified|emerging|observed_once"}]
  },
  "transition_cadence": {
    "confidence_score": <0-100>,
    "transition_feel": "<abrupt|smooth|declarative|revelatory|bridging>",
    "dominant_shift_type": "<pressure_shift|explanatory_shift|revelation_shift|application_shift|mixed>",
    "pacing_at_transitions": "<speeds_up|slows_down|maintains|varies>",
    "observed_patterns": [{"pattern": "<description>", "evidence_count": <number>, "status": "verified|emerging|observed_once"}]
  },
  "delivery_mode_shifts": {
    "confidence_score": <0-100>,
    "detected_modes": ["<teaching|revelatory|doctrinal|exhortational|pressing|pastoral|prophetic>"],
    "dominant_mode": "<the mode they spend most time in>",
    "shift_frequency": "<rare|moderate|frequent>",
    "shift_triggers": "<scripture_shift|burden_shift|audience_shift|intensity_shift|application_entry>",
    "observed_sequences": [{"from": "<mode>", "to": "<mode>", "trigger": "<what causes the shift>", "evidence_count": <number>}]
  },
  "pacing_control": {
    "confidence_score": <0-100>,
    "slowdown_triggers": "<revelation_moments|doctrinal_precision|tenderness|setup|prayer>",
    "speedup_triggers": "<conviction|escalation|listing|exhortation|urgency>",
    "dwell_tendency": "<long_dwell|moderate_dwell|quick_mover>",
    "payoff_delay": "<immediate|moderate|deliberate_delay|varies>",
    "observed_patterns": [{"pattern": "<description>", "evidence_count": <number>, "status": "verified|emerging|observed_once"}]
  }
}

CRITICAL: If only 1-3 sermons, keep confidence_score under 40. Map THIS preacher's delivery mechanics — do NOT default to any generic style. Focus on SEQUENCES and MOVEMENT, not static labels.`;

      const pass5User = `Analyze these ${entries.length} sermons for CADENCE AND DELIVERY MECHANICS — sentence rhythm, repetition mechanics, clause stacking, emphasis placement, pressure curves, transition cadence, delivery mode shifts, and pacing control:\n\n${contentDigest}`;

      const { data: existingProfile, error: existingProfileError } = await adminSupabase
        .from("voice_profiles")
        .select("*")
        .eq("user_id", userId)
        .maybeSingle();

      if (existingProfileError) throw existingProfileError;

      const analysisWarnings: string[] = [];
      const usedFallbackSections: string[] = [];

      const fallbackPasses = {
        pass1: {
          opening_style: existingProfile?.structural_profile?.opening_style || {},
          burden_pattern: existingProfile?.theme_map?.burden_pattern || {},
          revelation_style: existingProfile?.theme_map?.revelation_style || {},
          scripture_handling: existingProfile?.delivery_variation?.scripture_handling || {},
        },
        pass2: {
          transition_style: existingProfile?.structural_profile?.transition_style || {},
          application_style: existingProfile?.application_style || {},
          intensity_curve: hasUsableFallback(existingProfile?.emotional_arc)
            ? existingProfile.emotional_arc
            : existingProfile?.structural_profile?.intensity_curve || {},
        },
        pass3: {
          altar_call_pattern: existingProfile?.altar_call_profile || {},
          tone_profile: existingProfile?.tone_profile || {},
          signature_language: existingProfile?.phrasebook || {},
        },
        pass4: existingProfile?.preaching_mind || {},
        pass5: existingProfile?.cadence_profile || {},
      };

      const runAnalysisPass = async <T extends Record<string, any>>({
        label,
        systemPrompt,
        userPrompt,
        model = MODEL_DEEP,
        fallback,
        allowEmpty = false,
      }: {
        label: string;
        systemPrompt: string;
        userPrompt: string;
        model?: string;
        fallback: T;
        allowEmpty?: boolean;
      }): Promise<T> => {
        try {
          const raw = await callAI(ANTHROPIC_API_KEY, systemPrompt, userPrompt, model);
          return safeParseJSON<T>(raw, label);
        } catch (error) {
          const message = getErrorMessage(error);

          if (isTransientAnalysisError(message) && hasUsableFallback(fallback)) {
            console.warn(`${label} failed — reusing existing profile data`, message);
            analysisWarnings.push(`${label} was preserved from your last successful analysis while Claude cooled down.`);
            usedFallbackSections.push(label);
            return fallback;
          }

          if (allowEmpty) {
            console.error(`${label} failed — continuing without it`, message);
            analysisWarnings.push(`${label} could not be refreshed this time.`);
            return {} as T;
          }

          throw new Error(`${label} failed: ${message}`);
        }
      };

      console.log("Running staged 5-pass deep analysis (core passes first, optional passes after)...");
      const pass1 = await runAnalysisPass({
        label: "Analysis pass 1",
        systemPrompt: pass1System,
        userPrompt: pass1User,
        fallback: fallbackPasses.pass1,
      });
      await wait(250);

      const pass2 = await runAnalysisPass({
        label: "Analysis pass 2",
        systemPrompt: pass2System,
        userPrompt: pass2User,
        fallback: fallbackPasses.pass2,
      });
      await wait(250);

      const pass3 = await runAnalysisPass({
        label: "Analysis pass 3",
        systemPrompt: pass3System,
        userPrompt: pass3User,
        fallback: fallbackPasses.pass3,
      });
      await wait(250);

      const [pass4, pass5] = await Promise.all([
        runAnalysisPass({
          label: "Preaching Mind Engine",
          systemPrompt: pass4System,
          userPrompt: pass4User,
          fallback: fallbackPasses.pass4,
          allowEmpty: true,
        }),
        runAnalysisPass({
          label: "Cadence Engine",
          systemPrompt: pass5System,
          userPrompt: pass5User,
          fallback: fallbackPasses.pass5,
          allowEmpty: true,
        }),
      ]);

      // ═══ PHRASEBOOK V2 EXTRACTION (PR 2) — additive, fail-safe ═══
      // Runs alongside the legacy phrasebook (pass3.signature_language) above.
      // A failure here must NOT abort the analysis, so it is fully guarded.
      let phrasebookV2Confidence: string | null = (existingProfile as any)?.phrasebook_v2_confidence ?? null;
      let phrasebookV2Stats: Record<string, unknown> = { ran: false };
      try {
        const pb2 = await runPhrasebookV2Extraction(ANTHROPIC_API_KEY, adminSupabase, userId, entries as any);
        phrasebookV2Confidence = pb2.confidence;
        phrasebookV2Stats = pb2.stats;
        console.log(`Phrasebook v2 extraction: ${JSON.stringify(pb2.stats)}`);
      } catch (pbErr) {
        const msg = getErrorMessage(pbErr);
        console.error("Phrasebook v2 extraction failed (non-fatal):", msg);
        analysisWarnings.push("Phrasebook v2 extraction could not complete this run — existing phrases were preserved.");
        phrasebookV2Stats = { ran: false, error: msg };
      }

      // Compute confidence using ALL categories including mind engine
      const categoryResults = {
        opening_style: pass1.opening_style,
        burden_pattern: pass1.burden_pattern,
        revelation_style: pass1.revelation_style,
        scripture_handling: pass1.scripture_handling,
        transition_style: pass2.transition_style,
        application_style: pass2.application_style,
        intensity_curve: pass2.intensity_curve,
        altar_call: pass3.altar_call_pattern,
        signature_language: pass3.signature_language,
      };

      const { score, stage, categoryConfidence } = computeOverallConfidence(entries.length, totalWords, categoryResults);
      const uploadGuidance = generateUploadGuidance(entries.length, totalWords, entries, categoryConfidence);

      // Build core identity from new categories
      const coreIdentity = {
        dominant_opening: pass1.opening_style?.dominant_pattern || "unknown",
        primary_burdens: pass1.burden_pattern?.recurring_burdens?.filter((b: any) => b.frequency === "primary").map((b: any) => b.burden) || [],
        revelation_method: pass1.revelation_style?.dominant_method || "unknown",
        scripture_approach: pass1.scripture_handling?.primary_approach || "unknown",
        application_approach: pass2.application_style?.dominant_approach || "unknown",
        intensity_pattern: pass2.intensity_curve?.dominant_pattern || "unknown",
        altar_style: pass3.altar_call_pattern?.dominant_style || "unknown",
        audience_position: pass3.tone_profile?.audience_position || "unknown",
        vocabulary_level: pass3.signature_language?.vocabulary_level || "mixed",
      };

      const analysisMode = analysisWarnings.length === 0
        ? "fresh"
        : usedFallbackSections.length > 0
          ? "hybrid"
          : "partial";

      const logEntry = {
        timestamp: new Date().toISOString(),
        uploads_analyzed: entries.length,
        words_analyzed: totalWords,
        entries_analyzed: entries.map((e: any) => ({ id: e.id, title: e.title })),
        result_stage: stage,
        result_score: score,
        analysis_mode: analysisMode,
        used_fallback_sections: usedFallbackSections,
        warnings: analysisWarnings,
        phrasebook_v2_stats: phrasebookV2Stats,
      };

      // Store in NEW structure including Preaching Mind Engine
      const preachingMind = {
        entry_pattern: pass4.entry_pattern || {},
        revelation_development: pass4.revelation_development || {},
        concept_expansion: pass4.concept_expansion || {},
        interpretive_habit: pass4.interpretive_habit || {},
        burden_framing: pass4.burden_framing || {},
        application_logic: pass4.application_logic || {},
        governing_metaphors: pass4.governing_metaphors || {},
      };

      const profileData = {
        core_identity: coreIdentity,
        structural_profile: {
          opening_style: pass1.opening_style || {},
          transition_style: pass2.transition_style || {},
          intensity_curve: pass2.intensity_curve || {},
        },
        tone_profile: pass3.tone_profile || {},
        cadence_profile: {
          sentence_rhythm: pass5.sentence_rhythm || {},
          repetition_mechanics: pass5.repetition_mechanics || {},
          clause_stacking: pass5.clause_stacking || {},
          emphasis_placement: pass5.emphasis_placement || {},
          pressure_curve: pass5.pressure_curve || {},
          transition_cadence: pass5.transition_cadence || {},
          delivery_mode_shifts: pass5.delivery_mode_shifts || {},
          pacing_control: pass5.pacing_control || {},
        },
        phrasebook: pass3.signature_language || {},
        theme_map: {
          burden_pattern: pass1.burden_pattern || {},
          revelation_style: pass1.revelation_style || {},
        },
        emotional_arc: pass2.intensity_curve || {},
        application_style: pass2.application_style || {},
        altar_call_profile: pass3.altar_call_pattern || {},
        delivery_variation: { scripture_handling: pass1.scripture_handling || {} },
        context_coverage: {
          opening_style: pass1.opening_style || {},
          burden_pattern: pass1.burden_pattern || {},
        },
        preaching_mind: preachingMind,
        category_confidence: categoryConfidence,
        overall_confidence: score,
        confidence_stage: stage,
        total_uploads_analyzed: entries.length,
        total_words_analyzed: totalWords,
        upload_guidance: uploadGuidance,
        phrasebook_v2_confidence: phrasebookV2Confidence,
      };

      const existingLog = Array.isArray(existingProfile?.analysis_log) ? existingProfile.analysis_log : [];
      const nextAnalysisLog = [...existingLog, logEntry];

      if (existingProfile?.id) {
        const { error: updateError } = await adminSupabase
          .from("voice_profiles")
          .update({ ...profileData, analysis_log: nextAnalysisLog })
          .eq("id", existingProfile.id);

        if (updateError) throw updateError;
      } else {
        const { error: insertError } = await adminSupabase
          .from("voice_profiles")
          .insert({ user_id: userId, ...profileData, analysis_log: nextAnalysisLog });

        if (insertError) throw insertError;
      }

      console.log(`Analysis complete. Stage: ${stage}, Score: ${score}, mode: ${analysisMode}`);

      return respond(true, {
        ...profileData,
        analysis_log: nextAnalysisLog,
        analysis_mode: analysisMode,
        analysis_warnings: analysisWarnings,
        used_fallback_sections: usedFallbackSections,
      });

    // ═══════════════════════════════════════════
    // ACTION: PREVIEW — Delegates to generate-sermon multi-pass pipeline
    // ═══════════════════════════════════════════
    } else if (action === "preview") {
      if (!topic) {
        return respond(false, {
          error: "Topic is required for preview",
          diagnostics: { action: "preview", stage: "validate" },
        });
      }
      const mode = previewMode || "opening";
      console.log(`Preview requested (${mode}) — delegating to generate-sermon pipeline...`);

      const SUPABASE_URL_ENV = Deno.env.get("SUPABASE_URL");
      const previewResp = await fetch(`${SUPABASE_URL_ENV}/functions/v1/generate-sermon`, {
        method: "POST",
        headers: {
          Authorization: authHeader,
          "Content-Type": "application/json",
          apikey: SUPABASE_ANON_KEY!,
        },
        body: JSON.stringify({ action: "preview", topic, previewMode: mode }),
      });

      if (!previewResp.ok) {
        const errData = await previewResp.json().catch(() => ({ error: "Preview generation failed" }));
        return respond(false, {
          error: errData.error || "Preview generation failed",
          diagnostics: { action: "preview", stage: "delegate", upstream_status: previewResp.status },
        });
      }

      const previewData = await previewResp.json();
      if (previewData?.ok === false) {
        return respond(false, {
          error: previewData.error || "Preview generation failed",
          diagnostics: { action: "preview", ...(previewData.diagnostics || {}) },
        });
      }
      return respond(true, previewData);

    // ═══════════════════════════════════════════
    // ACTION: GET_PROFILE
    // ═══════════════════════════════════════════
    } else if (action === "get_profile") {
      const { data: storedProfile } = await supabase.from("voice_profiles").select("*").maybeSingle();
      if (!storedProfile) {
        return respond(true, { exists: false });
      }
      return respond(true, { exists: true, ...storedProfile });
    }

    return respond(false, {
      error: "Invalid action",
      diagnostics: { action, stage: "route" },
    });

  } catch (e) {
    console.error("Error:", e);
    return respond(false, {
      error: getErrorMessage(e),
      diagnostics: { stage: "analyze_voice_handler" },
    });
  }
});
