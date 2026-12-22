import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";
import { paidHeader, withCredits } from "../_shared/credits.ts";
import { sermonCredits } from "../_shared/writing-complexity.ts";

// ═══════════════════════════════════════════════════════════════
//  KINGDOM OS — CENTRAL AI ORCHESTRATOR
//  With Meta-Reasoning + Engine Governance Layer
//  With Recursive Reasoning + Self-Challenge Layer
//
//  Every major AI output flows through this orchestrator.
//  The Governance Layer decides HOW to think per request.
//  The system can revisit, challenge, and deepen its own
//  reasoning before final output.
// ═══════════════════════════════════════════════════════════════

const SCHEMA_VERSION = "1.2.0";

// ─── Model Routing (Anthropic Direct) ───
const ANTHROPIC_API_URL = "https://api.anthropic.com/v1/messages";
const ANTHROPIC_VERSION = "2023-06-01";
const MODEL_DEEP  = "claude-sonnet-5-5";
const MODEL_MID   = "claude-sonnet-5-5";
const MODEL_LIGHT = "claude-haiku-5-5";
const MODEL_FAST  = "claude-sonnet-5-5";
const ANTHROPIC_API_KEY = Deno.env.get("ANTHROPIC_API_KEY") ?? "";
const OPENAI_API_KEY = Deno.env.get("OPENAI_API_KEY") ?? "";

// ─── Time Budgets ───
const TOTAL_TIME_BUDGET_MS = 95_000;
const MAX_RECURSION_DEFAULT = 2;

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

// ═══════════════════════════════════════════════════════════════
// RECURSIVE REASONING TYPES
// ═══════════════════════════════════════════════════════════════

interface RecursionHistoryEntry {
  cycle: number;
  trigger_engine: string;
  target_engine: string;
  reason: string;
  outcome: string;
  timestamp: number;
}

interface SelfChallengeResult {
  outcome: "APPROVE" | "DEEPEN" | "RECHECK" | "RED_FLAG";
  reason: string;
  target_engine: string | null;
  details: string;
}

interface StressTestResult {
  test_type: "structural" | "revelation" | "doctrinal" | "thinking_pattern";
  passed: boolean;
  score: number;
  issues: string[];
  rerun_engine: string | null;
}

// ═══════════════════════════════════════════════════════════════
// ENGINE PAYLOAD — Master Pipeline State
// ═══════════════════════════════════════════════════════════════

interface GovernanceRiskScores {
  doctrinal_drift_risk: number;
  shallow_reading_risk: number;
  genericity_risk: number;
  opening_mismatch_risk: number;
  thinking_pattern_mismatch: number;
  session_drift_risk: number;
}

interface GovernanceDecision {
  request_classes: string[];
  reasoning_depth_mode: "fast" | "standard" | "deep" | "high_integrity";
  selected_engines: string[];
  skipped_engines: string[];
  benchmark_required: boolean;
  high_sensitivity_required: boolean;
  recursion_allowed: boolean;
  recursion_intensity: number;
  self_challenge_intensity: "light" | "standard" | "aggressive";
  clarification_needed: boolean;
  clarification_reason: string | null;
  session_priority: "session" | "profile" | "balanced";
  risk_scores: GovernanceRiskScores;
  execution_path: string[];
  model_override: string | null;
}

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
  // Governance
  governance: GovernanceDecision | null;
  // Pipeline metadata
  engines_executed: string[];
  engines_skipped: string[];
  errors: EngineError[];
  started_at: number;
  completed_at: number | null;
  debug_log: string[];
  // Recursive reasoning metadata
  recursion_count: number;
  recursion_history: RecursionHistoryEntry[];
  self_challenge_results: SelfChallengeResult[];
  stress_test_results: StressTestResult[];
  rerun_flags: string[];
  blocked_output_reasons: string[];
  max_recursion_threshold: number;
  // Live Session Awareness
  live_session_state: LiveSessionState | null;
  session_drift_flags: string[];
  session_correction_priority: any[];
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

// ─── Live Session State ───
interface LiveSessionState {
  session_id: string;
  session_type: string;
  active_burden: string | null;
  active_scripture_refs: string[];
  current_goal: string | null;
  established_governing_truth: string | null;
  established_main_tension: string | null;
  established_doctrinal_center: string | null;
  established_formation_goal: string | null;
  accepted_patterns: any[];
  rejected_patterns: any[];
  current_message_direction: any;
  current_study_direction: any;
  correction_history: any[];
  session_confidence: Record<string, number>;
  drift_flags: any[];
  turn_count: number;
}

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
    governance: null,
    engines_executed: [],
    engines_skipped: [],
    errors: [],
    started_at: Date.now(),
    completed_at: null,
    debug_log: [],
    recursion_count: 0,
    recursion_history: [],
    self_challenge_results: [],
    stress_test_results: [],
    rerun_flags: [],
    blocked_output_reasons: [],
    max_recursion_threshold: MAX_RECURSION_DEFAULT,
    live_session_state: null,
    session_drift_flags: [],
    session_correction_priority: [],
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

async function callAI(
  apiKey: string,
  system: string,
  user: string,
  model = MODEL_DEEP,
  maxRetries = 2,
  maxTokens?: number
): Promise<string> {
  const tokens = maxTokens ?? (model === MODEL_LIGHT ? 3000 : 8192);
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const response = await fetch(ANTHROPIC_API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": apiKey,
          "anthropic-version": ANTHROPIC_VERSION,
        },
        body: JSON.stringify({
          model,
          max_tokens: tokens,
          system,
          messages: [{ role: "user", content: user }],
        }),
      });
      if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        const errMsg = err?.error?.message ?? `HTTP ${response.status}`;
        const isRetryable = response.status === 529 || response.status === 429;
        if (isRetryable && attempt < maxRetries) {
          const delay = Math.pow(2, attempt) * 1000;
          await new Promise(r => setTimeout(r, delay));
          continue;
        }
        throw new Error(`Claude API error: ${errMsg}`);
      }
      const data = await response.json();
      const text = data.content
        ?.map((block: { type: string; text?: string }) =>
          block.type === "text" ? (block.text ?? "") : ""
        )
        .join("") ?? "";
      if (!text) throw new Error("Claude returned empty content");
      return text;
    } catch (err: any) {
      if (attempt === maxRetries) throw err;
      await new Promise(r => setTimeout(r, Math.pow(2, attempt) * 1000));
    }
  }
  throw new Error("Max retries exceeded");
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

═══ ONENESS DOCTRINE — NON-NEGOTIABLE ═══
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

  let user_goal = "sermon";
  if (body.studyMode) user_goal = "study";
  else if (body.struggle || body.battleCategory || action === "victory-assist") user_goal = "victory";
  else if (action === "smart-insight") user_goal = "insight";
  else if (action === "interpret" || action === "structure" || action === "build") user_goal = "sermon";
  else if (action === "rewrite" || action === "refine" || action === "enhance") user_goal = "refine";
  else if (body.outputType === "outline") user_goal = "outline";
  else if (body.outputType === "teaching_lesson") user_goal = "teaching";

  const rawParts = [body.topic, body.scripture, body.prompt, body.context, body.burden, body.input, body.query, body.struggle, body.voiceTranscript].filter(Boolean);
  const raw_text = rawParts.join(" ").trim();
  const cleaned_text = body.voiceTranscript ? cleanTranscript(raw_text) : raw_text.replace(/\s{2,}/g, " ").trim();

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
// FLOW ROUTER
// ═══════════════════════════════════════════════════════════════

function determineFlow(canonical: CanonicalInput, body: Record<string, any>): OrchestratorFlow {
  const action = (body.action || "").toLowerCase();
  const feature = (body.source_feature || "").toLowerCase();

  if (action === "study" || body.studyMode || feature === "study-engine") return "study";
  if (action === "victory-assist" || action === "victory-response" || action === "generate-prayer" || action === "scripture-search" || action === "detect-patterns" || body.struggle || body.battleCategory || feature === "victory") return "victory";
  if (action === "interpret" || action === "structure" || action === "build" || feature === "notes-to-message") return "notes_to_message";
  if (action === "smart-insight" || feature === "smart-insight") return "smart_insight";
  if (action === "rewrite" || action === "refine" || action === "enhance") return "refinement";
  if (action === "generate" || action === "quick-generate" || action === "burden-preview" || action === "regenerate" || action === "regenerate-section") return "sermon";

  if (canonical.input_type === "study_output") return "study";
  if (canonical.input_type === "victory_entry") return "victory";
  if (canonical.input_type === "notes") return "notes_to_message";
  if (canonical.input_type === "refinement_request") return "refinement";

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

  return benchmarks.slice(0, limit + 3);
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
// DATA LOADER
// ═══════════════════════════════════════════════════════════════

interface LoadedContext {
  voiceProfile: any | null;
  corrections: any[];
  benchmarks: any[];
  benchmarkBlock: string;
  contrastivePairs: any[];
  contrastiveBlock: string;
  cadenceBlock: string;
  kbEntries: any[];
  preferences: any[];
  spiritualProfile: any | null;
  victoryKB: any[];
  adaptiveProfile: any | null;
  adaptiveBlock: string;
  voiceLeaning: any | null;
  voiceLeaningBlock: string;
  liveSession: LiveSessionState | null;
  sessionBlock: string;
  voiceGapBlock: string;
  voiceGapProfile: any | null;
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

function computeVoiceLeaning(ap: any, vp: any, gap: any): any {
  if (!ap && !vp) return null;
  const conf = ap?.confidence_scores || {};
  const voiceConf = (vp?.overall_confidence || 0) / 100;
  const preachingMindConf = conf.preaching_mind || 0;
  const correctionConf = conf.correction || 0;
  const adaptiveConf = conf.overall || 0;
  const interactions = ap?.total_interactions || 0;
  const uploads = vp?.total_uploads_analyzed || 0;

  const evidenceScore = Math.min(1, (
    voiceConf * 0.35 +
    preachingMindConf * 0.25 +
    adaptiveConf * 0.15 +
    correctionConf * 0.15 +
    Math.min(1, interactions / 50) * 0.05 +
    Math.min(1, uploads / 5) * 0.05
  ));

  let leaningLevel: string;
  let leaningStrength: number;
  if (evidenceScore >= 0.75) { leaningLevel = "locked"; leaningStrength = 0.95; }
  else if (evidenceScore >= 0.55) { leaningLevel = "high"; leaningStrength = 0.80; }
  else if (evidenceScore >= 0.35) { leaningLevel = "moderate"; leaningStrength = 0.55; }
  else { leaningLevel = "low"; leaningStrength = 0.25; }

  const enforce = (base: number, dc: number) => Math.min(1, base * (0.5 + dc * 0.5));
  return {
    evidence_score: +evidenceScore.toFixed(3),
    leaning_level: leaningLevel,
    leaning_strength: leaningStrength,
    enforcement: {
      entry_pattern: enforce(leaningStrength, preachingMindConf),
      reasoning_style: enforce(leaningStrength, preachingMindConf),
      cadence: enforce(leaningStrength, voiceConf),
      confrontation_pressure: enforce(leaningStrength, voiceConf),
      spoken_feel: enforce(leaningStrength, voiceConf),
      concept_dwelling: enforce(leaningStrength, preachingMindConf),
      generic_fallback_suppression: leaningLevel === "locked" ? 0.95 : leaningLevel === "high" ? 0.75 : leaningLevel === "moderate" ? 0.45 : 0.15,
    },
    suppress_defaults: leaningLevel === "high" || leaningLevel === "locked",
  };
}

function buildVoiceLeaningBlock(leaning: any): string {
  if (!leaning) return "";
  const parts: string[] = ["\n═══ VOICE LEANING ENFORCEMENT ═══"];
  parts.push(`LEANING LEVEL: ${leaning.leaning_level.toUpperCase()} (evidence: ${(leaning.evidence_score * 100).toFixed(0)}%, strength: ${(leaning.leaning_strength * 100).toFixed(0)}%)`);

  if (leaning.leaning_level === "locked" || leaning.leaning_level === "high") {
    parts.push("");
    parts.push("⚠️ STRONG EVIDENCE EXISTS — DO NOT STAY GENERIC.");
    parts.push("The system has enough evidence to lean aggressively into this user's real voice.");
    parts.push("DO NOT default to broadly acceptable output. Follow the user's actual patterns.");
    parts.push("");
    parts.push("SUPPRESS THESE DEFAULTS:");
    parts.push("- Overly polished prose (use spoken cadence instead)");
    parts.push("- Soft devotional phrasing (use diagnostic/revealing language)");
    parts.push("- Broad preacher language (use user's specific vocabulary patterns)");
    parts.push("- Generic sermon transitions (use user's natural movement)");
    parts.push("- Excessive smoothing (preserve rhythm breaks and pressure)");
    parts.push("- Safe generalized encouragement (use user's confrontation level)");
    parts.push("");
    parts.push("INSTEAD, LEAN INTO:");
    const e = leaning.enforcement;
    if (e.entry_pattern > 0.6) parts.push(`- Entry pattern fidelity: ${(e.entry_pattern * 100).toFixed(0)}% — preserve how the user starts messages`);
    if (e.cadence > 0.6) parts.push(`- Cadence enforcement: ${(e.cadence * 100).toFixed(0)}% — match user's rhythm, pacing, impact`);
    if (e.confrontation_pressure > 0.6) parts.push(`- Pressure/confrontation: ${(e.confrontation_pressure * 100).toFixed(0)}% — match user's intensity curve`);
    if (e.spoken_feel > 0.6) parts.push(`- Spoken feel: ${(e.spoken_feel * 100).toFixed(0)}% — sound like the user, not a writer`);
    if (e.concept_dwelling > 0.6) parts.push(`- Concept dwelling: ${(e.concept_dwelling * 100).toFixed(0)}% — stay in ideas as long as the user would`);
    if (e.reasoning_style > 0.6) parts.push(`- Reasoning style: ${(e.reasoning_style * 100).toFixed(0)}% — build ideas the way the user thinks`);
  } else if (leaning.leaning_level === "moderate") {
    parts.push("");
    parts.push("MODERATE EVIDENCE — Lean toward user patterns where confident.");
    parts.push("Apply structure and reasoning adaptation. Begin cadence shaping.");
    parts.push("Preserve flexibility where evidence is still thin.");
  } else {
    parts.push("");
    parts.push("LOW EVIDENCE — Broader voice profile is still developing.");
    parts.push("For UNSTATED style decisions, stay flexible and do not force patterns.");
    parts.push("However: DIRECT SESSION INSTRUCTIONS ALWAYS OVERRIDE LOW CONFIDENCE.");
    parts.push("If the user explicitly says to remove a section, change the opening, preserve the verse, etc. — OBEY IMMEDIATELY.");
    parts.push("Low confidence only affects unstated stylistic decisions, NEVER direct commands.");
  }

  return parts.join("\n");
}

// ═══════════════════════════════════════════════════════════════
// CONTRASTIVE LEARNING LAYER — Paired Opposites for Quality Sharpening
// ═══════════════════════════════════════════════════════════════

async function loadContrastivePairs(
  supabase: any,
  scriptureRefs: string[],
  flow: OrchestratorFlow,
  limit = 8,
): Promise<any[]> {
  const engineMap: Record<string, string[]> = {
    sermon: ["revelation_engine", "draft_engine", "message_architecture_engine", "preaching_mind_engine", "voice_realization_engine", "doctrinal_integrity_filter"],
    study: ["study_engine", "revelation_engine", "doctrinal_integrity_filter"],
    notes_to_message: ["revelation_engine", "message_architecture_engine", "draft_engine", "meaning_extraction_engine"],
    smart_insight: ["revelation_engine", "doctrinal_integrity_filter", "study_engine"],
    victory: ["doctrinal_integrity_filter", "revelation_engine"],
    refinement: ["draft_engine", "voice_realization_engine", "doctrinal_integrity_filter"],
    unknown: [],
  };
  const relevantEngines = engineMap[flow] || [];
  let pairs: any[] = [];

  // Match by scripture
  if (scriptureRefs.length > 0) {
    const { data: scriptureMatched } = await supabase
      .from("contrastive_pairs")
      .select("*")
      .or(scriptureRefs.map(r => `scripture_refs.cs.{${r}}`).join(","))
      .order("confidence", { ascending: false })
      .limit(limit);
    if (scriptureMatched?.length) pairs.push(...scriptureMatched);
  }

  // Fill with engine-relevant pairs
  if (pairs.length < limit) {
    const { data: engineMatched } = await supabase
      .from("contrastive_pairs")
      .select("*")
      .overlaps("applies_to_engines", relevantEngines)
      .order("confidence", { ascending: false })
      .limit(limit - pairs.length);
    if (engineMatched?.length) {
      const existingIds = new Set(pairs.map((p: any) => p.id));
      pairs.push(...engineMatched.filter((p: any) => !existingIds.has(p.id)));
    }
  }

  return pairs.slice(0, limit);
}

function buildContrastiveBlock(pairs: any[]): string {
  if (!pairs?.length) return "";
  const parts: string[] = ["\n═══ CONTRASTIVE LEARNING — PAIRED OPPOSITES ═══"];
  parts.push("Use these to sharpen quality. Prefer the POSITIVE pattern. Avoid the NEGATIVE pattern.\n");

  for (const p of pairs) {
    parts.push(`### [${p.category}] ${p.title}`);
    if (p.scripture_refs?.length) parts.push(`Scripture: ${p.scripture_refs.join(", ")}`);
    parts.push(`✅ POSITIVE: ${p.positive_example}`);
    parts.push(`❌ NEGATIVE: ${p.negative_example}`);
    parts.push(`WHY POSITIVE WINS: ${p.why_positive_is_better}`);
    parts.push(`WHY NEGATIVE FAILS: ${p.why_negative_fails}`);
    if (p.key_difference_tags?.length) parts.push(`KEY TAGS: ${p.key_difference_tags.join(", ")}`);
    parts.push("");
  }

  return parts.join("\n");
}

async function loadContext(supabase: any, flow: OrchestratorFlow, scriptureRefs: string[] = [], isSensitive = false): Promise<LoadedContext> {
  const userId = (await supabase.auth.getUser()).data?.user?.id;
  if (!userId) return { voiceProfile: null, corrections: [], benchmarks: [], benchmarkBlock: "", contrastivePairs: [], contrastiveBlock: "", cadenceBlock: "", kbEntries: [], preferences: [], spiritualProfile: null, victoryKB: [], adaptiveProfile: null, adaptiveBlock: "", voiceLeaning: null, voiceLeaningBlock: "", liveSession: null, sessionBlock: "", voiceGapBlock: "", voiceGapProfile: null };

  const flowToSessionType: Record<string, string> = {
    sermon: "sermon_build", study: "study_session", notes_to_message: "notes_to_message",
    smart_insight: "smart_insight_refinement", victory: "victory_guidance", refinement: "doctrinal_refinement",
    unknown: "sermon_build",
  };
// ═══════════════════════════════════════════════════════════════
// CADENCE + DELIVERY MODELING — Block Builder
// ═══════════════════════════════════════════════════════════════

function buildCadenceBlock(voiceProfile: any): string {
  const cp = voiceProfile?.cadence_profile;
  if (!cp || (!cp.sentence_rhythm && !cp.pressure_curve && !cp.repetition_mechanics)) return "";

  const parts: string[] = ["\n═══ CADENCE + DELIVERY MODEL ═══"];
  parts.push("Apply these delivery mechanics to match how this user's voice MOVES — rhythm, pacing, pressure, repetition, emphasis.");

  const sr = cp.sentence_rhythm;
  if (sr?.dominant_rhythm) {
    parts.push(`SENTENCE RHYTHM: ${sr.dominant_rhythm} (${sr.avg_sentence_length || "varied"} avg length, variation: ${sr.variation_frequency || "moderate"})`);
    if (sr.impact_shortening) parts.push("  → Uses SHORT sentences for IMPACT");
    if (sr.flowing_layered) parts.push("  → Uses flowing multi-clause sentences for explanation");
    if (sr.micro_patterns?.length) parts.push(`  → Micro-patterns: ${sr.micro_patterns.filter((p: any) => p.status === "verified" || p.status === "emerging").map((p: any) => p.pattern).join(", ")}`);
  }

  const rm = cp.repetition_mechanics;
  if (rm?.repetition_frequency && rm.repetition_frequency !== "rare") {
    parts.push(`REPETITION: ${rm.repetition_frequency} frequency, type: ${rm.repetition_type || "mixed"}, purpose: ${rm.repetition_purpose || "emphasis"}`);
    if (rm.escalation_pattern && rm.escalation_pattern !== "none") parts.push(`  → Escalation: ${rm.escalation_pattern}`);
    parts.push(`  → Spacing: ${rm.spacing || "moderate"}`);
  }

  const cs = cp.clause_stacking;
  if (cs?.uses_multi_clause) {
    parts.push(`CLAUSE STACKING: ${cs.stacking_style || "layered"} style, depth: ${cs.typical_stack_depth || "moderate"}`);
    if (cs.long_to_short_shift) parts.push("  → Moves from layered thought to short striking statements");
  }

  const ep = cp.emphasis_placement;
  if (ep?.declarative_frequency) {
    parts.push(`EMPHASIS: ${ep.declarative_frequency} declarative frequency, position: ${ep.emphasis_position || "distributed"}, style: ${ep.emphasis_style || "mixed"}`);
  }

  const pc = cp.pressure_curve;
  if (pc?.section_pattern) {
    parts.push(`PRESSURE CURVE: ${pc.section_pattern}`);
    parts.push(`  → Paragraph build: ${pc.paragraph_build || "escalating"}`);
    parts.push(`  → Build method: ${pc.build_method || "mixed"}`);
    parts.push(`  → Release: ${pc.release_style || "gradual"}`);
  }

  const tc = cp.transition_cadence;
  if (tc?.transition_feel) {
    parts.push(`TRANSITION CADENCE: ${tc.transition_feel} feel, shift type: ${tc.dominant_shift_type || "mixed"}, pacing: ${tc.pacing_at_transitions || "varies"}`);
  }

  const dms = cp.delivery_mode_shifts;
  if (dms?.detected_modes?.length) {
    parts.push(`DELIVERY MODES: dominant=${dms.dominant_mode || "teaching"}, shifts: ${dms.shift_frequency || "moderate"}`);
    if (dms.observed_sequences?.length) {
      const seqs = dms.observed_sequences.slice(0, 3).map((s: any) => `${s.from}→${s.to}`).join(", ");
      parts.push(`  → Observed sequences: ${seqs}`);
    }
  }

  const pac = cp.pacing_control;
  if (pac?.dwell_tendency) {
    parts.push(`PACING: ${pac.dwell_tendency} dwell, payoff: ${pac.payoff_delay || "moderate"}`);
    if (pac.slowdown_triggers) parts.push(`  → Slows for: ${pac.slowdown_triggers}`);
    if (pac.speedup_triggers) parts.push(`  → Speeds for: ${pac.speedup_triggers}`);
  }

  parts.push("RULE: Reproduce MOVEMENT and FEEL, not mimicry. Do not let cadence override doctrine. Match the user's authentic delivery mechanics.");

  return parts.length > 3 ? parts.join("\n") : "";
}


  const promises: Promise<any>[] = [
    // Owner-scoped: voice_profiles carries an admin-wide SELECT policy, so without
    // this filter .maybeSingle() errors on multiple visible rows and silently
    // yields no voice profile. userId is guaranteed by the !userId guard above.
    supabase.from("voice_profiles").select("*").eq("user_id", userId).maybeSingle(),
    supabase.from("correction_memory").select("*").eq("active", true).order("applied_count", { ascending: false }).limit(20),
    loadRelevantBenchmarks(supabase, scriptureRefs, isSensitive, flow),
    supabase.from("adaptive_profiles").select("*").eq("user_id", userId).maybeSingle(),
    // [4] Load active live session
    supabase.from("live_sessions").select("*").eq("user_id", userId).eq("active", true).eq("session_type", flowToSessionType[flow] || "sermon_build").order("updated_at", { ascending: false }).limit(1),
    // [5] Load contrastive pairs
    loadContrastivePairs(supabase, scriptureRefs, flow),
  ];

  // [VOICE GAP ENGINE] Load voice gap profile in parallel
  const voiceGapPromise = supabase.from("voice_gap_profiles").select("*").eq("user_id", userId).maybeSingle();

  if (flow === "sermon" || flow === "notes_to_message" || flow === "refinement") {
    promises.push(
      supabase.from("knowledge_base_entries").select("id, title, content, scripture_refs, tags, tone").eq("user_id", userId).order("created_at", { ascending: false }).limit(5),
      supabase.from("voice_preferences").select("*").eq("is_preferred", true).limit(10),
    );
  } else if (flow === "victory") {
    promises.push(Promise.resolve({ data: [] }), Promise.resolve({ data: [] }));
    promises.push(
      supabase.from("victory_profiles").select("*").eq("user_id", userId).maybeSingle(),
      supabase.from("victory_knowledge_base").select("id, title, content, category, tags, created_at").eq("user_id", userId).order("created_at", { ascending: false }).limit(10),
    );
  } else {
    promises.push(
      supabase.from("knowledge_base_entries").select("id, title, content, scripture_refs, tags, tone").eq("user_id", userId).order("created_at", { ascending: false }).limit(3),
      Promise.resolve({ data: [] }),
    );
  }

  const results = await Promise.all(promises);
  const benchmarks = results[2] || [];
  const adaptiveProfile = results[3]?.data || null;
  const sessionRow = results[4]?.data?.[0] || null;
  const contrastivePairs = results[5] || [];

  // Build live session state from DB row
  let liveSession: LiveSessionState | null = null;
  if (sessionRow) {
    liveSession = {
      session_id: sessionRow.id,
      session_type: sessionRow.session_type,
      active_burden: sessionRow.active_burden,
      active_scripture_refs: sessionRow.active_scripture_refs || [],
      current_goal: sessionRow.current_goal,
      established_governing_truth: sessionRow.established_governing_truth,
      established_main_tension: sessionRow.established_main_tension,
      established_doctrinal_center: sessionRow.established_doctrinal_center,
      established_formation_goal: sessionRow.established_formation_goal,
      accepted_patterns: sessionRow.accepted_patterns || [],
      rejected_patterns: sessionRow.rejected_patterns || [],
      current_message_direction: sessionRow.current_message_direction || {},
      current_study_direction: sessionRow.current_study_direction || {},
      correction_history: sessionRow.correction_history || [],
      session_confidence: sessionRow.session_confidence || {},
      drift_flags: sessionRow.drift_flags || [],
      turn_count: sessionRow.turn_count || 0,
    };
  }

  // Resolve voice gap profile
  const voiceGapResult = await voiceGapPromise;
  const voiceGapProfile = voiceGapResult?.data || null;

  // Build voice gap development block
  let voiceGapBlock = "";
  if (voiceGapProfile) {
    const gapFields = [
      ["confrontation_gap", "confrontation"],
      ["concept_dwelling_gap", "concept_dwelling"],
      ["contrast_gap", "contrast"],
      ["cadence_gap", "cadence"],
      ["pressure_build_gap", "pressure_build"],
      ["revelation_gap", "revelation"],
      ["structure_gap", "structure"],
      ["application_gap", "application"],
      ["doctrinal_articulation_gap", "doctrinal_articulation"],
    ];
    const activeGaps = gapFields.filter(([f]) => voiceGapProfile[f] && voiceGapProfile[f] !== "absent");
    if (activeGaps.length > 0) {
      const mode = voiceGapProfile.development_mode || "light";
      const modeLabels: Record<string, string> = {
        preserve: "PRESERVE MODE: Match user closely. Minimal gap compensation.",
        light: "LIGHT STRENGTHENING: Fill mild gaps subtly while preserving identity.",
        moderate: "MODERATE STRENGTHENING: Deliberately improve weaker dimensions.",
        strong: "STRONG DEVELOPMENT: Strengthen missing layers aggressively but authentically.",
      };
      voiceGapBlock = `\n═══ VOICE GAP DEVELOPMENT LAYER ═══\n${modeLabels[mode] || modeLabels.light}\n\nDETECTED GAPS:\n`;
      for (const [f, label] of activeGaps) {
        const sev = voiceGapProfile[f];
        voiceGapBlock += `  • ${label.replace(/_/g, " ").toUpperCase()}: ${sev}\n`;
      }
      if (voiceGapProfile.development_priority_order?.length) {
        voiceGapBlock += `PRIORITY: ${voiceGapProfile.development_priority_order.join(" → ")}\n`;
      }
      voiceGapBlock += `RULE: Preserve identity. Develop strength. Fill missing layers. Do NOT erase the user's personality.\n`;
    }
  }

  // Compute voice leaning
  const voiceLeaning = computeVoiceLeaning(adaptiveProfile, results[0]?.data, voiceGapProfile);

  return {
    voiceProfile: results[0]?.data || null,
    corrections: results[1]?.data || [],
    benchmarks,
    benchmarkBlock: buildBenchmarkBlock(benchmarks),
    contrastivePairs,
    contrastiveBlock: buildContrastiveBlock(contrastivePairs),
    cadenceBlock: buildCadenceBlock(results[0]?.data),
    kbEntries: results[6]?.data || [],
    preferences: results[7]?.data || [],
    spiritualProfile: results[8]?.data || null,
    victoryKB: results[9]?.data || [],
    adaptiveProfile,
    adaptiveBlock: buildAdaptiveBlock(adaptiveProfile),
    voiceLeaning,
    voiceLeaningBlock: buildVoiceLeaningBlock(voiceLeaning),
    liveSession,
    sessionBlock: buildSessionBlock(liveSession),
    voiceGapBlock,
    voiceGapProfile,
  };
}

// ═══════════════════════════════════════════════════════════════
// SESSION AWARENESS — Block Builder + Drift Detection + Update
// ═══════════════════════════════════════════════════════════════

function buildSessionBlock(session: LiveSessionState | null): string {
  if (!session || session.turn_count === 0) return "";
  const parts: string[] = ["\n═══ LIVE SESSION AWARENESS ═══"];
  parts.push(`Session turn: ${session.turn_count + 1} | Type: ${session.session_type}`);
  if (session.active_burden) parts.push(`ACTIVE BURDEN (preserve this): ${session.active_burden}`);
  if (session.established_governing_truth) parts.push(`ESTABLISHED GOVERNING TRUTH (already accepted): ${session.established_governing_truth}`);
  if (session.established_main_tension) parts.push(`ESTABLISHED TENSION: ${session.established_main_tension}`);
  if (session.established_doctrinal_center) parts.push(`DOCTRINAL CENTER: ${session.established_doctrinal_center}`);
  if (session.established_formation_goal) parts.push(`FORMATION GOAL: ${session.established_formation_goal}`);
  if (session.active_scripture_refs?.length) parts.push(`ACTIVE SCRIPTURES: ${session.active_scripture_refs.join(", ")}`);
  if (session.current_goal) parts.push(`CURRENT GOAL: ${session.current_goal}`);
  if (session.accepted_patterns?.length) parts.push(`USER ACCEPTED (preserve): ${session.accepted_patterns.slice(-5).map((p: any) => typeof p === "string" ? p : p.pattern || p.description).join("; ")}`);
  if (session.rejected_patterns?.length) parts.push(`USER REJECTED (avoid): ${session.rejected_patterns.slice(-5).map((p: any) => typeof p === "string" ? p : p.pattern || p.description).join("; ")}`);
  if (session.correction_history?.length) {
    const recent = session.correction_history.slice(-3);
    parts.push(`SESSION CORRECTIONS (highest priority — override older patterns):`);
    for (const c of recent) parts.push(`  → ${typeof c === "string" ? c : c.correction || c.text || JSON.stringify(c)}`);
  }
  parts.push("RULE: Current-session corrections > older profile preferences. Preserve established truths. Do not drift from the active burden.");
  parts.push("CRITICAL: Direct session instructions (remove section, change opening, preserve verse) OVERRIDE low voice-confidence. Obey immediately regardless of profile confidence level.");
  return parts.join("\n");
}

function detectSessionDrift(payload: EnginePayload): string[] {
  const session = payload.live_session_state;
  if (!session || session.turn_count < 1) return [];
  const flags: string[] = [];
  const me = payload.meaning_extraction;
  if (me && session.established_governing_truth) {
    const currentTruth = (me.governing_concept || me.governing_truth || "").toLowerCase();
    const established = session.established_governing_truth.toLowerCase();
    if (currentTruth && established && !currentTruth.includes(established.slice(0, 20)) && !established.includes(currentTruth.slice(0, 20))) {
      flags.push(`governing_truth_drift: established="${established.slice(0, 50)}" vs current="${currentTruth.slice(0, 50)}"`);
    }
  }
  if (me && session.active_burden) {
    const currentBurden = (me.explicit_burden || "").toLowerCase();
    const activeBurden = session.active_burden.toLowerCase();
    if (currentBurden && activeBurden && !currentBurden.includes(activeBurden.slice(0, 20)) && !activeBurden.includes(currentBurden.slice(0, 20))) {
      flags.push(`burden_drift: active="${activeBurden.slice(0, 50)}" vs current="${currentBurden.slice(0, 50)}"`);
    }
  }
  return flags;
}

async function updateSessionAfterGeneration(supabase: any, payload: EnginePayload, body: Record<string, any>): Promise<void> {
  if (!supabase) return;
  try {
    const userId = (await supabase.auth.getUser()).data?.user?.id;
    if (!userId) return;

    const me = payload.meaning_extraction;
    const session = payload.live_session_state;
    const flowToType: Record<string, string> = {
      sermon: "sermon_build", study: "study_session", notes_to_message: "notes_to_message",
      smart_insight: "smart_insight_refinement", victory: "victory_guidance", refinement: "doctrinal_refinement",
      unknown: "sermon_build",
    };

    const newCorrections: any[] = [];
    if (body._session_correction) newCorrections.push({ text: body._session_correction, turn: (session?.turn_count || 0) + 1, timestamp: Date.now() });
    if (body._rejected_pattern) newCorrections.push({ type: "rejection", pattern: body._rejected_pattern, turn: (session?.turn_count || 0) + 1 });

    if (session?.session_id) {
      const updates: Record<string, any> = { turn_count: (session.turn_count || 0) + 1 };
      if (me?.explicit_burden && !session.active_burden) updates.active_burden = me.explicit_burden;
      if (me?.governing_concept && !session.established_governing_truth) updates.established_governing_truth = me.governing_concept;
      if (me?.main_tension && !session.established_main_tension) updates.established_main_tension = me.main_tension;
      if (me?.doctrinal_center && !session.established_doctrinal_center) updates.established_doctrinal_center = me.doctrinal_center;
      if (me?.formation_goal && !session.established_formation_goal) updates.established_formation_goal = me.formation_goal;
      if (payload.canonical_input?.scripture_refs?.length) {
        updates.active_scripture_refs = [...new Set([...session.active_scripture_refs, ...payload.canonical_input.scripture_refs])];
      }
      if (body.goal || body.action) updates.current_goal = body.goal || body.action;
      if (payload.session_drift_flags?.length) {
        updates.drift_flags = [...session.drift_flags, ...payload.session_drift_flags.map((f: string) => ({ flag: f, turn: session.turn_count + 1, timestamp: Date.now() }))];
      }
      if (newCorrections.length) updates.correction_history = [...session.correction_history, ...newCorrections];
      if (body._accepted_pattern) updates.accepted_patterns = [...session.accepted_patterns, { pattern: body._accepted_pattern, turn: session.turn_count + 1 }];
      if (body._rejected_pattern) updates.rejected_patterns = [...session.rejected_patterns, { pattern: body._rejected_pattern, turn: session.turn_count + 1 }];

      const conf = { ...session.session_confidence };
      if (updates.active_burden || session.active_burden) conf.burden = Math.min(1, (conf.burden || 0) + 0.15);
      if (updates.established_governing_truth || session.established_governing_truth) conf.governing_truth = Math.min(1, (conf.governing_truth || 0) + 0.15);
      if (updates.current_goal) conf.direction = Math.min(1, (conf.direction || 0) + 0.1);
      updates.session_confidence = conf;

      await supabase.from("live_sessions").update(updates).eq("id", session.session_id);
      console.log(`[SESSION] Updated session ${session.session_id} — turn ${updates.turn_count}`);
    } else {
      const newSession: Record<string, any> = {
        user_id: userId,
        session_type: flowToType[payload.flow] || "sermon_build",
        active_burden: me?.explicit_burden || null,
        active_scripture_refs: payload.canonical_input?.scripture_refs || [],
        current_goal: body.goal || body.action || null,
        established_governing_truth: me?.governing_concept || null,
        established_main_tension: me?.main_tension || null,
        established_doctrinal_center: me?.doctrinal_center || null,
        established_formation_goal: me?.formation_goal || null,
        correction_history: newCorrections,
        turn_count: 1,
        sermon_id: body.sermonId || null,
        study_entry_id: body.studyId || null,
      };
      const { data } = await supabase.from("live_sessions").insert(newSession).select("id").single();
      console.log(`[SESSION] Created new session ${data?.id}`);
    }
  } catch (e: any) {
    console.error("[SESSION] Update failed:", e.message);
  }
}

// ═══════════════════════════════════════════════════════════════
// META-REASONING + ENGINE GOVERNANCE LAYER
// ═══════════════════════════════════════════════════════════════

/**
 * The Governance Layer sits ABOVE the orchestrator flow execution.
 * It classifies each request, determines reasoning depth, selects
 * engines dynamically, assesses risk, and controls recursion/
 * self-challenge intensity — all BEFORE any engine runs.
 */
function runGovernance(
  payload: EnginePayload,
  context: LoadedContext,
  body: Record<string, any>,
): GovernanceDecision {
  const canonical = payload.canonical_input!;
  const flow = payload.flow;
  const session = context.liveSession;
  const corrections = context.corrections || [];
  const adaptive = context.adaptiveProfile;

  // ═══ REQUEST CLASSIFICATION ═══
  const classes: string[] = [];
  const inputText = canonical.raw_text || "";
  const action = canonical.action || body.action || "generate";

  // Doctrinal sensitivity
  const sensitivity = detectHighSensitivity(inputText);
  if (sensitivity.isSensitive) classes.push("doctrinally_sensitive");

  // Session continuation
  if (session && session.turn_count > 0) classes.push("session_continuation");

  // Correction-heavy (lots of active corrections or session corrections)
  if (corrections.length > 8 || (session?.correction_history?.length || 0) > 2) classes.push("correction_heavy");

  // Voice-sensitive
  if (body.useVoice || context.voiceProfile) classes.push("voice_sensitive");

  // Low confidence input
  if (inputText.length < 20 && !canonical.scripture_refs?.length) classes.push("low_confidence_input");

  // Simple vs deep
  const isRefinement = action === "rewrite" || action === "refine" || action === "enhance";
  const isSimple = isRefinement || flow === "victory" || (inputText.length < 40 && !sensitivity.isSensitive && !classes.includes("session_continuation"));
  const isDeep = flow === "sermon" || flow === "notes_to_message" || (flow === "study" && inputText.length > 80);

  if (isSimple && !classes.includes("doctrinally_sensitive")) {
    classes.push("simple_generation");
  } else if (isDeep || classes.includes("doctrinally_sensitive")) {
    classes.push("deep_reasoning");
  } else {
    classes.push("simple_generation");
  }

  // ═══ REASONING DEPTH MODE ═══
  let depthMode: "fast" | "standard" | "deep" | "high_integrity" = "standard";

  if (classes.includes("doctrinally_sensitive")) {
    depthMode = "high_integrity";
  } else if (classes.includes("deep_reasoning") && !isRefinement) {
    depthMode = "deep";
  } else if (classes.includes("simple_generation") && !classes.includes("correction_heavy")) {
    depthMode = "fast";
  }

  // Upgrade depth if repeated failures exist
  const recentEvalWeaknesses = (context.adaptiveProfile as any)?.correction_preference_profile?.avoided_patterns?.length || 0;
  if (recentEvalWeaknesses > 5 && depthMode === "standard") depthMode = "deep";

  // ═══ ENGINE SELECTION ═══
  const allEngines = [
    "input_normalizer", "meaning_extraction", "preaching_mind", "scripture_context",
    "revelation_engine", "message_architecture", "draft_engine", "doctrinal_filter",
    "high_sensitivity_mode", "voice_realization", "output_evaluator", "benchmark_compare",
  ];

  let selected: string[] = [];
  let skipped: string[] = [];

  if (depthMode === "fast") {
    selected = ["input_normalizer", "meaning_extraction", "draft_engine", "voice_realization", "output_evaluator"];
    skipped = allEngines.filter(e => !selected.includes(e));
  } else if (depthMode === "standard") {
    selected = ["input_normalizer", "meaning_extraction", "scripture_context", "revelation_engine", "draft_engine", "doctrinal_filter", "voice_realization", "output_evaluator"];
    skipped = allEngines.filter(e => !selected.includes(e));
  } else if (depthMode === "deep") {
    selected = ["input_normalizer", "meaning_extraction", "preaching_mind", "scripture_context", "revelation_engine", "message_architecture", "draft_engine", "doctrinal_filter", "voice_realization", "output_evaluator"];
    skipped = allEngines.filter(e => !selected.includes(e));
  } else {
    // high_integrity — everything
    selected = [...allEngines];
    skipped = [];
  }

  // Refinement: partial rerun only
  if (isRefinement) {
    const refinementAction = action;
    if (refinementAction === "rewrite") {
      selected = ["input_normalizer", "draft_engine", "doctrinal_filter", "voice_realization", "output_evaluator"];
    } else if (refinementAction === "refine") {
      selected = ["input_normalizer", "meaning_extraction", "draft_engine", "voice_realization", "output_evaluator"];
    } else {
      selected = ["input_normalizer", "draft_engine", "voice_realization", "output_evaluator"];
    }
    skipped = allEngines.filter(e => !selected.includes(e));
  }

  // Flow-specific overrides
  if (flow === "study") {
    if (!selected.includes("scripture_context")) selected.push("scripture_context");
    if (!selected.includes("revelation_engine")) selected.push("revelation_engine");
  }
  if (flow === "victory") {
    selected = selected.filter(e => !["preaching_mind", "message_architecture", "voice_realization"].includes(e));
    skipped = allEngines.filter(e => !selected.includes(e));
  }

  // ═══ BENCHMARK USAGE ═══
  const benchmarkRequired = sensitivity.isSensitive
    || classes.includes("correction_heavy")
    || depthMode === "high_integrity"
    || (context.benchmarks?.length || 0) > 0;

  // ═══ RECURSION GOVERNANCE ═══
  const recursionAllowed = depthMode !== "fast" && !isRefinement;
  let recursionIntensity = 0;
  if (depthMode === "high_integrity") recursionIntensity = 2;
  else if (depthMode === "deep") recursionIntensity = 1;
  else if (classes.includes("correction_heavy")) recursionIntensity = 1;

  // ═══ SELF-CHALLENGE INTENSITY ═══
  let challengeIntensity: "light" | "standard" | "aggressive" = "standard";
  if (depthMode === "high_integrity" || classes.includes("correction_heavy")) {
    challengeIntensity = "aggressive";
  } else if (depthMode === "fast") {
    challengeIntensity = "light";
  }

  // ═══ RISK SCORING ═══
  const risks: GovernanceRiskScores = {
    doctrinal_drift_risk: sensitivity.isSensitive ? 0.8 : (classes.includes("correction_heavy") ? 0.5 : 0.2),
    shallow_reading_risk: inputText.length < 30 ? 0.6 : (depthMode === "fast" ? 0.4 : 0.15),
    genericity_risk: (!canonical.scripture_refs?.length && inputText.length < 50) ? 0.7 : 0.2,
    opening_mismatch_risk: (adaptive?.preaching_mind_profile as any)?.entry_pattern ? 0.2 : 0.5,
    thinking_pattern_mismatch: adaptive ? 0.2 : 0.6,
    session_drift_risk: session && session.turn_count > 3 ? 0.4 : 0.1,
  };

  // Elevate depth if any risk is high
  const maxRisk = Math.max(...Object.values(risks));
  if (maxRisk > 0.7 && depthMode === "standard") {
    depthMode = "deep";
  }

  // ═══ CLARIFICATION RULES ═══
  let clarificationNeeded = false;
  let clarificationReason: string | null = null;
  if (classes.includes("low_confidence_input") && !session && canonical.scripture_refs.length === 0 && inputText.length < 10) {
    clarificationNeeded = true;
    clarificationReason = "Input too short to determine safe reasoning path";
  }

  // ═══ SESSION VS PROFILE PRIORITY ═══
  let sessionPriority: "session" | "profile" | "balanced" = "balanced";
  if (session && session.turn_count > 0) {
    sessionPriority = session.correction_history?.length > 0 ? "session" : "balanced";
  } else {
    sessionPriority = "profile";
  }

  // ═══ EXECUTION PATH ═══
  const executionPath = [
    "governance",
    ...selected.filter(e => e !== "input_normalizer"),
    ...(recursionAllowed ? ["self_challenge", "stress_tests"] : []),
    "finalize",
  ];

  // ═══ MODEL OVERRIDE ═══
  let modelOverride: string | null = null;
  if (depthMode === "fast") modelOverride = MODEL_MID;
  else if (depthMode === "high_integrity") modelOverride = MODEL_DEEP;

  const decision: GovernanceDecision = {
    request_classes: classes,
    reasoning_depth_mode: depthMode,
    selected_engines: selected,
    skipped_engines: skipped,
    benchmark_required: benchmarkRequired,
    high_sensitivity_required: sensitivity.isSensitive,
    recursion_allowed: recursionAllowed,
    recursion_intensity: recursionIntensity,
    self_challenge_intensity: challengeIntensity,
    clarification_needed: clarificationNeeded,
    clarification_reason: clarificationReason,
    session_priority: sessionPriority,
    risk_scores: risks,
    execution_path: executionPath,
    model_override: modelOverride,
  };

  return decision;
}

/**
 * Applies governance decisions to the payload, adjusting thresholds
 * and informing downstream engines.
 */
function applyGovernance(payload: EnginePayload, gov: GovernanceDecision): void {
  payload.governance = gov;
  payload.max_recursion_threshold = gov.recursion_allowed ? Math.max(gov.recursion_intensity, 1) : 0;
  payload.engines_executed.push("governance_layer");

  // Pre-set doctrinal review state if governance flagged sensitivity
  if (gov.high_sensitivity_required) {
    const inputText = payload.canonical_input?.raw_text || "";
    const sensitivity = detectHighSensitivity(inputText);
    payload.doctrinal_review = {
      high_sensitivity_triggered: true,
      sensitivity_category: sensitivity.category,
      issues_found: [],
      approved_for_voice_realization: true,
    };
  }

  payload.debug_log.push(
    `🧠 GOVERNANCE: depth=${gov.reasoning_depth_mode}, classes=[${gov.request_classes.join(",")}], ` +
    `engines=${gov.selected_engines.length}/${gov.selected_engines.length + gov.skipped_engines.length}, ` +
    `recursion=${gov.recursion_allowed ? gov.recursion_intensity : "off"}, ` +
    `challenge=${gov.self_challenge_intensity}, session=${gov.session_priority}, ` +
    `risks=[doctrinal:${gov.risk_scores.doctrinal_drift_risk.toFixed(1)},shallow:${gov.risk_scores.shallow_reading_risk.toFixed(1)},generic:${gov.risk_scores.genericity_risk.toFixed(1)}]`
  );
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
  if (!payload.meaning_extraction && !payload.scripture_context) {
    payload.engines_skipped.push("revelation_engine");
    payload.debug_log.push("Skipped revelation — no meaning or scripture context");
    return;
  }

  const contextParts: string[] = [];
  if (payload.meaning_extraction) {
    contextParts.push(`BURDEN: ${payload.meaning_extraction.explicit_burden || ""}`);
    contextParts.push(`GOVERNING CONCEPT: ${payload.meaning_extraction.governing_concept || ""}`);
    contextParts.push(`TENSION: ${payload.meaning_extraction.main_tension || ""}`);
  }
  if (payload.scripture_context) {
    contextParts.push(`PASSAGE: ${payload.scripture_context.primary_passage || ""}`);
    contextParts.push(`CONTEXT: ${payload.scripture_context.contextual_meaning_notes || ""}`);
  }

  const system = `You are the Revelation Engine. From the meaning and scripture context, extract the DEEPEST governing truth, what God is revealing, what shallow readings miss, and what this produces in the believer.

${DOCTRINAL_ENGINE}

Return ONLY valid JSON:
{
  "governing_truth": "The single deepest truth this passage/topic reveals",
  "deepest_tension": "The core unresolved tension",
  "what_god_is_revealing": "What God is showing about Himself and His work",
  "what_this_produces": "What this revelation produces in the believer",
  "what_shallow_readings_miss": "What surface-level readings fail to see",
  "broader_scriptural_witness": "Cross-references that confirm this revelation",
  "formation_emphasis": "What spiritual formation this drives",
  "challenged_assumptions": ["Assumptions this truth confronts"]
}`;

  try {
    const raw = await callAI(apiKey, system, contextParts.join("\n"), MODEL_DEEP);
    payload.revelation_profile = safeParseJSON(raw, "RevelationProfile");
    payload.engines_executed.push("revelation_engine");
    payload.debug_log.push(`Revelation engine complete — truth: ${payload.revelation_profile.governing_truth?.slice(0, 60)}`);
  } catch (e: any) {
    payload.errors.push({ engine: "revelation_engine", message: e.message, recoverable: true, timestamp: Date.now() });
    payload.debug_log.push(`Revelation engine FAILED: ${e.message}`);
  }
}

// ═══════════════════════════════════════════════════════════════
// DOCTRINAL REVIEW ENGINE (Service 12)
// ═══════════════════════════════════════════════════════════════

async function runDoctrinalReview(payload: EnginePayload, textToReview: string, apiKey: string): Promise<string> {
  if (!payload.doctrinal_review) {
    payload.doctrinal_review = { high_sensitivity_triggered: false, sensitivity_category: null, issues_found: [], approved_for_voice_realization: true };
  }

  const sensitivity = payload.doctrinal_review;
  const system = `You are the Doctrinal Integrity Filter. Review this text for theological accuracy.
${DOCTRINAL_ENGINE}
${sensitivity.high_sensitivity_triggered ? `\n⚠️ HIGH-SENSITIVITY MODE (${sensitivity.sensitivity_category}). Apply maximum theological scrutiny.` : ""}

Return ONLY valid JSON:
{
  "approved": true/false,
  "issues_found": ["list of issues"],
  "revised_text": "corrected text or original if approved"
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

  const system = `You are the Output Evaluator for MinistryOS. Score this output on 7 dimensions.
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
          recursion_count: payload.recursion_count,
        },
      }).then(() => {}).catch((e: any) => console.error("Eval store failed:", e));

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

// ═══════════════════════════════════════════════════════════════
// RECURSIVE REASONING + SELF-CHALLENGE LAYER
// ═══════════════════════════════════════════════════════════════

/**
 * Checks whether there is time budget remaining for recursion.
 */
function canRecurse(payload: EnginePayload): boolean {
  const elapsed = Date.now() - payload.started_at;
  const timeLeft = TOTAL_TIME_BUDGET_MS - elapsed;
  return (
    payload.recursion_count < payload.max_recursion_threshold &&
    timeLeft > 20_000 // need at least 20s for a meaningful rerun
  );
}

/**
 * Records a recursion event on the payload.
 */
function recordRecursion(
  payload: EnginePayload,
  triggerEngine: string,
  targetEngine: string,
  reason: string,
  outcome: string,
): void {
  payload.recursion_count++;
  payload.recursion_history.push({
    cycle: payload.recursion_count,
    trigger_engine: triggerEngine,
    target_engine: targetEngine,
    reason,
    outcome,
    timestamp: Date.now(),
  });
  payload.debug_log.push(
    `♻️ RECURSION #${payload.recursion_count}: ${triggerEngine} → ${targetEngine} | ${reason} (${outcome})`
  );
}

/**
 * SELF-CHALLENGE SYSTEM
 * Runs an internal reasoning challenge pass on the current pipeline state
 * before finalizing output. Returns structured challenge results.
 */
async function runSelfChallenge(
  payload: EnginePayload,
  outputText: string,
  apiKey: string,
  contrastiveBlock = "",
): Promise<SelfChallengeResult> {
  const elapsed = Date.now() - payload.started_at;
  if (elapsed > TOTAL_TIME_BUDGET_MS - 15_000) {
    const result: SelfChallengeResult = { outcome: "APPROVE", reason: "Time budget — skipping challenge", target_engine: null, details: "Insufficient time for self-challenge pass" };
    payload.self_challenge_results.push(result);
    return result;
  }

  const system = `You are the Self-Challenge Layer for MinistryOS. Your job is to challenge the system's own reasoning BEFORE final output.

You must ask these internal questions about the output AND check against known contrastive patterns:
1. Is this too shallow? Did it settle for a surface reading?
2. Is this the REAL governing truth, or just an obvious one?
3. What does the text actually CENTER, not just mention?
4. What assumption may have slipped in unnoticed?
5. What would a deeper reading expose?
6. Did the application come too early?
7. Did the system preserve the user's reasoning skeleton?
8. Does this sound like the user's MIND, or just the user's STYLE?
9. Is there a stronger scriptural witness that should be included?
10. Has any doctrinal drift occurred?
11. Does this output resemble any known NEGATIVE contrastive pattern below?
12. Did the opening drift toward a known weak form?
13. Did the reasoning flatten into a generic form?

═══ VOICE LOCK ENFORCEMENT CHECKS ═══
14. Is there a governing LAW or SYSTEM identified? Or just truth statements?
    → If no governing law: DEEPEN
15. Is the language DIAGNOSTIC or DEVOTIONAL?
    → Scan for: "reflect on", "consider", "let's take a moment", "we are called to", "God wants us to"
    → If found: RECHECK (target: draft_engine)
16. Does the output DWELL inside concepts, or hop quickly between points?
    → If concepts change every 2-3 sentences without being worked: DEEPEN
17. Is cadence AUTHENTIC (rhythm breaks, impact lines, varied length)?
    → If sentences are uniformly smooth: RECHECK (target: voice_realization)
18. Is there PRESSURE BUILD (tension → confrontation → response)?
    → If the message stays informational/neutral: DEEPEN
19. Could this output come from ANY generic Christian teaching source?
    → If yes: RED_FLAG (generic drift detected)
20. Does it sound like THIS preacher's actual MIND, or just good preaching?
    → If generic preacher: RECHECK (target: preaching_mind)

${contrastiveBlock}

PIPELINE STATE:
- Meaning: ${payload.meaning_extraction ? JSON.stringify(payload.meaning_extraction).slice(0, 500) : "none"}
- Revelation: ${payload.revelation_profile ? JSON.stringify(payload.revelation_profile).slice(0, 500) : "none"}
- Doctrinal issues: ${payload.doctrinal_review?.issues_found?.join("; ") || "none"}
- Recursion count: ${payload.recursion_count}

Return ONLY valid JSON:
{
  "outcome": "APPROVE" | "DEEPEN" | "RECHECK" | "RED_FLAG",
  "reason": "Why this outcome",
  "target_engine": "engine_name or null",
  "details": "Specific observations",
  "shallow_indicators": ["list of shallow signals found"],
  "contrastive_matches": ["negative patterns matched, if any"],
  "voice_lock_violations": ["specific voice lock failures found"],
  "depth_score": 0.0-1.0,
  "doctrinal_risk": 0.0-1.0,
  "generic_drift_score": 0.0-1.0
}`;

  try {
    const raw = await callAI(apiKey, system, `CHALLENGE THIS OUTPUT:\n\n${outputText.slice(0, 4000)}`, MODEL_MID, 2, 4000);
    const result = safeParseJSON<SelfChallengeResult & { depth_score?: number; doctrinal_risk?: number }>(raw, "SelfChallenge");
    
    // Normalize outcome
    if (!["APPROVE", "DEEPEN", "RECHECK", "RED_FLAG"].includes(result.outcome)) {
      result.outcome = "APPROVE";
    }
    
    const challengeResult: SelfChallengeResult = {
      outcome: result.outcome,
      reason: result.reason || "",
      target_engine: result.target_engine || null,
      details: result.details || "",
    };
    
    payload.self_challenge_results.push(challengeResult);
    payload.debug_log.push(`🔍 Self-challenge: ${challengeResult.outcome} — ${challengeResult.reason?.slice(0, 80)}`);
    
    return challengeResult;
  } catch (e: any) {
    const fallback: SelfChallengeResult = { outcome: "APPROVE", reason: `Challenge failed: ${e.message}`, target_engine: null, details: "" };
    payload.self_challenge_results.push(fallback);
    return fallback;
  }
}

/**
 * STRESS TESTS
 * Runs targeted stress tests on specific quality dimensions.
 * Returns pass/fail with engine-specific rerun recommendations.
 */
async function runStressTests(
  payload: EnginePayload,
  outputText: string,
  apiKey: string,
): Promise<StressTestResult[]> {
  const elapsed = Date.now() - payload.started_at;
  if (elapsed > TOTAL_TIME_BUDGET_MS - 12_000) {
    payload.debug_log.push("⏱️ Skipped stress tests — insufficient time budget");
    return [];
  }

  const system = `You are the Stress Test Layer for MinistryOS. Run 5 targeted quality tests on this output simultaneously.

PIPELINE CONTEXT:
- Flow: ${payload.flow}
- Governing truth: ${payload.revelation_profile?.governing_truth || payload.meaning_extraction?.governing_concept || "unknown"}
- Burden: ${payload.meaning_extraction?.explicit_burden || "unknown"}
- High-sensitivity: ${payload.doctrinal_review?.high_sensitivity_triggered || false}
- Recursion cycle: ${payload.recursion_count}

Run these 5 tests:

TEST 1 — STRUCTURAL STRESS TEST:
- Does the opening match the burden?
- Does the structure carry the governing truth?
- Do movements build consistently?
- Did application arrive too soon?
- Is the response earned or tacked on?

TEST 2 — REVELATION STRESS TEST:
- Is the deepest tension active in the draft?
- Is this merely explanatory?
- What does this reveal about God?
- What is this producing in the believer?
- Is the message centered on the revealed burden?

TEST 3 — DOCTRINAL STRESS TEST:
- Has imported language slipped in?
- Did commentary habits override the text?
- Is the verse explained with assumptions the text does not require?
- Is the platform's theological center preserved?
- For high-sensitivity verses: is this careful enough?

TEST 4 — THINKING-PATTERN STRESS TEST:
- Does this build the way the user builds?
- Are governing frameworks preserved?
- Did the system genericize the burden?
- Is the user's true entry pattern used?
- Was the concept deepened long enough?

TEST 5 — VOICE LOCK STRESS TEST:
- Is there a governing LAW or SYSTEM identified in the output?
- Is the language diagnostic ("this is what's happening") or devotional ("reflect on")?
- Does the output dwell inside concepts (5+ sentences per core idea) or hop quickly?
- Are there rhythm breaks, impact sentences, and varied sentence length?
- Is there pressure progression (establish → expose → tighten → confront → press)?
- Could this come from any generic Christian teaching source?
- Does it use law→result logic or "how to" framing?

Return ONLY valid JSON:
{
  "tests": [
    {"test_type": "structural", "passed": true/false, "score": 0.0-1.0, "issues": ["list"], "rerun_engine": "engine_name or null"},
    {"test_type": "revelation", "passed": true/false, "score": 0.0-1.0, "issues": ["list"], "rerun_engine": "engine_name or null"},
    {"test_type": "doctrinal", "passed": true/false, "score": 0.0-1.0, "issues": ["list"], "rerun_engine": "engine_name or null"},
    {"test_type": "thinking_pattern", "passed": true/false, "score": 0.0-1.0, "issues": ["list"], "rerun_engine": "engine_name or null"},
    {"test_type": "voice_lock", "passed": true/false, "score": 0.0-1.0, "issues": ["list"], "rerun_engine": "engine_name or null"}
  ]
}`;

  try {
    const raw = await callAI(apiKey, system, `STRESS TEST THIS OUTPUT:\n\n${outputText.slice(0, 4000)}`, MODEL_MID, 2, 4000);
    const parsed = safeParseJSON<{ tests: StressTestResult[] }>(raw, "StressTests");
    const results = parsed.tests || [];
    
    for (const test of results) {
      payload.stress_test_results.push(test);
      const status = test.passed ? "✅" : "❌";
      payload.debug_log.push(`${status} Stress[${test.test_type}]: score=${test.score?.toFixed(2)}, issues=${test.issues?.length || 0}${test.rerun_engine ? `, rerun→${test.rerun_engine}` : ""}`);
    }
    
    return results;
  } catch (e: any) {
    payload.debug_log.push(`Stress tests FAILED: ${e.message}`);
    return [];
  }
}

/**
 * RECURSIVE RERUN HANDLER
 * Based on self-challenge and stress test results, determines which
 * engines to rerun and executes controlled recursion.
 */
async function handleRecursiveReruns(
  payload: EnginePayload,
  challenge: SelfChallengeResult,
  stressResults: StressTestResult[],
  apiKey: string,
): Promise<boolean> {
  if (!canRecurse(payload)) {
    payload.debug_log.push("🛑 Recursion limit or time budget reached — proceeding with current output");
    return false;
  }

  let didRerun = false;

  // Handle self-challenge outcomes
  if (challenge.outcome === "RED_FLAG") {
    payload.blocked_output_reasons.push(challenge.reason);
    payload.debug_log.push(`🚨 RED FLAG: ${challenge.reason}`);
    // For RED_FLAG, always attempt doctrinal recheck
    if (challenge.target_engine === "scripture_context" || challenge.target_engine === "doctrinal_integrity_filter") {
      await runScriptureContext(payload, apiKey);
      recordRecursion(payload, "self_challenge", "scripture_context", challenge.reason, "RED_FLAG");
      didRerun = true;
    }
  }
  
  if (challenge.outcome === "DEEPEN" && challenge.target_engine === "revelation_engine") {
    await runRevelationEngine(payload, apiKey);
    recordRecursion(payload, "self_challenge", "revelation_engine", challenge.reason, "DEEPEN");
    didRerun = true;
  }
  
  if (challenge.outcome === "RECHECK") {
    const target = challenge.target_engine;
    if (target === "meaning_extraction") {
      await runMeaningExtraction(payload, apiKey);
      recordRecursion(payload, "self_challenge", "meaning_extraction", challenge.reason, "RECHECK");
      didRerun = true;
    } else if (target === "revelation_engine") {
      await runRevelationEngine(payload, apiKey);
      recordRecursion(payload, "self_challenge", "revelation_engine", challenge.reason, "RECHECK");
      didRerun = true;
    } else if (target === "scripture_context") {
      await runScriptureContext(payload, apiKey);
      recordRecursion(payload, "self_challenge", "scripture_context", challenge.reason, "RECHECK");
      didRerun = true;
    }
  }

  // Handle stress test failures (only if we haven't already exhausted recursion)
  if (canRecurse(payload)) {
    const failedTests = stressResults.filter(t => !t.passed && t.rerun_engine);
    
    // Priority order: doctrinal > revelation > voice_lock > structural > thinking_pattern
    const priority = ["doctrinal", "revelation", "voice_lock", "structural", "thinking_pattern"];
    for (const prio of priority) {
      if (!canRecurse(payload)) break;
      const failed = failedTests.find(t => t.test_type === prio);
      if (!failed || !failed.rerun_engine) continue;
      
      const engineMap: Record<string, () => Promise<void>> = {
        "scripture_context": () => runScriptureContext(payload, apiKey),
        "revelation_engine": () => runRevelationEngine(payload, apiKey),
        "meaning_extraction": () => runMeaningExtraction(payload, apiKey),
      };
      
      const rerunFn = engineMap[failed.rerun_engine];
      if (rerunFn) {
        await rerunFn();
        recordRecursion(payload, `stress_test_${failed.test_type}`, failed.rerun_engine, failed.issues?.join("; ") || "failed stress test", "RERUN");
        payload.rerun_flags.push(`${failed.test_type}→${failed.rerun_engine}`);
        didRerun = true;
      }
    }
  }

  return didRerun;
}

/**
 * EVALUATOR-TRIGGERED RECURSION
 * After output evaluation, checks if scores justify recursive reruns.
 */
async function handleEvaluatorRecursion(
  payload: EnginePayload,
  apiKey: string,
): Promise<boolean> {
  if (!payload.output_evaluation || !canRecurse(payload)) return false;
  
  const eval_ = payload.output_evaluation;
  let didRerun = false;
  
  // Low revelation depth → rerun Revelation Engine
  if (eval_.revelation_depth < 70 && canRecurse(payload)) {
    await runRevelationEngine(payload, apiKey);
    recordRecursion(payload, "output_evaluator", "revelation_engine", `Low revelation_depth: ${eval_.revelation_depth}`, "DEEPEN");
    didRerun = true;
  }
  
  // Low doctrinal integrity → rerun Scripture/Context
  if (eval_.doctrinal_integrity < 80 && canRecurse(payload)) {
    await runScriptureContext(payload, apiKey);
    recordRecursion(payload, "output_evaluator", "scripture_context", `Low doctrinal_integrity: ${eval_.doctrinal_integrity}`, "RECHECK");
    didRerun = true;
  }
  
  // Low thinking pattern accuracy → log for correction memory (no rerun available in orchestrator for preaching mind)
  if (eval_.thinking_pattern_accuracy < 70) {
    payload.debug_log.push(`⚠️ Low thinking_pattern_accuracy (${eval_.thinking_pattern_accuracy}) — flagged for correction memory`);
    payload.rerun_flags.push(`thinking_pattern_weak:${eval_.thinking_pattern_accuracy}`);
  }
  
  return didRerun;
}

// ═══════════════════════════════════════════════════════════════
// FLOW 1: SERMON / MESSAGE ORCHESTRATION (with recursion)
// ═══════════════════════════════════════════════════════════════

async function flowSermon(
  payload: EnginePayload,
  body: Record<string, any>,
  context: LoadedContext,
  supabase: any,
  apiKey: string,
  authHeader: string,
): Promise<any> {
  payload.debug_log.push("=== FLOW: SERMON / MESSAGE (recursive-enabled) ===");

  const isExplicitRegenerate = body.action === "regenerate" || body.action === "regenerate-section";
  const existingSermon = body.sermon || null;

  // ═══ SILENT REBUILD DETECTION ═══
  // If an existing sermon is passed AND we're in a sermon flow, this is ALWAYS a rebuild
  // unless the user explicitly asked for a brand-new sermon (different scripture, new topic, etc.)
  const hasExistingSermon = !!existingSermon && (existingSermon.scriptureText || existingSermon.title);
  const userExplicitlyWantsNew = body._force_new_sermon === true || body._force_new_scripture === true || body._force_new_title === true;

  // Silent rebuild detection: if corrections are present + existing sermon exists, it's a rebuild
  const hasLiveCoachCorrections = (body.corrections?.length > 0) || (body.source_feature === "voice-coach");
  const isRegenerate = isExplicitRegenerate || (hasExistingSermon && hasLiveCoachCorrections && !userExplicitlyWantsNew);

  if (isRegenerate && !isExplicitRegenerate) {
    payload.debug_log.push("🔒 SILENT REBUILD DETECTED — existing sermon + corrections present, treating as rebuild");
  }

  // ─── SERMON IDENTITY PRESERVATION (Silent Enforcement) ───
  // When rebuilding, the existing sermon's identity MUST be preserved.
  // This happens automatically — no user action required.
  if (isRegenerate && hasExistingSermon && !userExplicitlyWantsNew) {
    payload.debug_log.push("🔒 REBUILD MODE — silently preserving current sermon identity");

    // Extract sermon identity fields that MUST be preserved
    const sermonIdentity = {
      title: existingSermon.title || body.title || "",
      scripture: existingSermon.scriptureText || body.scripture || "",
      burden: existingSermon._voiceMatch?.burden || body.burden || "",
      direction: existingSermon._voiceMatch?.direction || body.direction || "",
      doctrinal_center: existingSermon._voiceMatch?.doctrinal_center || "",
    };

    // ═══ SILENT IDENTITY LOCK ═══
    // Force the body to use the existing sermon's scripture and topic
    // Do NOT allow the downstream pipeline to generate new ones
    if (sermonIdentity.scripture) body.scripture = sermonIdentity.scripture;
    if (sermonIdentity.title) body.title = sermonIdentity.title;
    if (sermonIdentity.burden) body.burden = sermonIdentity.burden;

    // Convert existing sermon into previousMessage so generate-sermon
    // treats it as a rebuild base, not a blank canvas
    const sermonSummary = [
      `EXISTING SERMON TO REBUILD (preserve identity — do NOT create a new message):`,
      `Title: ${sermonIdentity.title}`,
      `Scripture: ${sermonIdentity.scripture}`,
      sermonIdentity.burden ? `Burden: ${sermonIdentity.burden}` : "",
      sermonIdentity.direction ? `Direction: ${sermonIdentity.direction}` : "",
      sermonIdentity.doctrinal_center ? `Doctrinal Center: ${sermonIdentity.doctrinal_center}` : "",
      ``,
      existingSermon.anchorStatement ? `Anchor: ${existingSermon.anchorStatement}` : "",
      existingSermon.openingConnection ? `Opening: ${existingSermon.openingConnection.slice(0, 200)}...` : "",
      existingSermon.context ? `Context: ${existingSermon.context.slice(0, 200)}...` : "",
      existingSermon.tension ? `Tension: ${existingSermon.tension.slice(0, 200)}...` : "",
      existingSermon.revelation1 ? `Revelation 1: ${existingSermon.revelation1.heading} — ${(existingSermon.revelation1.content || "").slice(0, 150)}...` : "",
      existingSermon.revelation2 ? `Revelation 2: ${existingSermon.revelation2.heading} — ${(existingSermon.revelation2.content || "").slice(0, 150)}...` : "",
      existingSermon.revelation3 ? `Revelation 3: ${existingSermon.revelation3.heading} — ${(existingSermon.revelation3.content || "").slice(0, 150)}...` : "",
      existingSermon.application ? `Application: ${existingSermon.application.slice(0, 200)}...` : "",
      existingSermon.propheticBuild ? `Prophetic Build: ${existingSermon.propheticBuild.slice(0, 200)}...` : "",
      existingSermon.altarCall ? `Altar Call: ${existingSermon.altarCall.slice(0, 200)}...` : "",
    ].filter(Boolean).join("\n");

    body.previousMessage = sermonSummary;
    payload.debug_log.push(`Sermon identity silently locked — title: "${sermonIdentity.title}", scripture: "${sermonIdentity.scripture}"`);
  }

  // ─── BUILD DRAFT CONTROL BLOCK (Silent Section Suppression) ───
  // Structural instructions from live coach corrections — applied silently
  let draftControlBlock = "";
  const allCorrections: string[] = [
    ...(body.corrections || []),
    // Also pull from live session rejected patterns
    ...(context.liveSession?.rejected_patterns || []).map((p: any) => typeof p === "string" ? p : p.pattern || p.description || ""),
    // And session correction history
    ...(context.liveSession?.correction_history || []).map((c: any) => typeof c === "string" ? c : c.text || c.correction || ""),
  ].filter(Boolean);

  if (isRegenerate && allCorrections.length > 0) {
    const structuralSignals: string[] = [];
    const processedSignals = new Set<string>();

    for (const c of allCorrections) {
      const cl = (c as string).toLowerCase();
      const addSignal = (signal: string) => {
        if (!processedSignals.has(signal)) {
          processedSignals.add(signal);
          structuralSignals.push(signal);
        }
      };

      if (cl.includes("anchor statement") || cl.includes("no anchor")) addSignal("REMOVE anchor statement section — do not generate one");
      if (cl.includes("opening connection") || cl.includes("remove opening") || cl.includes("don't want that opening") || cl.includes("don't want that type of opening")) addSignal("REMOVE opening connection section — do not generate a soft intro");
      if (cl.includes("straight into context") || cl.includes("go right into") || cl.includes("directly into")) addSignal("START directly in context/story world — no warm-up, no intro");
      if (cl.includes("too polished") || cl.includes("too smooth") || cl.includes("too clean")) addSignal("REDUCE polish — increase spoken feel and raw cadence");
      if (cl.includes("too fast") || cl.includes("moved too quickly") || cl.includes("rushing")) addSignal("SLOW DOWN pacing — dwell longer in each concept");
      if (cl.includes("delay application") || cl.includes("application too") || cl.includes("too early")) addSignal("DELAY application — stay in teaching/revelation longer");
      if (cl.includes("teaching mode") || cl.includes("stay in teaching")) addSignal("EXTEND teaching mode — build diagnostic depth before application");
      if (cl.includes("too soft") || cl.includes("not strong enough") || cl.includes("more confrontation")) addSignal("INCREASE confrontation intensity — do not soften");
      if (cl.includes("too generic") || cl.includes("too general") || cl.includes("not specific")) addSignal("INCREASE specificity — avoid broad generalizations");
      if (cl.includes("too long") || cl.includes("too wordy") || cl.includes("shorter")) addSignal("REDUCE length — be more concise");
      if (cl.includes("too short") || cl.includes("expand") || cl.includes("more depth")) addSignal("INCREASE depth — expand the content");
    }

    // Always add identity preservation signals for rebuilds
    structuralSignals.push("PRESERVE the current scripture — do not change it");
    structuralSignals.push("REBUILD the current sermon — do NOT generate a new message");
    structuralSignals.push("Do NOT introduce a new title direction unless explicitly asked");

    if (structuralSignals.length > 0) {
      draftControlBlock = `\n\n## 🔒 STRUCTURAL ENFORCEMENT (HIGHEST PRIORITY — applied silently)\nThese instructions override ALL defaults and templates.\nDo NOT reintroduce rejected sections.\nDo NOT change the sermon identity.\n${structuralSignals.map((s, i) => `${i + 1}. ${s}`).join("\n")}`;
      payload.debug_log.push(`Silent structural enforcement: ${structuralSignals.length} signals applied`);
    }
  }

  // ─── Target section handling ───
  const targetSection = body.target_section || null;
  let sectionControlBlock = "";
  if (isRegenerate && targetSection) {
    sectionControlBlock = `\n\n## SECTION-SPECIFIC REBUILD\nOnly rebuild the "${targetSection}" section. Preserve ALL other sections exactly as they are.\nDo not change the title, scripture, or message identity.`;
    payload.debug_log.push(`Section-specific rebuild: ${targetSection}`);
  }

  // Phase 1: Meaning Extraction
  await runMeaningExtraction(payload, apiKey);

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

  // Phase 3: Delegate to generate-sermon
  payload.debug_log.push(`Delegating to generate-sermon pipeline... (mode: ${isRegenerate ? "REBUILD" : "GENERATE"})`);

  const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;

  // Build the correction block with live coach corrections + draft control + section control
  const fullCorrectionBlock = buildCorrectionBlock(context.corrections)
    + (body.corrections?.length ? `\n\n## LIVE VOICE COACH CORRECTIONS (apply these NOW — highest priority)\n${body.corrections.map((c: string, i: number) => `${i + 1}. ${c}`).join("\n")}` : "")
    + draftControlBlock
    + sectionControlBlock
    + (isRegenerate ? `\n\n## 🔒 REBUILD ENFORCEMENT (MANDATORY)\nThis is a REBUILD of an existing sermon, NOT a new generation.\n\nMANDATORY RULES:\n1. PRESERVE the current title unless the user explicitly requested a different one\n2. PRESERVE the current scripture — do NOT substitute a different verse\n3. PRESERVE the current burden and theological direction\n4. APPLY corrections and structural changes to the EXISTING draft\n5. Do NOT generate a completely new message with new verse, new title, or new direction\n6. Do NOT silently reintroduce sections the user has rejected\n7. If a section was rejected (anchor statement, opening connection, etc.), it must stay REMOVED\n8. The output must feel like a refined version of the SAME sermon, not a replacement` : "");

  const resp = await fetch(`${SUPABASE_URL}/functions/v1/generate-sermon`, {
    method: "POST",
    headers: {
      ...paidHeader(),
      Authorization: authHeader,
      "Content-Type": "application/json",
      apikey: Deno.env.get("SUPABASE_ANON_KEY") || "",
    },
    body: JSON.stringify({
      ...body,
      // Map regenerate actions to generate for the downstream pipeline
      action: (body.action === "regenerate" || body.action === "regenerate-section") ? "generate" : (body.action || "generate"),
      useVoice: true,
      _orchestrator_payload: {
        meaning_extraction: payload.meaning_extraction,
        sensitivity: payload.doctrinal_review,
        benchmarkBlock: context.benchmarkBlock,
        contrastiveBlock: context.contrastiveBlock,
        correctionBlock: fullCorrectionBlock,
        live_coach_corrections: body.corrections || [],
        target_section: targetSection,
        is_rebuild: isRegenerate,
        sermon_identity: isRegenerate && existingSermon ? {
          title: existingSermon.title || body.title || "",
          scripture: existingSermon.scriptureText || body.scripture || "",
          burden: existingSermon._voiceMatch?.burden || "",
          direction: existingSermon._voiceMatch?.direction || "",
        } : null,
        adaptiveBlock: context.adaptiveBlock,
        voiceLeaningBlock: context.voiceLeaningBlock,
        cadenceBlock: context.cadenceBlock,
        sessionBlock: context.sessionBlock,
        voiceGapBlock: context.voiceGapBlock,
        benchmarks_used: context.benchmarks.map((b: any) => b.id),
        corrections_count: context.corrections.length,
        contrastive_pairs_count: context.contrastivePairs.length,
        recursion_count: payload.recursion_count,
        session_active: !!context.liveSession,
        session_turn: context.liveSession?.turn_count || 0,
        governance: payload.governance,
      },
    }),
  });

  if (!resp.ok) {
    const errText = await resp.text();
    throw new Error(`generate-sermon failed: ${resp.status} — ${errText.slice(0, 300)}`);
  }

  let result = await resp.json();

  // Merge sub-pipeline state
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

  // ═══ RECURSIVE REASONING PHASE ═══
  // Extract text for challenge/stress testing
  const outputText = result.sermon?.manuscript || result.sermon?.sections?.map((s: any) => s.content).join("\n") || JSON.stringify(result).slice(0, 5000);

  if (outputText.length > 50 && payload.governance?.self_challenge_intensity !== "light") {
    // Phase 4: Self-Challenge (skip for "light" governance)
    const challenge = await runSelfChallenge(payload, outputText, apiKey, context.contrastiveBlock);

    // Phase 5: Stress Tests (only for "standard" or "aggressive")
    let stressResults: StressTestResult[] = [];
    if (payload.governance?.self_challenge_intensity === "aggressive" || payload.governance?.reasoning_depth_mode === "deep" || payload.governance?.reasoning_depth_mode === "high_integrity") {
      stressResults = await runStressTests(payload, outputText, apiKey);
    }

    // Phase 6: Handle recursive reruns if governance allows
    if (payload.governance?.recursion_allowed) {
      const didRerun = await handleRecursiveReruns(payload, challenge, stressResults, apiKey);
      if (didRerun) {
        payload.debug_log.push("♻️ Recursive reruns completed — enriched context available for refinement");
      }
    }

    // Phase 7: Evaluator-triggered recursion check
    if (payload.output_evaluation && payload.governance?.recursion_allowed) {
      await handleEvaluatorRecursion(payload, apiKey);
    }
  } else if (outputText.length > 50) {
    payload.debug_log.push("⚡ Governance: light challenge — skipping self-challenge and stress tests for fast processing");
  }

  return result;
}

// ═══════════════════════════════════════════════════════════════
// FLOW 2: STUDY ORCHESTRATION (with recursion)
// ═══════════════════════════════════════════════════════════════

async function flowStudy(
  payload: EnginePayload,
  body: Record<string, any>,
  context: LoadedContext,
  supabase: any,
  apiKey: string,
  authHeader: string,
): Promise<any> {
  payload.debug_log.push("=== FLOW: STUDY (recursive-enabled) ===");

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

  // Phase 4: Delegate to study-engine
  payload.debug_log.push("Delegating to study-engine pipeline...");

  const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
  const resp = await fetch(`${SUPABASE_URL}/functions/v1/study-engine`, {
    method: "POST",
    headers: {
      ...paidHeader(),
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
        contrastiveBlock: context.contrastiveBlock,
        sessionBlock: context.sessionBlock,
        governance: payload.governance,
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

  // ═══ RECURSIVE REASONING: Study-specific ═══
  const studyText = JSON.stringify(result.results || result).slice(0, 4000);
  if (studyText.length > 100 && canRecurse(payload)) {
    const challenge = await runSelfChallenge(payload, studyText, apiKey, context.contrastiveBlock);
    if (challenge.outcome === "DEEPEN" || challenge.outcome === "RECHECK") {
      // For study, deepen revelation
      if (challenge.target_engine === "revelation_engine" || challenge.outcome === "DEEPEN") {
        await runRevelationEngine(payload, apiKey);
        recordRecursion(payload, "self_challenge", "revelation_engine", challenge.reason, challenge.outcome);
      }
    }
  }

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

  if (body.action === "interpret") {
    await runMeaningExtraction(payload, apiKey);
  }

  payload.debug_log.push(`Delegating to notes-to-message (action: ${body.action})...`);

  const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
  const resp = await fetch(`${SUPABASE_URL}/functions/v1/notes-to-message`, {
    method: "POST",
    headers: {
      Authorization: authHeader,
      ...paidHeader(),
      "Content-Type": "application/json",
      apikey: Deno.env.get("SUPABASE_ANON_KEY") || "",
    },
    body: JSON.stringify({
      ...body,
      _orchestrator_payload: {
        meaning_extraction: payload.meaning_extraction,
        correctionBlock: buildCorrectionBlock(context.corrections),
        contrastiveBlock: context.contrastiveBlock,
        adaptiveBlock: context.adaptiveBlock,
        voiceLeaningBlock: context.voiceLeaningBlock,
        cadenceBlock: context.cadenceBlock,
        sessionBlock: context.sessionBlock,
        governance: payload.governance,
      },
    }),
  });

  if (!resp.ok) {
    const errText = await resp.text();
    throw new Error(`notes-to-message failed: ${resp.status} — ${errText.slice(0, 300)}`);
  }

  const result = await resp.json();
  payload.engines_executed.push("notes_to_message_pipeline");

  if (body.action === "build" && result.results) {
    await runOutputEvaluator(payload, result.results, apiKey, supabase);
  }

  return result;
}

// ═══════════════════════════════════════════════════════════════
// FLOW 4: SMART INSIGHT ORCHESTRATION (with recursion)
// ═══════════════════════════════════════════════════════════════

async function flowSmartInsight(
  payload: EnginePayload,
  body: Record<string, any>,
  context: LoadedContext,
  supabase: any,
  apiKey: string,
): Promise<any> {
  payload.debug_log.push("=== FLOW: SMART INSIGHT (recursive-enabled) ===");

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
  const sessionBlock = context.sessionBlock;

  const system = `You are the Smart Insight Engine for MinistryOS. Generate deep, structured, revelatory insight for the given passage or topic.

${DOCTRINAL_ENGINE}
${correctionBlock}
${benchmarkBlock}
${context.contrastiveBlock}
${adaptiveBlock}
${sessionBlock}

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

    // Doctrinal review
    const reviewText = JSON.stringify(result).slice(0, 5000);
    await runDoctrinalReview(payload, reviewText, apiKey);

    // Evaluate
    await runOutputEvaluator(payload, result, apiKey, supabase);

    // ═══ RECURSIVE REASONING: Smart Insight ═══
    if (canRecurse(payload)) {
      const challenge = await runSelfChallenge(payload, reviewText, apiKey, context.contrastiveBlock);
      if (challenge.outcome !== "APPROVE") {
        const stressResults = await runStressTests(payload, reviewText, apiKey);
        await handleRecursiveReruns(payload, challenge, stressResults, apiKey);
      }
    }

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

  await runMeaningExtraction(payload, apiKey);

  if (payload.canonical_input?.scripture_refs?.length) {
    await runScriptureContext(payload, apiKey);
    await runRevelationEngine(payload, apiKey);
  }

  payload.debug_log.push("Delegating to victory-assist pipeline...");

  const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
  const resp = await fetch(`${SUPABASE_URL}/functions/v1/victory-assist`, {
    method: "POST",
    headers: {
      Authorization: authHeader,
      ...paidHeader(),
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
        contrastiveBlock: context.contrastiveBlock,
        adaptiveBlock: context.adaptiveBlock,
        voiceLeaningBlock: context.voiceLeaningBlock,
        cadenceBlock: context.cadenceBlock,
        sessionBlock: context.sessionBlock,
        governance: payload.governance,
      },
    }),
  });

  if (!resp.ok) {
    const errText = await resp.text();
    throw new Error(`victory-assist failed: ${resp.status} — ${errText.slice(0, 300)}`);
  }

  const result = await resp.json();
  payload.engines_executed.push("victory_assist_pipeline");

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

  const correctionBlock = buildCorrectionBlock(context.corrections);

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

  const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
  const resp = await fetch(`${SUPABASE_URL}/functions/v1/generate-sermon`, {
    method: "POST",
    headers: {
      ...paidHeader(),
      Authorization: authHeader,
      "Content-Type": "application/json",
      apikey: Deno.env.get("SUPABASE_ANON_KEY") || "",
    },
    body: JSON.stringify({
      ...body,
      useVoice: true,
      _orchestrator_payload: {
        corrections: context.corrections,
        contrastiveBlock: context.contrastiveBlock,
        is_refinement: true,
        sessionBlock: context.sessionBlock,
        governance: payload.governance,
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

serve(withCredits(corsHeaders, (b) => {
  const a = String(b?.action ?? "");
  const f = String(b?.source_feature ?? b?.feature ?? "");
  if (a === "build") return "notes_build";
  if (a === "interpret" || a === "structure") return "notes_step";
  if (["victory-assist", "victory-response", "generate-prayer", "scripture-search", "detect-patterns"].includes(a) || b?.struggle || b?.battleCategory || f === "victory") return "victory_chat";
  if (a === "enhance" || a === "rewrite" || a === "refine") return "sermon_edit";
  if (a === "study" || b?.studyMode || f === "study-engine") return "study";
  if (["generate", "quick-generate", "burden-preview", "regenerate", "regenerate-section"].includes(a)) return { feature: "sermon", units: sermonCredits(null, null) };
  return "study_tool";
}, async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  const startedAt = Date.now();

  try {
    const body = await req.json();
    const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
    const SUPABASE_ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY");
    if (!ANTHROPIC_API_KEY) throw new Error("ANTHROPIC_API_KEY is not configured");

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

    // ─── Load Context (including live session) ───
    let supabase: any = null;
    const inputSensitivity = detectHighSensitivity(canonical.raw_text);
    let context: LoadedContext = { voiceProfile: null, corrections: [], benchmarks: [], benchmarkBlock: "", contrastivePairs: [], contrastiveBlock: "", cadenceBlock: "", kbEntries: [], preferences: [], spiritualProfile: null, victoryKB: [], adaptiveProfile: null, adaptiveBlock: "", voiceLeaning: null, voiceLeaningBlock: "", liveSession: null, sessionBlock: "", voiceGapBlock: "", voiceGapProfile: null };

    if (SUPABASE_URL && SUPABASE_ANON_KEY && authHeader) {
      supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
        global: { headers: { authorization: authHeader } },
      });
      context = await loadContext(supabase, flow, canonical.scripture_refs, inputSensitivity.isSensitive);
      payload.engines_executed.push("context_loader");
      payload.debug_log.push(`Context loaded — corrections: ${context.corrections.length}, benchmarks: ${context.benchmarks.length}, contrastive: ${context.contrastivePairs.length}, voice: ${context.voiceProfile ? "yes" : "no"}, adaptive: ${context.adaptiveProfile ? "yes (v" + context.adaptiveProfile.profile_version + ")" : "no"}, session: ${context.liveSession ? "active (turn " + context.liveSession.turn_count + ")" : "new"}`);

      // ─── Live Session Awareness: attach to payload ───
      if (context.liveSession) {
        payload.live_session_state = context.liveSession;
        payload.session_correction_priority = context.liveSession.correction_history || [];
        payload.engines_executed.push("session_awareness");
      }
    }

    // ─── META-REASONING: Governance Layer ───
    const governance = runGovernance(payload, context, body);
    applyGovernance(payload, governance);
    console.log(`[ORCHESTRATOR] Governance: depth=${governance.reasoning_depth_mode}, classes=[${governance.request_classes}], engines=${governance.selected_engines.length}, recursion=${governance.recursion_allowed}`);

    // Pass governance into orchestrator payload for downstream flows
    body._governance = {
      depth: governance.reasoning_depth_mode,
      selected_engines: governance.selected_engines,
      challenge_intensity: governance.self_challenge_intensity,
      benchmark_required: governance.benchmark_required,
      high_sensitivity: governance.high_sensitivity_required,
      session_priority: governance.session_priority,
      model_override: governance.model_override,
      risk_scores: governance.risk_scores,
    };

    // ─── Execute Flow ───
    let result: any;

    switch (flow) {
      case "sermon":
        result = await flowSermon(payload, body, context, supabase, ANTHROPIC_API_KEY, authHeader);
        break;
      case "study":
        result = await flowStudy(payload, body, context, supabase, ANTHROPIC_API_KEY, authHeader);
        break;
      case "notes_to_message":
        result = await flowNotesToMessage(payload, body, context, supabase, ANTHROPIC_API_KEY, authHeader);
        break;
      case "smart_insight":
        result = await flowSmartInsight(payload, body, context, supabase, ANTHROPIC_API_KEY);
        break;
      case "victory":
        result = await flowVictory(payload, body, context, supabase, ANTHROPIC_API_KEY, authHeader);
        break;
      case "refinement":
        result = await flowRefinement(payload, body, context, supabase, ANTHROPIC_API_KEY, authHeader);
        break;
      default:
        throw new Error(`Unknown orchestration flow: ${flow}`);
    }

    // ─── Session Drift Detection (after engines ran) ───
    const driftFlags = detectSessionDrift(payload);
    if (driftFlags.length) {
      payload.session_drift_flags = driftFlags;
      payload.debug_log.push(`⚠️ SESSION DRIFT DETECTED: ${driftFlags.join("; ")}`);
      console.log(`[ORCHESTRATOR] Drift flags: ${driftFlags.join("; ")}`);
    }

    // ─── Update Live Session (non-blocking) ───
    updateSessionAfterGeneration(supabase, payload, body).catch(e => console.error("[SESSION] Background update error:", e));

    // ─── System Self-Audit (non-blocking, fire-and-forget) ───
    if (flow === "sermon" || flow === "notes_to_message" || flow === "study") {
      const auditBody = {
        output: result,
        output_type: flow,
        output_id: result?.id || null,
        pipeline_metadata: {
          engines_executed: payload.engines_executed,
          engines_skipped: payload.engines_skipped,
          governance: payload.governance,
          recursion_count: payload.recursion_count,
          self_challenge_results: payload.self_challenge_results,
          stress_test_results: payload.stress_test_results,
          errors: payload.errors.map(e => ({ engine: e.engine, message: e.message })),
        },
      };
      fetch(`${SUPABASE_URL}/functions/v1/system-audit`, {
        method: "POST",
        headers: {
          Authorization: authHeader,
          ...paidHeader(),
          "Content-Type": "application/json",
          apikey: SUPABASE_ANON_KEY || "",
        },
        body: JSON.stringify(auditBody),
      }).catch(e => console.error("[ORCHESTRATOR] Background audit error:", e));
    }

    // ─── Finalize Payload ───
    payload.completed_at = Date.now();
    const totalTime = payload.completed_at - payload.started_at;
    payload.debug_log.push(`=== ORCHESTRATION COMPLETE === Total: ${totalTime}ms, Engines: ${payload.engines_executed.length}, Errors: ${payload.errors.length}, Recursions: ${payload.recursion_count}`);

    console.log(`[ORCHESTRATOR] Complete — flow: ${flow}, time: ${totalTime}ms, engines: ${payload.engines_executed.join(",")}, recursions: ${payload.recursion_count}, session_turn: ${context.liveSession?.turn_count || 0}`);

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
        // Governance metadata
        governance: {
          depth: payload.governance?.reasoning_depth_mode || null,
          request_classes: payload.governance?.request_classes || [],
          selected_engines: payload.governance?.selected_engines || [],
          skipped_engines: payload.governance?.skipped_engines || [],
          recursion_allowed: payload.governance?.recursion_allowed || false,
          recursion_intensity: payload.governance?.recursion_intensity || 0,
          self_challenge_intensity: payload.governance?.self_challenge_intensity || "standard",
          session_priority: payload.governance?.session_priority || "balanced",
          risk_scores: payload.governance?.risk_scores || null,
          execution_path: payload.governance?.execution_path || [],
          benchmark_required: payload.governance?.benchmark_required || false,
        },
        // Recursive reasoning metadata
        recursion_count: payload.recursion_count,
        recursion_history: payload.recursion_history,
        self_challenge_results: payload.self_challenge_results,
        stress_test_results: payload.stress_test_results,
        rerun_flags: payload.rerun_flags,
        blocked_output_reasons: payload.blocked_output_reasons,
        // Session awareness metadata
        session_active: !!context.liveSession,
        session_turn: context.liveSession?.turn_count || 0,
        session_drift_flags: payload.session_drift_flags,
        session_burden: context.liveSession?.active_burden || null,
        // Contrastive learning metadata
        contrastive_pairs_loaded: context.contrastivePairs.length,
        contrastive_categories: [...new Set(context.contrastivePairs.map((p: any) => p.category))],
        cadence_loaded: !!context.cadenceBlock,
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
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
}));
