import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

// ═══════════════════════════════════════════════════════════════
//  KINGDOM OS — CENTRAL AI ORCHESTRATOR
//  The brainstem of the multi-engine reasoning architecture.
//
//  Every major AI output flows through this orchestrator.
//  No single-pass generation is allowed.
//
//  Supported flows:
//   1. SERMON / MESSAGE
//   2. STUDY
//   3. NOTES-TO-MESSAGE
//   4. SMART INSIGHT
//   5. VICTORY GUIDANCE
//   6. REFINEMENT
// ═══════════════════════════════════════════════════════════════

const SCHEMA_VERSION = "1.0.0";

// ─── Model Routing (OpenAI Direct) ───
const OPENAI_API_URL = "https://api.openai.com/v1/chat/completions";
const MODEL_DEEP = "gpt-4o";
const MODEL_MID = "gpt-4o-mini";

// ─── Time Budgets ───
const TOTAL_TIME_BUDGET_MS = 95_000;

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

// ═══════════════════════════════════════════════════════════════
// ENGINE PAYLOAD — Master Pipeline State
// ═══════════════════════════════════════════════════════════════

interface EnginePayload {
  schema_name: "EnginePayload";
  version: string;
  flow: OrchestratorFlow;
  canonical_input: CanonicalInput | null;
  meaning_extraction: any | null;
  preaching_mind_profile: any | null;
  scripture_context: any | null;
  revelation_profile: any | null;
  message_architecture: any | null;
  study_output: any | null;
  draft_output: any | null;
  doctrinal_review: DoctrinalReviewState | null;
  voice_realization: any | null;
  output_evaluation: any | null;
  // Pipeline metadata
  engines_executed: string[];
  engines_skipped: string[];
  errors: EngineError[];
  started_at: number;
  completed_at: number | null;
  debug_log: string[];
}

interface DoctrinalReviewState {
  high_sensitivity_triggered: boolean;
  sensitivity_category: string | null;
  issues_found: string[];
  approved_for_voice_realization: boolean;
}

interface EngineError {
  engine: string;
  message: string;
  recoverable: boolean;
  timestamp: number;
}

interface CanonicalInput {
  input_type: string;
  raw_text: string;
  cleaned_text: string;
  scripture_refs: string[];
  user_goal: string;
  source_context: Record<string, any>;
  metadata: Record<string, any>;
  // Legacy compat for downstream edge functions
  topic?: string;
  scripture?: string;
  audience?: string;
  context?: string;
  tone?: string;
  goal?: string;
  prompt?: string;
  action?: string;
}

type OrchestratorFlow =
  | "sermon"
  | "study"
  | "notes_to_message"
  | "smart_insight"
  | "victory"
  | "refinement"
  | "unknown";

// ─── Payload Factory ───
function createPayload(flow: OrchestratorFlow): EnginePayload {
  return {
    schema_name: "EnginePayload",
    version: SCHEMA_VERSION,
    flow,
    canonical_input: null,
    meaning_extraction: null,
    preaching_mind_profile: null,
    scripture_context: null,
    revelation_profile: null,
    message_architecture: null,
    study_output: null,
    draft_output: null,
    doctrinal_review: null,
    voice_realization: null,
    output_evaluation: null,
    engines_executed: [],
    engines_skipped: [],
    errors: [],
    started_at: Date.now(),
    completed_at: null,
    debug_log: [],
  };
}

// ═══════════════════════════════════════════════════════════════
// UTILITY: JSON helpers
// ═══════════════════════════════════════════════════════════════

function extractJSON(text: string): string {
  let clean = text.trim();
  if (clean.startsWith("```")) clean = clean.replace(/^```(?:json)?\s*/, "").replace(/\s*```$/, "");
  const starts = [clean.indexOf("{"), clean.indexOf("[")].filter(i => i >= 0).sort((a, b) => a - b);
  if (starts.length > 0) {
    const start = starts[0];
    const end = Math.max(clean.lastIndexOf("}"), clean.lastIndexOf("]"));
    if (end > start) return clean.slice(start, end + 1);
  }
  return clean;
}

function repairTruncatedJSON(text: string): string {
  let s = text.trim();
  let braces = 0, brackets = 0, inString = false, escape = false;
  for (const c of s) {
    if (escape) { escape = false; continue; }
    if (c === "\\") { escape = true; continue; }
    if (c === '"') { inString = !inString; continue; }
    if (inString) continue;
    if (c === "{") braces++; else if (c === "}") braces--;
    else if (c === "[") brackets++; else if (c === "]") brackets--;
  }
  if (inString) s += '"';
  s = s.replace(/,\s*$/, "");
  while (brackets > 0) { s += "]"; brackets--; }
  while (braces > 0) { s += "}"; braces--; }
  return s;
}

function safeParseJSON<T>(text: string, label: string): T {
  const candidate = extractJSON(text);
  try { return JSON.parse(candidate); }
  catch {
    try { return JSON.parse(candidate.replace(/,\s*([\]}])/g, "$1")); }
    catch {
      try { return JSON.parse(repairTruncatedJSON(candidate)); }
      catch { throw new Error(`${label} returned invalid JSON`); }
    }
  }
}

// ═══════════════════════════════════════════════════════════════
// AI CALL
// ═══════════════════════════════════════════════════════════════

async function callAI(apiKey: string, system: string, user: string, model = MODEL_DEEP, maxTokens?: number): Promise<string> {
  const controller = new AbortController();
  const tid = setTimeout(() => controller.abort(), 60_000);
  try {
    const body: any = {
      model,
      messages: [{ role: "system", content: system }, { role: "user", content: user }],
      temperature: 0.7,
    };
    if (maxTokens) body.max_tokens = maxTokens;

    const r = await fetch(OPENAI_API_URL, {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    if (!r.ok) {
      const t = await r.text();
      throw new Error(`AI call failed: ${r.status} — ${t.slice(0, 200)}`);
    }
    const j = await r.json();
    let text = (j.choices?.[0]?.message?.content || "").trim();
    if (text.startsWith("```")) text = text.replace(/^```(?:json)?\s*/, "").replace(/\s*```$/, "");
    if (j.choices?.[0]?.finish_reason === "length") text = repairTruncatedJSON(text);
    return text;
  } finally { clearTimeout(tid); }
}

// ═══════════════════════════════════════════════════════════════
// SCRIPTURE REF PATTERN
// ═══════════════════════════════════════════════════════════════

const SCRIPTURE_REF_PATTERN = /(?:Genesis|Gen|Exodus|Exod|Leviticus|Lev|Numbers|Num|Deuteronomy|Deut|Joshua|Josh|Judges|Judg|Ruth|1\s*Samuel|1\s*Sam|2\s*Samuel|2\s*Sam|1\s*Kings|2\s*Kings|1\s*Chronicles|1\s*Chr|2\s*Chronicles|2\s*Chr|Ezra|Nehemiah|Neh|Esther|Esth|Job|Psalms?|Ps|Proverbs|Prov|Ecclesiastes|Eccl|Song\s*of\s*Solomon|Isa(?:iah)?|Jeremiah|Jer|Lamentations|Lam|Ezekiel|Ezek|Daniel|Dan|Hosea|Hos|Joel|Amos|Obadiah|Obad|Jonah|Micah|Mic|Nahum|Nah|Habakkuk|Hab|Zephaniah|Zeph|Haggai|Hag|Zechariah|Zech|Malachi|Mal|Matthew|Matt|Mark|Luke|John|Acts|Romans|Rom|1\s*Corinthians|1\s*Cor|2\s*Corinthians|2\s*Cor|Galatians|Gal|Ephesians|Eph|Philippians|Phil|Colossians|Col|1\s*Thessalonians|1\s*Thess|2\s*Thessalonians|2\s*Thess|1\s*Timothy|1\s*Tim|2\s*Timothy|2\s*Tim|Titus|Philemon|Phlm|Hebrews|Heb|James|Jas|1\s*Peter|1\s*Pet|2\s*Peter|2\s*Pet|1\s*John|2\s*John|3\s*John|Jude|Revelation|Rev)\s+\d+(?::\d+(?:\s*-\s*\d+)?)?/gi;

// ═══════════════════════════════════════════════════════════════
// HIGH-SENSITIVITY VERSE DETECTION
// ═══════════════════════════════════════════════════════════════

const HIGH_SENSITIVITY_VERSES: Record<string, string[]> = {
  christology: [
    "John 1:1", "John 1:14", "John 1:18", "John 8:58", "John 10:30",
    "John 14:7", "John 14:8", "John 14:9", "John 14:10", "John 14:11",
    "John 20:28", "Isaiah 9:6", "Isaiah 44:6", "Isaiah 45:5",
    "Colossians 1:15", "Colossians 1:16", "Colossians 1:17", "Colossians 1:18", "Colossians 1:19",
    "Colossians 2:9", "1 Timothy 3:16", "Hebrews 1:1", "Hebrews 1:2", "Hebrews 1:3",
    "Philippians 2:5", "Philippians 2:6", "Philippians 2:7", "Philippians 2:8",
    "Revelation 1:8", "Revelation 1:17", "Revelation 1:18",
  ],
  new_birth_spirit: [
    "John 3:3", "John 3:5", "John 3:8",
    "Acts 2:1", "Acts 2:4", "Acts 2:38", "Acts 2:39",
    "Acts 8:16", "Acts 10:44", "Acts 10:46", "Acts 19:5", "Acts 19:6",
    "Romans 6:3", "Romans 6:4", "Titus 3:5",
  ],
  oneness_name: [
    "Deuteronomy 6:4", "Zechariah 14:9", "Matthew 28:19", "Acts 4:12",
    "Colossians 3:17", "Ephesians 4:4", "Ephesians 4:5", "1 Corinthians 8:6",
  ],
  formation_divine_nature: [
    "2 Peter 1:1", "2 Peter 1:3", "2 Peter 1:4", "2 Peter 1:5", "2 Peter 1:10",
    "Galatians 5:22", "Romans 8:29", "Galatians 4:19", "Colossians 1:27",
  ],
};

function detectHighSensitivity(text: string): { isSensitive: boolean; category: string | null } {
  const combined = text.toLowerCase();
  for (const [category, verses] of Object.entries(HIGH_SENSITIVITY_VERSES)) {
    for (const verse of verses) {
      const pattern = verse.replace(/([.()+?])/g, "\\$1").replace(/\s+/g, "\\s*");
      if (new RegExp(pattern, "i").test(combined)) {
        return { isSensitive: true, category };
      }
    }
  }
  return { isSensitive: false, category: null };
}

// ═══════════════════════════════════════════════════════════════
// DOCTRINAL ENGINE — Platform-wide theological alignment
// ═══════════════════════════════════════════════════════════════

const DOCTRINAL_ENGINE = `
DOCTRINAL CONSISTENCY ENGINE (PLATFORM-WIDE ALIGNMENT LAYER):

═══ THEOLOGICAL CENTER ═══
- GOD IS CENTRAL, NOT MAN.
- JESUS CHRIST IS CENTRAL. Keep truth anchored in God's revelation through Christ.
- SCRIPTURE IS THE AUTHORITY. Divine revelation with transformative intent — NOT information or life tips.
- TRANSFORMATION IS THE GOAL. Move beyond information into what God is revealing, confronting, and forming.

═══ THEOLOGICAL INTERPRETIVE CENTER ═══
- GOD IS ONE (Deut 6:4). Interpret from God's oneness, not plurality of persons.
- JESUS CHRIST is the full revelation and manifestation of God (Col 2:9, 1 Tim 3:16, John 14:9).
- THE WORD (LOGOS) is God's self-expression toward creation — not a second eternal category.
- Do NOT use: "distinct persons", "co-equal persons", "second person of the Trinity", "eternal self-expression", any Trinitarian person-distinction language.
- Use: God's self-expression, self-revelation, manifestation, fullness, divine nature revealed.

═══ GUARDRAIL CHECKS ═══
1. Is scripture treated as REVELATION, not just information?
2. Is Jesus Christ kept central where appropriate?
3. Is TRANSFORMATION prioritized over motivation?
4. Is there vague generic Christianity? → DEEPEN.
5. Has Trinitarian drift crept in? → REVISE.
6. For sensitive verses: apply stricter theological alignment.
If any check fails, REVISE before returning.

═══ PROHIBITED PHRASES ═══
Scan for and REVISE if found: "distinct persons", "co-equal", "co-eternal", "second person", "eternal self-expression", "the eternal Logos" (as second category).
`;

// ═══════════════════════════════════════════════════════════════
// SERVICE 1: UNIVERSAL INPUT NORMALIZER
// ═══════════════════════════════════════════════════════════════

function cleanTranscript(text: string): string {
  if (!text) return "";
  return text
    .replace(/\b(um+|uh+|ah+|er+|like,?\s+|you know,?\s+|I mean,?\s+|basically,?\s+|actually,?\s+|so,?\s+|well,?\s+|right,?\s+|okay,?\s+)\b/gi, " ")
    .replace(/\b(\w+)\s+\1\b/gi, "$1")
    .replace(/\s{2,}/g, " ")
    .trim();
}

function normalizeInput(body: Record<string, any>): CanonicalInput {
  const action = body.action || "generate";

  // Detect input type
  let input_type = "topic";
  if (body.inputTag) input_type = body.inputTag;
  else if (action === "enhance" || action === "rewrite" || action === "refine") input_type = "refinement_request";
  else if (body.studyContext || body.studyResults) input_type = "study_output";
  else if (body.victoryContext || body.struggle || body.battleCategory) input_type = "victory_entry";
  else if (body.voiceTranscript) input_type = "voice_note";
  else if (body.notes && Array.isArray(body.notes)) input_type = "notes";
  else if (body.previousMessage && action !== "generate") input_type = "previous_message";
  else if (body.scripture && !body.topic && !body.prompt) input_type = "scripture";
  else if (body.burden || body.context) input_type = "burden";

  // Detect user goal
  let user_goal = "sermon";
  if (body.studyMode) user_goal = "study";
  else if (body.struggle || body.battleCategory || action === "victory-assist") user_goal = "victory";
  else if (action === "smart-insight") user_goal = "insight";
  else if (action === "interpret" || action === "structure" || action === "build") user_goal = "sermon";
  else if (action === "rewrite" || action === "refine" || action === "enhance") user_goal = "refine";
  else if (body.outputType === "outline") user_goal = "outline";
  else if (body.outputType === "teaching_lesson") user_goal = "teaching";

  // Build raw text
  const rawParts = [body.topic, body.scripture, body.prompt, body.context, body.burden, body.input, body.query, body.struggle, body.voiceTranscript].filter(Boolean);
  const raw_text = rawParts.join(" ").trim();
  const cleaned_text = body.voiceTranscript ? cleanTranscript(raw_text) : raw_text.replace(/\s{2,}/g, " ").trim();

  // Extract scripture refs
  const refs: string[] = [];
  if (body.scripture) refs.push(body.scripture);
  const found = raw_text.match(SCRIPTURE_REF_PATTERN);
  if (found) refs.push(...found.map((r: string) => r.trim()));

  return {
    input_type,
    raw_text,
    cleaned_text,
    scripture_refs: [...new Set(refs)],
    user_goal,
    source_context: {
      topic: body.topic || "",
      scripture: body.scripture || "",
      audience: body.audience || "",
      context: body.context || "",
      direction: body.direction || "",
      feeling: body.feeling || "",
      battle_category: body.battleCategory || body.battle_category || "",
    },
    metadata: {
      title: body.title,
      audience: body.audience,
      requested_output_type: body.outputType,
      source_feature: body.source_feature || action,
      language: body.language || "en",
      starterTemplate: body.starterTemplate,
      mode: body.mode,
      structure: body.structure,
      studyMode: body.studyMode,
      outputStyle: body.outputStyle,
    },
    // Legacy compat for existing edge functions
    topic: body.topic || "",
    scripture: body.scripture || "",
    audience: body.audience || "",
    context: body.context || "",
    tone: body.tone || "",
    goal: body.goal || "",
    prompt: body.prompt || "",
    action,
  };
}

// ═══════════════════════════════════════════════════════════════
// FLOW ROUTER — Determines which orchestration pipeline to run
// ═══════════════════════════════════════════════════════════════

function determineFlow(canonical: CanonicalInput, body: Record<string, any>): OrchestratorFlow {
  const action = (body.action || "").toLowerCase();
  const feature = (body.source_feature || "").toLowerCase();

  // Explicit flow markers
  if (action === "study" || body.studyMode || feature === "study-engine") return "study";
  if (action === "victory-assist" || action === "victory-response" || action === "generate-prayer" || action === "scripture-search" || action === "detect-patterns" || body.struggle || body.battleCategory || feature === "victory") return "victory";
  if (action === "interpret" || action === "structure" || action === "build" || feature === "notes-to-message") return "notes_to_message";
  if (action === "smart-insight" || feature === "smart-insight") return "smart_insight";
  if (action === "rewrite" || action === "refine" || action === "enhance") return "refinement";
  if (action === "generate" || action === "quick-generate" || action === "burden-preview") return "sermon";

  // Fallback from canonical input
  if (canonical.input_type === "study_output") return "study";
  if (canonical.input_type === "victory_entry") return "victory";
  if (canonical.input_type === "notes") return "notes_to_message";
  if (canonical.input_type === "refinement_request") return "refinement";

  // Default
  if (canonical.user_goal === "study") return "study";
  if (canonical.user_goal === "victory") return "victory";
  if (canonical.user_goal === "insight") return "smart_insight";

  return "sermon";
}

// ═══════════════════════════════════════════════════════════════
// BENCHMARK LIBRARY — Intelligent Loading & Matching
// ═══════════════════════════════════════════════════════════════

async function loadRelevantBenchmarks(
  supabase: any,
  scriptureRefs: string[],
  isSensitive: boolean,
  flow: OrchestratorFlow,
  limit = 5
): Promise<any[]> {
  // Build engine filter based on flow
  const engineMap: Record<string, string[]> = {
    sermon: ["revelation_engine", "doctrinal_integrity_filter", "message_architecture_engine", "draft_engine", "voice_realization_engine", "preaching_mind_engine", "meaning_extraction_engine", "output_evaluator", "high_sensitivity_mode"],
    study: ["study_engine", "revelation_engine", "doctrinal_integrity_filter", "high_sensitivity_mode", "output_evaluator"],
    notes_to_message: ["revelation_engine", "message_architecture_engine", "draft_engine", "meaning_extraction_engine", "preaching_mind_engine"],
    smart_insight: ["revelation_engine", "doctrinal_integrity_filter", "study_engine", "high_sensitivity_mode"],
    victory: ["doctrinal_integrity_filter", "revelation_engine"],
    refinement: ["output_evaluator", "draft_engine", "voice_realization_engine", "doctrinal_integrity_filter"],
    unknown: [],
  };
  const relevantEngines = engineMap[flow] || [];

  // Strategy 1: Scripture-matched benchmarks (highest priority)
  let benchmarks: any[] = [];
  if (scriptureRefs.length > 0) {
    const { data: scriptureMatched } = await supabase
      .from("benchmark_library")
      .select("id, category, title, content, scripture_refs, tags, sensitivity_level, source_type, applies_to_engines, confidence_score")
      .or(scriptureRefs.map(r => `scripture_refs.cs.{${r}}`).join(","))
      .order("confidence_score", { ascending: false })
      .limit(limit);
    if (scriptureMatched?.length) benchmarks.push(...scriptureMatched);
  }

  // Strategy 2: High-sensitivity benchmarks if sensitive passage detected
  if (isSensitive && benchmarks.length < limit) {
    const { data: sensitiveMatched } = await supabase
      .from("benchmark_library")
      .select("id, category, title, content, scripture_refs, tags, sensitivity_level, source_type, applies_to_engines, confidence_score")
      .eq("sensitivity_level", "high")
      .order("confidence_score", { ascending: false })
      .limit(limit - benchmarks.length);
    if (sensitiveMatched?.length) {
      const existingIds = new Set(benchmarks.map((b: any) => b.id));
      benchmarks.push(...sensitiveMatched.filter((b: any) => !existingIds.has(b.id)));
    }
  }

  // Strategy 3: Correction pairs (always useful for quality)
  if (benchmarks.length < limit) {
    const { data: corrections } = await supabase
      .from("benchmark_library")
      .select("id, category, title, content, scripture_refs, tags, sensitivity_level, source_type, applies_to_engines, confidence_score")
      .eq("category", "correction_pair")
      .order("confidence_score", { ascending: false })
      .limit(3);
    if (corrections?.length) {
      const existingIds = new Set(benchmarks.map((b: any) => b.id));
      benchmarks.push(...corrections.filter((b: any) => !existingIds.has(b.id)));
    }
  }

  return benchmarks.slice(0, limit + 3); // Allow slightly more than limit for richer context
}

function buildBenchmarkBlock(benchmarks: any[]): string {
  if (!benchmarks?.length) return "";
  const parts = benchmarks.map((b: any) => {
    let parsed: any = {};
    try { parsed = typeof b.content === "string" ? JSON.parse(b.content) : b.content; } catch { parsed = { text: b.content }; }
    const lines = [`### ${b.title} [${b.category}] (sensitivity: ${b.sensitivity_level || "normal"})`];
    if (parsed.gold_standard_text) lines.push(`GOLD STANDARD: ${parsed.gold_standard_text}`);
    if (parsed.reasoning_notes) {
      const rn = parsed.reasoning_notes;
      if (rn.governing_truth) lines.push(`GOVERNING TRUTH: ${rn.governing_truth}`);
      if (rn.doctrinal_center) lines.push(`DOCTRINAL CENTER: ${rn.doctrinal_center}`);
      if (rn.why_it_is_correct) lines.push(`WHY CORRECT: ${rn.why_it_is_correct}`);
      if (rn.what_this_benchmark_is_teaching_the_system) lines.push(`SYSTEM LEARNING: ${rn.what_this_benchmark_is_teaching_the_system}`);
    }
    if (parsed.common_wrong_readings?.length) lines.push(`COMMON WRONG READINGS: ${parsed.common_wrong_readings.join("; ")}`);
    if (parsed.wrong_output) lines.push(`❌ WRONG: ${parsed.wrong_output}`);
    if (parsed.corrected_output) lines.push(`✅ CORRECT: ${parsed.corrected_output}`);
    if (parsed.why_the_first_failed) lines.push(`WHY WRONG: ${parsed.why_the_first_failed}`);
    if (parsed.what_engine_should_learn) lines.push(`LEARN: ${parsed.what_engine_should_learn}`);
    if (parsed.opening_text) lines.push(`OPENING: ${parsed.opening_text}`);
    if (parsed.why_it_is_correct) lines.push(`WHY CORRECT: ${parsed.why_it_is_correct}`);
    if (parsed.why_it_is_incorrect) lines.push(`WHY INCORRECT: ${parsed.why_it_is_incorrect}`);
    return lines.join("\n");
  });
  return `\n═══ BENCHMARK LIBRARY REFERENCE ═══\nUse these as quality/doctrinal reference. They INFLUENCE your reasoning — do not copy them verbatim.\n\n${parts.join("\n\n")}`;
}

// ═══════════════════════════════════════════════════════════════
// DATA LOADER — Load user profile data, corrections, benchmarks
// ═══════════════════════════════════════════════════════════════

interface LoadedContext {
  voiceProfile: any | null;
  corrections: any[];
  benchmarks: any[];
  benchmarkBlock: string;
  kbEntries: any[];
  preferences: any[];
  spiritualProfile: any | null;
  victoryKB: any[];
  adaptiveProfile: any | null;
  adaptiveBlock: string;
}

function buildAdaptiveBlock(ap: any): string {
  if (!ap) return "";
  const parts: string[] = ["\n═══ ADAPTIVE USER PROFILE ═══"];
  const pmp = ap.preaching_mind_profile || {};
  const rp = ap.role_profile || {};
  const sp = ap.study_profile || {};
  const mbp = ap.message_build_profile || {};
  const cpp = ap.correction_preference_profile || {};
  const dsp = ap.doctrinal_sensitivity_profile || {};
  const conf = ap.confidence_scores || {};

  if (rp.primary_role && conf.role > 0.3) parts.push(`ROLE: ${rp.primary_role}${rp.secondary_roles?.length ? ` (also: ${rp.secondary_roles.join(", ")})` : ""}`);
  if (pmp.entry_pattern && conf.preaching_mind > 0.2) {
    parts.push(`PREACHING MIND:`);
    if (pmp.entry_pattern) parts.push(`  Entry pattern: ${pmp.entry_pattern}`);
    if (pmp.revelation_style) parts.push(`  Revelation style: ${pmp.revelation_style}`);
    if (pmp.concept_expansion_style) parts.push(`  Concept expansion: ${pmp.concept_expansion_style}`);
    if (pmp.intensity_curve) parts.push(`  Intensity curve: ${pmp.intensity_curve}`);
    if (pmp.closing_style) parts.push(`  Closing style: ${pmp.closing_style}`);
    if (pmp.governing_frameworks?.length) parts.push(`  Governing frameworks: ${pmp.governing_frameworks.join(", ")}`);
  }
  if (conf.study > 0.3) parts.push(`STUDY: depth=${sp.depth || "simple"}, modes=${(sp.preferred_modes || []).join(", ") || "general"}`);
  if (conf.message_build > 0.3) parts.push(`MESSAGE BUILD: type=${mbp.preferred_output_type || "full_sermon"}, length=${mbp.preferred_length || "medium"}, structure_freedom=${mbp.structure_freedom ?? 0.5}`);
  if (dsp.strictness && conf.doctrinal_sensitivity > 0.4) parts.push(`DOCTRINAL STRICTNESS: ${dsp.strictness}`);
  if (cpp.avoided_patterns?.length) parts.push(`AVOID these patterns: ${cpp.avoided_patterns.slice(0, 10).join("; ")}`);
  if (cpp.preferred_patterns?.length) parts.push(`PREFER these patterns: ${cpp.preferred_patterns.slice(0, 10).join("; ")}`);
  parts.push(`PROFILE CONFIDENCE: ${(conf.overall || 0).toFixed(2)} (interactions: ${ap.total_interactions || 0})`);
  parts.push("Truth remains constant. Adapt EXPRESSION (tone, pacing, structure, application) per this profile — never override doctrine.");

  return parts.length > 2 ? parts.join("\n") : "";
}

async function loadContext(supabase: any, flow: OrchestratorFlow, scriptureRefs: string[] = [], isSensitive = false): Promise<LoadedContext> {
  const userId = (await supabase.auth.getUser()).data?.user?.id;
  if (!userId) return { voiceProfile: null, corrections: [], benchmarks: [], benchmarkBlock: "", kbEntries: [], preferences: [], spiritualProfile: null, victoryKB: [], adaptiveProfile: null, adaptiveBlock: "" };

  // Always load corrections, voice profile, benchmarks, and adaptive profile in parallel
  const promises: Promise<any>[] = [
    supabase.from("voice_profiles").select("*").maybeSingle(),
    supabase.from("correction_memory").select("*").eq("active", true).order("applied_count", { ascending: false }).limit(20),
    loadRelevantBenchmarks(supabase, scriptureRefs, isSensitive, flow),
    supabase.from("adaptive_profiles").select("*").eq("user_id", userId).maybeSingle(),
  ];

  // Flow-specific data
  if (flow === "sermon" || flow === "notes_to_message" || flow === "refinement") {
    promises.push(
      supabase.from("knowledge_base_entries").select("id, title, content, scripture_refs, tags, tone").order("created_at", { ascending: false }).limit(5),
      supabase.from("voice_preferences").select("*").eq("is_preferred", true).limit(10),
    );
  } else if (flow === "victory") {
    promises.push(
      Promise.resolve({ data: [] }), // kb placeholder
      Promise.resolve({ data: [] }), // preferences placeholder
    );
    promises.push(
      supabase.from("spiritual_profiles").select("*").maybeSingle(),
      supabase.from("victory_knowledge_base").select("*").order("created_at", { ascending: false }).limit(10),
    );
  } else {
    promises.push(
      supabase.from("knowledge_base_entries").select("id, title, content, scripture_refs, tags, tone").order("created_at", { ascending: false }).limit(3),
      Promise.resolve({ data: [] }),
    );
  }

  const results = await Promise.all(promises);
  const benchmarks = results[2] || [];
  const adaptiveProfile = results[3]?.data || null;

  return {
    voiceProfile: results[0]?.data || null,
    corrections: results[1]?.data || [],
    benchmarks,
    benchmarkBlock: buildBenchmarkBlock(benchmarks),
    kbEntries: results[4]?.data || [],
    preferences: results[5]?.data || [],
    spiritualProfile: results[6]?.data || null,
    victoryKB: results[7]?.data || [],
    adaptiveProfile,
    adaptiveBlock: buildAdaptiveBlock(adaptiveProfile),
  };
}

// ═══════════════════════════════════════════════════════════════
// MEANING EXTRACTION ENGINE (Service 2)
// ═══════════════════════════════════════════════════════════════

async function runMeaningExtraction(payload: EnginePayload, apiKey: string): Promise<void> {
  const input = payload.canonical_input!;
  const text = input.cleaned_text || input.raw_text;
  if (!text || text.length < 3) {
    payload.engines_skipped.push("meaning_extraction");
    payload.debug_log.push("Skipped meaning extraction — insufficient input text");
    return;
  }

  const system = `You are the Meaning Extraction Engine. Extract the deepest burden and meaning from the user's input BEFORE any writing begins.

${DOCTRINAL_ENGINE}

Extract and return ONLY valid JSON:
{
  "explicit_burden": "What the user directly stated",
  "implicit_burden": "What they're building toward underneath",
  "governing_concept": "The single deepest idea",
  "main_tension": "What is unresolved or being confronted",
  "doctrinal_center": "What doctrine or truth is at stake",
  "formation_goal": "What God is forming through this",
  "audience_need": "What the listener needs",
  "suggested_direction": "Where this should go",
  "burden_confidence": 0.0,
  "tension_confidence": 0.0,
  "doctrinal_center_confidence": 0.0,
  "formation_goal_confidence": 0.0,
  "burden_statement": "Legacy — same as explicit_burden",
  "governing_truth": "Legacy — same as governing_concept",
  "deepest_tension": "Legacy — same as main_tension"
}`;

  const user = `INPUT TYPE: ${input.input_type}
USER GOAL: ${input.user_goal}
TEXT: ${text}
SCRIPTURE REFS: ${input.scripture_refs.join(", ") || "None"}
CONTEXT: ${JSON.stringify(input.source_context)}`;

  try {
    const raw = await callAI(apiKey, system, user, MODEL_DEEP);
    payload.meaning_extraction = safeParseJSON(raw, "MeaningExtraction");
    payload.engines_executed.push("meaning_extraction");
    payload.debug_log.push(`Meaning extraction complete — burden: ${payload.meaning_extraction.explicit_burden?.slice(0, 60)}`);
  } catch (e: any) {
    payload.errors.push({ engine: "meaning_extraction", message: e.message, recoverable: true, timestamp: Date.now() });
    payload.debug_log.push(`Meaning extraction FAILED: ${e.message}`);
  }
}

// ═══════════════════════════════════════════════════════════════
// SCRIPTURE CONTEXT ENGINE (Service 4)
// ═══════════════════════════════════════════════════════════════

async function runScriptureContext(payload: EnginePayload, apiKey: string): Promise<void> {
  const input = payload.canonical_input!;
  const scripture = input.scripture || input.scripture_refs?.[0] || "";
  if (!scripture) {
    payload.engines_skipped.push("scripture_context");
    payload.debug_log.push("Skipped scripture context — no scripture reference");
    return;
  }

  const sensitivity = payload.doctrinal_review;
  const isSensitive = sensitivity?.high_sensitivity_triggered || false;

  const system = `You are the Scripture Context Engine. Provide deep contextual, lexical, and theological understanding of the passage BEFORE any generation begins.

${DOCTRINAL_ENGINE}

${isSensitive ? "⚠️ HIGH-SENSITIVITY PASSAGE — Apply maximum theological scrutiny. Let the text speak. Do not impose external categories." : ""}

Return ONLY valid JSON:
{
  "primary_passage": "${scripture}",
  "immediate_context": "What surrounds this passage",
  "chapter_flow": "How this fits in the chapter",
  "book_purpose_relevance": "How this connects to the book's purpose",
  "key_terms": [{"term":"","language":"","transliteration":"","lexical_range":"","contextual_meaning":"","notes":""}],
  "contextual_meaning_notes": "What the text means in context",
  "supporting_scriptures": ["cross-references"],
  "historical_context": "Historical/cultural background",
  "narrative_or_argument_flow": "Flow of reasoning or narrative",
  "governing_truth": "The governing truth of this passage",
  "what_god_reveals": "What God is revealing about Himself",
  "common_misreadings": "What gets missed or distorted",
  "passage_context": "Legacy — combined context summary",
  "cross_references": [{"reference":"","connection":""}]
}`;

  const user = `Provide deep contextual analysis of: ${scripture}
${payload.meaning_extraction ? `BURDEN CONTEXT: ${payload.meaning_extraction.explicit_burden || ""}` : ""}`;

  try {
    const raw = await callAI(apiKey, system, user, isSensitive ? MODEL_DEEP : MODEL_MID);
    payload.scripture_context = safeParseJSON(raw, "ScriptureContext");
    payload.engines_executed.push("scripture_context");
    payload.debug_log.push(`Scripture context complete for: ${scripture}`);
  } catch (e: any) {
    payload.errors.push({ engine: "scripture_context", message: e.message, recoverable: true, timestamp: Date.now() });
    payload.debug_log.push(`Scripture context FAILED: ${e.message}`);
  }
}

// ═══════════════════════════════════════════════════════════════
// REVELATION ENGINE (Service 5)
// ═══════════════════════════════════════════════════════════════

async function runRevelationEngine(payload: EnginePayload, apiKey: string): Promise<void> {
  // Dependency check: needs meaning OR scripture context
  if (!payload.meaning_extraction && !payload.scripture_context) {
    payload.engines_skipped.push("revelation_engine");
    payload.debug_log.push("Skipped revelation engine — no meaning extraction or scripture context");
    return;
  }

  const input = payload.canonical_input!;
  const system = `You are the Revelation Engine. Extract the DEEPEST spiritual and doctrinal center from the input.

${DOCTRINAL_ENGINE}

Go beyond surface interpretation. Find what GOD is revealing — not what man is observing.

Return ONLY valid JSON:
{
  "governing_truth": "The deepest truth governing this passage/topic",
  "deepest_tension": "The core tension or confrontation",
  "what_god_is_revealing": "What God is revealing about Himself through this",
  "what_this_produces": "What this truth produces in the believer",
  "what_shallow_readings_miss": "What surface-level readings miss",
  "broader_scriptural_witness": "Other scriptures that confirm this revelation",
  "formation_emphasis": "What God is forming in the believer",
  "challenged_assumptions": ["assumptions this truth challenges"]
}`;

  const contextParts: string[] = [];
  if (payload.meaning_extraction) {
    contextParts.push(`BURDEN: ${payload.meaning_extraction.explicit_burden}`);
    contextParts.push(`GOVERNING CONCEPT: ${payload.meaning_extraction.governing_concept}`);
    contextParts.push(`TENSION: ${payload.meaning_extraction.main_tension}`);
  }
  if (payload.scripture_context) {
    contextParts.push(`PASSAGE: ${payload.scripture_context.primary_passage}`);
    contextParts.push(`CONTEXT: ${payload.scripture_context.contextual_meaning_notes}`);
    contextParts.push(`KEY TERMS: ${JSON.stringify(payload.scripture_context.key_terms?.slice(0, 3))}`);
  }

  try {
    const raw = await callAI(apiKey, system, contextParts.join("\n"), MODEL_DEEP);
    payload.revelation_profile = safeParseJSON(raw, "RevelationProfile");
    payload.engines_executed.push("revelation_engine");
    payload.debug_log.push(`Revelation engine complete — governing truth: ${payload.revelation_profile.governing_truth?.slice(0, 60)}`);
  } catch (e: any) {
    payload.errors.push({ engine: "revelation_engine", message: e.message, recoverable: true, timestamp: Date.now() });
  }
}

// ═══════════════════════════════════════════════════════════════
// DOCTRINAL INTEGRITY FILTER (Service 8+9)
// ═══════════════════════════════════════════════════════════════

async function runDoctrinalReview(payload: EnginePayload, textToReview: string, apiKey: string): Promise<string> {
  const sensitivity = detectHighSensitivity(textToReview);
  payload.doctrinal_review = {
    high_sensitivity_triggered: sensitivity.isSensitive,
    sensitivity_category: sensitivity.category,
    issues_found: [],
    approved_for_voice_realization: true,
  };

  if (!textToReview || textToReview.length < 50) return textToReview;

  const system = `You are the Doctrinal Integrity Filter. Review this text for theological alignment.

${DOCTRINAL_ENGINE}

${sensitivity.isSensitive ? `⚠️ HIGH-SENSITIVITY MODE (${sensitivity.category}) — Apply MAXIMUM scrutiny.` : ""}

INSTRUCTIONS:
1. Scan for prohibited phrases and Trinitarian drift
2. Check for shallow/generic Christianity
3. Verify revelatory depth
4. If issues found, REVISE the text and return corrected version
5. If clean, return the text unchanged

Return ONLY valid JSON:
{
  "approved": true/false,
  "issues_found": ["list of issues if any"],
  "revised_text": "the corrected text OR original if clean"
}`;

  try {
    const raw = await callAI(apiKey, system, `REVIEW THIS TEXT:\n\n${textToReview.slice(0, 6000)}`, MODEL_MID);
    const result = safeParseJSON<{ approved: boolean; issues_found: string[]; revised_text: string }>(raw, "DoctrinalReview");
    payload.doctrinal_review.issues_found = result.issues_found || [];
    payload.doctrinal_review.approved_for_voice_realization = result.approved !== false;
    payload.engines_executed.push("doctrinal_review");
    return result.revised_text || textToReview;
  } catch (e: any) {
    payload.errors.push({ engine: "doctrinal_review", message: e.message, recoverable: true, timestamp: Date.now() });
    return textToReview;
  }
}

// ═══════════════════════════════════════════════════════════════
// OUTPUT EVALUATOR (Service 14)
// ═══════════════════════════════════════════════════════════════

async function runOutputEvaluator(payload: EnginePayload, output: any, apiKey: string, supabase: any): Promise<void> {
  const elapsed = Date.now() - payload.started_at;
  if (elapsed > TOTAL_TIME_BUDGET_MS - 10_000) {
    payload.engines_skipped.push("output_evaluator");
    payload.debug_log.push(`Skipped evaluator — time budget (${elapsed}ms)`);
    return;
  }

  const system = `You are the Output Evaluator for Kingdom OS. Score this output on 7 dimensions.
Return ONLY valid JSON:
{
  "text_fidelity": 0-100,
  "doctrinal_integrity": 0-100,
  "revelation_depth": 0-100,
  "thinking_pattern_accuracy": 0-100,
  "opening_accuracy": 0-100,
  "voice_alignment": 0-100,
  "usefulness": 0-100,
  "overall": 0-100,
  "strengths": ["list"],
  "weaknesses": ["list"],
  "auto_corrections": [{"correction_type":"","correction_text":"","applicable_engines":[]}]
}`;

  const outputStr = typeof output === "string" ? output : JSON.stringify(output).slice(0, 4000);

  try {
    const raw = await callAI(apiKey, system, `EVALUATE:\n${outputStr}`, MODEL_MID);
    payload.output_evaluation = safeParseJSON(raw, "OutputEvaluation");
    payload.engines_executed.push("output_evaluator");
    payload.debug_log.push(`Evaluator complete — overall: ${payload.output_evaluation.overall}`);

    // Store evaluation
    const userId = (await supabase.auth.getUser()).data?.user?.id;
    if (userId && payload.output_evaluation.overall > 0) {
      await supabase.from("output_evaluations").insert({
        user_id: userId,
        output_type: payload.flow,
        scores: payload.output_evaluation,
        weaknesses: payload.output_evaluation.weaknesses || [],
        strengths: payload.output_evaluation.strengths || [],
        overall_score: payload.output_evaluation.overall,
        auto_evaluated: true,
        engine_versions: {
          version: SCHEMA_VERSION,
          flow: payload.flow,
          engines_run: payload.engines_executed.length,
          engines_skipped: payload.engines_skipped.length,
          sensitivity_active: payload.doctrinal_review?.high_sensitivity_triggered || false,
        },
      }).then(() => {}).catch((e: any) => console.error("Eval store failed:", e));

      // Store auto-corrections
      const autoCorrections = payload.output_evaluation.auto_corrections || [];
      for (const ac of autoCorrections.slice(0, 3)) {
        await supabase.from("correction_memory").insert({
          user_id: userId,
          correction_type: ac.correction_type || "auto_detected",
          correction_text: ac.correction_text,
          applicable_engines: ac.applicable_engines || ["draft_engine"],
          confidence_level: 0.6,
          source_type: "auto_evaluator",
          artifact_type: payload.flow,
        }).catch(() => {});
      }
    }
  } catch (e: any) {
    payload.errors.push({ engine: "output_evaluator", message: e.message, recoverable: true, timestamp: Date.now() });
  }
}

// ═══════════════════════════════════════════════════════════════
// CORRECTION MEMORY BUILDER
// ═══════════════════════════════════════════════════════════════

function buildCorrectionBlock(corrections: any[]): string {
  if (!corrections?.length) return "";
  const negatives = corrections.filter((c: any) => !c.is_approval);
  const approvals = corrections.filter((c: any) => c.is_approval);
  
  let block = "";
  
  if (negatives.length) {
    block += `\n═══ CORRECTION MEMORY — AVOID THESE PATTERNS (${negatives.length} active) ═══\n`;
    for (const c of negatives.slice(0, 12)) {
      block += `- [${c.correction_type}] "${c.correction_text}"`;
      if (c.preferred_pattern) block += ` → INSTEAD: "${c.preferred_pattern}"`;
      if (c.context) block += ` (section: ${c.context})`;
      block += "\n";
    }
  }
  
  if (approvals.length) {
    block += `\n═══ APPROVED PATTERNS — PRESERVE THESE (${approvals.length} active) ═══\n`;
    for (const c of approvals.slice(0, 8)) {
      block += `- [${c.artifact_type}] "${c.correction_text}"`;
      if (c.preferred_pattern) block += ` → PATTERN: "${c.preferred_pattern.slice(0, 100)}"`;
      block += "\n";
    }
  }
  
  return block;
}

// (buildBenchmarkBlock is now defined above with intelligent matching)

// ═══════════════════════════════════════════════════════════════
// FLOW 1: SERMON / MESSAGE ORCHESTRATION
// ═══════════════════════════════════════════════════════════════

async function flowSermon(
  payload: EnginePayload,
  body: Record<string, any>,
  context: LoadedContext,
  supabase: any,
  apiKey: string,
  authHeader: string,
): Promise<any> {
  payload.debug_log.push("=== FLOW: SERMON / MESSAGE ===");

  // Phase 1: Meaning Extraction
  await runMeaningExtraction(payload, apiKey);

  // Confidence gate: if meaning extraction failed or is very weak, warn
  if (payload.meaning_extraction?.burden_confidence < 0.2 && payload.meaning_extraction?.burden_confidence !== undefined) {
    payload.debug_log.push("⚠️ Low meaning extraction confidence — downstream quality may suffer");
  }

  // Phase 2: High-sensitivity pre-check
  const inputText = `${body.scripture || ""} ${body.topic || ""}`;
  const sensitivity = detectHighSensitivity(inputText);
  payload.doctrinal_review = {
    high_sensitivity_triggered: sensitivity.isSensitive,
    sensitivity_category: sensitivity.category,
    issues_found: [],
    approved_for_voice_realization: true,
  };
  if (sensitivity.isSensitive) {
    payload.debug_log.push(`HIGH-SENSITIVITY DETECTED: ${sensitivity.category}`);
  }

  // Phase 3: Delegate to generate-sermon for the heavy multi-engine pipeline
  // The generate-sermon function already has the full 14-service pipeline.
  // We pass the EnginePayload state so it can be enriched.
  payload.debug_log.push("Delegating to generate-sermon pipeline...");

  const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
  const resp = await fetch(`${SUPABASE_URL}/functions/v1/generate-sermon`, {
    method: "POST",
    headers: {
      Authorization: authHeader,
      "Content-Type": "application/json",
      apikey: Deno.env.get("SUPABASE_ANON_KEY") || "",
    },
    body: JSON.stringify({
      ...body,
      action: body.action || "generate",
      useVoice: true,
      _orchestrator_payload: {
        meaning_extraction: payload.meaning_extraction,
        sensitivity: payload.doctrinal_review,
        benchmarkBlock: context.benchmarkBlock,
        correctionBlock: buildCorrectionBlock(context.corrections),
        adaptiveBlock: context.adaptiveBlock,
        benchmarks_used: context.benchmarks.map((b: any) => b.id),
        corrections_count: context.corrections.length,
      },
    }),
  });

  if (!resp.ok) {
    const errText = await resp.text();
    throw new Error(`generate-sermon failed: ${resp.status} — ${errText.slice(0, 300)}`);
  }

  const result = await resp.json();

  // Merge the sub-pipeline's engine payload back if available
  if (result.enginePayload) {
    payload.preaching_mind_profile = result.enginePayload.preaching_mind_profile;
    payload.scripture_context = result.enginePayload.scripture_context;
    payload.revelation_profile = result.enginePayload.revelation_profile;
    payload.message_architecture = result.enginePayload.message_architecture;
    payload.draft_output = result.enginePayload.draft_output;
    payload.voice_realization = result.enginePayload.voice_realization;
    payload.output_evaluation = result.enginePayload.output_evaluation;
  }
  payload.engines_executed.push("generate_sermon_pipeline");

  return result;
}

// ═══════════════════════════════════════════════════════════════
// FLOW 2: STUDY ORCHESTRATION
// ═══════════════════════════════════════════════════════════════

async function flowStudy(
  payload: EnginePayload,
  body: Record<string, any>,
  context: LoadedContext,
  supabase: any,
  apiKey: string,
  authHeader: string,
): Promise<any> {
  payload.debug_log.push("=== FLOW: STUDY ===");

  const input = payload.canonical_input!;
  const scripture = input.scripture || input.cleaned_text || "";

  // Phase 1: High-sensitivity check
  const sensitivity = detectHighSensitivity(scripture);
  payload.doctrinal_review = {
    high_sensitivity_triggered: sensitivity.isSensitive,
    sensitivity_category: sensitivity.category,
    issues_found: [],
    approved_for_voice_realization: true,
  };

  // Phase 2: Scripture Context
  await runScriptureContext(payload, apiKey);

  // Phase 3: Revelation Engine
  await runRevelationEngine(payload, apiKey);

  // Phase 4: Delegate to study-engine for tab generation
  payload.debug_log.push("Delegating to study-engine pipeline...");

  const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
  const resp = await fetch(`${SUPABASE_URL}/functions/v1/study-engine`, {
    method: "POST",
    headers: {
      Authorization: authHeader,
      "Content-Type": "application/json",
      apikey: Deno.env.get("SUPABASE_ANON_KEY") || "",
    },
    body: JSON.stringify({
      ...body,
      _orchestrator_payload: {
        scripture_context: payload.scripture_context,
        revelation_profile: payload.revelation_profile,
        sensitivity: payload.doctrinal_review,
        benchmarkBlock: context.benchmarkBlock,
      },
    }),
  });

  if (!resp.ok) {
    const errText = await resp.text();
    throw new Error(`study-engine failed: ${resp.status} — ${errText.slice(0, 300)}`);
  }

  const result = await resp.json();
  payload.study_output = result.results || result;
  payload.engines_executed.push("study_engine_pipeline");

  // Phase 5: Output evaluation
  await runOutputEvaluator(payload, result.results || result, apiKey, supabase);

  return result;
}

// ═══════════════════════════════════════════════════════════════
// FLOW 3: NOTES-TO-MESSAGE ORCHESTRATION
// ═══════════════════════════════════════════════════════════════

async function flowNotesToMessage(
  payload: EnginePayload,
  body: Record<string, any>,
  context: LoadedContext,
  supabase: any,
  apiKey: string,
  authHeader: string,
): Promise<any> {
  payload.debug_log.push("=== FLOW: NOTES-TO-MESSAGE ===");

  // For notes-to-message, the existing edge function already has a
  // multi-step pipeline (interpret → structure → build).
  // Delegate to it, passing enrichment from the orchestrator.

  // If action is "interpret", run meaning extraction first
  if (body.action === "interpret") {
    await runMeaningExtraction(payload, apiKey);
  }

  payload.debug_log.push(`Delegating to notes-to-message (action: ${body.action})...`);

  const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
  const resp = await fetch(`${SUPABASE_URL}/functions/v1/notes-to-message`, {
    method: "POST",
    headers: {
      Authorization: authHeader,
      "Content-Type": "application/json",
      apikey: Deno.env.get("SUPABASE_ANON_KEY") || "",
    },
    body: JSON.stringify({
      ...body,
      _orchestrator_payload: {
        meaning_extraction: payload.meaning_extraction,
        correctionBlock: buildCorrectionBlock(context.corrections),
        adaptiveBlock: context.adaptiveBlock,
      },
    }),
  });

  if (!resp.ok) {
    const errText = await resp.text();
    throw new Error(`notes-to-message failed: ${resp.status} — ${errText.slice(0, 300)}`);
  }

  const result = await resp.json();
  payload.engines_executed.push("notes_to_message_pipeline");

  // Evaluate final build outputs
  if (body.action === "build" && result.results) {
    await runOutputEvaluator(payload, result.results, apiKey, supabase);
  }

  return result;
}

// ═══════════════════════════════════════════════════════════════
// FLOW 4: SMART INSIGHT ORCHESTRATION
// ═══════════════════════════════════════════════════════════════

async function flowSmartInsight(
  payload: EnginePayload,
  body: Record<string, any>,
  context: LoadedContext,
  supabase: any,
  apiKey: string,
): Promise<any> {
  payload.debug_log.push("=== FLOW: SMART INSIGHT ===");

  const input = payload.canonical_input!;
  const scripture = input.scripture || input.cleaned_text || "";
  const correctionBlock = buildCorrectionBlock(context.corrections);
  const benchmarkBlock = context.benchmarkBlock;
  const adaptiveBlock = context.adaptiveBlock;

  // Phase 1: Scripture Context
  await runScriptureContext(payload, apiKey);

  // Phase 2: Revelation Engine
  await runRevelationEngine(payload, apiKey);

  // Phase 3: Generate structured Smart Insight
  const system = `You are the Smart Insight Engine for Kingdom OS. Generate deep, structured, revelatory insight for the given passage or topic.

${DOCTRINAL_ENGINE}
${correctionBlock}
${benchmarkBlock}
${adaptiveBlock}

${payload.doctrinal_review?.high_sensitivity_triggered ? "⚠️ HIGH-SENSITIVITY — Apply maximum theological scrutiny." : ""}

REQUIRED OUTPUT SECTIONS (include all that are relevant):
1. what_this_verse_says — Surface-level meaning
2. key_words — Original language insights
3. context_governs_meaning — How context shapes interpretation
4. what_god_is_revealing — Revelatory center
5. doctrinal_implication — What doctrine is at stake
6. revelatory_center — Deepest spiritual insight
7. why_this_wording_matters — Significance of specific phrasing
8. what_shallow_readings_miss — What gets overlooked
9. governing_truth — The governing truth
10. broader_scriptural_witness — Cross-references that confirm

Return ONLY valid JSON with these sections.`;

  const contextParts: string[] = [`INPUT: ${scripture}`];
  if (payload.scripture_context) {
    contextParts.push(`SCRIPTURE CONTEXT: ${JSON.stringify(payload.scripture_context).slice(0, 2000)}`);
  }
  if (payload.revelation_profile) {
    contextParts.push(`REVELATION: ${JSON.stringify(payload.revelation_profile).slice(0, 1500)}`);
  }

  try {
    const raw = await callAI(apiKey, system, contextParts.join("\n\n"), MODEL_DEEP);
    const result = safeParseJSON(raw, "SmartInsight");
    payload.engines_executed.push("smart_insight_generator");

    // Doctrinal review on output
    const reviewText = JSON.stringify(result).slice(0, 5000);
    await runDoctrinalReview(payload, reviewText, apiKey);

    // Evaluate
    await runOutputEvaluator(payload, result, apiKey, supabase);

    return { results: result };
  } catch (e: any) {
    payload.errors.push({ engine: "smart_insight_generator", message: e.message, recoverable: false, timestamp: Date.now() });
    throw e;
  }
}

// ═══════════════════════════════════════════════════════════════
// FLOW 5: VICTORY GUIDANCE ORCHESTRATION
// ═══════════════════════════════════════════════════════════════

async function flowVictory(
  payload: EnginePayload,
  body: Record<string, any>,
  context: LoadedContext,
  supabase: any,
  apiKey: string,
  authHeader: string,
): Promise<any> {
  payload.debug_log.push("=== FLOW: VICTORY GUIDANCE ===");

  // Phase 1: Meaning extraction for the struggle
  await runMeaningExtraction(payload, apiKey);

  // Phase 2: Scripture context if scripture is involved
  if (payload.canonical_input?.scripture_refs?.length) {
    await runScriptureContext(payload, apiKey);
    await runRevelationEngine(payload, apiKey);
  }

  // Phase 3: Delegate to victory-assist with enriched context
  payload.debug_log.push("Delegating to victory-assist pipeline...");

  const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
  const resp = await fetch(`${SUPABASE_URL}/functions/v1/victory-assist`, {
    method: "POST",
    headers: {
      Authorization: authHeader,
      "Content-Type": "application/json",
      apikey: Deno.env.get("SUPABASE_ANON_KEY") || "",
    },
    body: JSON.stringify({
      ...body,
      _orchestrator_payload: {
        meaning_extraction: payload.meaning_extraction,
        scripture_context: payload.scripture_context,
        revelation_profile: payload.revelation_profile,
        correctionBlock: buildCorrectionBlock(context.corrections),
        adaptiveBlock: context.adaptiveBlock,
      },
    }),
  });

  if (!resp.ok) {
    const errText = await resp.text();
    throw new Error(`victory-assist failed: ${resp.status} — ${errText.slice(0, 300)}`);
  }

  const result = await resp.json();
  payload.engines_executed.push("victory_assist_pipeline");

  // Evaluate
  await runOutputEvaluator(payload, result, apiKey, supabase);

  return result;
}

// ═══════════════════════════════════════════════════════════════
// FLOW 6: REFINEMENT ORCHESTRATION
// ═══════════════════════════════════════════════════════════════

async function flowRefinement(
  payload: EnginePayload,
  body: Record<string, any>,
  context: LoadedContext,
  supabase: any,
  apiKey: string,
  authHeader: string,
): Promise<any> {
  payload.debug_log.push("=== FLOW: REFINEMENT ===");

  // Refinement reuses the sermon pipeline with the refinement action
  // The generate-sermon function already handles enhance/rewrite/refine
  const correctionBlock = buildCorrectionBlock(context.corrections);

  // If there's a previous sermon, retrieve previous context
  if (body.sermonId) {
    try {
      const { data: prevSermon } = await supabase
        .from("sermons")
        .select("content, topic, scripture")
        .eq("id", body.sermonId)
        .maybeSingle();

      if (prevSermon) {
        payload.debug_log.push(`Retrieved previous sermon for refinement: ${body.sermonId}`);
        body.previousMessage = prevSermon.content;
        if (!body.topic && prevSermon.topic) body.topic = prevSermon.topic;
        if (!body.scripture && prevSermon.scripture) body.scripture = prevSermon.scripture;
      }
    } catch (e: any) {
      payload.debug_log.push(`Failed to retrieve previous sermon: ${e.message}`);
    }
  }

  // Delegate to generate-sermon with refinement action
  const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
  const resp = await fetch(`${SUPABASE_URL}/functions/v1/generate-sermon`, {
    method: "POST",
    headers: {
      Authorization: authHeader,
      "Content-Type": "application/json",
      apikey: Deno.env.get("SUPABASE_ANON_KEY") || "",
    },
    body: JSON.stringify({
      ...body,
      useVoice: true,
      _orchestrator_payload: {
        corrections: context.corrections,
        is_refinement: true,
      },
    }),
  });

  if (!resp.ok) {
    const errText = await resp.text();
    throw new Error(`generate-sermon (refinement) failed: ${resp.status} — ${errText.slice(0, 300)}`);
  }

  const result = await resp.json();
  payload.engines_executed.push("refinement_pipeline");

  return result;
}

// ═══════════════════════════════════════════════════════════════
// MAIN HANDLER
// ═══════════════════════════════════════════════════════════════

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  const startedAt = Date.now();

  try {
    const body = await req.json();
    const OPENAI_API_KEY = Deno.env.get("OPENAI_API_KEY");
    const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
    const SUPABASE_ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY");
    if (!OPENAI_API_KEY) throw new Error("OPENAI_API_KEY is not configured");

    const authHeader = req.headers.get("authorization") || "";

    // ─── SERVICE 1: Input Normalizer ───
    const canonical = normalizeInput(body);
    console.log(`[ORCHESTRATOR] Input normalized — type: ${canonical.input_type}, goal: ${canonical.user_goal}`);

    // ─── Flow Router ───
    const flow = body._force_flow || determineFlow(canonical, body);
    console.log(`[ORCHESTRATOR] Flow determined: ${flow}`);

    // ─── Initialize EnginePayload ───
    const payload = createPayload(flow);
    payload.canonical_input = canonical;
    payload.engines_executed.push("input_normalizer");

    // ─── Load Context ───
    let supabase: any = null;
    const inputSensitivity = detectHighSensitivity(canonical.raw_text);
    let context: LoadedContext = { voiceProfile: null, corrections: [], benchmarks: [], benchmarkBlock: "", kbEntries: [], preferences: [], spiritualProfile: null, victoryKB: [] };

    if (SUPABASE_URL && SUPABASE_ANON_KEY && authHeader) {
      supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
        global: { headers: { authorization: authHeader } },
      });
      context = await loadContext(supabase, flow, canonical.scripture_refs, inputSensitivity.isSensitive);
      payload.engines_executed.push("context_loader");
      payload.debug_log.push(`Context loaded — corrections: ${context.corrections.length}, benchmarks: ${context.benchmarks.length}, voice: ${context.voiceProfile ? "yes" : "no"}, adaptive: ${context.adaptiveProfile ? "yes (v" + context.adaptiveProfile.profile_version + ")" : "no"}`);
    }

    // ─── Execute Flow ───
    let result: any;

    switch (flow) {
      case "sermon":
        result = await flowSermon(payload, body, context, supabase, OPENAI_API_KEY, authHeader);
        break;
      case "study":
        result = await flowStudy(payload, body, context, supabase, OPENAI_API_KEY, authHeader);
        break;
      case "notes_to_message":
        result = await flowNotesToMessage(payload, body, context, supabase, OPENAI_API_KEY, authHeader);
        break;
      case "smart_insight":
        result = await flowSmartInsight(payload, body, context, supabase, OPENAI_API_KEY);
        break;
      case "victory":
        result = await flowVictory(payload, body, context, supabase, OPENAI_API_KEY, authHeader);
        break;
      case "refinement":
        result = await flowRefinement(payload, body, context, supabase, OPENAI_API_KEY, authHeader);
        break;
      default:
        throw new Error(`Unknown orchestration flow: ${flow}`);
    }

    // ─── Finalize Payload ───
    payload.completed_at = Date.now();
    const totalTime = payload.completed_at - payload.started_at;
    payload.debug_log.push(`=== ORCHESTRATION COMPLETE === Total: ${totalTime}ms, Engines: ${payload.engines_executed.length}, Errors: ${payload.errors.length}`);

    console.log(`[ORCHESTRATOR] Complete — flow: ${flow}, time: ${totalTime}ms, engines: ${payload.engines_executed.join(",")}`);

    // Return result with pipeline metadata
    const response = {
      ...result,
      _pipeline: {
        flow,
        version: SCHEMA_VERSION,
        engines_executed: payload.engines_executed,
        engines_skipped: payload.engines_skipped,
        errors: payload.errors.map(e => ({ engine: e.engine, message: e.message })),
        total_time_ms: totalTime,
        sensitivity_active: payload.doctrinal_review?.high_sensitivity_triggered || false,
        evaluation_score: payload.output_evaluation?.overall || null,
      },
    };

    return new Response(JSON.stringify(response), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

  } catch (e: any) {
    console.error("[ORCHESTRATOR] Fatal error:", e);
    return new Response(
      JSON.stringify({
        error: e.message || "Orchestration failed",
        ok: false,
        _pipeline: { total_time_ms: Date.now() - startedAt },
      }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});
