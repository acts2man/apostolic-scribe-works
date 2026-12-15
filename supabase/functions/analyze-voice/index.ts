import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

// ═══════ MODEL ROUTING — ANTHROPIC API (DIRECT) ═══════
const ANTHROPIC_API_URL = "https://api.anthropic.com/v1/messages";
const ANTHROPIC_VERSION = "2023-06-01";
const MODEL_DEEP = "claude-sonnet-5-5";
const MODEL_LIGHT = "claude-haiku-5-5";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";
import { paidHeader, withCredits } from "../_shared/credits.ts";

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

function stripControlChars(text: string): string {
  // Raw ASCII control characters (unescaped newlines/tabs the model sometimes
  // emits inside string values) are the most common parse failure the comma and
  // truncation repairs don't catch. Remove them as a last-resort repair.
  return text.replace(/[\u0000-\u001F]/g, "");
}

function safeParseJSON<T>(text: string, label: string): T {
  const candidate = extractJSON(text);
  const stripped = stripControlChars(candidate);
  const attempts: Array<() => T> = [
    () => JSON.parse(candidate),
    () => JSON.parse(candidate.replace(/,\s*([\]}])/g, "$1")),
    () => JSON.parse(repairTruncatedJSON(candidate)),
    () => JSON.parse(stripped),
    () => JSON.parse(stripped.replace(/,\s*([\]}])/g, "$1")),
    () => JSON.parse(repairTruncatedJSON(stripped)),
  ];
  for (const attempt of attempts) {
    try {
      return attempt();
    } catch {
      // try the next repair
    }
  }
  // Log the raw candidate so the next failure is diagnosable instead of blind.
  console.error(`[${label}] invalid JSON after all repairs. First 1000 chars:`, candidate.slice(0, 1000));
  throw new Error(`${label} returned invalid JSON`);
}

function computeConfidenceStage(score: number): string {
  if (score < 15) return "insufficient_evidence";
  if (score < 30) return "early_pattern";
  if (score < 50) return "emerging";
  if (score < 70) return "moderate";
  if (score < 85) return "strong";
  return "deeply_verified";
}

// Objective evidence for one category: how strongly its detected patterns are
// backed. Scans every observed_* array for items carrying a status label and
// weights verified > emerging > seen-once. Returns -1 when a category has no
// status-bearing patterns (so the caller can fall back).
function patternStrengthOf(categoryVal: any): number {
  if (!categoryVal || typeof categoryVal !== "object") return -1;
  let weighted = 0;
  let count = 0;
  for (const v of Object.values(categoryVal)) {
    if (!Array.isArray(v)) continue;
    for (const item of v) {
      if (item && typeof item === "object" && typeof (item as any).status === "string") {
        const s = (item as any).status;
        weighted += s === "verified" ? 1.0 : s === "emerging" ? 0.6 : 0.25;
        count++;
      }
    }
  }
  return count === 0 ? -1 : weighted / count;
}

function computeOverallConfidence(
  uploadCount: number,
  totalWords: number,
  categoryResults: Record<string, any>
): { score: number; stage: string; categoryConfidence: Record<string, string> } {
  // 1) Data sufficiency — how much of the preacher's material we have to learn
  //    from. Saturates at a realistic working corpus (~a dozen sermons / ~25k
  //    words), NOT 60k words. A seasoned corpus should read as well-known.
  const uploadFactor = Math.min(1, uploadCount / 12);
  const wordFactor = Math.min(1, totalWords / 25000);
  const dataSufficiency = 0.5 * uploadFactor + 0.5 * wordFactor;

  // 2) Pattern strength — objective: how many detected patterns are repeated
  //    (verified/emerging) vs seen once. We lean on this rather than the model's
  //    self-reported confidence_score, which swings between model versions; that
  //    number is only a fallback when a category has no status-bearing patterns.
  const categoryConfidence: Record<string, string> = {};
  let strengthSum = 0;
  let strengthCount = 0;
  for (const [key, val] of Object.entries(categoryResults)) {
    let s = patternStrengthOf(val);
    if (s < 0) s = Math.max(0, Math.min(1, (val?.confidence_score ?? 0) / 100));
    strengthSum += s;
    strengthCount++;
    categoryConfidence[key] = computeConfidenceStage(Math.round(100 * (0.5 * dataSufficiency + 0.5 * s)));
  }
  const patternStrength = strengthCount > 0 ? strengthSum / strengthCount : 0.4;

  // 3) Overall = mostly "how much do we have" + "how clear are the patterns".
  //    Leans on objective signals so the number stays stable across model
  //    changes instead of swinging with the model's self-assessment.
  const raw = 100 * (0.65 * dataSufficiency + 0.35 * patternStrength);

  // Honest ceilings for a thin corpus — a couple of sermons can't read "strong".
  const cappedScore =
    uploadCount < 3 ? Math.min(Math.round(raw), 35)
      : uploadCount < 5 ? Math.min(Math.round(raw), 55)
        : uploadCount < 8 ? Math.min(Math.round(raw), 75)
          : Math.round(raw);

  const score = Math.max(0, Math.min(100, cappedScore));
  return {
    score,
    stage: computeConfidenceStage(score),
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


// ═══════ PHRASEBOOK V2 — EXTRACTED TO ITS OWN EDGE FUNCTION (PR 2.5) ═══════
// The verbatim signature-phrase extraction that used to run inline here now lives
// in supabase/functions/extract-phrasebook-v2. Running it after the 5 core passes
// overran this function's isolate: the worker was shut down before the final
// voice_profiles write, so the entire analysis was silently lost. It is now
// triggered fire-and-forget at the end of a successful analysis (see
// triggerPhrasebookV2Extraction below), after this function's own work is durably
// written, so a failure over there can never cost the core analysis.
//
// extract-phrasebook-v2 owns phrasebook_v2 and voice_profiles.phrasebook_v2_confidence.
// Nothing in this file writes either any more — do not reintroduce those writes here.

// Fire-and-forget handoff to extract-phrasebook-v2. Deliberately NOT awaited so the
// user gets their analysis back immediately; the extraction continues in its own
// isolate. An un-awaited fetch can be dropped when this isolate is reclaimed, so the
// promise is registered with EdgeRuntime.waitUntil where available — that keeps this
// worker alive until the request has actually been dispatched, without delaying the
// response. Service-role auth is used so the handoff does not depend on the caller's
// user JWT still being valid.
function triggerPhrasebookV2Extraction(supabaseUrl: string, serviceKey: string, userId: string): void {
  try {
    const pending = fetch(`${supabaseUrl}/functions/v1/extract-phrasebook-v2`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${serviceKey}`,
      },
      body: JSON.stringify({ user_id: userId }),
    }).catch((e) => {
      console.error(`Failed to trigger extract-phrasebook-v2 for user ${userId}:`, getErrorMessage(e));
    });

    const runtime = (globalThis as any).EdgeRuntime;
    if (runtime && typeof runtime.waitUntil === "function") runtime.waitUntil(pending);

    console.log(`Triggered extract-phrasebook-v2 for user ${userId} at ${new Date().toISOString()}`);
  } catch (e) {
    // Never let the handoff break the analysis response.
    console.error(`Failed to trigger extract-phrasebook-v2 for user ${userId}:`, getErrorMessage(e));
  }
}

serve(withCredits(corsHeaders, (b) => {
  const a = String(b?.action ?? "");
  if (a === "analyze" || a === "recalibrate") return "voice_analysis";
  if (a === "preview" || a === "analyze_tone") return "voice_coach";
  return null; // get_profile and other reads are free
}, async (req) => {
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

    const token = authHeader.replace("Bearer ", "").trim();
    const adminSupabase = createClient(SUPABASE_URL!, SUPABASE_SERVICE_ROLE_KEY, {
      auth: { persistSession: false },
    });

    const body = await req.json().catch(() => ({} as Record<string, any>));
    const { action, topic, previewMode } = body;

    // Two ways in (mirrors extract-phrasebook-v2's handoff auth):
    //  a) the service-role key + an explicit user_id — a backend/admin re-run that
    //     needs no login. The service key is backend-only, never exposed to clients.
    //  b) a user's own JWT — the normal in-app path; user_id comes from the token.
    let userId: string;
    if (token === SUPABASE_SERVICE_ROLE_KEY) {
      const requested = typeof (body as any)?.user_id === "string" ? (body as any).user_id.trim() : "";
      if (!requested) {
        return respond(false, {
          error: "user_id is required when calling with the service role key",
          diagnostics: { stage: "authenticate_service" },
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

    const supabase = createClient(SUPABASE_URL!, SUPABASE_ANON_KEY!, {
      global: { headers: { authorization: authHeader } },
    });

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

    // Fetch KB entries
    const { data: allEntries, error: dbError } = await supabase
      .from("knowledge_base_entries")
      .select("id, title, content, tags, scripture_refs, tone, date_preached, register, created_at, voice_rank")
      // Explicit user scope. In the normal (user-JWT) path RLS already restricts
      // to this user; under the service-role path RLS is bypassed, so this filter
      // is what guarantees a backend run only ever reads THIS user's corpus.
      .eq("user_id", userId)
      .order("created_at", { ascending: false });

    if (dbError) throw dbError;
    if (!allEntries || allEntries.length === 0) {
      return respond(false, {
        error: "No entries found. Upload content to your Knowledge Base first.",
        diagnostics: { action, stage: "load_entries" },
      });
    }

    // Analyse the SAME ten messages the builder actually writes from.
    //
    // This used to read the whole library. On the owner's account that meant a
    // confidence figure computed over 25 entries while generation only ever sees
    // the 10 he curated — so the report described a corpus that does not write
    // his messages. The number barely moves either way; the claim it makes does.
    //
    // Eligibility mirrors selectCorpus() in _shared/corpus.ts exactly: once ANY
    // entry is curated, only curated entries are eligible, in the preacher's own
    // rank order. With no curation at all, fall back to the ten most recent so
    // the cap still holds.
    const MAX_TRAINING_ENTRIES = 10;
    const curatedEntries = allEntries
      .filter((e: any) => e.voice_rank != null)
      .sort((a: any, b: any) => a.voice_rank - b.voice_rank);
    const entries = (curatedEntries.length > 0 ? curatedEntries : allEntries)
      .slice(0, MAX_TRAINING_ENTRIES);
    const selectionBasis = curatedEntries.length > 0 ? "curated_voice_training" : "most_recent";
    console.log(
      `Voice analysis corpus: ${entries.length} of ${allEntries.length} entries (${selectionBasis})`,
    );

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

      // Hand off phrasebook v2 extraction to its own isolate. Fired only AFTER the
      // core analysis is durably written, so extract-phrasebook-v2 appends to an
      // analysis_log that already contains this run's entry. Not awaited — the user
      // gets their analysis back now, phrasebook_v2 fills in behind them.
      triggerPhrasebookV2Extraction(SUPABASE_URL!, SUPABASE_SERVICE_ROLE_KEY, userId);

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
          ...paidHeader(),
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
      // Explicit user scope — correct under both the user-JWT path (RLS) and the
      // service-role path (RLS bypassed), so this never returns another user's profile.
      const { data: storedProfile } = await supabase.from("voice_profiles").select("*").eq("user_id", userId).maybeSingle();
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
}));
