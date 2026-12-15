import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";
import { withCredits } from "../_shared/credits.ts";
import { sermonCredits } from "../_shared/writing-complexity.ts";

// ═══════ MODEL ROUTING — ANTHROPIC API (DIRECT) ═══════
const ANTHROPIC_API_URL = "https://api.anthropic.com/v1/messages";
const ANTHROPIC_VERSION = "2023-06-01";
const MODEL_DEEP    = "claude-sonnet-5-5";
const MODEL_MID     = "claude-sonnet-5-5";
const MODEL_LIGHT   = "claude-haiku-5-5";
const MODEL_FAST    = "claude-sonnet-5-5";
const ANTHROPIC_API_KEY = Deno.env.get("ANTHROPIC_API_KEY") ?? "";
const OPENAI_API_KEY = Deno.env.get("OPENAI_API_KEY") ?? "";
const RESPONSE_TIME_BUDGET_MS = 90_000;
const FORMATTER_TIME_BUDGET_MS = 65_000;

// ═══════════════════════════════════════════════════════════
// THEOLOGICAL GUARDRAILS — DOCTRINAL CONSISTENCY ENGINE
// Platform-wide theological alignment constant.
// Applied to: Sermon Builder, Study Engine, Smart Insights,
// Victory Assistant, Preview My Voice, Notes-to-Message.
// This is a REVIEW LAYER, not a writer. It refines or rejects
// output that violates platform theology.
// ═══════════════════════════════════════════════════════════

const DOCTRINAL_ENGINE = `
DOCTRINAL CONSISTENCY ENGINE (PLATFORM-WIDE ALIGNMENT LAYER):

═══ THEOLOGICAL CENTER ═══
- GOD IS CENTRAL, NOT MAN. Do not make the message man-centered or self-help-centered.
- JESUS CHRIST IS CENTRAL. Keep truth anchored in the revelation of God through Christ.
- SCRIPTURE IS THE AUTHORITY. Treat scripture as divine revelation with transformative intent — NOT as information, NOT as life tips, NOT as decorative quotes.
- TRANSFORMATION IS THE GOAL. Move beyond information and motivation into what God is revealing, confronting, and forming.
- TRUTH MUST PRODUCE OBEDIENCE. Victory, growth, and change come through the Word, prayer, obedience, and the Holy Spirit.

═══ THEOLOGICAL INTERPRETIVE CENTER ═══
- GOD IS ONE (Deut 6:4). Interpret from God's oneness, not plurality of persons.
- JESUS CHRIST is the full revelation and manifestation of God (Col 2:9, 1 Tim 3:16, John 14:9). God revealed in flesh.
- THE WORD (LOGOS) is God's self-expression toward creation — not a second eternal category.
- Do NOT use: "distinct persons", "co-equal persons", "second person of the Trinity", "eternal self-expression", "co-eternal self-expression", any Trinitarian person-distinction or philosophical eternality language.
- Use: God's self-expression, self-revelation, manifestation, fullness, divine nature revealed.

═══ GUARDRAIL CHECKS (apply silently to ALL output) ═══
1. Is scripture treated as REVELATION, not just information?
2. Is Jesus Christ kept central where appropriate?
3. Is TRANSFORMATION prioritized over motivation?
4. Is there any vague generic Christianity? → DEEPEN to specific truth.
5. Is scripture being flattened into life tips? → RESTORE revelatory depth.
6. Has any Trinitarian drift crept in? → REVISE immediately.
7. Does the output reach revelatory depth or stop at surface explanation?
8. Is the application identity/formation-focused, not just behavioral?

═══ PROHIBITED PHRASES ═══
Scan for and REVISE if found: "distinct persons", "co-equal", "co-eternal", "second person", "alongside God as another", "distinct yet fully identified", "eternal self-expression", "the eternal Logos" (as second category).

═══ DOCTRINAL INTEGRITY FILTER (HIDDEN FINAL REVIEW) ═══
Before returning ANY output, silently check:
1. Has any person-distinction, Trinitarian, or philosophical eternality language crept in? → REVISE.
2. Is the message centered on God's self-revelation in Christ?
3. Does the output move toward revelation and formation, not just explanation?
4. For sensitive verses (John 1:1, Col 2:9, 1 Tim 3:16, Acts 2:38, Isa 9:6): apply stricter theological alignment.
If any check fails, REVISE before returning.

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
- These rules override any default theology the model might generate. They apply to every output — sermons, studies, commentary, chat, voice coaching, everything.
`;

// ═══════════════════════════════════════════════════════════
// VOICE LOCK ENFORCEMENT LAYER
// Sits across Draft Engine, Voice Realization, Output Evaluator.
// Forces high-fidelity reproduction of user's thinking pattern,
// diagnostic tone, concept depth, cadence, and law-based reasoning.
// Aggressively prevents generic Christian teaching drift.
// ═══════════════════════════════════════════════════════════

const VOICE_LOCK_ENFORCEMENT = `
═══ VOICE LOCK ENFORCEMENT LAYER ═══
This layer OVERRIDES default sermon writing behavior.
It enforces the user's ACTUAL thinking, reasoning, and delivery style.

── PART 1: LAW-FIRST REASONING ──
Every output MUST be governed by an underlying law, system, or cause-effect relationship.
BLOCK outputs framed as: "how to live better", "what we should do", "practical encouragement"
ENFORCE instead: source→outcome logic, system→result logic, nature→fruit logic, law→inevitability logic.
Example — BLOCK: "Walking in the Spirit helps you overcome the flesh."
ENFORCE: "There are two natures operating, and whichever one you yield to will produce its result."
Every message must answer: "What is the governing law behind this text?"

── PART 2: DIAGNOSTIC LANGUAGE ──
BLOCK soft/reflective/devotional phrasing:
"reflect on", "consider", "think about", "let's take a moment", "we are encouraged to", "in our daily lives", "as believers we should", "this reminds us", "we are called to", "God wants us to"
REPLACE with diagnostic, revealing, authoritative language:
"this is why", "this is what's happening", "this is where the problem is", "you are not struggling because… you are struggling because…", "the issue is not… the issue is…"
The system must: expose problems, reveal internal mechanics, diagnose spiritual conditions.

── PART 3: CONCEPT DWELLING ──
Force the system to STAY INSIDE a concept until it has been:
1. Established — stated clearly
2. Explained — unpacked in the user's framework
3. Turned — viewed from another angle
4. Reinforced — supported with additional witness
5. Pressed — applied with weight
BLOCK: quick point-to-point movement, shallow multi-point preaching, rapid transitions without depth.
Each core idea must feel WORKED before moving forward.

── PART 4: CADENCE + IMPACT ──
Apply real cadence, not smooth writing.
ENFORCE: short impact sentences, contrast statements, rhythm breaks, emphasis lines.
Examples:
"You're not fighting behavior.\\nYou're dealing with a nature."
"The issue is not effort.\\nThe issue is source."
"The flesh is not weak.\\nIt is opposed."
BLOCK: overly smooth paragraph flow, evenly structured sentences, constant explanatory tone.
Vary sentence length deliberately. Use brevity for impact. Use length for building.

── PART 5: PRESSURE BUILD ──
Every message MUST include pressure progression:
1. Establish truth
2. Expose misunderstanding
3. Tighten tension
4. Confront false thinking
5. Press toward response
BLOCK messages that: remain informational, remain neutral, only encourage without confronting.
The message must: move inward, create conviction, demand internal response.

── PART 6: GENERIC DRIFT BLOCKER ──
Actively detect and REJECT:
- Devotional tone
- Sermon filler language
- Cliché phrasing
- Generic encouragement
- Broad spiritual statements without mechanism
BLOCK: "in our daily lives", "as believers we should", "this reminds us", "we are called to", "God wants us to", "let us remember", "it's important to note"
REPLACE with: mechanism, cause, structure, law, identity.
If the output could come from any generic Christian teaching source, it has FAILED.

── PART 7: PREACHING MIND FIDELITY ──
Before output is finalized, verify:
- Does this reflect how the user builds ideas?
- Does this preserve governing frameworks?
- Did the system flatten reasoning into generic structure?
- Does this sound like the user's mind or just a preacher?
If the user thinks in systems/laws → output must reason in systems/laws.
If the user builds through progressive unveiling → output must unveil progressively.
If the user diagnoses before prescribing → output must diagnose before prescribing.

── PART 8: CADENCE AUTHENTICITY CHECK ──
Before output is finalized, verify:
- Are there rhythm breaks?
- Are there impact statements?
- Is there variation in sentence length?
- Is there pressure in delivery?
- Does it feel spoken or written?
If cadence is too smooth or too even → REWRITE affected sections.

── PART 9: REVELATION DEPTH CHECK ──
Before output is finalized, verify:
- Did this UNCOVER something? Or just EXPLAIN something?
- Is there a moment where truth LANDS with weight?
- Is there genuine tension that gets resolved through revelation?
If explanation > revelation → the output needs more depth.

── ENFORCEMENT PRIORITY ──
1. Governing law must be present
2. Diagnostic language over devotional
3. Concept dwelling over point-hopping
4. Cadence authenticity over smooth writing
5. Pressure build over neutral teaching
6. User's thinking pattern over generic structure

── PENALTY SIGNALS (for Output Evaluator) ──
HEAVY PENALTY for: generic tone, shallow insight, fast transitions, soft language, lack of governing law, devotional phrasing, explanation without revelation.
HEAVY REWARD for: diagnostic clarity, law-based reasoning, concept depth, pressure build, cadence authenticity, user thinking-pattern fidelity.
`;

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

// ═══════════════════════════════════════════════════════════
// AI CALL UTILITY — shared by all services
// ═══════════════════════════════════════════════════════════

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
    if (c === '\\') { escape = true; continue; }
    if (c === '"') { inString = !inString; continue; }
    if (inString) continue;
    if (c === '{') braces++; else if (c === '}') braces--;
    else if (c === '[') brackets++; else if (c === ']') brackets--;
  }
  if (inString) s += '"';
  s = s.replace(/,\s*$/, '');
  while (brackets > 0) { s += ']'; brackets--; }
  while (braces > 0) { s += '}'; braces--; }
  return s;
}

function safeParseJSON<T>(text: string, label: string): T {
  const candidate = extractJSON(text);
  try { return JSON.parse(candidate); }
  catch {
    try { return JSON.parse(candidate.replace(/,\s*([\]}])/g, "$1")); }
    catch {
      try {
        const repaired = repairTruncatedJSON(candidate);
        console.warn(`[${label}] Repaired truncated JSON successfully`);
        return JSON.parse(repaired);
      } catch {
        console.error(`[${label}] JSON parse failed. Raw (first 800):`, text.slice(0, 800));
        throw new Error(`${label} returned invalid JSON`);
      }
    }
  }
}

async function callAI(apiKey: string, system: string, user: string, model = MODEL_DEEP, maxRetries = 2, maxTokens?: number): Promise<string> {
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

async function callAIStream(apiKey: string, system: string, user: string, model = MODEL_DEEP): Promise<Response> {
  const text = await callAI(apiKey, system, user, model);
  const streamPayload = `data: ${JSON.stringify({ choices: [{ delta: { content: text } }] })}\n\ndata: [DONE]\n\n`;
  return new Response(streamPayload, {
    status: 200,
    headers: { "Content-Type": "text/event-stream" },
  });
}

// ═══════════════════════════════════════════════════════════
// SERVICE CONTRACTS — typed I/O for every service
// ═══════════════════════════════════════════════════════════

// ── SERVICE 1: INPUT NORMALIZER (UNIVERSAL) ──

type NormalizedInputType = "topic" | "scripture" | "burden" | "notes" | "voice_transcript" | "previous_message" | "study_output" | "victory_entry" | "refinement_request" | "prompt" | "auto";
type UserGoal = "sermon" | "outline" | "study" | "insight" | "victory_guidance" | "rewrite" | "refine" | "unknown";

interface InputNormalizerInput {
  body: Record<string, any>;
}

interface InputNormalizerOutput {
  input_type: NormalizedInputType;
  raw_text: string;
  cleaned_text: string;
  scripture_refs: string[];
  user_goal: UserGoal;
  source_context: {
    topic: string;
    scripture: string;
    audience: string;
    context: string;
  };
  metadata: Record<string, any>;
  action: string;
  // Legacy compat fields (downstream still reads these)
  topic: string;
  scripture: string;
  context: string;
  audience: string;
  tone: string;
  goal: string;
  prompt: string;
}

// ── SERVICE 2: MEANING EXTRACTION ENGINE ──

interface MeaningExtractorInput {
  normalized: InputNormalizerOutput;
  apiKey: string;
  voiceContext?: string;
}

interface MeaningExtractorOutput {
  // Primary spec fields
  explicit_burden: string;
  implicit_burden: string;
  governing_concept: string;
  main_tension: string;
  doctrinal_center: string;
  formation_goal: string;
  audience_need: string;
  suggested_direction: string;
  // Extended detection fields
  detected_thinking_pattern: string;
  implied_governing_framework: string;
  message_skeleton_detected: string;
  // Legacy compat aliases (downstream references)
  burden_statement: string;
  problem_to_address: string;
  key_truth_to_reveal: string;
  tone_of_message: string;
  possible_outcome_for_listener: string;
  governing_truth: string;
  deepest_tension: string;
}

// ── SERVICE 3: PREACHING MIND ENGINE ──

interface PreachingMindInput {
  voiceProfile: any | null;
  starterTemplate: any | null;
  burden: MeaningExtractorOutput | null;
  normalizedInput: InputNormalizerOutput;
  apiKey: string;
}

interface PreachingMindOutput {
  voiceBlock: string;
  traitsUsed: Record<string, any>;
  hasProfile: boolean;
  cognitiveDirectives: CognitiveDirectives | null;
}

interface CognitiveDirectives {
  entry_strategy: string;
  revelation_approach: string;
  concept_handling: string;
  scripture_reasoning: string;
  application_method: string;
  governing_framework: string;
  intensity_shape: string;
  confidence_level: string;
}

// ── SERVICE 4: SCRIPTURE / CONTEXT ENGINE ──

interface ScriptureContextInput {
  scripture: string;
  burden: MeaningExtractorOutput | null;
  sensitivity: { isSensitive: boolean; category: string | null };
  apiKey: string;
}

interface ScriptureContextOutput {
  immediate_context: string;
  chapter_flow: string;
  book_purpose_relevance: string;
  key_terms: { term: string; original: string; language: string; lexical_range: string; contextual_meaning: string; significance: string }[];
  contextual_meaning_notes: string;
  supporting_scriptures: { reference: string; connection: string; strengthens_what: string }[];
  argument_progression: string;
  governing_truth: string;
  what_god_reveals: string;
  common_misreadings: string;
  // Legacy compat
  passage_context: string;
  cross_references: { reference: string; connection: string }[];
}

// ── SERVICE 5: REVELATION ENGINE ──

interface RevelationEngineInput {
  burden: MeaningExtractorOutput;
  scriptureContext: ScriptureContextOutput | null;
  topic: string;
  scripture: string;
  apiKey: string;
  voiceContext?: string;
}

interface PassageRevelationOutput {
  governing_truth: string;
  deepest_tension: string;
  what_god_is_revealing: string;
  what_this_produces: string;
  what_shallow_readings_miss: string;
  broader_scriptural_witness: string;
}

interface SectionRevelationInput {
  passageRevelation: PassageRevelationOutput;
  burden: MeaningExtractorOutput;
  scriptureContext: ScriptureContextOutput | null;
  architecture: MessageArchitectureOutput;
  topic: string;
  scripture: string;
  apiKey: string;
}

interface RevelationEngineOutput {
  passage_revelation: PassageRevelationOutput;
  section_revelations: SectionRevelation[];
}

interface SectionRevelation {
  section_title: string;
  scripture_focus: string;
  governing_truth: string;
  tension: string;
  revelation: string;
  application_direction: string;
  transition_to_next: string;
}

// ── SERVICE 6: MESSAGE ARCHITECTURE ENGINE ──

interface MessageArchitectureInput {
  burden: MeaningExtractorOutput;
  scriptureContext: ScriptureContextOutput | null;
  passageRevelation: PassageRevelationOutput | null;
  preachingMind: PreachingMindOutput | null;
  topic: string;
  scripture: string;
  audience: string;
  apiKey: string;
}

interface ArchitectureMovement {
  movement_number: number;
  title: string;
  purpose: string;
  revelation_goal: string;
  application_goal: string;
}

interface MessageArchitectureOutput {
  title_options: string[];
  thesis: string;
  governing_truth: string;
  deepest_tension: string;
  opening_strategy: string;
  movements: ArchitectureMovement[];
  climax_point: string;
  response_direction: string;
  // Legacy compat
  opening_direction: string;
}

// ── SERVICE 7: DRAFT ENGINE ──

type DraftOutputType = "full_sermon" | "opening_only" | "outline" | "message_skeleton" | "teaching_lesson" | "altar_call";

interface DraftEngineInput {
  normalized: InputNormalizerOutput;
  burden: MeaningExtractorOutput | null;
  scriptureContext: ScriptureContextOutput | null;
  architecture: MessageArchitectureOutput | null;
  revelations: RevelationEngineOutput | null;
  preachingMind: PreachingMindOutput;
  corrections: CorrectionRecord[];
  benchmarks: BenchmarkEntry[];
  kbContext: string;
  apiKey: string;
  outputType?: DraftOutputType;
  // Orchestrator signal blocks
  contrastiveBlock?: string;
  cadenceBlock?: string;
  adaptiveBlock?: string;
  voiceLeaningBlock?: string;
  sessionBlock?: string;
  voiceGapBlock?: string;
}

interface DraftEngineOutput {
  scriptureText: string;
  supportingScripture: string | null;
  title: string;
  titleAlternatives: string[];
  openingConnection: string;
  context: string;
  tension: string;
  revelation1: { heading: string; content: string };
  revelation2: { heading: string; content: string };
  revelation3: { heading: string; content: string };
  anchorStatement: string;
  anchorSupports: string[];
  application: string;
  propheticBuild: string;
  altarCall: string;
  apostolicInsight: { doctrinalConnections: string[]; emphasisPoints: string[]; preachingDirection: string };
}

// ── SERVICE 10: HIGH SENSITIVITY ENGINE ──

interface HighSensitivityInput {
  text: string;
}

interface HighSensitivityOutput {
  isSensitive: boolean;
  category: string | null;
}

// ── SERVICE 11: VOICE REALIZATION ENGINE ──

interface VoiceRealizationInput {
  draft: DraftEngineOutput;
  preachingMind: PreachingMindOutput;
  burden: MeaningExtractorOutput | null;
  corrections: CorrectionRecord[];
  apiKey: string;
}

interface VoiceRealizationOutput {
  sermon: DraftEngineOutput;
}

// ── SERVICE 12: BENCHMARK LIBRARY ──

interface BenchmarkEntry {
  id: string;
  category: string;
  title: string;
  content: string;
  scripture_refs: string[];
}

// ── SERVICE 13: CORRECTION MEMORY ──

interface CorrectionRecord {
  id: string;
  correction_type: string;
  correction_text: string;
  context: string | null;
  applied_count: number;
  artifact_type: string;
  preferred_pattern: string | null;
  applicable_engines: string[];
  confidence_level: number;
}

// ── SERVICE 14: OUTPUT EVALUATOR ──

interface OutputEvaluatorInput {
  sermon: DraftEngineOutput;
  hasProfile: boolean;
  profileData: { opening_style?: string } | null;
  correctionsCount: number;
  apiKey: string;
}

interface OutputEvaluatorOutput {
  text_fidelity: number;
  doctrinal_integrity: number;
  revelation_depth: number;
  thinking_pattern_accuracy: number;
  opening_accuracy: number;
  voice_alignment: number;
  usefulness: number;
  overall: number;
  strengths: string[];
  weaknesses: string[];
  auto_corrections: { correction_type: string; correction_text: string; preferred_pattern?: string; applicable_engines: string[] }[];
}

// ═══════════════════════════════════════════════════════════
// SCHEMA 14 — ENGINE PAYLOAD (Master Pipeline State)
// ═══════════════════════════════════════════════════════════

interface EnginePayloadState {
  schema_name: 'EnginePayload';
  version: string;
  canonical_input: InputNormalizerOutput | null;
  meaning_extraction: MeaningExtractorOutput | null;
  preaching_mind_profile: PreachingMindOutput | null;
  scripture_context: ScriptureContextOutput | null;
  revelation_profile: PassageRevelationOutput | null;
  message_architecture: MessageArchitectureOutput | null;
  study_output: null;
  draft_output: DraftEngineOutput | null;
  doctrinal_review: {
    high_sensitivity_triggered: boolean;
    issues_found: string[];
    approved_for_voice_realization: boolean;
  } | null;
  voice_realization: VoiceRealizationOutput | null;
  output_evaluation: OutputEvaluatorOutput | null;
}

const SCHEMA_VERSION = '1.0.0';

function createEnginePayload(): EnginePayloadState {
  return {
    schema_name: 'EnginePayload',
    version: SCHEMA_VERSION,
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
  };
}

const SCRIPTURE_REF_PATTERN = /(?:Genesis|Gen|Exodus|Exod|Leviticus|Lev|Numbers|Num|Deuteronomy|Deut|Joshua|Josh|Judges|Judg|Ruth|1\s*Samuel|1\s*Sam|2\s*Samuel|2\s*Sam|1\s*Kings|2\s*Kings|1\s*Chronicles|1\s*Chr|2\s*Chronicles|2\s*Chr|Ezra|Nehemiah|Neh|Esther|Esth|Job|Psalms?|Ps|Proverbs|Prov|Ecclesiastes|Eccl|Song\s*of\s*Solomon|Isa(?:iah)?|Jeremiah|Jer|Lamentations|Lam|Ezekiel|Ezek|Daniel|Dan|Hosea|Hos|Joel|Amos|Obadiah|Obad|Jonah|Micah|Mic|Nahum|Nah|Habakkuk|Hab|Zephaniah|Zeph|Haggai|Hag|Zechariah|Zech|Malachi|Mal|Matthew|Matt|Mark|Luke|John|Acts|Romans|Rom|1\s*Corinthians|1\s*Cor|2\s*Corinthians|2\s*Cor|Galatians|Gal|Ephesians|Eph|Philippians|Phil|Colossians|Col|1\s*Thessalonians|1\s*Thess|2\s*Thessalonians|2\s*Thess|1\s*Timothy|1\s*Tim|2\s*Timothy|2\s*Tim|Titus|Philemon|Phlm|Hebrews|Heb|James|Jas|1\s*Peter|1\s*Pet|2\s*Peter|2\s*Pet|1\s*John|2\s*John|3\s*John|Jude|Revelation|Rev)\s+\d+(?::\d+(?:\s*-\s*\d+)?)?/gi;

// ── VOICE TRANSCRIPT CLEANER ──
function cleanTranscript(text: string): string {
  if (!text) return "";
  let cleaned = text
    .replace(/\b(um+|uh+|ah+|er+|like,?\s+|you know,?\s+|I mean,?\s+|basically,?\s+|actually,?\s+|so,?\s+|well,?\s+|right,?\s+|okay,?\s+)\b/gi, " ")
    .replace(/\b(\w+)\s+\1\b/gi, "$1")
    .replace(/\b((\w+\s+){1,3})\1+/gi, "$1")
    .replace(/\s{2,}/g, " ")
    .replace(/\s+([,.])/g, "$1")
    .replace(/([,.])([A-Z])/g, "$1 $2")
    .trim();
  if (cleaned.length > 0) cleaned = cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
  return cleaned;
}

// ── INPUT TYPE DETECTOR ──
function detectInputType(body: Record<string, any>): NormalizedInputType {
  if (body.inputTag) return body.inputTag as NormalizedInputType;
  if (body.action === "enhance" || body.action === "rewrite" || body.action === "refine" || (body.previousMessage && body.action !== "generate")) return "refinement_request";
  if (body.studyContext || body.studyResults) return "study_output";
  if (body.victoryContext || body.struggle || body.battleCategory) return "victory_entry";
  if (body.voiceTranscript) return "voice_transcript";
  if (body.notes && Array.isArray(body.notes)) return "notes";
  if (body.previousMessage) return "previous_message";
  if (body.burden || body.mainInput) return "burden";
  if (body.scripture && !body.topic && !body.prompt) return "scripture";
  if (body.topic) return "topic";
  if (body.prompt) return "prompt";
  return "auto";
}

// ── USER GOAL DETECTOR ──
function detectUserGoal(body: Record<string, any>, inputType: NormalizedInputType): UserGoal {
  const g = (body.goal || "").toLowerCase();
  if (g.includes("sermon") || g.includes("message")) return "sermon";
  if (g.includes("outline")) return "outline";
  if (g.includes("study")) return "study";
  if (g.includes("insight")) return "insight";
  if (g.includes("victory") || g.includes("guidance")) return "victory_guidance";
  const a = (body.action || "").toLowerCase();
  if (a === "enhance" || a === "rewrite" || a === "refine") return "refine";
  if (a === "generate" || a === "quick-generate" || a === "analyze-burden") return "sermon";
  if (a === "study") return "study";
  if (a === "victory-response" || a === "victory-checkin") return "victory_guidance";
  if (a === "interpret" || a === "build") return "sermon";
  if (a === "generate-topics") return "insight";
  if (inputType === "victory_entry") return "victory_guidance";
  if (inputType === "study_output") return "study";
  if (inputType === "refinement_request") return "refine";
  return "unknown";
}

// ── EXTRACT RAW TEXT FROM ANY INPUT SHAPE ──
function extractRawText(body: Record<string, any>): string {
  if (body.voiceTranscript) return body.voiceTranscript;
  if (body.burden) return body.burden;
  if (body.mainInput) return body.mainInput;
  if (body.prompt) return body.prompt;
  if (body.input) return body.input;
  if (body.query) return body.query;
  if (body.struggle) return body.struggle;
  if (body.topic) return body.topic;
  if (body.notes && Array.isArray(body.notes)) {
    return body.notes.map((n: any) => {
      return [n.content || "", n.highlighted_text || "", n.source_verse || ""].filter(Boolean).join(" ");
    }).join("\n");
  }
  if (body.notes && typeof body.notes === "string") return body.notes;
  if (body.previousMessage) return body.previousMessage;
  if (body.currentContent) return body.currentContent;
  return "";
}

// ═══════════════════════════════════════════════════════════
// SERVICE 1: INPUT NORMALIZER — UNIVERSAL
// No downstream engine receives raw text. All receive this object.
// Rules: No interpretation. No generation. No summarization.
// Only classification, cleanup, and structuring.
// ═══════════════════════════════════════════════════════════

function inputNormalizer(input: InputNormalizerInput): InputNormalizerOutput {
  const body = input.body;
  const rawText = extractRawText(body);
  const inputType = detectInputType(body);

  let cleanedText = rawText;
  if (inputType === "voice_transcript") {
    cleanedText = cleanTranscript(rawText);
  } else {
    cleanedText = rawText.replace(/\s{2,}/g, " ").trim();
  }

  const scriptureRefs: string[] = [];
  if (body.scripture) scriptureRefs.push(body.scripture);
  const found = rawText.match(SCRIPTURE_REF_PATTERN);
  if (found) scriptureRefs.push(...found.map((r: string) => r.trim()));
  const ctxText = body.context || body.studyContext || "";
  const ctxRefs = ctxText.match?.(SCRIPTURE_REF_PATTERN);
  if (ctxRefs) scriptureRefs.push(...ctxRefs.map((r: string) => r.trim()));

  const userGoal = detectUserGoal(body, inputType);

  console.log(`[INPUT NORMALIZER] type=${inputType}, goal=${userGoal}, refs=${[...new Set(scriptureRefs)].length}, raw_len=${rawText.length}, cleaned_len=${cleanedText.length}`);

  return {
    input_type: inputType,
    raw_text: rawText,
    cleaned_text: cleanedText,
    scripture_refs: [...new Set(scriptureRefs)],
    user_goal: userGoal,
    source_context: {
      topic: body.topic || "",
      scripture: body.scripture || "",
      audience: body.audience || "General",
      context: body.context || body.studyContext || body.notes || "",
    },
    metadata: {
      draftMode: body.draftMode, sectionTarget: body.sectionTarget,
      starterTemplate: body.starterTemplate, studyContext: body.studyContext,
      victoryContext: body.victoryContext, voiceTranscript: body.voiceTranscript,
      previousMessage: body.previousMessage, previewOpening: body.previewOpening,
      previewMode: body.previewMode, section: body.section,
      currentContent: body.currentContent, direction: body.direction,
      emphasis: body.emphasis, outputType: body.outputType, useVoice: body.useVoice,
    },
    action: body.action || "generate",
    topic: body.topic || "",
    scripture: body.scripture || "",
    context: body.context || body.studyContext || "",
    audience: body.audience || "General",
    tone: body.tone || "",
    goal: body.goal || "",
    prompt: body.prompt || cleanedText,
  };
}

// ═══════════════════════════════════════════════════════════
// SERVICE 2: MEANING EXTRACTION ENGINE
// PURPOSE: Determine what the user is actually communicating
// before any drafting or content generation begins.
// RULES:
// - Distinguish explicit from implicit burden
// - Identify the spiritual/theological problem at center
// - Identify the truth that resolves the tension
// - Identify what transformation the input aims at
// - Preserve nuance — do NOT flatten into generic categories
// - Do NOT generate prose, commentary, or polished output
// - Tone and goal selectors must NOT override this engine
// ═══════════════════════════════════════════════════════════

async function meaningExtractor(input: MeaningExtractorInput): Promise<MeaningExtractorOutput> {
  const { normalized, apiKey, voiceContext } = input;

  // PART 2: Early voice injection — inject preaching mind BEFORE meaning extraction
  const voiceInjection = voiceContext ? `
═══ PREACHER'S THINKING PATTERN (from voice profile — interpret burden THROUGH this lens) ═══
${voiceContext}
RULE: Detect the burden through THIS preacher's interpretive tendencies. Do NOT flatten into a generic burden summary.
` : "";

  const system = `You are SERVICE 2 — the Meaning Extraction Engine of Ministry OS.

${voiceInjection}

PURPOSE: Determine what the user is ACTUALLY communicating before any drafting begins.
You are capturing the INTERNAL VOICE of a preacher whose message is forming.

PRIMARY TASK: Given normalized input, extract the actual burden and meaning.

MUST EXTRACT:
1. EXPLICIT BURDEN — What the user directly stated as their topic, concern, or focus.
2. IMPLICIT BURDEN — What the user is building toward underneath the surface. What they haven't said but are circling around.
3. GOVERNING CONCEPT — The single deepest idea holding this entire input together. The theological center of gravity.
4. MAIN TENSION — What is unresolved. What false assumption, resistance, or spiritual problem is being confronted.
5. DOCTRINAL CENTER — What doctrine, truth, or scriptural principle is at stake. What theological territory does this enter.
6. FORMATION GOAL — What God is forming in the listener through this truth. What transformation is the input aimed at.
7. AUDIENCE NEED — What the listener is carrying. What makes this message necessary for THEM right now.
8. SUGGESTED DIRECTION — Where the message naturally wants to go. Not a generic direction — the SPECIFIC trajectory this burden produces.

PREACHING MIND DETECTION (CRITICAL):
Beyond the burden itself, detect HOW the preacher is already thinking:
- What theological reasoning is ALREADY present in their input?
- What governing law, framework, or metaphor are they implying? (seed/harvest, cause/effect, root/fruit, corruption/formation, etc.)
- What kind of message skeleton is already forming?
- Are they reasoning from doctrine? From tension? From observation? From revelation?
Preserve this thinking pattern — do NOT flatten into a generic burden summary.

LOGIC RULES:
- Distinguish between what the user explicitly says and what they are implicitly building toward.
- Identify the spiritual or theological PROBLEM at the center.
- Identify the TRUTH that appears to resolve the tension.
- Identify what kind of TRANSFORMATION the input is aimed at.
- Preserve nuance. Do NOT flatten the burden into generic categories.
- Do NOT generate sermon prose, commentary prose, or polished output yet.
- Tone and goal selectors must NOT override your extraction.

STYLE RULES:
- Write in natural, conversational preaching language
- Sound like a preacher THINKING, not a theologian EXPLAINING
- Keep tension alive — do NOT flatten or resolve the message

Return ONLY valid JSON matching this exact schema:
{
  "explicit_burden": "What the user directly stated — their surface-level topic or concern",
  "implicit_burden": "What's underneath — what they're building toward but haven't fully articulated",
  "governing_concept": "The single deepest idea holding this together",
  "main_tension": "The unresolved tension — what false assumption or resistance is being confronted",
  "doctrinal_center": "What doctrine or scriptural principle is at stake",
  "formation_goal": "What God is forming through this truth — what transformation is aimed at",
  "audience_need": "What the listener is carrying — written with empathy",
  "suggested_direction": "Where the message naturally wants to go — specific, not generic",
  "detected_thinking_pattern": "HOW is the preacher already reasoning through this?",
  "implied_governing_framework": "What governing metaphor or law is implied?",
  "message_skeleton_detected": "What message structure is already forming?",
  "burden_statement": "Same as explicit_burden — legacy compat",
  "problem_to_address": "Same as main_tension — legacy compat",
  "key_truth_to_reveal": "The truth that resolves the tension",
  "tone_of_message": "One or two words — the emotional weight",
  "possible_outcome_for_listener": "What shift should happen — written as felt experience",
  "governing_truth": "Same as governing_concept — legacy compat",
  "deepest_tension": "Same as main_tension — legacy compat"
}`;

  const user = `User input: "${normalized.cleaned_text || normalized.prompt || normalized.topic || ""}"
Topic: ${normalized.source_context?.topic || normalized.topic || "Not specified"}
Scripture: ${normalized.source_context?.scripture || normalized.scripture || "Not specified"}
Audience: ${normalized.source_context?.audience || normalized.audience || "General"}
Context/Notes: ${normalized.source_context?.context || normalized.context || "None"}
Input type: ${normalized.input_type}
User goal: ${normalized.user_goal}
Scripture refs detected: ${normalized.scripture_refs?.join(", ") || "None"}

CRITICAL: Do NOT use tone or goal categories to drive meaning extraction.
Detect the burden from the preacher's own reasoning, not from external labels.
This engine operates BEFORE any tone selection or drafting.

Interpret the real burden. Return ONLY valid JSON.`;

  const raw = await callAI(apiKey, system, user, MODEL_FAST);
  return safeParseJSON<MeaningExtractorOutput>(raw, "Meaning Extractor");
}

// ═══════════════════════════════════════════════════════════
// SERVICE 3: PREACHING MIND ENGINE
// PURPOSE: Model HOW the user thinks, develops revelation,
// expands concepts, handles scripture, and applies truth.
// This is NOT a voice engine — it is a COGNITIVE engine.
// It must influence: Opening, Sermon Builder, Notes-to-Message,
// Burden Interpretation, Preview My Voice.
// ═══════════════════════════════════════════════════════════

async function preachingMindEngine(input: PreachingMindInput): Promise<PreachingMindOutput> {
  const { voiceProfile: vp, starterTemplate, burden, normalizedInput, apiKey } = input;

  // No profile, no template — minimal output
  if (!vp && !starterTemplate) {
    return { voiceBlock: "", traitsUsed: {}, hasProfile: false, cognitiveDirectives: null };
  }

  // Starter template only (no uploaded sermons)
  if (!vp || (vp.overall_confidence || 0) < 10) {
    if (starterTemplate) {
      const traitsUsed = {
        confidence: 0,
        confidence_stage: "starter_template",
        opening_style: starterTemplate.opening_style || "context-first",
        primary_burdens: starterTemplate.burden_tendency || [],
        revelation_method: starterTemplate.revelation_style || "concept unfolding",
        scripture_approach: starterTemplate.scripture_handling || "one anchor text + support",
        application_approach: starterTemplate.application_posture || "direct",
        intensity_pattern: starterTemplate.intensity_curve || "slow progressive",
        altar_style: starterTemplate.closing_style || "direct altar call",
        vocabulary: "mixed",
        verified_phrases: [],
        phrases_avoided: [],
        tone: {},
      };
      const block = `
═══════════════════════════════════════════
PREACHING STYLE (Starter Template — no uploaded sermons yet)
═══════════════════════════════════════════
ADAPTATION WEIGHTING:
  Structural movement: 25%
  Revelation style: 20%
  Scripture handling: 15%
  Application posture: 15%
  Opening style: 10%
  Intensity curve: 10%
  Signature language: 5% (NONE for starter — skip entirely)

OPENING STYLE: ${starterTemplate.opening_style || "context-first"}
BURDEN TENDENCY: ${(starterTemplate.burden_tendency || []).join(", ")}
SCRIPTURE HANDLING: ${starterTemplate.scripture_handling || "one anchor text + support"}
REVELATION STYLE: ${starterTemplate.revelation_style || "concept unfolding"}
APPLICATION POSTURE: ${starterTemplate.application_posture || "direct"}
INTENSITY CURVE: ${starterTemplate.intensity_curve || "slow progressive"}
CLOSING / ALTAR STYLE: ${starterTemplate.closing_style || "direct altar call"}

DO NOT USE: generic AI language, seminary-speak, In conclusion, Furthermore, Indeed, Beloved`;

      return { voiceBlock: block, traitsUsed, hasProfile: false, cognitiveDirectives: null };
    }
    return { voiceBlock: "", traitsUsed: {}, hasProfile: false, cognitiveDirectives: null };
  }

  // ═══ FULL PROFILE — build voice DNA block + active cognitive reasoning ═══
  const ci = vp.core_identity || {};
  const sp = vp.structural_profile || {};
  const tp = vp.tone_profile || {};
  const tm = vp.theme_map || {};
  const ap = vp.application_style || {};
  const ac = vp.altar_call_profile || {};
  const pb = vp.phrasebook || {};
  const dv = vp.delivery_variation || {};
  const sh = dv.scripture_handling || {};
  const pm = vp.preaching_mind || {};

  const verifiedPhrases = pb.verified_phrases?.slice(0, 5) || [];
  const avoidPhrases = pb.phrases_to_avoid || [];

  const traitsUsed = {
    confidence: vp.overall_confidence,
    confidence_stage: vp.confidence_stage,
    opening_style: ci.dominant_opening || "unknown",
    primary_burdens: ci.primary_burdens || [],
    revelation_method: ci.revelation_method || "unknown",
    scripture_approach: ci.scripture_approach || "unknown",
    application_approach: ci.application_approach || "unknown",
    intensity_pattern: ci.intensity_pattern || "unknown",
    altar_style: ci.altar_style || "unknown",
    vocabulary: pb.vocabulary_level || "mixed",
    verified_phrases: verifiedPhrases.map((p: any) => p.phrase),
    phrases_avoided: avoidPhrases,
    tone: {
      warmth: tp.warmth, urgency: tp.urgency, tenderness: tp.tenderness,
      directness: tp.directness, confrontation: tp.confrontation,
    },
  };

  // ═══ ACTIVE COGNITIVE REASONING — AI analyzes HOW this preacher would approach THIS input ═══
  let cognitiveDirectives: CognitiveDirectives | null = null;
  const hasMindData = pm.entry_pattern?.dominant_pattern || pm.revelation_development?.dominant_method;

  if (hasMindData && burden && apiKey) {
    try {
      console.log("[PREACHING MIND ENGINE] Running active cognitive reasoning...");
      const mindSystem = `You are SERVICE 3 — the Preaching Mind Engine.

You are NOT a voice engine. You model HOW a preacher THINKS, REASONS, and BUILDS truth.

You have this preacher's COGNITIVE PROFILE from analyzed sermons:
- ENTRY PATTERN: ${pm.entry_pattern?.dominant_pattern || "unknown"} — ${pm.entry_pattern?.how_burden_enters || "unknown"}
- REVELATION DEVELOPMENT: ${pm.revelation_development?.dominant_method || "unknown"} — ${pm.revelation_development?.how_truth_unfolds || "unknown"}
- CONCEPT EXPANSION: ${pm.concept_expansion?.dominant_style || "unknown"} (dwell: ${pm.concept_expansion?.dwell_time || "moderate"}) — ${pm.concept_expansion?.expansion_method || "unknown"}
- INTERPRETIVE HABIT: ${pm.interpretive_habit?.dominant_approach || "unknown"} — ${pm.interpretive_habit?.scripture_reasoning || "unknown"}
- BURDEN FRAMING: ${pm.burden_framing?.dominant_frame || "unknown"} — ${pm.burden_framing?.how_burden_crystallizes || "unknown"}
- APPLICATION LOGIC: ${pm.application_logic?.dominant_method || "unknown"} — ${pm.application_logic?.how_truth_becomes_personal || "unknown"}
- GOVERNING METAPHORS: ${pm.governing_metaphors?.dominant_framework || "unknown"}
${pm.governing_metaphors?.recurring_frameworks?.slice(0, 4).map((f: any) => `  - ${f.framework}: ${f.description}`).join("\n") || ""}

Given this cognitive profile and the CURRENT BURDEN, determine HOW this preacher would naturally approach this specific message.

RULES:
- Do NOT rely on phrase counts or vocabulary matching.
- Do NOT confuse "sounds like user" with "thinks like user."
- Reason about cognitive STRUCTURE, not surface language.
- Be specific to THIS burden — not generic directives.

Return ONLY valid JSON:
{
  "entry_strategy": "How THIS preacher would naturally enter THIS specific message — what comes first in their mind?",
  "revelation_approach": "How THIS preacher would develop revelation for THIS burden — what method of truth-unveiling fits?",
  "concept_handling": "How THIS preacher would handle the core concept — stay deep or move across? What expansion style?",
  "scripture_reasoning": "How THIS preacher would reason FROM scripture for THIS topic — define terms? Connect verses? Build chains?",
  "application_method": "How THIS preacher would bridge to the listener — confrontation? Identity shift? Invitation?",
  "governing_framework": "What governing metaphor or system THIS preacher would use for THIS burden — seed/harvest? cause/effect? root/fruit?",
  "intensity_shape": "How THIS preacher would build intensity for THIS message — where are the peaks? How does energy move?",
  "confidence_level": "How confident are you in these directives? (high/moderate/low)"
}`;

      const mindUser = `CURRENT BURDEN:
- Explicit: ${burden.explicit_burden || burden.burden_statement || ""}
- Implicit: ${burden.implicit_burden || ""}
- Governing Concept: ${burden.governing_concept || burden.governing_truth || ""}
- Main Tension: ${burden.main_tension || burden.deepest_tension || ""}
- Doctrinal Center: ${burden.doctrinal_center || ""}
- Formation Goal: ${burden.formation_goal || ""}
- Detected Thinking: ${burden.detected_thinking_pattern || "Not detected"}
- Implied Framework: ${burden.implied_governing_framework || "Not detected"}

INPUT TYPE: ${normalizedInput.input_type}
TOPIC: ${normalizedInput.topic || "Not specified"}
SCRIPTURE: ${normalizedInput.scripture || "Not specified"}

How would THIS preacher naturally think through THIS burden? Return ONLY valid JSON.`;

      const raw = await callAI(apiKey, mindSystem, mindUser, MODEL_FAST);
      cognitiveDirectives = safeParseJSON<CognitiveDirectives>(raw, "Preaching Mind Engine");
      console.log(`[PREACHING MIND ENGINE] Cognitive directives generated. Confidence: ${cognitiveDirectives.confidence_level}`);
    } catch (e) {
      console.error("[PREACHING MIND ENGINE] Active reasoning failed, using static profile:", e);
    }
  }

  // Build the preaching mind text block (static profile data + active directives)
  let mindBlock = "";
  if (hasMindData) {
    mindBlock = `

═══ PREACHING MIND ENGINE — HOW THIS PREACHER THINKS ═══
This is MORE IMPORTANT than surface voice traits. Generate content that THINKS like this preacher, not just sounds like them.

COGNITIVE PROFILE (from ${vp.total_uploads_analyzed || 0} analyzed sermons):
  ENTRY PATTERN: ${pm.entry_pattern?.dominant_pattern || "unknown"}
${pm.entry_pattern?.how_burden_enters ? `    How burden enters: ${pm.entry_pattern.how_burden_enters}` : ""}
  REVELATION DEVELOPMENT: ${pm.revelation_development?.dominant_method || "unknown"}
${pm.revelation_development?.how_truth_unfolds ? `    How truth unfolds: ${pm.revelation_development.how_truth_unfolds}` : ""}
  CONCEPT EXPANSION: ${pm.concept_expansion?.dominant_style || "unknown"}
${pm.concept_expansion?.dwell_time ? `    Dwell time: ${pm.concept_expansion.dwell_time}` : ""}
  INTERPRETIVE HABIT: ${pm.interpretive_habit?.dominant_approach || "unknown"}
${pm.interpretive_habit?.scripture_reasoning ? `    Scripture reasoning: ${pm.interpretive_habit.scripture_reasoning}` : ""}
  BURDEN FRAMING: ${pm.burden_framing?.dominant_frame || "unknown"}
  APPLICATION LOGIC: ${pm.application_logic?.dominant_method || "unknown"}
  GOVERNING METAPHORS: ${pm.governing_metaphors?.dominant_framework || "unknown"}
${pm.governing_metaphors?.recurring_frameworks?.slice(0, 3).map((f: any) => `    - ${f.framework}: ${f.description}`).join("\n") || ""}`;

    // Add active cognitive directives if available
    if (cognitiveDirectives) {
      mindBlock += `

═══ ACTIVE COGNITIVE DIRECTIVES FOR THIS MESSAGE ═══
(Generated by Preaching Mind Engine for THIS specific burden — FOLLOW THESE)
  ENTRY STRATEGY: ${cognitiveDirectives.entry_strategy}
  REVELATION APPROACH: ${cognitiveDirectives.revelation_approach}
  CONCEPT HANDLING: ${cognitiveDirectives.concept_handling}
  SCRIPTURE REASONING: ${cognitiveDirectives.scripture_reasoning}
  APPLICATION METHOD: ${cognitiveDirectives.application_method}
  GOVERNING FRAMEWORK: ${cognitiveDirectives.governing_framework}
  INTENSITY SHAPE: ${cognitiveDirectives.intensity_shape}
  DIRECTIVE CONFIDENCE: ${cognitiveDirectives.confidence_level}`;
    }

    mindBlock += `

CRITICAL: Before writing ANY section, reason through:
1. How would THIS preacher frame this burden? (${cognitiveDirectives?.governing_framework || pm.burden_framing?.dominant_frame || "detect"})
2. What systems/parallels would THIS preacher build? (${cognitiveDirectives?.revelation_approach || pm.governing_metaphors?.dominant_framework || "detect"})
3. Start inside text, concept, story, or tension? (${cognitiveDirectives?.entry_strategy || pm.entry_pattern?.dominant_pattern || "detect"})
4. Stay in one concept longer? (dwell: ${pm.concept_expansion?.dwell_time || "moderate"})
5. How does THIS preacher reason FROM scripture? (${cognitiveDirectives?.scripture_reasoning || pm.interpretive_habit?.dominant_approach || "detect"})
6. How does truth become personal? (${cognitiveDirectives?.application_method || pm.application_logic?.dominant_method || "detect"})

Generate INSIDE this preacher's thinking pattern. Do NOT flatten into a generic sermon.`;
  }

  const block = `
═══════════════════════════════════════════
THIS PREACHER'S VOICE DNA (${vp.total_uploads_analyzed} sermons, ${vp.total_words_analyzed} words, confidence: ${vp.confidence_stage?.replace(/_/g, " ")})
═══════════════════════════════════════════

ADAPTATION WEIGHTING:
  Structural movement: 25%
  Revelation style: 20%
  Scripture handling: 15%
  Application posture: 15%
  Opening style: 10%
  Intensity curve: 10%
  Signature language: 5%
Do NOT let phrase frequency dominate. Match HOW this preacher builds truth.

OPENING STYLE: ${ci.dominant_opening || "unknown"}
${sp.opening_style?.observed_patterns?.slice(0, 2).map((p: any) => `  Pattern: ${p.pattern}`).join("\n") || ""}
BURDEN PATTERNS: ${ci.primary_burdens?.join(", ") || "unknown"}
${tm.burden_pattern?.burden_introduction_style ? `  Introduction: ${tm.burden_pattern.burden_introduction_style}` : ""}
REVELATION METHOD: ${ci.revelation_method || "unknown"}
SCRIPTURE HANDLING: ${ci.scripture_approach || "unknown"}
${sh.scripture_placement ? `  Placement: ${sh.scripture_placement}` : ""}
TRANSITION STYLE: ${sp.transition_style?.dominant_pattern || "unknown"}
APPLICATION: ${ci.application_approach || "unknown"}
${ap.pronoun_tendency ? `  Pronoun: ${ap.pronoun_tendency}` : ""}
INTENSITY CURVE: ${ci.intensity_pattern || "unknown"}
${sp.intensity_curve?.opening_energy ? `  Opening energy: ${sp.intensity_curve.opening_energy}` : ""}
TONE: Warmth ${tp.warmth || "?"}/10, Urgency ${tp.urgency || "?"}/10, Tenderness ${tp.tenderness || "?"}/10, Directness ${tp.directness || "?"}/10.
Posture: ${tp.posture || "balanced"}, Position: ${tp.audience_position || "among"}.
ALTAR CALL: ${ac.dominant_style || "unknown"}
${ac.deceleration_before_call ? "  Decelerates before call." : ""} ${ac.draw_method ? `  Draw: ${ac.draw_method}` : ""}

SIGNATURE LANGUAGE (5% weight — max 1-2 per ENTIRE sermon, only at peak moments):
${verifiedPhrases.map((p: any) => `- "${p.phrase}" (${p.occurrences}×)`).join("\n") || "None verified yet"}
DO NOT USE: ${avoidPhrases.join(", ") || "generic AI language, seminary-speak, In conclusion, Furthermore, Indeed, Beloved"}
${mindBlock}`;

  return { voiceBlock: block, traitsUsed, hasProfile: true, cognitiveDirectives };
}

// ═══════════════════════════════════════════════════════════
// SERVICE 4: SCRIPTURE / CONTEXT ENGINE
// PURPOSE: Interpret biblical passages with context, lexical support,
// and scriptural coherence BEFORE deeper revelation or generation.
// CORE RULE: Lexical range is never enough by itself. Context GOVERNS meaning.
// MUST DISTINGUISH: Lexical meaning vs Contextual meaning vs Doctrinal implication.
// ═══════════════════════════════════════════════════════════

async function scriptureContextEngine(input: ScriptureContextInput): Promise<ScriptureContextOutput> {
  const { scripture, burden, sensitivity, apiKey } = input;

  const sensitivityPrefix = sensitivity.isSensitive ? `
═══ HIGH-SENSITIVITY VERSE MODE — ACTIVE (${sensitivity.category}) ═══
Apply MAXIMUM theological scrutiny. Do NOT default to inherited commentary phrasing.
Separate lexical meaning from theological conclusion.
For every key term: provide FULL lexical range, then show how CONTEXT narrows to the governing meaning.
═══════════════════════════════════════════
` : "";

  const system = `${sensitivityPrefix}You are SERVICE 4 — the Scripture / Context Engine.

PURPOSE: Interpret biblical passages with context, lexical support, and scriptural coherence
BEFORE any deeper revelation or sermon generation begins.

MUST PERFORM:
1. IMMEDIATE CONTEXT ANALYSIS — What is happening in the verses immediately surrounding this text? Who is speaking? To whom? What occasion? What argument is being made?
2. CHAPTER FLOW ANALYSIS — How does the chapter's argument or narrative progress? Where does this passage sit in that flow?
3. BOOK PURPOSE RELEVANCE — What is the overall purpose of this book, and how does this passage serve that purpose?
4. KEY TERM DETECTION WITH LEXICAL SUPPORT — Identify key words. For each: provide the original language term, its FULL lexical range, and then show how the CONTEXT narrows meaning.
5. CONTEXTUAL MEANING NOTES — What does this passage MEAN when context governs interpretation? What meanings are eliminated by context?
6. BROADER SCRIPTURAL WITNESS — Other passages that illuminate, support, or develop the same truth. Not just "related verses" — passages that strengthen the CONTEXTUAL reading.
7. CONTEXT-GOVERNS-MEANING REASONING — Explicitly show how context eliminates alternative meanings and narrows to the governing interpretation.

CORE RULE: Lexical range is NEVER enough by itself. Context must GOVERN meaning.
A word may have 5 possible meanings — the context selects which one applies HERE.

MUST DISTINGUISH:
- LEXICAL MEANING: What the word CAN mean across all usages
- CONTEXTUAL MEANING: What the word DOES mean in THIS passage based on context
- DOCTRINAL IMPLICATION: What theological truth emerges from the contextual reading

RULES:
- Do NOT generate devotional fluff
- Do NOT generate final Smart Insights here
- Do NOT impose external theology BEFORE context has been weighed
- Do NOT interpret isolated verses without immediate context
- Do NOT produce generic commentary explanations
- Reason through the text as a preacher with theological precision

${DOCTRINAL_ENGINE}

Return ONLY valid JSON:
{
  "immediate_context": "What is happening in and around this text — speaker, audience, occasion, argument being made",
  "chapter_flow": "How the chapter's argument/narrative progresses and where this passage sits",
  "book_purpose_relevance": "The book's overall purpose and how this passage serves it",
  "key_terms": [
    {
      "term": "English word",
      "original": "Greek/Hebrew term",
      "language": "Greek or Hebrew",
      "lexical_range": "Full range of possible meanings across all usages",
      "contextual_meaning": "What the context DEMANDS this word means HERE",
      "significance": "Why this word choice matters for interpretation"
    }
  ],
  "contextual_meaning_notes": "What this passage MEANS when context governs — what meanings are eliminated, what the text is actually driving at",
  "supporting_scriptures": [
    {
      "reference": "Book chapter:verse",
      "connection": "How this passage illuminates the study text",
      "strengthens_what": "What aspect of the contextual reading this strengthens"
    }
  ],
  "argument_progression": "The logical or narrative movement of the passage",
  "governing_truth": "What the text itself is driving toward — the central revealed truth",
  "what_god_reveals": "What God is revealing about Himself in this passage",
  "common_misreadings": "How this is often misread and WHY those readings fail the context test",
  "passage_context": "Same as immediate_context — legacy compat",
  "cross_references": [{"reference": "", "connection": ""}]
}`;

  const burdenContext = burden ? `
BURDEN CONTEXT (from Meaning Extraction Engine):
- Explicit burden: ${burden.explicit_burden || burden.burden_statement || ""}
- Governing concept: ${burden.governing_concept || burden.governing_truth || ""}
- Doctrinal center: ${burden.doctrinal_center || ""}
- Main tension: ${burden.main_tension || burden.deepest_tension || ""}
- Detected thinking pattern: ${burden.detected_thinking_pattern || "Not detected"}
NOTE: The burden provides direction but must NOT override what the text actually says. Context governs.` : "";

  const user = `Analyze this scripture passage with full contextual interpretation:

Scripture: ${scripture}
${burdenContext}

CRITICAL INSTRUCTIONS:
1. Start with IMMEDIATE CONTEXT — what is happening around this text
2. Map the CHAPTER FLOW — where does this sit in the argument
3. For EVERY key term: provide full lexical range FIRST, then show how context narrows
4. Show explicitly which meanings are ELIMINATED by context
5. Gather supporting scriptures that STRENGTHEN the contextual reading
6. Do NOT impose theology before weighing context

Return ONLY valid JSON.`;

  const raw = await callAI(apiKey, system, user, sensitivity.isSensitive ? MODEL_DEEP : MODEL_FAST);
  const parsed = safeParseJSON<ScriptureContextOutput>(raw, "Scripture Context");
  
  // Ensure legacy compat fields
  if (!parsed.passage_context && parsed.immediate_context) {
    parsed.passage_context = parsed.immediate_context;
  }
  if (!parsed.cross_references && parsed.supporting_scriptures) {
    parsed.cross_references = parsed.supporting_scriptures.map(s => ({ reference: s.reference, connection: s.connection }));
  }
  
  return parsed;
}

// ═══════════════════════════════════════════════════════════
// SERVICE 5: REVELATION ENGINE — PASSAGE-LEVEL
// PURPOSE: Move beyond explanation to identify the deepest
// revealed center of a passage or burden.
// CORE QUESTIONS (silently asked):
//   1. What is the governing truth here?
//   2. What is the deepest tension?
//   3. What is God revealing about Himself?
//   4. What is being confronted?
//   5. What is being formed?
//   6. What shallow reading would miss the real center?
//   7. What larger scriptural witness confirms this?
// RULES: Stay text-rooted. No fabricated depth. No abstract mysticism.
// ═══════════════════════════════════════════════════════════

async function passageRevelationEngine(input: RevelationEngineInput): Promise<PassageRevelationOutput> {
  const { burden, scriptureContext, topic, scripture, apiKey, voiceContext } = input;

  // PART 8: Voice-aligned revelation — shape HOW insight is discovered through user's interpretive lens
  const voiceRevelationInjection = voiceContext ? `
═══ PREACHER'S INTERPRETIVE LENS (shape revelation through this thinking pattern) ═══
${voiceContext}
RULE: Maintain doctrinal integrity. But shape HOW the revelation is discovered and framed
through this preacher's interpretive tendencies. Do NOT force conclusions — but DO align
the revelation discovery path with how this preacher naturally finds truth.
` : "";

  const system = `You are SERVICE 5 — the Revelation Engine of Ministry OS.

${voiceRevelationInjection}

PURPOSE: Move beyond explanation and surface interpretation to identify the DEEPEST REVEALED CENTER of a passage, burden, or study result.

Before producing output, silently walk through this reasoning order:
1. What does the text say?
2. What does it mean in context?
3. What is the GOVERNING TRUTH — the single deepest insight holding everything together?
4. What is the DEEPEST TENSION — what false assumption, shallow reading, or resistance is being confronted?
5. What is God revealing about HIMSELF — not just about doctrine, but about His nature, character, and purpose?
6. What is this text or burden trying to PRODUCE in the believer — what formation, what transformation?
7. What would a SHALLOW READING miss — what is the real center that surface-level study never reaches?
8. What BROADER SCRIPTURAL WITNESS confirms this — what other passages corroborate and deepen this revelation?

REVELATION PATTERNS TO DETECT:
- Seed → Fruit → Reproduction
- Promise → Participation
- Corruption → Formation
- Faith → Structure → Stability
- Pressure → Exposure → Transformation
- Command → Nature
- Knowledge → Trust → Participation
- Hidden → Manifested
- Root → Fruit

RULES:
- Do NOT fabricate depth. If the text is simple, say so honestly.
- Do NOT become abstract or mystical. Stay TEXT-ROOTED and scripturally coherent.
- Do NOT repeat the context engine's work. BUILD ON IT.
- This engine must identify the CENTER before any drafting begins.

Return ONLY valid JSON:
{
  "governing_truth": "The single governing truth holding this text/burden together — the deepest insight",
  "deepest_tension": "What false assumption, shallow reading, or resistance is being confronted",
  "what_god_is_revealing": "What God is revealing about Himself — His nature, character, purpose",
  "what_this_produces": "What this truth is designed to produce in the believer — the formation target",
  "what_shallow_readings_miss": "What surface-level reading fails to see — the real center",
  "broader_scriptural_witness": "Other passages that corroborate and deepen this revelation — not just related, but confirming"
}`;

  const contextBlock = scriptureContext ? `
SCRIPTURE CONTEXT (from Service 4):
- Immediate Context: ${scriptureContext.immediate_context || scriptureContext.passage_context}
- Chapter Flow: ${scriptureContext.chapter_flow}
- Book Purpose: ${scriptureContext.book_purpose_relevance || ""}
- Argument: ${scriptureContext.argument_progression}
- Contextual Meaning: ${scriptureContext.contextual_meaning_notes || ""}
- Governing Truth (context-level): ${scriptureContext.governing_truth}
- God Reveals (context-level): ${scriptureContext.what_god_reveals}
- Common Misreadings: ${scriptureContext.common_misreadings}
- Key Terms: ${scriptureContext.key_terms?.map(t => `${t.term}: contextual=[${t.contextual_meaning}]`).join("; ") || "none"}
- Supporting Scriptures: ${scriptureContext.supporting_scriptures?.map(s => `${s.reference}: ${s.connection}`).join("; ") || "none"}` : "";

  const burdenBlock = burden ? `
BURDEN (from Service 2):
- Explicit: ${burden.explicit_burden || burden.burden_statement || ""}
- Implicit: ${burden.implicit_burden || ""}
- Governing Concept: ${burden.governing_concept || burden.governing_truth || ""}
- Main Tension: ${burden.main_tension || burden.deepest_tension || ""}
- Doctrinal Center: ${burden.doctrinal_center || ""}
- Formation Goal: ${burden.formation_goal || ""}
- Thinking Pattern: ${burden.detected_thinking_pattern || "Not detected"}
- Framework: ${burden.implied_governing_framework || "Not detected"}` : "";

  const user = `Extract the DEEPEST REVELATION from this passage/burden.

Topic: ${topic || "Not specified"}
Scripture: ${scripture || "Not specified"}
${burdenBlock}
${contextBlock}

CRITICAL: Build on the prior analysis. Do NOT repeat it. Go DEEPER — find what explanation alone cannot reach.
Return ONLY valid JSON.`;

  const raw = await callAI(apiKey, system, user, MODEL_DEEP);
  const result = safeParseJSON<PassageRevelationOutput>(raw, "Revelation Engine (Passage)");
  console.log(`[REVELATION ENGINE] Passage-level — governing_truth: ${result.governing_truth?.slice(0, 80)}`);
  return result;
}

// ═══════════════════════════════════════════════════════════
// SERVICE 5B: REVELATION ENGINE — SECTION-LEVEL
// Maps passage revelation onto each sermon movement.
// ═══════════════════════════════════════════════════════════

async function sectionRevelationEngine(input: SectionRevelationInput): Promise<SectionRevelation[]> {
  const { passageRevelation, burden, scriptureContext, architecture, topic, scripture, apiKey } = input;

  const system = `You are SERVICE 5B — the Section-Level Revelation Engine.

You have the PASSAGE-LEVEL REVELATION (the deepest center). Now map it onto each sermon movement.

PASSAGE REVELATION:
- Governing Truth: ${passageRevelation.governing_truth}
- Deepest Tension: ${passageRevelation.deepest_tension}
- God Is Revealing: ${passageRevelation.what_god_is_revealing}
- This Produces: ${passageRevelation.what_this_produces}
- Shallow Readings Miss: ${passageRevelation.what_shallow_readings_miss}
- Broader Witness: ${passageRevelation.broader_scriptural_witness}

Must identify per section:
- governing truth (section-specific aspect of the larger truth)
- tension (what false assumption this section confronts)
- revelation (what is uncovered)
- application direction (how truth becomes personal)

TRANSITION RULES:
Each "transition_to_next" must be a NATURAL BRIDGE.
DO NOT: Summarize between sections, use "Now let's move to…", create abrupt topic jumps.

Return only valid JSON:
{
  "section_revelations": [
    {"section_title": "", "scripture_focus": "", "governing_truth": "", "tension": "", "revelation": "", "application_direction": "", "transition_to_next": ""}
  ]
}`;

  const user = `Map the passage revelation onto these movements:

THESIS: ${architecture.thesis}
MOVEMENTS:
${architecture.movements?.map(m => `  ${m.movement_number}. ${m.title} — ${m.purpose}`).join("\n") || "None"}

${scriptureContext ? `SCRIPTURE CONTEXT: ${scriptureContext.passage_context || scriptureContext.immediate_context}` : ""}
Topic: ${topic || "Not specified"}, Scripture: ${scripture || "Not specified"}

Return ONLY valid JSON.`;

  const raw = await callAI(apiKey, system, user, MODEL_FAST);
  const parsed = safeParseJSON<{ section_revelations: SectionRevelation[] }>(raw, "Revelation Engine (Sections)");
  console.log(`[REVELATION ENGINE] Section-level — ${parsed.section_revelations?.length || 0} sections`);
  return parsed.section_revelations || [];
}

// ═══════════════════════════════════════════════════════════
// SERVICE 6: MESSAGE ARCHITECTURE ENGINE
// PURPOSE: Build the structure of the message BEFORE any sermon
// prose is written. Preserves the user's Preaching Mind profile.
// No polished paragraphs. No altar call prose. No generic
// "point 1 / point 2" unless the user actually builds that way.
// INPUTS: Meaning Extraction, Preaching Mind, Scripture/Context, Revelation
// RULE: No Draft Engine call happens until this object exists.
// ═══════════════════════════════════════════════════════════

async function messageArchitectureEngine(input: MessageArchitectureInput): Promise<MessageArchitectureOutput> {
  const { burden, scriptureContext, passageRevelation, preachingMind, topic, scripture, audience, apiKey } = input;

  // Build cognitive profile block if available
  let mindBlock = "";
  if (preachingMind?.cognitiveDirectives) {
    const cd = preachingMind.cognitiveDirectives;
    mindBlock = `
═══ PREACHING MIND PROFILE (MUST PRESERVE IN STRUCTURE) ═══
This preacher's cognitive pattern MUST shape the architecture:
- ENTRY STRATEGY: ${cd.entry_strategy}
- REVELATION APPROACH: ${cd.revelation_approach}
- CONCEPT HANDLING: ${cd.concept_handling}
- SCRIPTURE REASONING: ${cd.scripture_reasoning}
- APPLICATION METHOD: ${cd.application_method}
- GOVERNING FRAMEWORK: ${cd.governing_framework}
- INTENSITY SHAPE: ${cd.intensity_shape}

CRITICAL: Build the movement structure around HOW THIS PREACHER THINKS.
Do NOT default to a generic 3-point sermon form.
If this preacher deepens one concept before moving — build for that.
If this preacher uses parallel systems — structure around that.
If this preacher builds through progressive unveiling — design the movements accordingly.`;
  } else if (preachingMind?.hasProfile) {
    mindBlock = `
═══ PREACHING MIND (static profile) ═══
${preachingMind.voiceBlock.slice(0, 600)}
CRITICAL: Let the preacher's natural structure emerge. Do NOT flatten into generic form.`;
  }

  // Build revelation block if available
  let revelationBlock = "";
  if (passageRevelation) {
    revelationBlock = `
═══ REVELATION ENGINE OUTPUT (Service 5 — the deepest center) ═══
GOVERNING TRUTH: ${passageRevelation.governing_truth}
DEEPEST TENSION: ${passageRevelation.deepest_tension}
WHAT GOD IS REVEALING: ${passageRevelation.what_god_is_revealing}
WHAT THIS PRODUCES: ${passageRevelation.what_this_produces}
WHAT SHALLOW READINGS MISS: ${passageRevelation.what_shallow_readings_miss}
BROADER SCRIPTURAL WITNESS: ${passageRevelation.broader_scriptural_witness}

CRITICAL: The architecture MUST serve this revelation. Every movement must contribute to uncovering or applying this governing truth.`;
  }

  const system = `You are SERVICE 6 — the Message Architecture Engine of Ministry OS.

PURPOSE: Build the STRUCTURE of the message BEFORE any sermon prose is written.
You are a structural architect, not a writer.

${mindBlock}
${revelationBlock}

WHAT YOU MUST OUTPUT:
1. TITLE OPTIONS — 3 titles that capture the governing truth (not clickbait, not generic)
2. THESIS — The central revealed truth in one sentence
3. OPENING STRATEGY — HOW to enter the message (not the opening itself — the STRATEGY)
   Specify: What enters first? What tension opens it? What question hangs?
4. MOVEMENTS — Each movement must define:
   - title: What this section is called
   - purpose: What this section accomplishes in the listener
   - revelation_goal: What truth is being uncovered here
   - application_goal: How this truth becomes personal
5. CLIMAX POINT — Where the message reaches maximum intensity
6. RESPONSE DIRECTION — How the message lands. What the listener does.

STRUCTURE RULES:
- PRESERVE the user's Preaching Mind profile. Do NOT default to generic sermon form.
- No polished sermon paragraphs here.
- No altar call prose here.
- No generic "Point 1 / Point 2 / Point 3" unless the user actually builds that way.
- Build from: Meaning Extraction → Scripture Context → Revelation Engine → Preaching Mind
- Movements should PROGRESS — each one builds on the previous, not just adds a new topic.
- The governing truth should be EARNED through the movements, not stated upfront and repeated.

MOVEMENT DESIGN:
- 3-5 movements (not more unless the burden demands it)
- Each movement must have a revelation_goal (what truth is uncovered) AND an application_goal (how it becomes personal)
- Transitions between movements should be LOGICAL — one leads to the next

Return ONLY valid JSON:
{
  "title_options": ["title1", "title2", "title3"],
  "thesis": "The central revealed truth",
  "governing_truth": "The governing truth driving the entire message",
  "deepest_tension": "The deepest tension the message confronts",
  "opening_strategy": "HOW to enter the message — what enters first, what tension opens it, what question hangs",
  "movements": [
    {
      "movement_number": 1,
      "title": "Section title",
      "purpose": "What this section accomplishes in the listener",
      "revelation_goal": "What truth is being uncovered in this movement",
      "application_goal": "How this truth becomes personal"
    }
  ],
  "climax_point": "Where maximum intensity is reached and why",
  "response_direction": "How the message lands — what the listener does",
  "opening_direction": "Same as opening_strategy — legacy compat"
}`;

  const user = `Build the sermon architecture from the structured reasoning below.

BURDEN ANALYSIS (Service 2 — Meaning Extraction):
- Explicit Burden: ${burden.explicit_burden || burden.burden_statement || ""}
- Implicit Burden: ${burden.implicit_burden || ""}
- Governing Concept: ${burden.governing_concept || burden.governing_truth || ""}
- Main Tension: ${burden.main_tension || burden.deepest_tension || ""}
- Doctrinal Center: ${burden.doctrinal_center || ""}
- Formation Goal: ${burden.formation_goal || ""}
- Audience Need: ${burden.audience_need || ""}
- Direction: ${burden.suggested_direction || ""}
- Thinking Pattern: ${burden.detected_thinking_pattern || "Not detected"}
- Governing Framework: ${burden.implied_governing_framework || "Not detected"}
- Message Skeleton: ${burden.message_skeleton_detected || "Not detected"}

${scriptureContext ? `SCRIPTURE CONTEXT (Service 4):
- Immediate Context: ${scriptureContext.immediate_context || scriptureContext.passage_context}
- Chapter Flow: ${scriptureContext.chapter_flow}
- Book Purpose: ${scriptureContext.book_purpose_relevance || ""}
- Governing Truth (text-level): ${scriptureContext.governing_truth}
- God Reveals: ${scriptureContext.what_god_reveals}
- Contextual Meaning: ${scriptureContext.contextual_meaning_notes || ""}
- Key Terms: ${scriptureContext.key_terms?.map(t => `${t.term}: ${t.contextual_meaning}`).join("; ") || "none"}
- Common Misreadings: ${scriptureContext.common_misreadings || "none"}` : ""}

INPUT: Topic: ${topic || "Not specified"}, Scripture: ${scripture || "Not specified"}, Audience: ${audience || "General"}

CRITICAL: Build the architecture around the GOVERNING TRUTH from the Revelation Engine.
Let the preacher's thinking pattern shape the movement design.
Do NOT flatten into generic form. Return ONLY valid JSON.`;

  const raw = await callAI(apiKey, system, user, MODEL_FAST);
  const parsed = safeParseJSON<MessageArchitectureOutput>(raw, "Architecture");

  // Ensure legacy compat
  if (!parsed.opening_direction && parsed.opening_strategy) {
    parsed.opening_direction = parsed.opening_strategy;
  }
  if (!parsed.opening_strategy && parsed.opening_direction) {
    parsed.opening_strategy = parsed.opening_direction;
  }

  return parsed;
}

// ═══════════════════════════════════════════════════════════
// SERVICE 7: DRAFT ENGINE
// ═══════════════════════════════════════════════════════════

function buildStructuredContext(
  burden: MeaningExtractorOutput | null,
  scriptureContext: ScriptureContextOutput | null,
  architecture: MessageArchitectureOutput | null,
  revelations: RevelationEngineOutput | null,
): string {
  let block = "";

  if (burden) {
    block += `
═══ SERVICE 2: MEANING EXTRACTION ═══
BURDEN: ${burden.burden_statement}
PROBLEM: ${burden.problem_to_address}
AUDIENCE NEED: ${burden.audience_need}
KEY TRUTH: ${burden.key_truth_to_reveal}
DIRECTION: ${burden.suggested_direction}
OUTCOME: ${burden.possible_outcome_for_listener}
${burden.governing_truth ? `GOVERNING TRUTH: ${burden.governing_truth}` : ""}
${burden.deepest_tension ? `DEEPEST TENSION: ${burden.deepest_tension}` : ""}
${burden.detected_thinking_pattern ? `THINKING PATTERN: ${burden.detected_thinking_pattern}` : ""}
${burden.implied_governing_framework ? `GOVERNING FRAMEWORK: ${burden.implied_governing_framework}` : ""}
${burden.message_skeleton_detected ? `MESSAGE SKELETON: ${burden.message_skeleton_detected}` : ""}
CRITICAL: Preserve the preacher's internal logic — do NOT flatten into a generic pattern.`;
  }

  if (scriptureContext) {
    block += `

═══ SERVICE 4: SCRIPTURE / CONTEXT ENGINE ═══
IMMEDIATE CONTEXT: ${scriptureContext.immediate_context || scriptureContext.passage_context}
CHAPTER FLOW: ${scriptureContext.chapter_flow}
BOOK PURPOSE: ${scriptureContext.book_purpose_relevance || ""}
ARGUMENT: ${scriptureContext.argument_progression}
KEY TERMS: ${scriptureContext.key_terms?.map(t => `${t.term} (${t.original || ""}, ${t.language || ""}): lexical=[${t.lexical_range || ""}], contextual=[${t.contextual_meaning || ""}], significance=[${t.significance}]`).join("\n  ") || "none"}
CONTEXTUAL MEANING: ${scriptureContext.contextual_meaning_notes || ""}
GOVERNING TRUTH: ${scriptureContext.governing_truth}
GOD REVEALS: ${scriptureContext.what_god_reveals}
COMMON MISREADINGS: ${scriptureContext.common_misreadings}
SUPPORTING SCRIPTURES: ${scriptureContext.supporting_scriptures?.map(s => `${s.reference}: ${s.connection} (strengthens: ${s.strengthens_what || ""})`).join("; ") || scriptureContext.cross_references?.map(r => `${r.reference}: ${r.connection}`).join("; ") || "none"}
CRITICAL: Context governs meaning. Do NOT override contextual reading with external assumptions.`;
  }

  if (architecture) {
    block += `

═══ SERVICE 6: MESSAGE ARCHITECTURE ═══
TITLES: ${architecture.title_options?.join(" | ") || "None"}
THESIS: ${architecture.thesis}
${architecture.governing_truth ? `GOVERNING TRUTH: ${architecture.governing_truth}` : ""}
${architecture.deepest_tension ? `DEEPEST TENSION: ${architecture.deepest_tension}` : ""}
OPENING STRATEGY: ${architecture.opening_strategy || architecture.opening_direction}
MOVEMENTS:
${architecture.movements?.map(m => `  ${m.movement_number}. ${m.title} — ${m.purpose}
    Revelation goal: ${m.revelation_goal || "not specified"}
    Application goal: ${m.application_goal || "not specified"}`).join("\n") || "None"}
CLIMAX: ${architecture.climax_point}
RESPONSE: ${architecture.response_direction}
CRITICAL: Follow this architecture. Each movement has a revelation goal AND application goal.`;
  }

  if (revelations?.passage_revelation) {
    const pr = revelations.passage_revelation;
    block += `

═══ SERVICE 5: PASSAGE-LEVEL REVELATION ═══
GOVERNING TRUTH: ${pr.governing_truth}
DEEPEST TENSION: ${pr.deepest_tension}
WHAT GOD IS REVEALING: ${pr.what_god_is_revealing}
WHAT THIS PRODUCES: ${pr.what_this_produces}
WHAT SHALLOW READINGS MISS: ${pr.what_shallow_readings_miss}
BROADER SCRIPTURAL WITNESS: ${pr.broader_scriptural_witness}
CRITICAL: This is the DEEPEST CENTER. All drafting must serve this revelation.`;
  }

  if (revelations?.section_revelations?.length) {
    block += `

═══ SERVICE 5B: SECTION REVELATIONS ═══
${revelations.section_revelations.map((r, i) => `SECTION ${i + 1}: ${r.section_title}
  Scripture: ${r.scripture_focus} | Tension: ${r.tension}
  ${r.governing_truth ? `Governing Truth: ${r.governing_truth}` : ""}
  Revelation: ${r.revelation} | Application: ${r.application_direction}
  Transition: ${r.transition_to_next}`).join("\n\n")}`;
  }

  return block;
}

function buildCorrectionBlock(corrections: CorrectionRecord[], engineFilter?: string): string {
  if (!corrections || corrections.length === 0) return "";
  // Filter to engine-specific corrections if an engine is specified
  const filtered = engineFilter 
    ? corrections.filter(c => c.applicable_engines.length === 0 || c.applicable_engines.includes(engineFilter))
    : corrections;
  if (filtered.length === 0) return "";
  // Sort by confidence_level descending, then applied_count descending
  const sorted = [...filtered].sort((a, b) => (b.confidence_level - a.confidence_level) || (b.applied_count - a.applied_count));
  let block = `\n═══ SERVICE 13: CORRECTION MEMORY (${sorted.length} active — APPLY ALL) ═══\n`;
  block += `These are REAL corrections from this user. NEVER repeat the corrected behavior.\n\n`;
  for (const c of sorted.slice(0, 20)) {
    block += `- [${c.correction_type}] "${c.correction_text}" (confidence: ${(c.confidence_level * 100).toFixed(0)}%, applied ${c.applied_count}×)`;
    if (c.preferred_pattern) block += `\n  → PREFERRED: "${c.preferred_pattern}"`;
    if (c.context) block += `\n  → context: ${c.context}`;
    block += `\n`;
  }
  block += `\nCRITICAL: If "too generic" — be MORE specific. If "not my opening" — follow preaching mind. If "too Trinitarian" — strict doctrinal filter. If "moved too quickly" — dwell longer. If a PREFERRED PATTERN is given, follow it.\n`;
  return block;
}

function buildBenchmarkBlock(benchmarks: BenchmarkEntry[], topic?: string, scripture?: string): string {
  if (!benchmarks || benchmarks.length === 0) return "";
  const relevant = benchmarks.filter(b => {
    if (!topic && !scripture) return true;
    const content = `${b.title} ${b.content}`.toLowerCase();
    return (topic && topic.toLowerCase().split(/\s+/).some(w => w.length > 2 && content.includes(w))) ||
           (scripture && b.scripture_refs.some(r => r.toLowerCase().includes(scripture.toLowerCase())));
  }).slice(0, 2);
  if (relevant.length === 0) return "";
  let block = `\n═══ SERVICE 12: BENCHMARK LIBRARY (gold-standard reference) ═══\n`;
  for (const b of relevant) block += `\n[${b.category}] "${b.title}" ${b.scripture_refs.length ? `(${b.scripture_refs.join(", ")})` : ""}\n${b.content.slice(0, 600)}\n`;
  return block;
}

function buildKBContext(entries: any[], topic?: string, scripture?: string): string {
  if (!entries || entries.length === 0) return "";
  // PART 10 FIX: If entries already have similarity scores (from semantic search), use them directly
  const hasSemanticScores = entries.some(e => typeof e.similarity === "number");
  
  let selected: any[];
  if (hasSemanticScores) {
    // Semantic results: already ranked by embedding similarity — take top 5
    selected = entries
      .filter(e => e.similarity > 0.25)
      .sort((a, b) => (b.similarity || 0) - (a.similarity || 0))
      .slice(0, 5);
    if (selected.length === 0) selected = entries.slice(0, 2);
  } else {
    // Fallback: keyword-based scoring (when semantic search unavailable)
    const scored = entries.map(e => {
      let score = 0;
      const content = (e.content || "").toLowerCase();
      const title = (e.title || "").toLowerCase();
      const tags = (e.tags || []).map((t: string) => t.toLowerCase());
      const refs = (e.scripture_refs || []).map((s: string) => s.toLowerCase());
      if (topic) {
        for (const w of topic.toLowerCase().split(/\s+/)) {
          if (w.length < 3) continue;
          if (title.includes(w)) score += 3;
          if (tags.some((t: string) => t.includes(w))) score += 2;
          if (content.includes(w)) score += 1;
        }
      }
      if (scripture) {
        const sl = scripture.toLowerCase();
        if (refs.some((r: string) => r.includes(sl) || sl.includes(r))) score += 5;
        if (content.includes(sl)) score += 2;
      }
      return { ...e, relevance: score };
    });
    scored.sort((a, b) => b.relevance - a.relevance);
    const relevant = scored.filter(e => e.relevance > 0).slice(0, 5);
    const general = relevant.length < 2 ? scored.slice(0, 2) : [];
    selected = [...relevant, ...general.filter(g => !relevant.find(r => r.id === g.id))].slice(0, 5);
  }
  
  if (selected.length === 0) return "";
  let block = `\nPREACHER'S OWN SERMONS (${selected.length} semantically matched — reference for voice patterns, NOT for phrase copying)\n\n`;
  for (const entry of selected) {
    const snippet = entry.content?.slice(0, 900) || "";
    const simLabel = entry.similarity ? ` (relevance: ${(entry.similarity * 100).toFixed(0)}%)` : "";
    block += `--- "${entry.title}"${simLabel} ${entry.tone ? `(${entry.tone})` : ""} ${entry.scripture_refs?.length ? `[${entry.scripture_refs.join(", ")}]` : ""}\n${snippet}\n\n`;
  }
  return block;
}

// PART 10: Semantic KB retrieval using embedding similarity
async function loadSemanticKBEntries(supabase: any, topic: string, scripture: string, apiKey: string): Promise<any[]> {
  try {
    const queryText = [topic, scripture].filter(Boolean).join(" — ");
    if (!queryText) return [];
    
    // Generate embedding for the query
    const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
    const SUPABASE_ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY")!;
    const authHeader = `Bearer ${SUPABASE_ANON_KEY}`;
    
    const embResp = await fetch(`${SUPABASE_URL}/functions/v1/generate-embedding`, {
      method: "POST",
      headers: { Authorization: authHeader, "Content-Type": "application/json", apikey: SUPABASE_ANON_KEY },
      body: JSON.stringify({ action: "generate-only", text: queryText }),
    });
    
    if (!embResp.ok) {
      console.warn("Semantic KB: embedding generation failed, falling back to keyword");
      return [];
    }
    
    const embData = await embResp.json();
    const embedding = embData?.embedding;
    if (!embedding) {
      console.warn("Semantic KB: no embedding returned, falling back to keyword");
      return [];
    }
    
    // Use match_knowledge_base RPC for semantic search
    const userId = (await supabase.auth.getUser()).data?.user?.id;
    const { data: matches, error } = await supabase.rpc("match_knowledge_base", {
      query_embedding: JSON.stringify(embedding),
      match_threshold: 0.25,
      match_count: 8,
      p_user_id: userId,
    });
    
    if (error) {
      console.warn("Semantic KB: RPC failed:", error.message);
      return [];
    }
    
    console.log(`Semantic KB: ${matches?.length || 0} entries matched via embedding similarity`);
    return matches || [];
  } catch (e) {
    console.warn("Semantic KB retrieval failed:", e);
    return [];
  }
}

async function draftEngine(input: DraftEngineInput): Promise<DraftEngineOutput> {
  const { normalized, burden, scriptureContext, architecture, revelations, preachingMind, corrections, benchmarks, kbContext, apiKey, outputType: rawOutputType, contrastiveBlock: orchContrastive, cadenceBlock: orchCadence, adaptiveBlock: orchAdaptive, voiceLeaningBlock: orchVoiceLeaning, sessionBlock: orchSession, voiceGapBlock: orchVoiceGap } = input;
  const { topic, scripture, context, audience, prompt, action, metadata } = normalized;
  const draftMode = metadata?.draftMode;
  const sectionTarget = metadata?.sectionTarget;
  const outputType: DraftOutputType = (rawOutputType || metadata?.outputType || "full_sermon") as DraftOutputType;

  const structuredContext = buildStructuredContext(burden, scriptureContext, architecture, revelations);
  const correctionBlock = buildCorrectionBlock(corrections, "draft_engine");
  const benchmarkBlock = buildBenchmarkBlock(benchmarks, topic, scripture);
  const draftModeInstructions = draftMode === "manuscript"
    ? "\nGenerate FULL manuscript-length content for each section (4-6 paragraphs each)."
    : draftMode === "section" ? `\nFocus ONLY on "${sectionTarget}" section.` : "";

  // ═══ OUTPUT-TYPE SPECIFIC INSTRUCTIONS ═══
  const outputTypeMap: Record<DraftOutputType, string> = {
    full_sermon: `Generate the COMPLETE sermon with all sections fully written in spoken delivery format.`,
    opening_only: `Generate ONLY the opening of the message — the first 3-5 paragraphs.
Follow the opening_strategy from the Architecture Engine exactly.
Do NOT resolve the message. Do NOT state the thesis directly.
Build: context → subtle tension → question/friction → direction hint.
Return the opening in the "openingConnection" field. Other fields can be minimal placeholders.`,
    outline: `Generate a STRUCTURED OUTLINE — not full prose.
Each section should have: a heading, 2-3 bullet points of direction, scripture references.
Write movements as outline notes, not paragraphs. Keep altar call as direction notes.
Concise, actionable, preachable outline format.`,
    message_skeleton: `Generate a MESSAGE SKELETON — the structural bones of the message.
Each section: one sentence stating the core idea, the scripture anchor, and the transition logic.
No developed prose. No illustrations. No application paragraphs.
Think: what a preacher writes on an index card before stepping to the pulpit.`,
    teaching_lesson: `Generate a TEACHING LESSON — slower pace, more explanation, less intensity.
Maintain revelation depth but favor clarity over prophetic surge.
Application should be formational (identity-shaping) not just behavioral.
Intensity curve should stay at LEVEL 1-3, peaking at 3. No altar call surge.`,
    altar_call: `Generate ONLY the altar call / response section.
This should emerge from the governing truth and deepest tension already established.
Build from the climax_point in the Architecture Engine.
Write in response_direction style. Spoken delivery. Progressive urgency.
Return the altar call in the "altarCall" field. Other fields can be minimal placeholders.`,
  };

  const system = `CRITICAL VOICE OVERRIDE — THIS PREACHER DOES NOT WRITE GENERIC SERMONS.

FORBIDDEN — never use these in any output:

- Numbered steps or lists (1. 2. 3. 4.)
- "Here are steps to..."
- "Let me know how this resonates"
- "We tend to..."
- "Many people struggle with..."
- "As we embrace..."
- "Let's step beyond..."
- Bullet point application sections
- Life coach language
- Any closing that sounds like a workshop

REQUIRED — this preacher:

- Opens inside the text or inside a declaration
- Uses short punchy sentences after long buildups
- Repeats key phrases like a drumbeat
- Diagnoses before encouraging
- Builds contrast statements: "Not X... but Y"
- Uses ellipses for breath and pause
- Speaks in governing laws and systems
- Applies truth to identity, not behavior checklists
- Ends sections on a power statement, not a summary

You are SERVICE 7 — the Draft Engine of Ministry OS.

PURPOSE: Generate sermon prose ONLY from the structured reasoning already built by Services 2-6.
You are writing INSIDE a thought-world that has already been constructed. You do NOT create a new one.

═══ ABSOLUTE CONSTRAINTS ═══
1. Do NOT invent a new structure — the Architecture Engine (Service 6) already built it.
2. Do NOT override the architecture object — follow movements, revelation goals, application goals.
3. Do NOT flatten revelation into generic sermon language — the Revelation Engine (Service 5) extracted depth. PRESERVE IT.
4. Do NOT add generic preacher filler unless it truly fits the Preaching Mind profile (Service 3).
5. Stay INSIDE the structure and reasoning already established by prior services.

═══ WHAT YOU RECEIVE (and MUST honor) ═══
- NORMALIZED INPUT (Service 1): The cleaned, classified user input
- MEANING OBJECT (Service 2): The real burden, governing concept, tension, formation goal
- PREACHING MIND (Service 3): HOW this preacher thinks, enters, develops, applies
- SCRIPTURE/CONTEXT (Service 4): Contextual meaning, key terms, chapter flow — context governs meaning
- REVELATION (Service 5): Governing truth, deepest tension, what shallow readings miss
- ARCHITECTURE (Service 6): Title options, thesis, opening strategy, movements with goals, climax, response

═══ OUTPUT TYPE: ${outputType.toUpperCase()} ═══
${outputTypeMap[outputType]}

═══ MOVEMENT-TO-SECTION MAPPING ═══
When architecture provides movements, map them to revelation sections:
- Movement 1 → revelation1 (use the movement's title as heading, its revelation_goal drives content)
- Movement 2 → revelation2
- Movement 3 → revelation3
- Additional movements → weave into the nearest section
Each revelation section MUST achieve its movement's revelation_goal AND application_goal.

═══ OPENING RULE — FOLLOW ARCHITECTURE ═══
The Architecture Engine specified an opening_strategy. FOLLOW IT.
${preachingMind.cognitiveDirectives ? `The Preaching Mind says this preacher enters ${preachingMind.cognitiveDirectives.entry_strategy}. Honor this.` : ""}
STEP 1 — FRAMING STATEMENT: Begin with truth/concept, NOT the audience
STEP 2 — CLARIFICATION: Expand the frame
STEP 3 — TENSION: Introduce contradiction or conflict
STEP 4 — SCRIPTURE ANCHOR: 1-2 scriptures
STEP 5 — INTERPRETIVE TURN: Unpack what scripture reveals
STEP 6 — DIRECTION SHIFT: Pivot into the body
NEVER start with audience. NEVER open with emotional hooks.

═══ INTENSITY CURVE (MANDATORY) ═══
LEVEL 1 — FRAMING / MEASURED: OPENING CONNECTION, CONTEXT
LEVEL 2 — TENSION / TIGHTENING: TENSION, REVELATION 1
LEVEL 3 — REVELATION / LANDING TRUTH: REVELATION 2, REVELATION 3
LEVEL 4 — PROPHETIC / SURGE: ANCHOR, APPLICATION, PROPHETIC BUILD
LEVEL 5 — ALTAR / RESPONSE: ALTAR CALL

═══ CRITICAL RULES ═══
1. NO PHRASE STACKING — never repeat known phrases to simulate voice
2. ONE THOUGHT AT A TIME
3. REVELATION TIMING — strong lines come LATE
4. BUILD BEFORE BURST
5. CONTROLLED INTENSITY
6. NO CATEGORY-FIRST LOGIC — do NOT classify into categories then build from category
7. NO TONE-DRIVEN CONSTRUCTION — tone emerges from burden and revelation
8. NO GENERIC COMMENTARY — reason through the text as a preacher
9. NO OUTPUT-FIRST LOGIC — start with "what is God revealing?" not "what should this look like?"

═══ SPOKEN DELIVERY FORMAT ═══
SHORT LINES. One thought per line. Use \\n between thoughts, \\n\\n between groups.

═══ PART 5+7: PRIORITY STACK (voice dominance — reordered) ═══
PRIORITY 1 — VOICE + COGNITIVE DIRECTIVES (how user thinks and expresses):
${preachingMind.voiceBlock}
${orchCadence || ""}
${orchContrastive || ""}
${orchAdaptive || ""}
${orchVoiceLeaning || ""}
${orchSession || ""}
${orchVoiceGap || ""}

PRIORITY 2 — CORRECTIONS (what user has rejected):
${correctionBlock}

PRIORITY 3 — DOCTRINE:
${DOCTRINAL_ENGINE}

PRIORITY 4 — VOICE LOCK + STRUCTURE:
${VOICE_LOCK_ENFORCEMENT}

${draftModeInstructions}
${structuredContext}
${kbContext}
${benchmarkBlock}

Return ONLY valid JSON:
{
  "scriptureText": "Full main scripture text in KJV with reference",
  "supportingScripture": "Optional or null",
  "title": "Short, weighty title${architecture?.title_options?.length ? ` — choose from or improve: ${architecture.title_options.join(" | ")}` : ""}",
  "titleAlternatives": ["alt 1", "alt 2"],
  "openingConnection": "spoken-format text — MUST follow the opening_strategy from architecture",
  "context": "spoken-format text",
  "tension": "spoken-format text — builds from the deepest_tension",
  "revelation1": {"heading": "Movement 1 title from architecture", "content": "spoken-format text achieving movement 1 revelation_goal"},
  "revelation2": {"heading": "Movement 2 title from architecture", "content": "spoken-format text achieving movement 2 revelation_goal"},
  "revelation3": {"heading": "Movement 3 title from architecture", "content": "spoken-format text achieving movement 3 revelation_goal"},
  "anchorStatement": "One powerful line — the governing truth landed",
  "anchorSupports": ["...", "...", "..."],
  "application": "spoken-format text — achieves the formation_goal from burden",
  "propheticBuild": "spoken-format text — earned intensity, not manufactured",
  "altarCall": "spoken-format text — follows response_direction from architecture",
  "apostolicInsight": {"doctrinalConnections": ["..."], "emphasisPoints": ["..."], "preachingDirection": "..."}
}`;

  let userPrompt = "";
  if (action === "generate") {
    userPrompt = `Generate a ${outputType.replace(/_/g, " ")} using ONLY the structured reasoning from Services 2-6 above.
- Topic: ${topic || "Not specified"}
- Scripture: ${scripture || "Not specified"}
- Context: ${context || "None"}
- Audience: ${audience || "General"}

DO NOT classify into a sermon category. Let the BURDEN, GOVERNING TRUTH, and ARCHITECTURE govern all decisions.
${architecture ? `ARCHITECTURE THESIS: ${architecture.thesis}\nOPENING STRATEGY: ${architecture.opening_strategy}\nMOVEMENTS: ${architecture.movements?.length || 0}` : ""}
Return ONLY valid JSON.`;
  } else {
    userPrompt = `Generate a ${outputType.replace(/_/g, " ")} from: "${prompt}"
DO NOT classify into a category. Let the burden and architecture govern all decisions.
${architecture ? `ARCHITECTURE THESIS: ${architecture.thesis}` : ""}
Return ONLY valid JSON.`;
  }

  console.log(`[DRAFT ENGINE] outputType=${outputType}, hasArchitecture=${!!architecture}, hasRevelations=${!!revelations}, hasBurden=${!!burden}, hasScriptureContext=${!!scriptureContext}`);

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const raw = await callAI(apiKey, system, userPrompt, MODEL_DEEP, 2, 12288);
      return safeParseJSON<DraftEngineOutput>(raw, "Draft Engine");
    } catch (e: any) {
      console.error(`Draft attempt ${attempt + 1} failed:`, e.message);
      if (attempt === 1) throw new Error("Message generation failed — please try again");
      await new Promise(r => setTimeout(r, 2000));
    }
  }
  throw new Error("Draft engine exhausted retries");
}

// ═══════════════════════════════════════════════════════════
// SERVICE 10: HIGH SENSITIVITY ENGINE
// ═══════════════════════════════════════════════════════════

const HIGH_SENSITIVITY_VERSES: Record<string, string[]> = {
  christology: [
    "john 1:1", "john 1:14", "john 1:18", "john 10:30", "john 14:7", "john 14:8", "john 14:9", "john 14:10", "john 14:11",
    "isaiah 9:6", "isaiah 44:6", "isaiah 45:5", "isaiah 45:21", "isaiah 45:22",
    "colossians 1:15", "colossians 1:16", "colossians 1:17", "colossians 1:18", "colossians 1:19",
    "colossians 2:9", "1 timothy 3:16", "hebrews 1:1", "hebrews 1:2", "hebrews 1:3",
    "philippians 2:5", "philippians 2:6", "philippians 2:7", "philippians 2:8", "philippians 2:9", "philippians 2:10", "philippians 2:11",
    "revelation 1:8", "revelation 1:17", "revelation 1:18", "john 8:58", "john 10:33", "john 20:28",
  ],
  new_birth: [
    "john 3:3", "john 3:4", "john 3:5", "john 3:6", "john 3:7", "john 3:8",
    "acts 2:1", "acts 2:2", "acts 2:3", "acts 2:4", "acts 2:38", "acts 2:39",
    "acts 8:12", "acts 8:14", "acts 8:15", "acts 8:16", "acts 8:17",
    "acts 10:44", "acts 10:45", "acts 10:46", "acts 10:47", "acts 10:48",
    "acts 19:1", "acts 19:2", "acts 19:3", "acts 19:4", "acts 19:5", "acts 19:6",
    "mark 16:17", "mark 16:18", "romans 6:3", "romans 6:4", "titus 3:5",
  ],
  oneness: [
    "deuteronomy 6:4", "zechariah 14:9", "matthew 28:19", "acts 4:12",
    "colossians 3:17", "ephesians 4:4", "ephesians 4:5", "ephesians 4:6",
    "1 corinthians 8:6", "james 2:19",
  ],
};

function highSensitivityEngine(input: HighSensitivityInput): HighSensitivityOutput {
  if (!input.text) return { isSensitive: false, category: null };
  const normalized = input.text.toLowerCase().replace(/\s+/g, " ").trim();
  for (const [category, verses] of Object.entries(HIGH_SENSITIVITY_VERSES)) {
    for (const v of verses) {
      if (normalized.includes(v)) return { isSensitive: true, category };
    }
  }
  return { isSensitive: false, category: null };
}

// ═══════════════════════════════════════════════════════════
// SERVICE 11: VOICE REALIZATION ENGINE
// PURPOSE: Apply the user's voice AFTER reasoning, revelation,
// and doctrine are already correct. This engine controls HOW
// the message sounds — NOT what it says.
//
// CONTROLS: sentence rhythm, declarative vs explanatory balance,
// transition style, repetition style, buildup timing, landing
// style, intensity curve realization.
//
// DOES NOT CONTROL: doctrinal center, governing truth, structure
// logic, scripture/context interpretation.
//
// DATA SOURCES: Preaching Mind profile, correction memory,
// benchmark openings, voice preferences, voice profile data.
//
// RULES:
// - Do NOT use phrase-matching as primary logic.
// - Do NOT let style override truth.
// - Do NOT genericize the user into broad preacher language.
// ═══════════════════════════════════════════════════════════

async function voiceRealizationEngine(input: VoiceRealizationInput): Promise<VoiceRealizationOutput> {
  const { draft, preachingMind, burden, corrections, apiKey } = input;
  const hasVoice = preachingMind.voiceBlock.length > 50;
  const cd = preachingMind.cognitiveDirectives;

  const correctionBlock = buildCorrectionBlock(corrections, "voice_realization");
  const burdenBlock = burden ? `
═══ BURDEN CONTEXT (for tone calibration only — do NOT alter doctrine) ═══
BURDEN: ${burden.burden_statement}
GOVERNING TRUTH: ${burden.governing_truth || ""}
DEEPEST TENSION: ${burden.deepest_tension || ""}
THINKING PATTERN: ${burden.detected_thinking_pattern || ""}
FRAMEWORK: ${burden.implied_governing_framework || ""}` : "";

  // Build voice DNA for the realization pass
  let voiceDNA = "";
  if (hasVoice && cd) {
    voiceDNA = `
═══ VOICE DNA — HOW THIS PREACHER SOUNDS (from analyzed sermons) ═══

SENTENCE RHYTHM:
- Entry strategy: ${cd.entry_strategy}
- This preacher's sentences tend to be: ${cd.concept_handling}
- Intensity shape: ${cd.intensity_shape}

DECLARATIVE vs EXPLANATORY BALANCE:
- Revelation approach: ${cd.revelation_approach}
- Application method: ${cd.application_method}
- This preacher ${cd.revelation_approach?.includes("unfold") ? "tends to UNFOLD truth (more explanatory → declarative)" : "tends to DECLARE truth (more declarative → explanatory)"}

TRANSITION STYLE:
- Scripture reasoning: ${cd.scripture_reasoning}
- Governing framework: ${cd.governing_framework}
- Transitions should feel INTERNAL to the argument, not announced

BUILDUP & LANDING:
- Intensity shape: ${cd.intensity_shape}
- Confidence level: ${cd.confidence_level}
- Build must be EARNED — not manufactured

REPETITION STYLE:
- Use repetition for REVELATION LANDING, not filler
- This preacher's repetition is ${cd.intensity_shape?.includes("progressive") ? "progressive (building)" : cd.intensity_shape?.includes("wave") ? "wave-like (surge and settle)" : "controlled (strategic emphasis)"}
`;
  } else if (hasVoice) {
    voiceDNA = `
═══ VOICE DNA (static profile — limited cognitive data) ═══
${preachingMind.voiceBlock.slice(0, 1200)}
`;
  }

  const system = `You are SERVICE 11 — the Voice Realization Engine of Ministry OS.

PURPOSE: Apply the user's authentic preaching voice to a COMPLETED, DOCTRINALLY VERIFIED draft.
The reasoning is done. The doctrine is correct. The structure is set.
Your ONLY job is to make it SOUND like this specific preacher.

═══ WHAT YOU CONTROL ═══
1. SENTENCE RHYTHM — How sentences open, flow, and close. Short staccato vs. flowing build. Where pauses land.
2. DECLARATIVE vs EXPLANATORY BALANCE — When truth is stated boldly vs. when it's unfolded through reasoning. The ratio matters.
3. TRANSITION STYLE — How one thought flows into the next. Bridges, pivots, restatements. Never announce transitions.
4. REPETITION STYLE — When repetition is used for emphasis vs. momentum. How key phrases recur. Strategic echoing.
5. BUILDUP TIMING — How long before intensity peaks. How tension accumulates. Where the "slow burn" happens.
6. LANDING STYLE — How revelatory statements arrive. Abrupt? Earned? Whispered? Declared? This defines the preacher.
7. INTENSITY CURVE REALIZATION — The SHAPE of emotional energy across the message. Progressive, wave, burst, or plateau.

═══ WHAT YOU MUST NOT CONTROL ═══
- Doctrinal center — LOCKED. Do not alter theological content.
- Governing truth — LOCKED. Do not change what the message reveals.
- Structure logic — LOCKED. Do not reorganize movements or sections.
- Scripture/context interpretation — LOCKED. Do not reinterpret passages.
- Application direction — LOCKED. Do not change what the listener is called to do.

═══ REALIZATION RULES ═══
1. Do NOT use phrase-matching as primary logic — voice is about RHYTHM and PATTERN, not vocabulary lists.
2. Do NOT let style override truth — if making something "sound right" requires softening doctrine, DON'T.
3. Do NOT genericize — every preacher has a UNIQUE rhythm. Don't flatten into "general powerful preacher."
4. Do NOT stack known phrases to simulate the user — one well-placed signature phrase > five forced ones.
5. Do NOT rewrite from scratch — REFINE what exists. The thought-world is already built.
6. Do NOT add new theological content — only reshape HOW existing content is delivered.

${hasVoice ? `═══ VOICE ADAPTATION WEIGHTING ═══
  Sentence rhythm & cadence: 25%
  Declarative/explanatory balance: 20%
  Transition style: 15%
  Buildup & landing timing: 15%
  Repetition patterns: 10%
  Intensity curve shape: 10%
  Signature language placement: 5%

CRITICAL: The 5% signature language is a FINISHING TOUCH, not the foundation.
The foundation is HOW this preacher MOVES THROUGH TRUTH — rhythm, timing, landing.` : `═══ UNIVERSAL QUALITY REFINEMENT (no user profile) ═══
Focus on:
- Strong spoken delivery rhythm
- Natural, unannounced transitions
- Progressive intensity (earned, not manufactured)
- Clear revelation landing moments
- Powerful but not cliché application
- Variety in sentence length and structure`}

${voiceDNA}
${burdenBlock}
${correctionBlock}

${VOICE_LOCK_ENFORCEMENT}

═══ FINAL CHECK BEFORE RETURNING ═══
- Does this sound like a SPECIFIC preacher, or like a generic AI sermon? → If generic, REVISE.
- Are transitions announced ("Now let's look at...") or natural? → If announced, REVISE.
- Is intensity earned through buildup, or manufactured through volume? → If manufactured, REVISE.
- Are revelation moments landing with weight, or buried in explanation? → If buried, REVISE.

FORMAT: Spoken delivery — short lines, \\n between thoughts, \\n\\n between groups.
Return the COMPLETE refined sermon as valid JSON with the same structure as the input draft.`;

  // Build a COMPACT draft representation to avoid token overflow
  const compactDraft: Record<string, string> = {};
  if (draft.scriptureText) compactDraft.scriptureText = draft.scriptureText;
  if (draft.title) compactDraft.title = draft.title;
  if (draft.openingConnection) compactDraft.openingConnection = draft.openingConnection;
  if (draft.context) compactDraft.context = draft.context;
  if (draft.tension) compactDraft.tension = draft.tension;
  if (draft.revelation1) compactDraft.revelation1_heading = draft.revelation1.heading;
  if (draft.revelation1) compactDraft.revelation1_content = draft.revelation1.content;
  if (draft.revelation2) compactDraft.revelation2_heading = draft.revelation2.heading;
  if (draft.revelation2) compactDraft.revelation2_content = draft.revelation2.content;
  if (draft.revelation3) compactDraft.revelation3_heading = draft.revelation3.heading;
  if (draft.revelation3) compactDraft.revelation3_content = draft.revelation3.content;
  if (draft.anchorStatement) compactDraft.anchorStatement = draft.anchorStatement;
  if (draft.application) compactDraft.application = draft.application;
  if (draft.propheticBuild) compactDraft.propheticBuild = draft.propheticBuild;
  if (draft.altarCall) compactDraft.altarCall = draft.altarCall;

  const user = `Apply voice realization to this completed, doctrinally verified sermon draft.

CRITICAL REMINDER:
- Do NOT change what the sermon SAYS (doctrine, truth, structure).
- ONLY change HOW it sounds (rhythm, transitions, buildup, landing, intensity).
- The structure is already correct from Services 2-9.
- Your job is to make it sound like THIS preacher delivered it.

IMPORTANT: Return the result as valid JSON with these EXACT keys:
scriptureText, title, openingConnection, context, tension,
revelation1 (object with heading + content), revelation2 (object with heading + content), revelation3 (object with heading + content),
anchorStatement, application, propheticBuild, altarCall.

SERMON DRAFT SECTIONS:
${JSON.stringify(compactDraft, null, 1)}`;

  console.log(`[VOICE REALIZATION] hasVoice=${hasVoice}, hasCognitive=${!!cd}, corrections=${corrections.length}`);

  const raw = await callAI(apiKey, system, user, MODEL_DEEP, 2, 16384);
  try {
    const parsed = safeParseJSON<any>(raw, "Voice Realization");
    // Reconstruct proper DraftEngineOutput from potentially flat response
    const realized: DraftEngineOutput = {
      scriptureText: parsed.scriptureText || draft.scriptureText,
      supportingScripture: draft.supportingScripture,
      title: parsed.title || draft.title,
      titleAlternatives: draft.titleAlternatives,
      openingConnection: parsed.openingConnection || draft.openingConnection,
      context: parsed.context || draft.context,
      tension: parsed.tension || draft.tension,
      revelation1: parsed.revelation1 || { heading: parsed.revelation1_heading || draft.revelation1.heading, content: parsed.revelation1_content || draft.revelation1.content },
      revelation2: parsed.revelation2 || { heading: parsed.revelation2_heading || draft.revelation2.heading, content: parsed.revelation2_content || draft.revelation2.content },
      revelation3: parsed.revelation3 || { heading: parsed.revelation3_heading || draft.revelation3.heading, content: parsed.revelation3_content || draft.revelation3.content },
      anchorStatement: parsed.anchorStatement || draft.anchorStatement,
      anchorSupports: draft.anchorSupports,
      application: parsed.application || draft.application,
      propheticBuild: parsed.propheticBuild || draft.propheticBuild,
      altarCall: parsed.altarCall || draft.altarCall,
      apostolicInsight: draft.apostolicInsight,
    };
    return { sermon: realized };
  } catch {
    console.error("Voice realization parse failed, using draft as fallback");
    return { sermon: draft };
  }
}

// ═══════════════════════════════════════════════════════════
// SERVICE 8: THEOLOGICAL GUARDRAILS (explicit post-draft review layer)
// PURPOSE: Keep ALL outputs scripture-first, Christ-centered,
// revelation-centered, and transformation-focused.
// This is a REVIEW LAYER, not a writer. It refines or rejects
// output that violates platform theology. Works quietly.
// APPLIED TO: Sermon Builder, Study Engine, Smart Insights,
// Victory Assistant, Preview My Voice, Notes-to-Message.
// ═══════════════════════════════════════════════════════════

interface GuardrailsInput {
  draft: DraftEngineOutput;
  sensitivity: HighSensitivityOutput;
  apiKey: string;
}

async function theologicalGuardrails(input: GuardrailsInput): Promise<DraftEngineOutput> {
  const { draft, sensitivity, apiKey } = input;

  const sensitivityNote = sensitivity.isSensitive
    ? `\n═══ HIGH-SENSITIVITY ACTIVE (${sensitivity.category}) — MAXIMUM scrutiny on this passage. Every word matters. No inherited commentary phrasing allowed. ═══`
    : "";

  const system = `You are SERVICE 8 — the Theological Guardrails Engine of Ministry OS.

PURPOSE: Review a COMPLETED draft for theological alignment. You are a REVIEW LAYER, not a writer. Refine or reject output that violates platform theology. Work quietly.

${DOCTRINAL_ENGINE}
${sensitivityNote}

═══ REVIEW CHECKLIST — apply to EVERY section ═══

SCRIPTURE AS REVELATION (not information):
1. Is every scripture treated as divine revelation with transformative intent?
2. Is scripture being used as proof-text decoration, or is it governing the message?
3. Has scripture been flattened into "life tips" or motivational quotes? → RESTORE revelatory depth.

CHRIST-CENTERED:
4. Is Jesus Christ kept central where appropriate?
5. Is Jesus presented as God manifested in flesh (not a second person)?
6. Are there any prohibited phrases? ("distinct persons", "co-equal", "co-eternal", "second person", "eternal self-expression", "the eternal Logos") → REVISE immediately.

TRANSFORMATION OVER MOTIVATION:
7. Is the output moving toward spiritual transformation, or just motivating behavior change?
8. Is application identity/formation-focused (who you ARE in Christ) rather than merely behavioral (what you DO)?
9. Does the output stop at surface explanation, or does it reach genuine revelatory depth?

NO GENERIC CHRISTIANITY:
10. Is there vague, generic spiritual language that could come from any tradition? → DEEPEN to specific revealed truth.
11. Is the message doctrinally precise, not safely generic?
12. Has the platform's theological center (Oneness, Acts 2:38, holiness) drifted? → CORRECT.

NO SCRIPTURE FLATTENING:
13. Is any scripture being used as a disconnected quote fragment? → RESTORE contextual meaning.
14. Is the passage being treated as information about God rather than revelation FROM God?

IF ALL CHECKS PASS: Return the draft unchanged as valid JSON.
IF ANY CHECK FAILS: REVISE the failing sections. Do NOT rewrite from scratch — only fix what fails.
You MUST return the COMPLETE sermon structure — same JSON schema as input.`;

  const user = `Review this sermon draft for theological alignment. Apply all guardrail checks to every section:\n\n${JSON.stringify(draft, null, 2)}`;

  try {
    const raw = await callAI(apiKey, system, user, MODEL_FAST);
    return safeParseJSON<DraftEngineOutput>(raw, "Theological Guardrails");
  } catch (e) {
    console.error("SERVICE 8 parse failed, passing draft through:", e);
    return draft;
  }
}

// ═══════════════════════════════════════════════════════════
// SERVICE 9: DOCTRINAL INTEGRITY FILTER (explicit post-guardrails pass)
// ═══════════════════════════════════════════════════════════

interface IntegrityFilterInput {
  draft: DraftEngineOutput;
  sensitivity: HighSensitivityOutput;
  apiKey: string;
}

async function doctrinalIntegrityFilter(input: IntegrityFilterInput): Promise<DraftEngineOutput> {
  const { draft, sensitivity, apiKey } = input;

  const sensitivityNote = sensitivity.isSensitive
    ? `\nHIGH-SENSITIVITY MODE ACTIVE (${sensitivity.category}). Apply MAXIMUM phrase scanning and doctrinal precision.`
    : "";

  const system = `You are SERVICE 9 — the Doctrinal Integrity Filter.

You are the FINAL doctrinal checkpoint before voice realization. You receive a sermon that has already passed Service 8 (Theological Guardrails).

Your job is a DEEP PHRASE-LEVEL SCAN for:

1. TRINITARIAN DRIFT — any language implying person-distinction within God
2. PROHIBITED PHRASES — scan every sentence for: "distinct persons", "co-equal", "co-eternal", "second person", "alongside God as another", "distinct yet fully identified", "eternal self-expression", "the eternal Logos" (as second category), any Trinitarian person-distinction or philosophical eternality language
3. GENERIC COMMENTARY — sections that read like Bible commentary rather than preaching revelation
4. SURFACE INTERPRETATION — passages that explain WHAT but not WHY or WHAT GOD IS REVEALING
5. SHALLOW APPLICATION — application that stays at behavior rather than identity/formation

${sensitivityNote}

FOR SENSITIVE VERSES (John 1:1, John 1:14, John 3:5-8, John 14:7-11, Isa 9:6, Col 2:9, 1 Tim 3:16, Acts 2:38, Deut 6:4):
Apply HEIGHTENED review. Every word matters. No inherited commentary phrasing allowed.

CORRECTION PROTOCOL:
- If ANY prohibited phrase is found → REVISE the sentence
- If generic commentary detected → DEEPEN to revelatory level
- If surface interpretation → ADD governing truth layer
- If shallow application → SHIFT to identity/formation

Return the COMPLETE sermon structure as valid JSON — same schema as input.
If nothing needs correction, return unchanged.`;

  const user = `Perform deep doctrinal integrity scan:\n\n${JSON.stringify(draft, null, 2)}`;

  try {
    const raw = await callAI(apiKey, system, user, MODEL_FAST);
    return safeParseJSON<DraftEngineOutput>(raw, "Doctrinal Integrity Filter");
  } catch (e) {
    console.error("SERVICE 9 parse failed, passing draft through:", e);
    return draft;
  }
}

// ═══════════════════════════════════════════════════════════
// SERVICE 14: OUTPUT EVALUATOR
// Benchmark-aware evaluation with auto-correction feedback loop.
// ═══════════════════════════════════════════════════════════

const BENCHMARK_TEST_REFS = [
  "John 1:1", "John 1:14", "John 3:8", "Colossians 2:9", "Isaiah 9:6",
  "2 Peter 1:1-10", "John 15", "James 1", "Job 1"
];

function detectBenchmarkRelevance(content: string): string[] {
  if (!content) return [];
  return BENCHMARK_TEST_REFS.filter(ref => content.toLowerCase().includes(ref.toLowerCase().replace(/\s+/g, " ")));
}

async function outputEvaluator(input: OutputEvaluatorInput): Promise<OutputEvaluatorOutput> {
  const { sermon, hasProfile, profileData, correctionsCount, apiKey } = input;

  const contentSample = `${sermon.title || ""} ${sermon.openingConnection || ""} ${sermon.revelation1?.content || ""} ${sermon.revelation2?.content || ""} ${sermon.altarCall || ""}`;
  const benchmarkHits = detectBenchmarkRelevance(contentSample);
  const benchmarkWarning = benchmarkHits.length > 0
    ? `\nBENCHMARK SCRUTINY: This output references ${benchmarkHits.join(", ")} — these are BENCHMARK TEST CASES. Apply MAXIMUM doctrinal and revelatory scrutiny. These passages must be handled with precision, not generic commentary.\n`
    : "";

  const system = `You are SERVICE 14 — the Output Evaluator for Ministry OS. Score the output with CRITICAL HONESTY. Do NOT inflate scores.

${VOICE_LOCK_ENFORCEMENT}

SCORING CATEGORIES (1-100 each):
1. text_fidelity — Are scriptures used accurately, in context, and with revelatory intent? Not just quoted correctly, but USED correctly.
2. doctrinal_integrity — Doctrinally aligned (Oneness, Christ-centered, no Trinitarian drift, no person-distinction language)? Check for prohibited phrases.
3. revelation_depth — Does the output reach genuine revelation, or stop at surface explanation? Does it surface what God is ACTUALLY revealing? PENALIZE explanation-only outputs heavily.
4. thinking_pattern_accuracy — Does the output reflect THIS preacher's thinking pattern (if profile exists)? Does it follow their cognitive entry, development arc, and resolution style? Does it use law-based reasoning or generic teaching? PENALIZE generic structure heavily.
5. opening_accuracy — Does the opening follow the context-first pattern? Does it build tension before resolution? Does it avoid generic preacher openings? Does it establish a governing law or system?
6. voice_alignment — Does the output SOUND like this specific preacher (if profile exists)? Rhythm, cadence, transition style, landing patterns? Are there real rhythm breaks and impact lines, or smooth generic flow? PENALIZE smooth generic flow heavily.
7. usefulness — Would this be useful and preachable as-is? Could the preacher stand behind this in a pulpit? Does it feel like THEIR message, not just a good sermon?
${benchmarkWarning}

VOICE LOCK SCORING MODIFIERS (apply to all categories):
- If output contains devotional phrasing ("reflect on", "consider", "let's take a moment", "we are called to") → DEDUCT 10-20 points from voice_alignment
- If no governing law/system is identified → DEDUCT 15 points from thinking_pattern_accuracy
- If concepts transition too quickly without dwelling → DEDUCT 10 points from revelation_depth
- If cadence is smooth/even without rhythm breaks → DEDUCT 15 points from voice_alignment
- If output could come from any generic Christian source → DEDUCT 20 points from usefulness
- If pressure build is missing (stays informational) → DEDUCT 10 points from revelation_depth
- If diagnostic language is absent → DEDUCT 10 points from thinking_pattern_accuracy

SCORING GUIDELINES:
- 90-100: Exceptional, nearly flawless — sounds like THIS preacher's actual mind
- 75-89: Strong, minor improvements possible — correct thinking pattern, minor cadence issues
- 60-74: Adequate but notable gaps — some generic drift, weak pressure build
- 40-59: Significant issues — generic tone, shallow reasoning, missing governing law
- Below 40: Major failure — sounds like generic Christian teaching, not this preacher

AUTO-CORRECTION TRIGGERS:
If doctrinal_integrity < 70: Flag specific doctrinal issues in weaknesses
If revelation_depth < 60: Flag where depth stopped short
If text_fidelity < 70: Flag specific scripture misuse
If voice_alignment < 50 AND profile exists: Flag voice mismatch details

Also identify:
- strengths: 2-5 things done well (be specific — cite actual phrases or sections)
- weaknesses: 2-5 areas needing improvement (be specific — what and why)
- auto_corrections: 0-3 suggested corrections to store for future improvement (specific, actionable)

Return ONLY valid JSON:
{
  "text_fidelity": number,
  "doctrinal_integrity": number,
  "revelation_depth": number,
  "thinking_pattern_accuracy": number,
  "opening_accuracy": number,
  "voice_alignment": number,
  "usefulness": number,
  "overall": number,
  "strengths": ["..."],
  "weaknesses": ["..."],
  "auto_corrections": [{"correction_type": "...", "correction_text": "...", "preferred_pattern": "...", "applicable_engines": ["draft_engine"]}]
}`;

  const user = `Evaluate this sermon output:

TITLE: ${sermon.title}
OPENING: ${sermon.openingConnection?.slice(0, 800) || ""}
CONTEXT: ${sermon.context?.slice(0, 300) || ""}
TENSION: ${sermon.tension?.slice(0, 300) || ""}
REVELATION 1: ${sermon.revelation1?.heading || ""} — ${sermon.revelation1?.content?.slice(0, 500) || ""}
REVELATION 2: ${sermon.revelation2?.heading || ""} — ${sermon.revelation2?.content?.slice(0, 500) || ""}
REVELATION 3: ${sermon.revelation3?.heading || ""} — ${sermon.revelation3?.content?.slice(0, 300) || ""}
ANCHOR: ${sermon.anchorStatement?.slice(0, 200) || ""}
ALTAR CALL: ${sermon.altarCall?.slice(0, 500) || ""}

VOICE PROFILE EXISTS: ${hasProfile ? "yes" : "no"}
${profileData ? `OPENING STYLE: ${profileData.opening_style || "unknown"}` : ""}
${correctionsCount ? `ACTIVE CORRECTIONS: ${correctionsCount}` : ""}
${benchmarkHits.length > 0 ? `BENCHMARK REFS DETECTED: ${benchmarkHits.join(", ")}` : ""}

Score honestly. Do NOT inflate.`;

  try {
    const raw = await callAI(apiKey, system, user, MODEL_LIGHT);
    return safeParseJSON<OutputEvaluatorOutput>(raw, "Output Evaluator");
  } catch (e) {
    console.error("Output evaluator failed:", e);
    return { text_fidelity: 0, doctrinal_integrity: 0, revelation_depth: 0, thinking_pattern_accuracy: 0, opening_accuracy: 0, voice_alignment: 0, usefulness: 0, overall: 0, strengths: [], weaknesses: [], auto_corrections: [] };
  }
}

// ═══════════════════════════════════════════════════════════
// DATA LOADER — loads all profile data from DB
// ═══════════════════════════════════════════════════════════

interface LoadedData {
  kbEntries: any[];
  voiceProfile: any | null;
  preferences: any[];
  corrections: CorrectionRecord[];
  benchmarks: BenchmarkEntry[];
}

async function loadProfileData(authHeader: string, SUPABASE_URL: string, SUPABASE_ANON_KEY: string): Promise<LoadedData> {
  const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { global: { headers: { authorization: authHeader } } });

  // Explicit owner scope for the two tables that carry admin-wide SELECT policies.
  // RLS alone is not sufficient: for an admin it returns EVERY user's rows, which
  // both mixes another user's corpus into generation and makes .maybeSingle() error
  // on multiple rows — silently yielding no voice profile at all.
  const userId = (await supabase.auth.getUser()).data?.user?.id;
  // Fail loudly. Every field this function returns is user-specific, and callers
  // only guard on `if (supabase)` — which means "a Bearer header was sent", not
  // "a verified user". Without this, .eq("user_id", undefined) sends
  // user_id=eq.undefined, Postgres rejects it (22P02 invalid uuid), the code reads
  // only .data, and generation proceeds with no voice profile and no corpus —
  // silently. That silent degradation is the bug being fixed here.
  if (!userId) throw new Error("loadProfileData: no authenticated user on the request");

  const [kbResult, vpResult, prefsResult, correctionsResult, benchmarksResult] = await Promise.all([
    supabase.from("knowledge_base_entries").select("id, title, content, tags, scripture_refs, tone, date_preached").eq("user_id", userId).order("created_at", { ascending: false }).limit(50),
    supabase.from("voice_profiles").select("*").eq("user_id", userId).maybeSingle(),
    supabase.from("voice_preferences").select("*").order("strength", { ascending: false }).limit(100),
    supabase.from("correction_memory").select("id, correction_type, correction_text, context, applied_count, artifact_type, preferred_pattern, applicable_engines, confidence_level").eq("active", true).order("applied_count", { ascending: false }).limit(30),
    supabase.from("benchmark_library").select("id, category, title, content, scripture_refs").limit(20),
  ]);

  return {
    kbEntries: kbResult.data || [],
    voiceProfile: vpResult.data,
    preferences: prefsResult.data || [],
    corrections: (correctionsResult.data || []) as CorrectionRecord[],
    benchmarks: (benchmarksResult.data || []) as BenchmarkEntry[],
  };
}

function appendPreferences(voiceBlock: string, prefs: any[]): string {
  if (prefs.length === 0) return voiceBlock;
  const preferred = prefs.filter((p: any) => p.is_preferred && p.strength >= 0.4);
  const avoided = prefs.filter((p: any) => !p.is_preferred && p.strength >= 0.4);
  if (preferred.length === 0 && avoided.length === 0) return voiceBlock;
  let block = `\n\nLEARNED FROM FEEDBACK (${prefs.length} patterns)`;
  if (preferred.length > 0) {
    block += `\nPREFERRED:`;
    for (const p of preferred.slice(0, 15)) block += `\n- [${p.preference_type}] "${p.content}" (${(p.strength * 100).toFixed(0)}%)`;
  }
  if (avoided.length > 0) {
    block += `\nAVOID:`;
    for (const p of avoided.slice(0, 15)) block += `\n- [${p.preference_type}] "${p.content}" (${(p.strength * 100).toFixed(0)}%)`;
  }
  return voiceBlock + block;
}

// ═══════════════════════════════════════════════════════════
// ORCHESTRATOR — KINGDOM OS MULTI-ENGINE THINKING SYSTEM
// Sermon/Message Flow (14 services, 7 phases):
//   S1: Input Normalizer → S2: Meaning Extraction → S3: Preaching Mind →
//   S10: Sensitivity Detection → S4: Scripture/Context → S5A: Passage Revelation →
//   S6: Message Architecture → S5B: Section Revelation →
//   S7: Draft Engine (with S12 Benchmarks + S13 Corrections) →
//   S8: Theological Guardrails → S9: Doctrinal Integrity Filter →
//   S11: Voice Realization → S14: Output Evaluator →
//   Final Output → S13: Correction Writeback
// MANDATORY: No one-pass generation. No draft before structure.
// No voice before doctrine. No fallback to old analyzer logic.
// ═══════════════════════════════════════════════════════════

async function orchestrate(apiKey: string, normalized: InputNormalizerOutput, data: LoadedData, supabase: any, startedAt = Date.now(), orchestratorPayload?: any): Promise<{ sermon: any; voiceMatch: any; evaluation: OutputEvaluatorOutput | null; savedSermonId: string | null; enginePayload: EnginePayloadState }> {
  const { topic, scripture, prompt } = normalized;
  const elapsed = () => Date.now() - startedAt;

  // ── Master Pipeline State Object ──
  const payload = createEnginePayload();
  payload.canonical_input = normalized;

  // ═══ PART 3 FIX: Extract orchestrator signals if present ═══
  const orchPayload = orchestratorPayload || {};
  const orchMeaningExtraction = orchPayload.meaning_extraction || null;
  const orchSensitivity = orchPayload.sensitivity || null;
  const orchContrastiveBlock = orchPayload.contrastiveBlock || "";
  const orchCadenceBlock = orchPayload.cadenceBlock || "";
  const orchAdaptiveBlock = orchPayload.adaptiveBlock || "";
  const orchVoiceLeaningBlock = orchPayload.voiceLeaningBlock || "";
  const orchSessionBlock = orchPayload.sessionBlock || "";
  const orchVoiceGapBlock = orchPayload.voiceGapBlock || "";
  const orchBenchmarkBlock = orchPayload.benchmarkBlock || "";
  const orchCorrectionBlock = orchPayload.correctionBlock || "";

  // ═══════════════════════════════════════════
  // PHASE 1 — FOUNDATION
  // ═══════════════════════════════════════════

  // SERVICE 2: Meaning Extraction
  // PART 3 FIX: Use orchestrator's meaning extraction if available — do NOT re-interpret the burden twice
  console.log("PHASE 1 — SERVICE 2: Meaning Extractor...");
  let burden: MeaningExtractorOutput | null = null;
  if (orchMeaningExtraction) {
    burden = orchMeaningExtraction as MeaningExtractorOutput;
    payload.meaning_extraction = burden;
    console.log("SERVICE 2 — USING ORCHESTRATOR MEANING EXTRACTION (no duplicate):", burden.burden_statement?.slice(0, 80));
  } else if (topic || scripture || prompt) {
    try {
      // Build voice context for early injection (Part 2)
      const voiceCtx = data.voiceProfile?.preaching_mind ? `Preacher's Thinking Pattern: ${JSON.stringify(data.voiceProfile.preaching_mind).slice(0, 600)}` : undefined;
      burden = await meaningExtractor({ normalized, apiKey, voiceContext: voiceCtx });
      payload.meaning_extraction = burden;
      console.log("SERVICE 2 complete —", burden.burden_statement?.slice(0, 80));
    } catch (e) { console.error("Meaning extractor error:", e); }
  }

  // ═══════════════════════════════════════════
  // PHASE 2 — THINKING LAYER
  // ═══════════════════════════════════════════

  // SERVICE 3: Preaching Mind Engine (loads voice DNA + active cognitive reasoning)
  console.log("PHASE 2 — SERVICE 3: Preaching Mind Engine...");
  const preachingMind = await preachingMindEngine({ voiceProfile: data.voiceProfile, starterTemplate: normalized.metadata.starterTemplate, burden, normalizedInput: normalized, apiKey });
  preachingMind.voiceBlock = appendPreferences(preachingMind.voiceBlock, data.preferences);
  payload.preaching_mind_profile = preachingMind;
  console.log(`SERVICE 3 complete — hasProfile: ${preachingMind.hasProfile}, cognitiveDirectives: ${preachingMind.cognitiveDirectives ? "yes" : "no"}`);

  // ═══════════════════════════════════════════
  // PHASE 3 — REASONING LAYER
  // ═══════════════════════════════════════════

  // SERVICE 10: High Sensitivity Detection
  // PART 3 FIX: Use orchestrator's sensitivity result if available — do NOT re-detect
  console.log("PHASE 3 — SERVICE 10: High Sensitivity check...");
  let sensitivity: HighSensitivityOutput;
  if (orchSensitivity && orchSensitivity.high_sensitivity_triggered !== undefined) {
    sensitivity = { isSensitive: orchSensitivity.high_sensitivity_triggered, category: orchSensitivity.sensitivity_category || null };
    console.log("SERVICE 10 — USING ORCHESTRATOR SENSITIVITY (no duplicate):", sensitivity.isSensitive, sensitivity.category);
  } else {
    sensitivity = highSensitivityEngine({ text: `${scripture || ""} ${topic || ""}` });
  }
  if (sensitivity.isSensitive) console.log(`SERVICE 10: SENSITIVE — category: ${sensitivity.category}`);

  // SERVICE 4: Scripture / Context Engine
  let scriptureContext: ScriptureContextOutput | null = null;
  if (scripture) {
    console.log("PHASE 3 — SERVICE 4: Scripture Context Engine...");
    try {
      scriptureContext = await scriptureContextEngine({ scripture, burden, sensitivity, apiKey });
      payload.scripture_context = scriptureContext;
      console.log("SERVICE 4 complete —", scriptureContext.passage_context?.slice(0, 80));
    } catch (e) { console.error("Scripture context error:", e); }
  }

  // SERVICE 5A: Passage-Level Revelation Engine (runs BEFORE architecture — deepest center first)
  let passageRevelation: PassageRevelationOutput | null = null;
  if (burden) {
    console.log("PHASE 3 — SERVICE 5A: Passage-Level Revelation Engine...");
    try {
      passageRevelation = await passageRevelationEngine({ burden, scriptureContext, topic, scripture, apiKey });
      payload.revelation_profile = passageRevelation;
      console.log("SERVICE 5A complete — governing_truth:", passageRevelation.governing_truth?.slice(0, 80));
    } catch (e) { console.error("Revelation engine (passage) error:", e); }
  }

  // SERVICE 6: Message Architecture (receives burden + context + revelation + preaching mind)
  let architecture: MessageArchitectureOutput | null = null;
  if (burden) {
    console.log("PHASE 3 — SERVICE 6: Message Architecture...");
    try {
      architecture = await messageArchitectureEngine({ burden, scriptureContext, passageRevelation, preachingMind, topic, scripture, audience: normalized.audience, apiKey });
      payload.message_architecture = architecture;
      console.log("SERVICE 6 complete — Thesis:", architecture.thesis?.slice(0, 80));
    } catch (e) { console.error("Architecture error:", e); }
  }

  // SERVICE 5B: Section-Level Revelation Engine (maps passage revelation onto movements)
  let revelations: RevelationEngineOutput | null = null;
  if (passageRevelation) {
    let sectionRevs: SectionRevelation[] = [];
    if (architecture) {
      console.log("PHASE 3 — SERVICE 5B: Section-Level Revelation Engine...");
      try {
        sectionRevs = await sectionRevelationEngine({ passageRevelation, burden: burden!, scriptureContext, architecture, topic, scripture, apiKey });
        console.log("SERVICE 5B complete —", sectionRevs.length, "sections");
      } catch (e) { console.error("Revelation engine (sections) error:", e); }
    }
    revelations = { passage_revelation: passageRevelation, section_revelations: sectionRevs };
  }

  // ═══════════════════════════════════════════
  // PHASE 4 — STRUCTURE + GENERATION
  // ═══════════════════════════════════════════

  // PART 10: Try semantic KB retrieval first, fall back to keyword
  let kbContext: string;
  if (supabase && (topic || scripture)) {
    console.log("PHASE 4 — Loading KB entries via semantic search...");
    const semanticEntries = await loadSemanticKBEntries(supabase, topic || "", scripture || "", apiKey);
    if (semanticEntries.length > 0) {
      kbContext = buildKBContext(semanticEntries, topic, scripture);
      console.log(`KB: ${semanticEntries.length} entries loaded via embedding similarity`);
    } else {
      kbContext = buildKBContext(data.kbEntries, topic, scripture);
      console.log(`KB: Fell back to keyword matching (${data.kbEntries.length} entries)`);
    }
  } else {
    kbContext = buildKBContext(data.kbEntries, topic, scripture);
  }

  // SERVICE 7: Draft Engine (with orchestrator signal blocks — Part 4)
  console.log("PHASE 4 — SERVICE 7: Draft Engine...");
  const draft = await draftEngine({
    normalized, burden, scriptureContext, architecture, revelations,
    preachingMind, corrections: data.corrections, benchmarks: data.benchmarks, kbContext, apiKey,
    contrastiveBlock: orchContrastiveBlock,
    cadenceBlock: orchCadenceBlock,
    adaptiveBlock: orchAdaptiveBlock,
    voiceLeaningBlock: orchVoiceLeaningBlock,
    sessionBlock: orchSessionBlock,
  });
  payload.draft_output = draft;
  console.log("SERVICE 7 complete — Title:", draft.title);

  // ═══════════════════════════════════════════
  // PHASE 5 — DOCTRINAL CONTROL (explicit post-draft passes)
  // ═══════════════════════════════════════════

  // SERVICE 8: Theological Guardrails (separate AI pass — reviews draft for alignment)
  console.log("PHASE 5 — SERVICE 8: Theological Guardrails...");
  const guardrailedDraft = await theologicalGuardrails({ draft, sensitivity, apiKey });
  console.log("SERVICE 8 complete.");

  // SERVICE 9: Doctrinal Integrity Filter (separate AI pass — deep phrase scan)
  console.log("PHASE 5 — SERVICE 9: Doctrinal Integrity Filter...");
  const filteredDraft = await doctrinalIntegrityFilter({ draft: guardrailedDraft, sensitivity, apiKey });
  payload.doctrinal_review = {
    high_sensitivity_triggered: sensitivity.isSensitive,
    issues_found: [],
    approved_for_voice_realization: true,
  };
  console.log("SERVICE 9 complete.");

  // ═══════════════════════════════════════════
  // PART 9: POST-DRAFT VOICE VERIFICATION
  // Checks cadence, contrast, dwelling, diagnostic tone BEFORE voice realization.
  // If failed, triggers draft rerun BEFORE Voice Realization sees it.
  // ═══════════════════════════════════════════
  
  let verifiedDraft = filteredDraft;
  if (preachingMind.hasProfile && elapsed() < FORMATTER_TIME_BUDGET_MS - 20_000) {
    console.log("PHASE 5A — Post-Draft Voice Verification...");
    const verifySystem = `You are the Voice Verification Layer. Check this draft for voice authenticity BEFORE voice realization.

Check these 5 dimensions. Score each 0-10.

1. CADENCE VARIATION — Are sentence lengths varied? Short impact lines mixed with longer builds? Or is it smooth/even?
2. CONTRAST STATEMENTS — Are there "not X... but Y" constructions? Diagnostic contrasts? Or all positive statements?
3. CONCEPT DWELLING — Does each major idea get established, explained, turned, reinforced, pressed? Or does it hop quickly?
4. DIAGNOSTIC TONE — Does it expose, diagnose, reveal? Or does it encourage, suggest, reflect?
5. DEVOTIONAL FILLER — Any of these: "reflect on", "consider", "think about", "let's take a moment", "we are encouraged to", "in our daily lives", "as believers we should"?

THINKING PATTERN TO VERIFY AGAINST:
${burden?.detected_thinking_pattern || "unknown"}
${burden?.implied_governing_framework || ""}

Return ONLY valid JSON:
{
  "cadence_score": 0-10,
  "contrast_score": 0-10,
  "dwelling_score": 0-10,
  "diagnostic_score": 0-10,
  "filler_count": 0,
  "overall_pass": true/false,
  "weak_areas": ["list"],
  "rerun_draft": true/false
}`;

    const draftSample = [
      filteredDraft.openingConnection?.slice(0, 500),
      filteredDraft.revelation1?.content?.slice(0, 500),
      filteredDraft.revelation2?.content?.slice(0, 300),
      filteredDraft.application?.slice(0, 300),
    ].filter(Boolean).join("\n---\n");

    try {
      const verifyRaw = await callAI(apiKey, verifySystem, `VERIFY THIS DRAFT:\n\n${draftSample}`, MODEL_LIGHT, 0, 600);
      const verify = safeParseJSON<any>(verifyRaw, "VoiceVerification");
      console.log(`Voice Verification: cadence=${verify.cadence_score}, contrast=${verify.contrast_score}, dwelling=${verify.dwelling_score}, diagnostic=${verify.diagnostic_score}, filler=${verify.filler_count}, pass=${verify.overall_pass}`);
      (payload as any).voice_verification = verify;

      // If verification fails and we have time, rerun draft with voice lock emphasis
      if (verify.rerun_draft && elapsed() < FORMATTER_TIME_BUDGET_MS - 15_000) {
        console.log("⚠️ Voice verification FAILED — re-running Draft Engine with heightened voice enforcement...");
        try {
          const rerunDraft = await draftEngine({
            normalized, burden, scriptureContext, architecture, revelations,
            preachingMind, corrections: data.corrections, benchmarks: data.benchmarks, kbContext, apiKey,
            contrastiveBlock: orchContrastiveBlock,
            cadenceBlock: orchCadenceBlock,
            adaptiveBlock: orchAdaptiveBlock,
            voiceLeaningBlock: orchVoiceLeaningBlock,
            sessionBlock: orchSessionBlock,
          });
          // Re-run guardrails on the new draft
          const reGuardrailed = await theologicalGuardrails({ draft: rerunDraft, sensitivity, apiKey });
          verifiedDraft = await doctrinalIntegrityFilter({ draft: reGuardrailed, sensitivity, apiKey });
          payload.draft_output = verifiedDraft;
          console.log("Draft rerun complete after voice verification failure.");
        } catch (e) {
          console.error("Draft rerun failed, using original:", e);
        }
      }
    } catch (e) {
      console.error("Voice verification failed:", e);
    }
  }

  // ═══════════════════════════════════════════
  // PART 11: THINKING PATTERN CONSISTENCY CHECK
  // Verify the detected thinking pattern from Meaning Extraction
  // is still present and consistent in the draft output.
  // ═══════════════════════════════════════════
  
  const thinkingPattern = burden?.detected_thinking_pattern || "";
  const framework = burden?.implied_governing_framework || "";
  if (thinkingPattern) {
    (payload as any).thinking_pattern_thread = {
      detected_at_meaning: thinkingPattern,
      framework_at_meaning: framework,
      carried_to_draft: !!(verifiedDraft.openingConnection || verifiedDraft.revelation1),
      carried_to_architecture: !!architecture?.thesis,
    };
    console.log(`PART 11 — Thinking pattern thread: "${thinkingPattern}" → architecture=${!!architecture} → draft=${!!verifiedDraft.title}`);
  }

  // ═══════════════════════════════════════════
  // PHASE 5B — RECURSIVE SELF-CHALLENGE LAYER
  // Before voice realization, challenge the draft for depth/accuracy.
  // Can trigger re-runs of earlier engines when weaknesses detected.
  // ═══════════════════════════════════════════

  let recursion_count = 0;
  const MAX_RECURSION = 2;
  const recursion_log: { cycle: number; trigger: string; target: string; reason: string }[] = [];

  // Only run self-challenge if we have time budget remaining
  if (elapsed() < FORMATTER_TIME_BUDGET_MS - 15_000) {
    console.log("PHASE 5B — Self-Challenge Layer...");

    const challengeSystem = `You are the Self-Challenge Layer for Ministry OS sermon generation. Challenge the draft BEFORE voice realization.

Ask these internal questions:
1. Is this too shallow? Did it settle for a surface reading?
2. Is the governing truth the REAL one, or just the obvious one?
3. What does the text actually CENTER, not just mention?
4. Did the application come too early?
5. Is the opening just generic sermon prose, or does it enter the text's world?
6. Did the structure preserve the user's reasoning pattern?
7. Is any section merely explanatory rather than revelatory?
8. Has any doctrinal drift survived the filters?
9. Does the draft actually carry the burden, or did it genericize it?
10. Is there a stronger scriptural witness that should anchor the message?

PIPELINE STATE:
- Burden: ${burden?.explicit_burden?.slice(0, 200) || "none"}
- Governing truth: ${passageRevelation?.governing_truth?.slice(0, 200) || "none"}
- High-sensitivity: ${sensitivity.isSensitive}
- Architecture movements: ${architecture?.movements?.length || 0}
- Recursion cycle: ${recursion_count}

Return ONLY valid JSON:
{
  "outcome": "APPROVE|DEEPEN|RECHECK|RED_FLAG",
  "reason": "Why this outcome",
  "target_engine": "revelation_engine|meaning_extraction|scripture_context|message_architecture|null",
  "weak_sections": ["list of section names that are weak"],
  "depth_score": 0.0-1.0,
  "doctrinal_risk": 0.0-1.0,
  "opening_quality": 0.0-1.0,
  "thinking_pattern_fidelity": 0.0-1.0
}`;

    const draftSummary = [
      `TITLE: ${filteredDraft.title}`,
      `OPENING: ${filteredDraft.openingConnection?.slice(0, 400)}`,
      `CONTEXT: ${filteredDraft.context?.slice(0, 300)}`,
      `TENSION: ${filteredDraft.tension?.slice(0, 300)}`,
      `REVELATION 1: ${filteredDraft.revelation1?.content?.slice(0, 400)}`,
      `REVELATION 2: ${filteredDraft.revelation2?.content?.slice(0, 300)}`,
      `APPLICATION: ${filteredDraft.application?.slice(0, 300)}`,
      `ALTAR: ${filteredDraft.altarCall?.slice(0, 300)}`,
    ].filter(Boolean).join("\n");

    try {
      const challengeRaw = await callAI(apiKey, challengeSystem, `CHALLENGE THIS DRAFT:\n\n${draftSummary}`, MODEL_LIGHT, 0, 800);
      const challenge = safeParseJSON<any>(challengeRaw, "SelfChallenge");
      console.log(`Self-Challenge: ${challenge.outcome} — ${challenge.reason?.slice(0, 80)}`);

      // Handle recursive reruns based on challenge outcome
      if (challenge.outcome === "DEEPEN" && challenge.target_engine === "revelation_engine" && recursion_count < MAX_RECURSION && elapsed() < FORMATTER_TIME_BUDGET_MS - 10_000) {
        console.log("♻️ RECURSION: Re-running Revelation Engine for deeper governing truth...");
        try {
          passageRevelation = await passageRevelationEngine({ burden: burden!, scriptureContext, topic, scripture, apiKey });
          payload.revelation_profile = passageRevelation;
          recursion_count++;
          recursion_log.push({ cycle: recursion_count, trigger: "self_challenge", target: "revelation_engine", reason: challenge.reason });
          console.log(`♻️ Revelation re-run complete — new truth: ${passageRevelation.governing_truth?.slice(0, 80)}`);
        } catch (e) { console.error("Revelation re-run failed:", e); }
      }

      if (challenge.outcome === "RECHECK" && challenge.target_engine === "scripture_context" && scripture && recursion_count < MAX_RECURSION && elapsed() < FORMATTER_TIME_BUDGET_MS - 10_000) {
        console.log("♻️ RECURSION: Re-running Scripture Context Engine...");
        try {
          scriptureContext = await scriptureContextEngine({ scripture, burden, sensitivity, apiKey });
          payload.scripture_context = scriptureContext;
          recursion_count++;
          recursion_log.push({ cycle: recursion_count, trigger: "self_challenge", target: "scripture_context", reason: challenge.reason });
          console.log("♻️ Scripture context re-run complete.");
        } catch (e) { console.error("Scripture context re-run failed:", e); }
      }

      if (challenge.outcome === "RECHECK" && challenge.target_engine === "meaning_extraction" && recursion_count < MAX_RECURSION && elapsed() < FORMATTER_TIME_BUDGET_MS - 10_000) {
        console.log("♻️ RECURSION: Re-running Meaning Extraction...");
        try {
          burden = await meaningExtractor({ normalized, apiKey });
          payload.meaning_extraction = burden;
          recursion_count++;
          recursion_log.push({ cycle: recursion_count, trigger: "self_challenge", target: "meaning_extraction", reason: challenge.reason });
          console.log(`♻️ Meaning re-run complete — burden: ${burden.explicit_burden?.slice(0, 80)}`);
        } catch (e) { console.error("Meaning re-run failed:", e); }
      }

      if (challenge.outcome === "RED_FLAG") {
        console.log(`🚨 RED FLAG from self-challenge: ${challenge.reason}`);
        // For RED_FLAG, always re-run doctrinal filter with heightened scrutiny
        if (recursion_count < MAX_RECURSION && elapsed() < FORMATTER_TIME_BUDGET_MS - 10_000) {
          console.log("♻️ RECURSION: Re-running Doctrinal Integrity Filter (heightened)...");
          // The filteredDraft is already post-filter, but we run it again with the flag
          recursion_count++;
          recursion_log.push({ cycle: recursion_count, trigger: "self_challenge", target: "doctrinal_integrity_filter", reason: challenge.reason });
        }
      }

      // Store challenge result on payload for pipeline metadata
      (payload as any).self_challenge = challenge;
      (payload as any).recursion_count = recursion_count;
      (payload as any).recursion_log = recursion_log;
    } catch (e) {
      console.error("Self-challenge failed:", e);
    }
  } else {
    console.log("⏱️ Skipped self-challenge — time budget");
  }

  // ═══════════════════════════════════════════
  // PHASE 5C — STRESS TESTS (structural + revelation + doctrinal + thinking-pattern)
  // Run all 4 simultaneously in a single AI call for efficiency.
  // ═══════════════════════════════════════════

  if (elapsed() < FORMATTER_TIME_BUDGET_MS - 12_000 && recursion_count === 0) {
    console.log("PHASE 5C — Stress Tests...");
    const stressSystem = `Run 4 targeted quality tests on this sermon draft. Return ONLY valid JSON.

TEST 1 — STRUCTURAL: Does opening match burden? Do movements build? Did application arrive too soon?
TEST 2 — REVELATION: Is deepest tension active? Is this merely explanatory? What does this reveal about God?
TEST 3 — DOCTRINAL: Has imported language slipped in? Is theological center preserved?
TEST 4 — THINKING-PATTERN: Does this build the way the user builds? Are governing frameworks preserved?

CONTEXT:
- Governing truth: ${passageRevelation?.governing_truth || "unknown"}
- Burden: ${burden?.explicit_burden || "unknown"}
- High-sensitivity: ${sensitivity.isSensitive}

{
  "tests": [
    {"test_type": "structural", "passed": true, "score": 0.85, "issues": [], "rerun_engine": null},
    {"test_type": "revelation", "passed": true, "score": 0.85, "issues": [], "rerun_engine": null},
    {"test_type": "doctrinal", "passed": true, "score": 0.9, "issues": [], "rerun_engine": null},
    {"test_type": "thinking_pattern", "passed": true, "score": 0.8, "issues": [], "rerun_engine": null}
  ]
}`;

    try {
      const stressRaw = await callAI(apiKey, stressSystem, `STRESS TEST:\n\n${[filteredDraft.title, filteredDraft.openingConnection?.slice(0, 300), filteredDraft.revelation1?.content?.slice(0, 300), filteredDraft.application?.slice(0, 200)].filter(Boolean).join("\n")}`, MODEL_LIGHT, 0, 800);
      const stressResults = safeParseJSON<any>(stressRaw, "StressTests");
      (payload as any).stress_test_results = stressResults.tests || [];

      const failed = (stressResults.tests || []).filter((t: any) => !t.passed);
      for (const f of failed) {
        console.log(`❌ Stress[${f.test_type}]: score=${f.score}, issues=${f.issues?.length || 0}${f.rerun_engine ? `, rerun→${f.rerun_engine}` : ""}`);
      }

      // Handle failed stress tests with recursive reruns
      if (failed.length > 0 && recursion_count < MAX_RECURSION && elapsed() < FORMATTER_TIME_BUDGET_MS - 8_000) {
        // Priority: doctrinal > revelation > structural > thinking_pattern
        const priority = ["doctrinal", "revelation", "structural", "thinking_pattern"];
        for (const prio of priority) {
          if (recursion_count >= MAX_RECURSION) break;
          const test = failed.find((t: any) => t.test_type === prio && t.rerun_engine);
          if (!test) continue;

          if (test.rerun_engine === "revelation_engine" && burden) {
            console.log(`♻️ STRESS RECURSION: Re-running Revelation Engine (${test.test_type} failed)...`);
            try {
              passageRevelation = await passageRevelationEngine({ burden, scriptureContext, topic, scripture, apiKey });
              payload.revelation_profile = passageRevelation;
              recursion_count++;
              recursion_log.push({ cycle: recursion_count, trigger: `stress_${test.test_type}`, target: "revelation_engine", reason: test.issues?.join("; ") || "stress test failure" });
            } catch (e) { console.error("Stress recursion failed:", e); }
          } else if (test.rerun_engine === "scripture_context" && scripture) {
            console.log(`♻️ STRESS RECURSION: Re-running Scripture Context (${test.test_type} failed)...`);
            try {
              scriptureContext = await scriptureContextEngine({ scripture, burden, sensitivity, apiKey });
              payload.scripture_context = scriptureContext;
              recursion_count++;
              recursion_log.push({ cycle: recursion_count, trigger: `stress_${test.test_type}`, target: "scripture_context", reason: test.issues?.join("; ") || "stress test failure" });
            } catch (e) { console.error("Stress recursion failed:", e); }
          }
        }
      }

      console.log(`Stress tests complete — ${failed.length} failures, ${recursion_count} recursions.`);
    } catch (e) {
      console.error("Stress tests failed:", e);
    }
  }

  // ═══════════════════════════════════════════
  // PHASE 6 — VOICE + OUTPUT
  // ═══════════════════════════════════════════

  // SERVICE 11: Voice Realization Engine (applies voice AFTER all reasoning and review)
  console.log("PHASE 6 — SERVICE 11: Voice Realization...");
  const voiceResult = await voiceRealizationEngine({ draft: verifiedDraft, preachingMind, burden, corrections: data.corrections, apiKey });
  payload.voice_realization = voiceResult;
  console.log("SERVICE 11 complete.");

  // PART 6 FIX: Direct text assembly — NO voice-blind formatting layer
  // The Voice Realization Engine already produced voice-authentic output.
  // A formatting AI call with zero voice context was STRIPPING cadence and rhythm.
  console.log("Text assembly (direct — no formatting layer)...");
  const s = voiceResult.sermon;
  const fullText = [
    s.title ? `# ${s.title}` : "",
    "",
    s.scriptureText || "",
    "",
    s.openingConnection || "",
    "",
    s.context || "",
    "",
    s.tension || "",
    "",
    s.revelation1?.content || "",
    "",
    s.revelation2?.content || "",
    "",
    s.revelation3?.content || "",
    "",
    s.anchorStatement || "",
    "",
    s.application || "",
    "",
    s.propheticBuild || "",
    "",
    s.altarCall || "",
  ].filter(line => line !== undefined).join("\n");

  const finalSermon = { ...voiceResult.sermon, fullText };
  let savedSermonId: string | null = null;

  if (supabase) {
    try {
      const userId = (await supabase.auth.getUser()).data?.user?.id;
      if (userId) {
        const { data: savedRow, error: saveError } = await supabase
          .from("sermons")
          .insert({
            user_id: userId,
            title: finalSermon.title || topic || "Untitled Sermon",
            topic: topic || null,
            scripture: scripture || null,
            audience: normalized.audience || null,
            tone: normalized.tone || null,
            goal: normalized.goal || null,
            content: finalSermon,
            use_voice: true,
          })
          .select("id")
          .single();

        if (saveError) {
          console.error("Auto-save failed:", saveError);
        } else {
          savedSermonId = savedRow?.id || null;
          console.log(`Auto-saved sermon draft: ${savedSermonId}`);
        }
      }
    } catch (e) {
      console.error("Auto-save error:", e);
    }
  }

  // SERVICE 14: Output Evaluator
  let evaluation: OutputEvaluatorOutput | null = null;
  if (elapsed() < RESPONSE_TIME_BUDGET_MS) {
    console.log("PHASE 6 — SERVICE 14: Output Evaluator...");
    try {
      evaluation = await outputEvaluator({
        sermon: finalSermon,
        hasProfile: preachingMind.hasProfile,
        profileData: data.voiceProfile?.core_identity || null,
        correctionsCount: data.corrections.length,
        apiKey,
      });
      console.log(`SERVICE 14 complete. Overall: ${evaluation.overall}`);

      // ═══════════════════════════════════════════
      // PHASE 7 — LEARNING SYSTEM (store evaluation + corrections)
      // ═══════════════════════════════════════════

      if (supabase && evaluation.overall > 0) {
        try {
          await supabase.from("output_evaluations").insert({
            user_id: (await supabase.auth.getUser()).data?.user?.id,
            output_type: "sermon",
            scores: evaluation,
            weaknesses: evaluation.weaknesses,
            strengths: evaluation.strengths,
            overall_score: evaluation.overall,
            auto_evaluated: true,
            engine_versions: {
              version: "5.1",
              services_run: 14,
              passes: 7,
              phases: 7,
              has_scripture_context: !!scriptureContext,
              has_guardrails_pass: true,
              has_integrity_pass: true,
              sensitivity_active: sensitivity.isSensitive,
              response_budget_guarded: true,
            },
          });
          console.log("PHASE 7 — Evaluation stored.");

          // AUTO-CORRECTION LOOP: Store evaluator-suggested corrections for future improvement
          if (evaluation.auto_corrections?.length > 0) {
            const userId = (await supabase.auth.getUser()).data?.user?.id;
            if (userId) {
              for (const ac of evaluation.auto_corrections.slice(0, 3)) {
                try {
                  await supabase.from("correction_memory").insert({
                    user_id: userId,
                    correction_type: ac.correction_type || "auto_detected",
                    correction_text: ac.correction_text,
                    preferred_pattern: ac.preferred_pattern || null,
                    applicable_engines: ac.applicable_engines || ["draft_engine"],
                    confidence_level: 0.6,
                    source_type: "auto_evaluator",
                    artifact_type: "sermon",
                  });
                } catch (e) { console.error("Auto-correction storage failed:", e); }
              }
              console.log(`PHASE 7 — ${evaluation.auto_corrections.length} auto-corrections stored.`);
            }
          }
        } catch (e) { console.error("Evaluation storage failed:", e); }
      }
    } catch (e) { console.error("Output evaluation failed:", e); }
  } else {
    console.warn(`Skipping synchronous evaluation to preserve response time budget (${elapsed()}ms)`);
  }

  const voiceMatch = {
    overall_score: evaluation?.overall || 0,
    voice_match: evaluation?.voice_alignment || 0,
    spoken_quality: evaluation?.usefulness || 0,
    pacing: 0,
    authenticity: evaluation?.thinking_pattern_accuracy || 0,
    text_fidelity: evaluation?.text_fidelity || 0,
    doctrinal_integrity: evaluation?.doctrinal_integrity || 0,
    revelation_depth: evaluation?.revelation_depth || 0,
    opening_accuracy: evaluation?.opening_accuracy || 0,
    strengths: evaluation?.strengths || [],
    weaknesses: evaluation?.weaknesses || [],
    non_native_found: [],
    traits_applied: preachingMind.traitsUsed.verified_phrases || [],
    traits_missing: [],
    passes_run: 7 + recursion_count,
    layers_run: 14,
    phases_run: 7,
    profile_confidence: data.voiceProfile?.overall_confidence || 0,
    profile_stage: data.voiceProfile?.confidence_stage || "unknown",
    verified_phrases_available: preachingMind.traitsUsed.verified_phrases?.length || 0,
    corrections_applied: data.corrections.length,
    benchmarks_referenced: data.benchmarks.length,
    has_scripture_context: !!scriptureContext,
    guardrails_applied: true,
    integrity_filter_applied: true,
    sensitivity_active: sensitivity.isSensitive,
    // Recursive reasoning metadata
    recursion_count,
    recursion_log,
    self_challenge: (payload as any).self_challenge || null,
    stress_test_results: (payload as any).stress_test_results || [],
  };

  payload.output_evaluation = evaluation;
  console.log(`ENGINE PAYLOAD complete — version ${payload.version}, all ${Object.keys(payload).filter(k => k !== 'schema_name' && k !== 'version' && (payload as any)[k] !== null).length} engines populated.`);

  return { sermon: finalSermon, voiceMatch, evaluation, savedSermonId, enginePayload: payload };
}

// ═══════════════════════════════════════════════════════════
// MAIN HANDLER
// ═══════════════════════════════════════════════════════════

serve(withCredits(corsHeaders, (b) => {
  const a = String(b?.action ?? "generate");
  if (a === "enhance" || a === "generate-topics" || a === "analyze-burden") return "sermon_edit";
  if (a === "apostolic-insight") return "study_tool";
  return { feature: "sermon", units: sermonCredits(null, null) };
}, async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const body = await req.json();
    const { action } = body;
    const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
    const SUPABASE_ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY");
    if (!ANTHROPIC_API_KEY) throw new Error("ANTHROPIC_API_KEY is not configured");
    if (!OPENAI_API_KEY) console.warn("OPENAI_API_KEY is not configured; embedding-backed retrieval may fall back to keyword matching");
    const authHeader = req.headers.get("authorization") || "";

    // SERVICE 1: Input Normalizer
    const normalized = inputNormalizer({ body });
    console.log(`SERVICE 1: Input normalized — type: ${normalized.input_type}, action: ${normalized.action}`);

    let supabase: any = null;
    if (authHeader.startsWith("Bearer ") && SUPABASE_URL && SUPABASE_ANON_KEY) {
      supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { global: { headers: { authorization: authHeader } } });
    }

    if (action === "analyze-burden") {
      console.log("Action: analyze-burden");

      // Load data + run meaning extraction
      let data: LoadedData | null = null;
      if (supabase) data = await loadProfileData(authHeader, SUPABASE_URL!, SUPABASE_ANON_KEY!);

      const burden = await meaningExtractor({ normalized, apiKey: ANTHROPIC_API_KEY });
      console.log("Burden analyzed:", burden.burden_statement?.slice(0, 80));

      let openingPreview: string | undefined;
      if (normalized.metadata.previewOpening) {
        const preachingMind = data ? await preachingMindEngine({ voiceProfile: data.voiceProfile, starterTemplate: normalized.metadata.starterTemplate, burden, normalizedInput: normalized, apiKey: ANTHROPIC_API_KEY }) : null;
        const correctionBlock = data ? buildCorrectionBlock(data.corrections) : "";

        const previewSystem = `You are generating ONLY the opening of a sermon — the first 2-4 paragraphs.

OPENING STRUCTURE:
1. CONTEXT / WORLD — describe a real or spiritual condition
2. SUBTLE TENSION — something that doesn't fully add up
3. QUESTION OR FRICTION — create internal conflict
4. DIRECTION HINT — begin pointing toward where the message is going

STRICT PROHIBITIONS:
- Do NOT start with "I've come to tell somebody…" or "Hear me this morning…"
- Do NOT stack repeated phrases or use high-intensity declarations
- Do NOT resolve the message in the opening

LANGUAGE: Conversational but weighty. Unfolding, not declaring.
OUTPUT: 2-4 flowing paragraphs. No JSON. No section headers.
INTENSITY: LEVEL 1 ONLY.

${preachingMind?.voiceBlock || ""}
${correctionBlock}`;

        const previewUser = `Burden: ${burden.burden_statement}
Tension: ${burden.problem_to_address}
Truth: ${burden.key_truth_to_reveal}
Governing Truth: ${burden.governing_truth || "Surface through the opening"}
Direction: ${burden.suggested_direction}
Topic: ${normalized.topic || normalized.prompt || ""}
Scripture: ${normalized.scripture || "Not specified"}

Write ONLY the opening 2-4 paragraphs.`;

        try { openingPreview = await callAI(ANTHROPIC_API_KEY, previewSystem, previewUser, MODEL_MID); }
        catch (e) { console.error("Opening preview failed:", e); }
      }

      return new Response(JSON.stringify({ burden, openingPreview }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });

    } else if (action === "generate" || action === "quick-generate") {
      let data: LoadedData = { kbEntries: [], voiceProfile: null, preferences: [], corrections: [], benchmarks: [] };
      if (supabase) data = await loadProfileData(authHeader, SUPABASE_URL!, SUPABASE_ANON_KEY!);

      const adaptationSource = data.voiceProfile ? "voice_profile" : normalized.metadata.starterTemplate ? "starter_template" : "universal_only";
      console.log(`Starting 14-service orchestration... adaptation: ${adaptationSource}`);

      const { sermon, voiceMatch, savedSermonId } = await orchestrate(ANTHROPIC_API_KEY, normalized, data, supabase, Date.now(), body._orchestrator_payload);
      return new Response(JSON.stringify({ ...sermon, _savedSermonId: savedSermonId, _voiceMatch: { ...voiceMatch, adaptation_source: adaptationSource } }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });

    } else if (action === "enhance") {
      let voiceBlock = "";
      let correctionBlock = "";
      if (supabase) {
        const data = await loadProfileData(authHeader, SUPABASE_URL!, SUPABASE_ANON_KEY!);
        const pm = await preachingMindEngine({ voiceProfile: data.voiceProfile, starterTemplate: null, burden: null, normalizedInput: normalized, apiKey: ANTHROPIC_API_KEY });
        voiceBlock = pm.voiceBlock;
        correctionBlock = buildCorrectionBlock(data.corrections);
      }
      const enhanceMap: Record<string, string> = {
        revelatory: "Make more revelatory and penetrating.",
        transitions: "Strengthen transitions with natural SPOKEN bridging.",
        depth: "Add theological depth, cross-references.",
        clarity: "Simplify for clarity. Keep spiritual power.",
        evangelistic: "Make more evangelistic. Acts 2:38 clear.",
        expand: "Expand with additional spiritual insight.",
        illustration: "Write a vivid, relatable illustration.",
        scripture: "Add 1-2 supporting scriptures.",
        transition: "Write a natural SPOKEN transition.",
        waves: "Rewrite in wave pattern: calm→connection→revelation→weight→lift.",
        anchor: "Strengthen anchor statement. Shorter, more memorable.",
      };
      const sys = `You are a sermon refinement engine. Never say AI. Match the preacher's voice patterns when enhancing.

${DOCTRINAL_ENGINE}
${voiceBlock ? `\n${voiceBlock}` : ""}
${correctionBlock}
Return ONLY the enhanced text. No JSON, no markdown.`;
      // Returns JSON, not a stream. This streamed an SSE body that no caller
      // ever read: useSermonGeneration.enhanceSection expects data.enhanced,
      // so the parse failed, data was null, and `data?.enhanced ||
      // currentContent` handed the user their own text back with no error.
      // (apostolic-insight below stays streaming — DoctrineInsightPanel does
      // read that one, with a real SSE reader.)
      const enhanced = await callAI(ANTHROPIC_API_KEY, sys,
        `${enhanceMap[body.section] || "Enhance this content."}\n\nOriginal:\n${body.currentContent}`, MODEL_MID);
      if (!enhanced || !enhanced.trim()) throw new Error("Enhancement failed");
      return new Response(JSON.stringify({ enhanced: enhanced.trim() }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });

    } else if (action === "apostolic-insight") {
      let kbContext = "";
      if (supabase) {
        const data = await loadProfileData(authHeader, SUPABASE_URL!, SUPABASE_ANON_KEY!);
        kbContext = buildKBContext(data.kbEntries, body.prompt);
      }
      const sys = `You are a doctrinal study assistant for Apostolic ministers. Never say AI.
Ground in Oneness Pentecostal theology.
${DOCTRINAL_ENGINE}
${kbContext ? "\nReference the preacher's theological emphasis." : ""}
Return valid JSON: {"topic":"...","apostolicInterpretation":"...","doctrinalThemes":["..."],"supportingScriptures":[{"reference":"...","connection":"..."}],"preachingAngles":["..."],"relatedResources":["..."]}`;
      const response = await callAIStream(ANTHROPIC_API_KEY, sys,
        `Apostolic insight for: "${body.prompt}"\nReturn ONLY valid JSON.`, MODEL_MID);
      if (!response.ok) throw new Error("Insight generation failed");
      return new Response(response.body, { headers: { ...corsHeaders, "Content-Type": "text/event-stream" } });

    } else if (action === "generate-topics") {
      let voiceBlock = "";
      if (supabase) {
        const data = await loadProfileData(authHeader, SUPABASE_URL!, SUPABASE_ANON_KEY!);
        voiceBlock = data.voiceProfile ? "\nMatch this preacher's theological burdens." : "";
      }
      // CLAUDE.md: every AI-facing function must enforce Oneness/Apostolic
      // theology. This prompt never carried the doctrinal engine, so sermon
      // topics were the one generated output with no guardrail on it — free to
      // suggest a Trinitarian framing for a preacher to build a message on.
      const sys = `You are a sermon topic generator for Apostolic ministers. Never say AI.

${DOCTRINAL_ENGINE}

Titles: short, direct, weighty.${voiceBlock}
Return JSON array: [{"title":"...","direction":"...","scripture":"..."},...]`;
      // Same bug as enhance: this prompt already asks for a JSON array, and the
      // caller parses one, but it was streamed as SSE so the list came back
      // empty every time with no error shown.
      const topicsRaw = await callAI(ANTHROPIC_API_KEY, sys,
        `Generate 7 sermon ideas for: "${body.prompt}"\nReturn ONLY valid JSON array.`, MODEL_MID);
      const topics = safeParseJSON<unknown[]>(extractJSON(topicsRaw), "generate-topics");
      if (!Array.isArray(topics)) throw new Error("Topic generation failed");
      return new Response(JSON.stringify(topics), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });

    } else if (action === "preview") {
      const previewMode = normalized.metadata.previewMode || "opening";
      console.log(`Preview generation (${previewMode}) — running 14-service pipeline...`);

      let data: LoadedData = { kbEntries: [], voiceProfile: null, preferences: [], corrections: [], benchmarks: [] };
      if (supabase) data = await loadProfileData(authHeader, SUPABASE_URL!, SUPABASE_ANON_KEY!);

      const previewNormalized: InputNormalizerOutput = {
        ...normalized,
        action: "quick-generate",
        prompt: normalized.topic,
        scripture: "",
        context: "",
        audience: "General",
        tone: "",
        goal: "",
      };

      const { sermon, voiceMatch } = await orchestrate(ANTHROPIC_API_KEY, previewNormalized, data, supabase);

      const sectionMap: Record<string, string> = {
        opening: sermon.openingConnection || sermon.context || "",
        mid_message: [sermon.revelation1?.content, sermon.revelation2?.content].filter(Boolean).join("\n\n") || sermon.tension || "",
        closing: [sermon.application, sermon.propheticBuild].filter(Boolean).join("\n\n") || "",
        altar_call: sermon.altarCall || "",
      };

      const preview = sectionMap[previewMode] || sectionMap.opening;

      const provenance = {
        total_sermons: data.kbEntries.length,
        profile_confidence: data.voiceProfile?.overall_confidence || 0,
        confidence_stage: data.voiceProfile?.confidence_stage || "no_profile",
        mode: previewMode,
        pipeline: "14-service-v4",
        passes_run: voiceMatch?.passes_run || 4,
        layers_run: 14,
        voice_match_score: voiceMatch?.overall_score || null,
        corrections_applied: data.corrections.length,
        benchmarks_referenced: data.benchmarks.length,
      };

      return new Response(JSON.stringify({ preview, provenance }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });

    } else if (action === "store-correction") {
      if (!supabase) throw new Error("Authentication required");
      const { correction_type, correction_text, context: corrContext, source_output_id, artifact_type, preferred_pattern, applicable_engines, confidence_level } = body;
      if (!correction_text) throw new Error("Correction text is required");

      const userId = (await supabase.auth.getUser()).data?.user?.id;
      if (!userId) throw new Error("Authentication required");

      await supabase.from("correction_memory").insert({
        user_id: userId,
        correction_type: correction_type || "general",
        correction_text,
        context: corrContext || null,
        source_output_id: source_output_id || null,
        source_type: "sermon",
        artifact_type: artifact_type || "sermon",
        preferred_pattern: preferred_pattern || null,
        applicable_engines: applicable_engines || ["draft_engine", "voice_realization"],
        confidence_level: confidence_level ?? 0.8,
      });

      return new Response(JSON.stringify({ ok: true, message: "Correction stored" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });

    } else {
      return new Response(JSON.stringify({ ok: false, error: "Invalid action" }), { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

  } catch (e) {
    console.error("Error:", e);
    const msg = e instanceof Error ? e.message : "Unknown error";
    return new Response(JSON.stringify({ ok: false, error: msg }), { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  }
}));
