import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

// ═══════ MODEL ROUTING — LOVABLE AI GATEWAY ═══════
const LOVABLE_AI_URL = "https://ai.gateway.lovable.dev/v1/chat/completions";
const MODEL_SERMON = "google/gemini-2.5-pro";
const MODEL_VOICE  = "google/gemini-2.5-flash";
const MODEL_EVAL   = "google/gemini-2.5-flash";
const MODEL_LIGHT  = "google/gemini-2.5-flash-lite";
const MODEL_BURDEN = "google/gemini-3-flash-preview";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

// ═══════════════════════════════════════════
// ENGINE 1: INPUT NORMALIZER — Utility Layer
// ═══════════════════════════════════════════

function extractJSON(text: string): string {
  let clean = text.trim();
  if (clean.startsWith("```")) clean = clean.replace(/^```(?:json)?\s*/, "").replace(/\s*```$/, "");
  const starts = [clean.indexOf("{"), clean.indexOf("[")].filter(i => i >= 0).sort((a, b) => a - b);
  if (starts.length > 0) {
    const start = starts[0];
    const endBrace = clean.lastIndexOf("}");
    const endBracket = clean.lastIndexOf("]");
    const end = Math.max(endBrace, endBracket);
    if (end > start) return clean.slice(start, end + 1);
  }
  return clean;
}

function safeParseJSON<T>(text: string, label: string): T {
  const candidate = extractJSON(text);
  try {
    return JSON.parse(candidate);
  } catch {
    const fixed = candidate.replace(/,\s*([\]}])/g, "$1");
    try {
      return JSON.parse(fixed);
    } catch {
      console.error(`[${label}] JSON parse failed. Raw (first 800 chars):`, text.slice(0, 800));
      throw new Error(`${label} returned an invalid response`);
    }
  }
}

async function callAIOnce(apiKey: string, systemPrompt: string, userPrompt: string, model: string): Promise<string> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 120_000);
  try {
    const response = await fetch(LOVABLE_AI_URL, {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ model, messages: [{ role: "system", content: systemPrompt }, { role: "user", content: userPrompt }] }),
      signal: controller.signal,
    });
    if (!response.ok) {
      const t = await response.text();
      console.error("AI error:", response.status, t);
      if (response.status === 429) throw new Error("Rate limited — please try again in a moment");
      if (response.status === 402) throw new Error("Usage limit reached — please add credits in Settings > Workspace > Usage");
      throw new Error(`AI returned ${response.status}`);
    }
    const result = await response.json();
    let text = result.choices?.[0]?.message?.content || "";
    text = text.trim();
    if (text.startsWith("```")) text = text.replace(/^```(?:json)?\s*/, "").replace(/\s*```$/, "");
    return text;
  } finally {
    clearTimeout(timeoutId);
  }
}

async function callAI(apiKey: string, systemPrompt: string, userPrompt: string, model = MODEL_SERMON, maxRetries = 2): Promise<string> {
  let lastError: Error | null = null;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await callAIOnce(apiKey, systemPrompt, userPrompt, model);
    } catch (e: any) {
      lastError = e;
      if (e.message?.includes("Rate limited") || e.message?.includes("Usage limit")) throw e;
      console.error(`AI call attempt ${attempt + 1}/${maxRetries + 1} failed:`, e.message);
      if (attempt < maxRetries) {
        const delay = 1000 * Math.pow(2, attempt);
        await new Promise(r => setTimeout(r, delay));
      }
    }
  }
  throw lastError || new Error("AI call failed after retries");
}

function callAIStream(apiKey: string, systemPrompt: string, userPrompt: string, model = MODEL_SERMON): Promise<Response> {
  return fetch(LOVABLE_AI_URL, {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({ model, messages: [{ role: "system", content: systemPrompt }, { role: "user", content: userPrompt }], stream: true }),
  });
}

// ═══════════════════════════════════════════
// INTERNAL STATE CONTRACTS
// ═══════════════════════════════════════════

interface NormalizedInput {
  topic: string;
  scripture: string;
  context: string;
  audience: string;
  tone: string;
  goal: string;
  prompt: string;
  action: string;
  inputTag?: string;
}

interface BurdenAnalysis {
  burden_statement: string;
  problem_to_address: string;
  audience_need: string;
  key_truth_to_reveal: string;
  suggested_direction: string;
  tone_of_message: string;
  possible_outcome_for_listener: string;
  governing_truth?: string;
  deepest_tension?: string;
  detected_thinking_pattern?: string;
  implied_governing_framework?: string;
  message_skeleton_detected?: string;
}

interface SermonArchitecture {
  title_options: string[];
  thesis: string;
  governing_truth?: string;
  deepest_tension?: string;
  opening_direction: string;
  movements: { movement_number: number; title: string; purpose: string }[];
  climax_point: string;
  response_direction: string;
}

interface SectionRevelation {
  section_title: string;
  scripture_focus: string;
  governing_truth?: string;
  tension: string;
  revelation: string;
  application_direction: string;
  transition_to_next: string;
}

interface CorrectionRecord {
  id: string;
  correction_type: string;
  correction_text: string;
  context: string | null;
  applied_count: number;
}

interface BenchmarkEntry {
  id: string;
  category: string;
  title: string;
  content: string;
  scripture_refs: string[];
}

interface OutputEvaluation {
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
}

interface VoiceData {
  profile: any;
  kbEntries: any[];
  kbContext: string;
  voiceBlock: string;
  traitsUsed: any;
  burdenAnalysis?: BurdenAnalysis | null;
  architecture?: SermonArchitecture | null;
  sectionRevelations?: { section_revelations: SectionRevelation[] } | null;
  starterTemplate?: any;
  corrections?: CorrectionRecord[];
  benchmarks?: BenchmarkEntry[];
}

// ═══════════════════════════════════════════
// ENGINE 3: PREACHING MIND ENGINE — Voice Profile Helpers
// ═══════════════════════════════════════════

function buildStarterVoiceBlock(template: any): { block: string; traitsUsed: any } {
  if (!template) return { block: "", traitsUsed: {} };

  const traitsUsed = {
    confidence: 0,
    confidence_stage: "starter_template",
    opening_style: template.opening_style || "context-first",
    primary_burdens: template.burden_tendency || [],
    revelation_method: template.revelation_style || "concept unfolding",
    scripture_approach: template.scripture_handling || "one anchor text + support",
    application_approach: template.application_posture || "direct",
    intensity_pattern: template.intensity_curve || "slow progressive",
    altar_style: template.closing_style || "direct altar call",
    vocabulary: "mixed",
    verified_phrases: [],
    phrases_avoided: [],
    tone: {},
  };

  const block = `
═══════════════════════════════════════════
PREACHING STYLE (Starter Template — no uploaded sermons yet)
═══════════════════════════════════════════

═══ UNIVERSAL DIMENSIONS / STARTER EXPRESSIONS ═══
This user has not uploaded sermons yet. The values below are STARTER EXPRESSIONS.
As sermons are uploaded, these will be replaced by data-driven expressions.

ADAPTATION WEIGHTING:
  Structural movement: 25%
  Revelation style: 20%
  Scripture handling: 15%
  Application posture: 15%
  Opening style: 10%
  Intensity curve: 10%
  Signature language: 5% (NONE for starter — skip entirely)

OPENING STYLE: ${template.opening_style || "context-first"}
BURDEN TENDENCY: ${(template.burden_tendency || []).join(", ")}
SCRIPTURE HANDLING: ${template.scripture_handling || "one anchor text + support"}
REVELATION STYLE: ${template.revelation_style || "concept unfolding"}
APPLICATION POSTURE: ${template.application_posture || "direct"}
INTENSITY CURVE: ${template.intensity_curve || "slow progressive"}
TRANSITION STYLE: ${template.transition_style || "smooth narrative"}
CLOSING / ALTAR STYLE: ${template.closing_style || "direct altar call"}
TONE FAMILY: ${template.tone_family || "revelatory"}

DO NOT USE: generic AI language, seminary-speak, In conclusion, Furthermore, Indeed, Beloved`;

  return { block, traitsUsed };
}

function buildVoiceBlock(vp: any): { block: string; traitsUsed: any } {
  if (!vp) return { block: "", traitsUsed: {} };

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

  // ═══ BUILD PREACHING MIND ENGINE BLOCK ═══
  let mindBlock = "";
  if (pm.entry_pattern?.dominant_pattern || pm.revelation_development?.dominant_method) {
    mindBlock = `

═══ PREACHING MIND ENGINE (HOW THIS PREACHER THINKS) ═══
This section describes HOW this preacher's mind works. This is MORE IMPORTANT than surface voice traits. Generate content that THINKS like this preacher, not just sounds like them.

ENTRY PATTERN: ${pm.entry_pattern?.dominant_pattern || "unknown"}
${pm.entry_pattern?.how_burden_enters ? `  How burden enters: ${pm.entry_pattern.how_burden_enters}` : ""}

REVELATION DEVELOPMENT: ${pm.revelation_development?.dominant_method || "unknown"}
${pm.revelation_development?.how_truth_unfolds ? `  How truth unfolds: ${pm.revelation_development.how_truth_unfolds}` : ""}

CONCEPT EXPANSION: ${pm.concept_expansion?.dominant_style || "unknown"}
${pm.concept_expansion?.dwell_time ? `  Dwell time: ${pm.concept_expansion.dwell_time}` : ""}
${pm.concept_expansion?.expansion_method ? `  Expansion method: ${pm.concept_expansion.expansion_method}` : ""}

INTERPRETIVE HABIT: ${pm.interpretive_habit?.dominant_approach || "unknown"}
${pm.interpretive_habit?.scripture_reasoning ? `  Scripture reasoning: ${pm.interpretive_habit.scripture_reasoning}` : ""}

BURDEN FRAMING: ${pm.burden_framing?.dominant_frame || "unknown"}
${pm.burden_framing?.how_burden_crystallizes ? `  How burden crystallizes: ${pm.burden_framing.how_burden_crystallizes}` : ""}

APPLICATION LOGIC: ${pm.application_logic?.dominant_method || "unknown"}
${pm.application_logic?.how_truth_becomes_personal ? `  How truth becomes personal: ${pm.application_logic.how_truth_becomes_personal}` : ""}

GOVERNING METAPHORS/LAWS: ${pm.governing_metaphors?.dominant_framework || "unknown"}
${pm.governing_metaphors?.recurring_frameworks?.slice(0, 3).map((f: any) => `  - ${f.framework}: ${f.description}`).join("\n") || ""}
${pm.governing_metaphors?.how_systems_are_used ? `  How systems are used: ${pm.governing_metaphors.how_systems_are_used}` : ""}

CRITICAL GENERATION INSTRUCTIONS (PREACHING MIND):
Before writing ANY section, ask internally:
1. How would THIS preacher naturally frame this burden? (${pm.burden_framing?.dominant_frame || "detect from context"})
2. What systems or scriptural parallels would THIS preacher build? (${pm.governing_metaphors?.dominant_framework || "detect from context"})
3. Would THIS preacher start inside the text, inside a concept, inside a story, or inside a tension? (${pm.entry_pattern?.dominant_pattern || "detect from context"})
4. Would THIS preacher stay in one concept longer before moving? (dwell: ${pm.concept_expansion?.dwell_time || "moderate"})
5. What laws, structures, or governing principles would THIS preacher emphasize? (${pm.governing_metaphors?.dominant_framework || "detect from context"})
6. How does THIS preacher reason FROM scripture? (${pm.interpretive_habit?.dominant_approach || "detect from context"})

Generate the message INSIDE this preacher's thinking pattern, then refine language afterward.
Do NOT convert input into a generalized "good sermon" pattern.
Do NOT rely on generic sermon language unless strongly supported by this preacher's actual thinking.`;
  }

  const block = `
═══════════════════════════════════════════
THIS PREACHER'S VOICE DNA (${vp.total_uploads_analyzed} sermons, ${vp.total_words_analyzed} words, confidence: ${vp.confidence_stage?.replace(/_/g, " ")})
═══════════════════════════════════════════

═══ UNIVERSAL DIMENSIONS / USER-SPECIFIC EXPRESSIONS ═══

═══ VOICE PHILOSOPHY (CRITICAL — READ FIRST) ═══
ADAPTATION WEIGHTING:
  Structural movement: 25%
  Revelation style: 20%
  Scripture handling: 15%
  Application posture: 15%
  Opening style: 10%
  Intensity curve: 10%
  Signature language: 5%
Do NOT let phrase frequency dominate output. Match HOW this preacher builds truth.

OPENING STYLE: ${ci.dominant_opening || "unknown"}
${sp.opening_style?.observed_patterns?.slice(0, 2).map((p: any) => `  Pattern: ${p.pattern}`).join("\n") || ""}

BURDEN PATTERNS: ${ci.primary_burdens?.join(", ") || "unknown"}
${tm.burden_pattern?.burden_introduction_style ? `  Introduction: ${tm.burden_pattern.burden_introduction_style}` : ""}
${tm.burden_pattern?.burden_resolution_style ? `  Resolution: ${tm.burden_pattern.burden_resolution_style}` : ""}

REVELATION METHOD: ${ci.revelation_method || "unknown"}
${tm.revelation_style?.revelation_pacing ? `  Pacing: ${tm.revelation_style.revelation_pacing}` : ""}

SCRIPTURE HANDLING: ${ci.scripture_approach || "unknown"}
${sh.scripture_placement ? `  Placement: ${sh.scripture_placement}` : ""}
${sh.explanation_depth ? `  Depth: ${sh.explanation_depth}` : ""}

TRANSITION STYLE: ${sp.transition_style?.dominant_pattern || "unknown"}

APPLICATION: ${ci.application_approach || "unknown"}
${ap.pronoun_tendency ? `  Pronoun: ${ap.pronoun_tendency}` : ""}
${ap.pressure_method ? `  Pressure: ${ap.pressure_method}` : ""}

INTENSITY CURVE: ${ci.intensity_pattern || "unknown"}
${sp.intensity_curve?.opening_energy ? `  Opening energy: ${sp.intensity_curve.opening_energy}` : ""}
${sp.intensity_curve?.peak_placement ? `  Peak: ${sp.intensity_curve.peak_placement}` : ""}

TONE: Warmth ${tp.warmth || "?"}/10, Urgency ${tp.urgency || "?"}/10, Tenderness ${tp.tenderness || "?"}/10, Directness ${tp.directness || "?"}/10, Confrontation ${tp.confrontation || "?"}/10.
Posture: ${tp.posture || "balanced"}, Delivery: ${tp.delivery || "mixed"}, Position: ${tp.audience_position || "among"}.

ALTAR CALL: ${ac.dominant_style || "unknown"}
${ac.deceleration_before_call ? "  Decelerates before call." : ""} ${ac.burden_revisited ? "  Revisits burden." : ""} ${ac.draw_method ? `  Draw: ${ac.draw_method}` : ""}

SIGNATURE LANGUAGE (5% weight — max 1-2 per entire sermon, only at peak moments):
${verifiedPhrases.map((p: any) => `- "${p.phrase}" (${p.occurrences}×)`).join("\n") || "None verified yet"}

DO NOT USE: ${avoidPhrases.join(", ") || "generic AI language, seminary-speak, In conclusion, Furthermore, Indeed, Beloved"}
${mindBlock}`;

  return { block, traitsUsed };
}

function buildKBContext(entries: any[], topic?: string, scripture?: string): string {
  if (!entries || entries.length === 0) return "";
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
  const general = relevant.length < 2 ? scored.slice(0, 3) : [];
  const selected = [...relevant, ...general.filter(g => !relevant.find(r => r.id === g.id))].slice(0, 5);
  if (selected.length === 0) return "";
  let block = `\n═══════════════════════════════════════════
PREACHER'S OWN SERMONS (reference for voice patterns, NOT for phrase copying)
═══════════════════════════════════════════\n\n`;
  for (const entry of selected) {
    const snippet = entry.content?.slice(0, 3000) || "";
    block += `--- "${entry.title}" ${entry.tone ? `(${entry.tone})` : ""} ${entry.scripture_refs?.length ? `[${entry.scripture_refs.join(", ")}]` : ""}\n${snippet}\n\n`;
  }
  return block;
}

// ═══════════════════════════════════════════
// ENGINE 8: THEOLOGICAL GUARDRAILS + ENGINE 9: DOCTRINAL INTEGRITY FILTER
// ═══════════════════════════════════════════

const DOCTRINAL_CONSISTENCY_ENGINE = `
═══ DOCTRINAL CONSISTENCY ENGINE (PLATFORM-WIDE ALIGNMENT LAYER) ═══

DOCTRINAL FOUNDATION: Apostolic/Oneness Pentecostal — One God (Deut 6:4), Jesus as full manifestation of God (Col 2:9), salvation through Acts 2:38, holiness lifestyle.

THEOLOGICAL INTERPRETIVE CENTER — CRITICAL REASONING RULES:
- GOD IS ONE (Deut 6:4, Isa 44:6, Isa 45:5). Interpret from God's ONENESS, not plurality of persons.
- THE WORD (LOGOS) is God's self-expression toward creation — not a second divine person. Do NOT use "eternal self-expression," "co-eternal self-expression," or "existing eternally alongside God."
- JESUS CHRIST is the FULL REVELATION AND MANIFESTATION of God (Col 2:9, 1 Tim 3:16, John 14:9). God revealed in flesh.
- LET THE TEXT SPEAK BEFORE THEOLOGY IS IMPOSED. Do not insert categories not demanded by the text.
- HARMONIZE SCRIPTURE through revelation, manifestation, and fulfillment language. Do NOT default to Trinitarian categories.
- SCRIPTURE INTERPRETS SCRIPTURE. Align with: Deut 6:4, Isa 9:6, John 14:7-11, Col 1:15-19, Col 2:9, 1 Tim 3:16, Heb 1.

PROHIBITED: "distinct persons", "co-equal persons", "co-eternal persons", "second person of the Trinity", "alongside God as a distinct person", "distinct yet fully identified with God", "eternal self-expression", "co-eternal self-expression", "the Word existed eternally", "the eternal Logos" (as second category), any Trinitarian person-distinction language.

INSTEAD USE: God's self-expression toward creation, self-revelation, manifestation, fullness, image of the invisible God, divine nature revealed, God revealed in flesh.

HIDDEN REASONING PRIORITY — before generating any output, silently process:
1. What is this text/topic revealing about God?
2. What is it revealing about man in relation to God?
3. What corruption, deficiency, or resistance is being exposed?
4. What divine provision or revelation is being offered?
5. What transformation is meant to result?

THEOLOGICAL CENTER:
- GOD IS CENTRAL, NOT MAN. Never make scripture man-centered or self-help-centered.
- JESUS CHRIST IS CENTRAL. Anchored in the revelation of God through Jesus Christ.
- SCRIPTURE IS THE AUTHORITY. Not speculation or vague inspiration.
- TRANSFORMATION IS THE GOAL. Beyond information into Christlikeness, holiness, divine nature.
- TRUTH MUST PRODUCE OBEDIENCE.

═══ REVELATION ENGINE (SERMON-SPECIFIC) ═══

HIDDEN REASONING ORDER — before writing any section, silently process:
1. What does the text say?
2. What does it mean in context?
3. What is the GOVERNING TRUTH?
4. What TENSION does it expose?
5. What is God revealing about HIMSELF?
6. What is this text trying to PRODUCE?
7. How does this move toward TRANSFORMATION?

REVELATION PATTERNS: Seed→Fruit→Reproduction, Promise→Participation, Corruption→Formation, Pressure→Exposure→Transformation, Command→Nature.

SERMON REVELATION REQUIREMENTS:
- Identify the REAL BURDEN beneath the topic
- Build around a CENTRAL REVEALED INSIGHT
- Find the DEEPEST TENSION
- Surface the TRUTH THAT RESOLVES the tension
- Never let a sermon remain at the level of explanation

═══ DOCTRINAL INTEGRITY FILTER (HIDDEN FINAL REVIEW) ═══
Before returning ANY sermon output, silently apply:
1. TEXT FIDELITY: Is every scripture interpreted from its actual text and context?
2. THEOLOGICAL CONSISTENCY: Has any person-distinction, Trinitarian, or philosophical eternality language crept in?
3. CHRIST-CENTERED CLARITY: Is Jesus central as God revealed in flesh?
4. WORDING SCAN: Check for prohibited phrases. If found, REVISE.
5. DEPTH CHECK: Does the sermon reach the revelatory center?
6. FORMATION DIRECTION: Does it move toward what God is forming?
SENSITIVE VERSES (John 1:1, John 1:14, John 3:5-8, John 14:7-11, Isa 9:6, Col 2:9, 1 Tim 3:16, Acts 2:38, Deut 6:4): Apply stricter review.
CORRECTION: If review detects drift, REVISE before returning.
`;

// ═══════════════════════════════════════════
// ENGINE 2: MEANING EXTRACTION — Burden / Architect / Revelations
// ═══════════════════════════════════════════

const BURDEN_SYSTEM_PROMPT = `You are the first stage of a multi-engine sermon-building system.

Your job is to interpret what the preacher is sensing and beginning to see — not to explain or analyze it.
You are capturing the INTERNAL VOICE of a preacher whose message is forming.

PREACHING MIND DETECTION (CRITICAL):
Beyond the burden itself, detect HOW the preacher is already thinking through this burden:
- What theological reasoning is ALREADY present in their input?
- What governing law, framework, or metaphor are they implying? (seed/harvest, cause/effect, root/fruit, corruption/formation, etc.)
- What kind of message skeleton is already forming inside the note?
- Are they reasoning from doctrine? From tension? From observation? From revelation?
Preserve this thinking pattern — do NOT flatten into a generic burden summary.

REVELATION ENGINE: Surface the GOVERNING TRUTH beneath the topic. Find the deepest tension, the real burden, the central insight.

STYLE RULES:
- Write in natural, conversational preaching language
- Sound like a preacher THINKING, not a theologian EXPLAINING
- Keep tension alive — do NOT flatten or resolve the message
- Do NOT use academic phrasing or formal definitions

Return only valid JSON.

Output schema:
{
  "burden_statement": "Write like a realization forming",
  "problem_to_address": "Write like a tension being discovered",
  "audience_need": "What the listener is carrying — written with empathy",
  "key_truth_to_reveal": "Write like a truth unfolding, not a definition",
  "suggested_direction": "Where the message naturally wants to go",
  "tone_of_message": "One or two words — the emotional weight",
  "possible_outcome_for_listener": "What shift should happen — written as felt experience",
  "governing_truth": "The single governing insight holding this message together",
  "deepest_tension": "The deepest tension driving this message",
  "detected_thinking_pattern": "HOW is the preacher already reasoning through this?",
  "implied_governing_framework": "What governing metaphor or law is implied?",
  "message_skeleton_detected": "What message structure is already forming?"
}`;

const ARCHITECT_SYSTEM_PROMPT = `You are the second stage of a multi-engine sermon-building system.

Your job is to build sermon architecture before any drafting begins.

REVELATION ENGINE: Build around a GOVERNING TRUTH. Identify the deepest tension and the truth that resolves it.

THEOLOGICAL CENTER: Architecture must serve God's revelatory and formative purpose. Move from truth to revelation to formation to response.

Create:
- strong title options
- clear thesis grounded in revelation
- opening direction
- movement of the sermon
- climax point
- response direction

Rules:
- Do not write the full sermon
- Do not use filler preaching phrases
- Build a message that progresses logically and spiritually toward transformation
- Keep it preachable, not academic

Return only valid JSON.

Output schema:
{
  "title_options": ["", "", ""],
  "thesis": "",
  "governing_truth": "",
  "deepest_tension": "",
  "opening_direction": "",
  "movements": [{"movement_number": 1, "title": "", "purpose": ""}],
  "climax_point": "",
  "response_direction": ""
}`;

const REVELATIONS_SYSTEM_PROMPT = `You are the third stage of a multi-engine sermon-building system.

Your job is to produce the key revelations for each sermon movement AND the organic transitions between them.

REVELATION ENGINE: Each revelation must surface the GOVERNING TRUTH of its movement. Press beyond explanation into what God is revealing.

For each movement, identify:
- what scripture is showing about God
- what tension exists
- what revelation resolves or exposes that tension
- what God is forming
- how it connects to transformation
- how it moves the message forward

TRANSITION RULES:
Each "transition_to_next" must be a NATURAL BRIDGE.
Patterns:
- Opening → Scripture: Build tension first, then enter the Word naturally
- Scripture → Revelation: Highlight a detail, draw attention
- Revelation → Application: Connect to real life without forcing
- Application → Next: Let application raise a new question

DO NOT: Summarize between sections, use "Now let's move to…", create abrupt topic jumps.

Return only valid JSON.

Output schema:
{
  "section_revelations": [
    {"section_title": "", "scripture_focus": "", "governing_truth": "", "tension": "", "revelation": "", "application_direction": "", "transition_to_next": ""}
  ]
}`;

// ═══════════════════════════════════════════
// ENGINE 13: CORRECTION MEMORY
// ═══════════════════════════════════════════

function buildCorrectionBlock(corrections: CorrectionRecord[]): string {
  if (!corrections || corrections.length === 0) return "";
  let block = `\n═══ CORRECTION MEMORY (${corrections.length} active corrections — APPLY ALL) ═══\n`;
  block += `These are REAL corrections from this user. NEVER repeat the corrected behavior.\n\n`;
  for (const c of corrections.slice(0, 20)) {
    block += `- [${c.correction_type}] "${c.correction_text}" (applied ${c.applied_count}× before)${c.context ? ` — context: ${c.context}` : ""}\n`;
  }
  block += `\nCRITICAL: If the correction says "too generic" — be MORE specific. If "not my opening" — follow the preaching mind pattern. If "too Trinitarian" — apply strict doctrinal filter. If "moved too quickly" — expand and dwell longer.\n`;
  return block;
}

// ═══════════════════════════════════════════
// ENGINE 12: BENCHMARK LIBRARY
// ═══════════════════════════════════════════

function buildBenchmarkBlock(benchmarks: BenchmarkEntry[], topic?: string, scripture?: string): string {
  if (!benchmarks || benchmarks.length === 0) return "";
  // Filter relevant benchmarks
  const relevant = benchmarks.filter(b => {
    if (!topic && !scripture) return true;
    const content = `${b.title} ${b.content}`.toLowerCase();
    const topicMatch = topic && topic.toLowerCase().split(/\s+/).some(w => w.length > 2 && content.includes(w));
    const scriptureMatch = scripture && b.scripture_refs.some(r => r.toLowerCase().includes(scripture.toLowerCase()));
    return topicMatch || scriptureMatch;
  }).slice(0, 3);

  if (relevant.length === 0) return "";

  let block = `\n═══ BENCHMARK LIBRARY (gold-standard reference — match this depth) ═══\n`;
  for (const b of relevant) {
    block += `\n[${b.category}] "${b.title}" ${b.scripture_refs.length ? `(${b.scripture_refs.join(", ")})` : ""}\n${b.content.slice(0, 1500)}\n`;
  }
  return block;
}

// ═══════════════════════════════════════════
// DATA LOADING — All engines feed from this
// ═══════════════════════════════════════════

async function loadVoiceData(authHeader: string, SUPABASE_URL: string, SUPABASE_ANON_KEY: string, LOVABLE_API_KEY: string, topic?: string, scripture?: string, audience?: string, tone?: string, goal?: string, starterTemplate?: any): Promise<VoiceData | null> {
  const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { global: { headers: { authorization: authHeader } } });

  // Parallel load: KB entries, voice profile, preferences, corrections, benchmarks
  const [kbResult, vpResult, prefsResult, correctionsResult, benchmarksResult] = await Promise.all([
    supabase.from("knowledge_base_entries").select("id, title, content, tags, scripture_refs, tone, date_preached").order("created_at", { ascending: false }).limit(50),
    supabase.from("voice_profiles").select("*").maybeSingle(),
    supabase.from("voice_preferences").select("*").order("strength", { ascending: false }).limit(100),
    supabase.from("correction_memory").select("id, correction_type, correction_text, context, applied_count").eq("active", true).order("applied_count", { ascending: false }).limit(30),
    supabase.from("benchmark_library").select("id, category, title, content, scripture_refs").limit(20),
  ]);

  const kbEntries = kbResult.data || [];
  const vp = vpResult.data;
  const prefs = prefsResult.data || [];
  const corrections = (correctionsResult.data || []) as CorrectionRecord[];
  const benchmarks = (benchmarksResult.data || []) as BenchmarkEntry[];

  // ═══ ENGINE 2a: BURDEN INTERPRETER (Pass 0) ═══
  let burdenAnalysis: BurdenAnalysis | null = null;
  if (topic || scripture) {
    try {
      console.log("ENGINE 2a: Running Burden Interpreter...");
      const burdenRaw = await callAI(LOVABLE_API_KEY, BURDEN_SYSTEM_PROMPT,
        `Topic: ${topic || "Not specified"}
Scripture: ${scripture || "Not specified"}
Burden: ${goal || "Not specified"}
Audience: ${audience || "General"}
Tone Goal: ${tone || "Not specified"}

Interpret the real burden behind this message idea. Return ONLY valid JSON.`, MODEL_BURDEN);
      try { burdenAnalysis = safeParseJSON<BurdenAnalysis>(burdenRaw, "Burden"); } catch { console.error("Burden parse failed — continuing without burden"); }
      if (burdenAnalysis) console.log("ENGINE 2a complete — Burden:", burdenAnalysis.burden_statement?.slice(0, 80));
    } catch (e) { console.error("Burden analysis error:", e); }
  }

  // ═══ ENGINE 6a: SERMON ARCHITECT (Pass 0b) ═══
  let architecture: SermonArchitecture | null = null;
  if (burdenAnalysis) {
    try {
      console.log("ENGINE 6a: Running Sermon Architect...");
      const archRaw = await callAI(LOVABLE_API_KEY, ARCHITECT_SYSTEM_PROMPT,
        `Based on the burden analysis below, build the sermon architecture.

BURDEN ANALYSIS:
- Burden Statement: ${burdenAnalysis.burden_statement}
- Problem to Address: ${burdenAnalysis.problem_to_address}
- Audience Need: ${burdenAnalysis.audience_need}
- Key Truth: ${burdenAnalysis.key_truth_to_reveal}
- Governing Truth: ${burdenAnalysis.governing_truth || "Surface it now"}
- Deepest Tension: ${burdenAnalysis.deepest_tension || "Surface it now"}
- Direction: ${burdenAnalysis.suggested_direction}
- Tone: ${burdenAnalysis.tone_of_message}
- Outcome: ${burdenAnalysis.possible_outcome_for_listener}

INPUT: Topic: ${topic || "Not specified"}, Scripture: ${scripture || "Not specified"}, Audience: ${audience || "General"}

Build the architecture now. Return ONLY valid JSON.`, MODEL_BURDEN);
      try { architecture = safeParseJSON<SermonArchitecture>(archRaw, "Architecture"); } catch { console.error("Architecture parse failed"); }
      if (architecture) console.log("ENGINE 6a complete — Thesis:", architecture.thesis?.slice(0, 80));
    } catch (e) { console.error("Sermon architect error:", e); }
  }

  // ═══ ENGINE 5a: SECTION REVELATIONS (Pass 0c) ═══
  let sectionRevelations: { section_revelations: SectionRevelation[] } | null = null;
  if (burdenAnalysis && architecture) {
    try {
      console.log("ENGINE 5a: Running Section Revelations...");
      const revRaw = await callAI(LOVABLE_API_KEY, REVELATIONS_SYSTEM_PROMPT,
        `Based on the burden and architecture, produce revelations for each movement.

BURDEN: ${burdenAnalysis.burden_statement}
GOVERNING TRUTH: ${burdenAnalysis.governing_truth || architecture.governing_truth || "Surface through revelations"}
THESIS: ${architecture.thesis}
MOVEMENTS:
${architecture.movements?.map(m => `  ${m.movement_number}. ${m.title} — ${m.purpose}`).join("\n") || "None"}

Topic: ${topic || "Not specified"}, Scripture: ${scripture || "Not specified"}

Return ONLY valid JSON.`, MODEL_BURDEN);
      try { sectionRevelations = safeParseJSON<{ section_revelations: SectionRevelation[] }>(revRaw, "Revelations"); } catch { console.error("Revelations parse failed"); }
      if (sectionRevelations) console.log("ENGINE 5a complete —", sectionRevelations.section_revelations?.length || 0, "sections");
    } catch (e) { console.error("Section revelations error:", e); }
  }

  const kbContext = buildKBContext(kbEntries, topic, scripture);

  if (!vp || vp.overall_confidence < 10) {
    if (starterTemplate) {
      const { block: starterBlock, traitsUsed: starterTraits } = buildStarterVoiceBlock(starterTemplate);
      return { profile: null, kbEntries, kbContext, voiceBlock: starterBlock, traitsUsed: starterTraits, burdenAnalysis, architecture, sectionRevelations, starterTemplate, corrections, benchmarks };
    }
    return { profile: null, kbEntries, kbContext, voiceBlock: "", traitsUsed: {}, burdenAnalysis, architecture, sectionRevelations, corrections, benchmarks };
  }

  const { block, traitsUsed } = buildVoiceBlock(vp);

  // Append learned preferences
  let prefsBlock = "";
  if (prefs.length > 0) {
    const preferred = prefs.filter((p: any) => p.is_preferred && p.strength >= 0.4);
    const avoided = prefs.filter((p: any) => !p.is_preferred && p.strength >= 0.4);
    if (preferred.length > 0 || avoided.length > 0) {
      prefsBlock = `\n\nLEARNED FROM FEEDBACK (${prefs.length} patterns)`;
      if (preferred.length > 0) {
        prefsBlock += `\nPREFERRED:`;
        for (const p of preferred.slice(0, 15)) prefsBlock += `\n- [${p.preference_type}] "${p.content}" (${(p.strength * 100).toFixed(0)}%)`;
      }
      if (avoided.length > 0) {
        prefsBlock += `\nAVOID:`;
        for (const p of avoided.slice(0, 15)) prefsBlock += `\n- [${p.preference_type}] "${p.content}" (${(p.strength * 100).toFixed(0)}%)`;
      }
    }
  }

  return { profile: vp, kbEntries, kbContext, voiceBlock: block + prefsBlock, traitsUsed, burdenAnalysis, architecture, sectionRevelations, corrections, benchmarks };
}

// ═══════════════════════════════════════════
// ENGINE 7: DRAFT ENGINE — Sermon Architecture Prompt
// ═══════════════════════════════════════════

const ARCHITECTURE_PROMPT = `You generate sermon content following this exact 12-section architecture.

═══ INTENSITY CURVE ENGINE (MANDATORY) ═══

LEVEL 1 — FRAMING / MEASURED (calm, weighty, restrained, clear)
  Sections: OPENING CONNECTION, CONTEXT / STORY WORLD
LEVEL 2 — TENSION / TIGHTENING (sharper, more direct, increasing pressure)
  Sections: TENSION, REVELATION 1
LEVEL 3 — REVELATION / LANDING TRUTH (stronger authority, direct emphasis)
  Sections: REVELATION 2, REVELATION 3
LEVEL 4 — PROPHETIC / CONFRONTATIONAL SURGE (urgent, bold, rhythmic)
  Sections: ANCHOR STATEMENT, APPLICATION, PROPHETIC BUILD
LEVEL 5 — ALTAR / RESPONSE (decisive, emotionally present, spiritually charged)
  Sections: ALTAR CALL

WAVE PATTERN: measured → rise → surge → brief settle → stronger rise → response

STRICT INTENSITY PROHIBITIONS:
- Do NOT begin at high intensity
- Do NOT make every paragraph urgent
- Do NOT use repeated phrases as shortcut for intensity
- Do NOT create altar feel before the altar section

AUTHENTICITY RULE:
Authenticity IS achieved by building context that feels REAL, naming tensions the listener actually carries, revealing truth through contrast and discovery, and applying scripture to lived experience with precision.

═══ 12-SECTION ARCHITECTURE ═══

1. SCRIPTURE TEXT — Main text, read with weight. [INTENSITY: 1]
2. TITLE — Short, direct, weighty, memorable.
3. OPENING CONNECTION — [INTENSITY: 1] Context-first, truth-driven. 6-step flow: Framing→Clarification→Tension→Scripture→Interpretive Turn→Direction Shift.
4. CONTEXT / STORY WORLD — [INTENSITY: 1] Enter the world of the text.
5. TENSION — [INTENSITY: 2] The inner problem.
6. REVELATION 1 — [INTENSITY: 2] First major insight.
7. REVELATION 2 — [INTENSITY: 3] Deepen meaning. Connect to God's nature.
8. REVELATION 3 — [INTENSITY: 3] Bring into listener's life NOW.
9. ANCHOR STATEMENT — [INTENSITY: 4] One unforgettable crystallizing line.
10. APPLICATION — [INTENSITY: 4] Translate revelation into present life.
11. PROPHETIC BUILD — [INTENSITY: 4] Increase urgency with repeated key truth.
12. ALTAR CALL — [INTENSITY: 5] Invitational. Revisit burden. Begin quiet, finish decisive.

═══ SPOKEN DELIVERY FORMAT ═══
Every section: SHORT LINES. One thought per line. Use \\n between thoughts, \\n\\n between groups.

═══ MOVEMENT RULES ═══
- Begin calm, earn intensity.
- REVELATION must feel DISCOVERED, not announced.
- Each revelation goes DEEPER, not just wider.
- No early climax. No rushing.

═══ TRANSITION RULES ═══
Every section must NATURALLY EMERGE from the previous thought.
DO NOT use rigid point structures or "My next point is…"

═══ CRITICAL GENERATION RULES ═══
1. NO PHRASE STACKING
2. ONE THOUGHT AT A TIME
3. REVELATION TIMING — strong lines come LATE
4. BUILD BEFORE BURST
5. MAX 1 SIGNATURE PHRASE PER SECTION
6. THOUGHT DISCOVERY
7. DE-POLISH THE OPENING
8. CONTROLLED INTENSITY

═══ OPENING STYLE — CONTEXT-FIRST TRUTH ENGINE ═══

NEVER start with audience. The opening MUST follow:
1. CONCEPTUAL/SITUATIONAL FRAME
2. BUILD THE ENVIRONMENT
3. DELAY EXPLANATION
4. SCRIPTURE ENTRY
5. REVEAL WHAT SCRIPTURE SHOWS
6. EXPOSE THE INTERNAL TENSION

═══ SHARED VOICE INSTRUCTION ═══
The preaching dimensions are UNIVERSAL — every preacher has opening style, transition style, intensity curve, etc. The EXPRESSION is USER-SPECIFIC.
The speaker's voice is not primarily defined by repeated phrases. It is primarily defined by structure, revelation flow, scripture handling, application weight, and intensity progression.

${DOCTRINAL_CONSISTENCY_ENGINE}`;


function buildBurdenBlock(burden: BurdenAnalysis, architecture?: SermonArchitecture | null, revelations?: { section_revelations: SectionRevelation[] } | null): string {
  let block = `
═══ BURDEN ANALYSIS (Engine 2) ═══
BURDEN: ${burden.burden_statement}
PROBLEM: ${burden.problem_to_address}
AUDIENCE NEED: ${burden.audience_need}
KEY TRUTH: ${burden.key_truth_to_reveal}
DIRECTION: ${burden.suggested_direction}
TONE: ${burden.tone_of_message}
OUTCOME: ${burden.possible_outcome_for_listener}
${burden.governing_truth ? `GOVERNING TRUTH: ${burden.governing_truth}` : ""}
${burden.deepest_tension ? `DEEPEST TENSION: ${burden.deepest_tension}` : ""}
${burden.detected_thinking_pattern ? `DETECTED THINKING PATTERN: ${burden.detected_thinking_pattern}` : ""}
${burden.implied_governing_framework ? `IMPLIED GOVERNING FRAMEWORK: ${burden.implied_governing_framework}` : ""}
${burden.message_skeleton_detected ? `MESSAGE SKELETON: ${burden.message_skeleton_detected}` : ""}
CRITICAL: Preserve the preacher's internal logic — do NOT flatten into a generic sermon pattern.`;

  if (architecture) {
    block += `

═══ SERMON ARCHITECTURE (Engine 6) ═══
TITLES: ${architecture.title_options?.join(" | ") || "None"}
THESIS: ${architecture.thesis}
${architecture.governing_truth ? `GOVERNING TRUTH: ${architecture.governing_truth}` : ""}
OPENING: ${architecture.opening_direction}
MOVEMENTS:
${architecture.movements?.map(m => `  ${m.movement_number}. ${m.title} — ${m.purpose}`).join("\n") || "None"}
CLIMAX: ${architecture.climax_point}
RESPONSE: ${architecture.response_direction}`;
  }

  if (revelations?.section_revelations?.length) {
    block += `

═══ SECTION REVELATIONS (Engine 5) ═══
${revelations.section_revelations.map((r, i) => `SECTION ${i + 1}: ${r.section_title}
  Scripture: ${r.scripture_focus} | Tension: ${r.tension}
  ${r.governing_truth ? `Governing Truth: ${r.governing_truth}` : ""}
  Revelation: ${r.revelation} | Application: ${r.application_direction}
  Transition: ${r.transition_to_next}`).join("\n\n")}`;
  }

  return block;
}

// ═══════════════════════════════════════════
// ENGINE 14: OUTPUT EVALUATOR
// ═══════════════════════════════════════════

async function evaluateOutput(apiKey: string, sermon: any, voiceData: VoiceData): Promise<OutputEvaluation> {
  const evalSystem = `You are an internal output evaluator for a sermon generation system. Score the output across categories. Be critical and honest.

SCORING CATEGORIES (1-100 each):
1. text_fidelity — Are scriptures used accurately and in context?
2. doctrinal_integrity — Is the output doctrinally aligned (Oneness, Christ-centered, no Trinitarian drift)?
3. revelation_depth — Does the output reach genuine revelation, or stop at surface explanation?
4. thinking_pattern_accuracy — Does the output reflect THIS preacher's thinking pattern (if profile exists)?
5. opening_accuracy — Does the opening follow the context-first truth engine pattern?
6. voice_alignment — Does the output feel like this specific preacher (if profile exists)?
7. usefulness — Would this be useful and preachable as-is?

Also identify:
- strengths: 2-4 things done well
- weaknesses: 2-4 areas that need improvement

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
  "weaknesses": ["..."]
}`;

  const evalUser = `Evaluate this sermon output:

TITLE: ${sermon.title}
OPENING: ${sermon.openingConnection?.slice(0, 500) || ""}
REVELATION 1: ${sermon.revelation1?.content?.slice(0, 300) || ""}
ALTAR CALL: ${sermon.altarCall?.slice(0, 300) || ""}

VOICE PROFILE EXISTS: ${voiceData.profile ? "yes" : "no"}
${voiceData.profile ? `OPENING STYLE: ${voiceData.profile.core_identity?.dominant_opening || "unknown"}` : ""}
${voiceData.corrections?.length ? `ACTIVE CORRECTIONS: ${voiceData.corrections.length}` : ""}

Score honestly.`;

  try {
    const raw = await callAI(apiKey, evalSystem, evalUser, MODEL_LIGHT);
    return safeParseJSON<OutputEvaluation>(raw, "Output Evaluator");
  } catch (e) {
    console.error("Output evaluator failed:", e);
    return {
      text_fidelity: 0, doctrinal_integrity: 0, revelation_depth: 0,
      thinking_pattern_accuracy: 0, opening_accuracy: 0, voice_alignment: 0,
      usefulness: 0, overall: 0, strengths: [], weaknesses: [],
    };
  }
}

// ═══════════════════════════════════════════
// MULTI-ENGINE ORCHESTRATION — FULL PIPELINE
// ═══════════════════════════════════════════
// Flow: Input Normalize → Meaning Extract → Preaching Mind → Scripture/Context →
//       Revelation → Architecture → Draft → Theological Review → Voice → Format → Evaluate → Store

async function multiPassGenerate(apiKey: string, params: any, voiceData: VoiceData, supabase: any): Promise<{ sermon: any; voiceMatch: any; evaluation: OutputEvaluation | null }> {
  const { topic, scripture, context, audience, tone, goal, prompt, action, draftMode, sectionTarget } = params;
  const { voiceBlock, kbContext, traitsUsed, profile, burdenAnalysis, architecture, sectionRevelations, corrections, benchmarks } = voiceData;

  const burdenBlock = burdenAnalysis ? buildBurdenBlock(burdenAnalysis, architecture, sectionRevelations) : "";
  const correctionBlock = buildCorrectionBlock(corrections || []);
  const benchmarkBlock = buildBenchmarkBlock(benchmarks || [], topic, scripture);
  const draftModeInstructions = draftMode === "manuscript"
    ? "\nGenerate FULL manuscript-length content for each section (4-6 paragraphs each)."
    : draftMode === "section" ? `\nFocus ONLY on "${sectionTarget}" section.` : "";

  // ═══ ENGINE 7: DRAFT ENGINE (Pass 1: Structure Draft) ═══
  console.log("ENGINE 7: Structure Draft...");
  const pass1System = `You are the draft engine of a multi-engine sermon-building system.

Your job: draft from the structure and revelation points already created by earlier engines.

You must:
- preserve the existing structure from earlier engines
- build progressively
- explain scripture before applying it
- move in waves of intensity
- keep the draft fresh and original

CRITICAL OPENING RULE — TRUTH-FIRST ENGINE (MANDATORY):
STEP 1 — FRAMING STATEMENT: Begin with truth/concept, NOT the audience
STEP 2 — CLARIFICATION: Expand the frame
STEP 3 — TENSION: Introduce contradiction or conflict
STEP 4 — SCRIPTURE ANCHOR: 1-2 scriptures
STEP 5 — INTERPRETIVE TURN: Unpack what scripture reveals
STEP 6 — DIRECTION SHIFT: Pivot into the body

NEVER start with audience. NEVER open with emotional hooks.
The first 3-6 sentences must feel like DISCOVERY and UNFOLDING TRUTH.

${ARCHITECTURE_PROMPT}
${draftModeInstructions}
${burdenBlock}
${kbContext}
${correctionBlock}
${benchmarkBlock}

Return ONLY valid JSON:
{
  "scriptureText": "Full main scripture text in KJV with reference",
  "supportingScripture": "Optional or null",
  "title": "Short, weighty title",
  "titleAlternatives": ["alt 1", "alt 2"],
  "openingConnection": "spoken-format text",
  "context": "spoken-format text",
  "tension": "spoken-format text",
  "revelation1": {"heading": "...", "content": "spoken-format text"},
  "revelation2": {"heading": "...", "content": "spoken-format text"},
  "revelation3": {"heading": "...", "content": "spoken-format text"},
  "anchorStatement": "One powerful line",
  "anchorSupports": ["...", "...", "..."],
  "application": "spoken-format text",
  "propheticBuild": "spoken-format text",
  "altarCall": "spoken-format text",
  "apostolicInsight": {"doctrinalConnections": ["..."], "emphasisPoints": ["..."], "preachingDirection": "..."}
}`;

  let pass1User = "";
  if (action === "generate") {
    const toneInstruction = tone ? `- Tone: ${tone}` : "- Tone: INFER from the preacher's voice profile and burden analysis.";
    const goalInstruction = goal ? `- Goal: ${goal}` : "- Goal: INFER from the burden analysis.";
    pass1User = `Generate a sermon:
- Topic: ${topic || "Not specified"}
- Scripture: ${scripture || "Not specified"}
- Context: ${context || "None"}
- Audience: ${audience || "General"}
${toneInstruction}
${goalInstruction}

CONTEXT LOCK: Classify (teaching/evangelistic/pastoral/revival/youth) and lock tone.
Return ONLY valid JSON.`;
  } else {
    pass1User = `Generate a sermon from: "${prompt}"
CONTEXT LOCK: Classify and lock tone. Return ONLY valid JSON.`;
  }

  let structureDraft: any = null;
  for (let structAttempt = 0; structAttempt < 2; structAttempt++) {
    try {
      const pass1Raw = await callAI(apiKey, pass1System, pass1User, MODEL_SERMON);
      structureDraft = safeParseJSON(pass1Raw, "Structure Draft");
      break;
    } catch (e: any) {
      console.error(`Structure attempt ${structAttempt + 1} failed:`, e.message);
      if (structAttempt === 1) throw new Error("Message generation failed after multiple attempts — please try again");
      await new Promise(r => setTimeout(r, 2000));
    }
  }
  console.log("ENGINE 7 complete. Title:", structureDraft.title);

  // ═══ ENGINE 11: VOICE REALIZATION (Pass 2) ═══
  console.log("ENGINE 11: Voice Realization...");
  const hasVoiceAdaptation = voiceBlock.length > 50;
  const pass2System = `You are the voice realization engine of a multi-engine sermon system.

${hasVoiceAdaptation ? "LAYER 2 — USER PROFILE ADAPTATION" : "LAYER 2 — UNIVERSAL QUALITY REFINEMENT (no user profile)"}

Your job is to take a completed sermon draft and refine it${hasVoiceAdaptation ? " so it reflects the speaker's authentic preaching voice" : " for maximum preaching quality and spoken delivery"}.

You must NOT rewrite from scratch. Refine what is already there.

${hasVoiceAdaptation ? `VOICE ADAPTATION WEIGHTING:
  Structural movement: 25%
  Revelation style: 20%
  Scripture handling: 15%
  Application posture: 15%
  Opening style: 10%
  Intensity curve: 10%
  Signature language: 5%
Do NOT let phrase frequency dominate.` : `Focus on:
- Strong spoken delivery
- Natural transitions
- Progressive intensity (earned)
- Clear revelation moments
- Powerful but not cliché application`}

WHAT YOU MUST DO:
1. Strengthen tension
2. Improve transitions — every section flows naturally into the next
3. Sharpen application
4. ENFORCE INTENSITY CURVE
5. Clarify revelation

WHAT YOU MUST NOT DO:
- Do NOT stack or repeat known phrases
- Do NOT imitate past sermons
- Do NOT force one style

${voiceBlock}
${burdenBlock}
${correctionBlock}

FORMAT: Spoken delivery — short lines, \\n between thoughts, \\n\\n between groups.
Return the COMPLETE refined sermon as valid JSON with same structure.`;

  const pass2User = `Rewrite this sermon draft. Make every section sound like live spoken delivery.\n\nSERMON DRAFT:\n${JSON.stringify(structureDraft, null, 2)}`;
  const pass2Raw = await callAI(apiKey, pass2System, pass2User, MODEL_VOICE);
  let voiceAligned;
  try { voiceAligned = safeParseJSON(pass2Raw, "Voice Realization"); }
  catch { console.error("Pass 2 parse failed, using structure draft"); voiceAligned = structureDraft; }
  console.log("ENGINE 11 complete.");

  // ═══ ENGINE 7b: CLEAN TEXT ASSEMBLY (Pass 3) ═══
  console.log("ENGINE 7b: Clean text assembly...");
  const pass3System = `You are the final formatting engine of a multi-engine sermon system.

Return ONLY the final sermon content as clean, readable text.

DO NOT return JSON, analysis, metadata, labels, or code blocks.

Use the sermon title as a heading.
Include scripture reference naturally.
Flow each section into the next as one continuous message.
Use line breaks between thoughts, paragraph breaks between sections.
Do NOT include section labels — just let the content flow.

The result should read like a sermon manuscript ready to preach from.`;

  const pass3User = `Convert this sermon into clean flowing text:\n${JSON.stringify(voiceAligned, null, 2)}`;
  let fullText = "";
  try {
    fullText = await callAI(apiKey, pass3System, pass3User, MODEL_LIGHT);
  } catch (e) {
    console.error("Pass 3 failed, assembling manually");
    const s = voiceAligned;
    const parts = [
      s.title || "", "", s.scriptureText || "", s.supportingScripture || "", "",
      s.openingConnection || "", "", s.context || "", "", s.tension || "", "",
      s.revelation1?.content || "", "", s.revelation2?.content || "", "",
      s.revelation3?.content || "", "", s.application || "", "",
      s.propheticBuild || "", "", s.altarCall || "",
    ];
    fullText = parts.filter(Boolean).join("\n");
  }
  console.log("ENGINE 7b complete.");

  const finalSermon = voiceAligned;
  finalSermon.fullText = fullText;

  // ═══ ENGINE 14: OUTPUT EVALUATOR (Pass 4) ═══
  console.log("ENGINE 14: Output Evaluator...");
  let evaluation: OutputEvaluation | null = null;
  try {
    evaluation = await evaluateOutput(apiKey, finalSermon, voiceData);
    console.log(`ENGINE 14 complete. Overall: ${evaluation.overall}, Strengths: ${evaluation.strengths.length}, Weaknesses: ${evaluation.weaknesses.length}`);

    // Store evaluation in database if supabase client is available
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
          engine_versions: { version: "2.0", engines_run: 14, passes: 4 },
        });
      } catch (e) { console.error("Evaluation storage failed:", e); }
    }
  } catch (e) { console.error("Output evaluation failed:", e); }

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
    traits_applied: traitsUsed.verified_phrases || [],
    traits_missing: [],
    passes_run: 4,
    profile_confidence: profile?.overall_confidence || 0,
    profile_stage: profile?.confidence_stage || "unknown",
    verified_phrases_available: traitsUsed.verified_phrases?.length || 0,
    corrections_applied: corrections?.length || 0,
    benchmarks_referenced: benchmarks?.length || 0,
  };

  return { sermon: finalSermon, voiceMatch, evaluation };
}

// ═══════════════════════════════════════════
// MAIN HANDLER
// ═══════════════════════════════════════════

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const body = await req.json();
    const { action } = body;
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
    const SUPABASE_ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");
    const authHeader = req.headers.get("authorization") || "";

    // Create supabase client for data operations
    let supabase: any = null;
    if (authHeader.startsWith("Bearer ") && SUPABASE_URL && SUPABASE_ANON_KEY) {
      supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { global: { headers: { authorization: authHeader } } });
    }

    if (action === "analyze-burden") {
      console.log("Action: analyze-burden");
      let voiceData: VoiceData | null = null;
      if (supabase) {
        voiceData = await loadVoiceData(authHeader, SUPABASE_URL!, SUPABASE_ANON_KEY!, LOVABLE_API_KEY, body.topic || body.prompt, body.scripture, body.audience, undefined, undefined, body.starterTemplate);
      }

      // Run burden analysis
      const burdenRaw = await callAI(LOVABLE_API_KEY, BURDEN_SYSTEM_PROMPT,
        `User input: "${body.prompt || body.topic || ""}"
Topic: ${body.topic || "Not specified"}
Scripture: ${body.scripture || "Not specified"}
Audience: ${body.audience || "General"}
Context/Notes: ${body.context || "None"}
Input type: ${body.inputTag || "auto-detect"}

Interpret the real burden. Return ONLY valid JSON.`, MODEL_BURDEN);

      const burden = safeParseJSON<any>(burdenRaw, "Burden Analysis");
      console.log("Burden analyzed:", burden.burden_statement?.slice(0, 80));

      let openingPreview: string | undefined;
      if (body.previewOpening) {
        const previewSystem = `You are generating ONLY the opening of a sermon — the first 2-4 paragraphs.

YOUR JOB: Write how this message BEGINS. Not the climax. Not the altar call.

REVELATION ENGINE (OPENING-SPECIFIC):
Begin moving toward the GOVERNING TRUTH. Do NOT fully reveal it.
Create gravitational pull toward the governing insight.
Make the listener feel something is being uncovered, not explained.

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

${voiceData?.voiceBlock || ""}
${buildCorrectionBlock(voiceData?.corrections || [])}`;

        const previewUser = `Burden forming: ${burden.burden_statement}
Tension: ${burden.problem_to_address}
Truth: ${burden.key_truth_to_reveal}
Governing Truth: ${burden.governing_truth || "Surface through the opening"}
Deepest Tension: ${burden.deepest_tension || "Begin exposing it"}
Direction: ${burden.suggested_direction}
Topic: ${body.topic || body.prompt || ""}
Scripture: ${body.scripture || "Not specified"}

Write ONLY the opening 2-4 paragraphs.`;

        try {
          openingPreview = await callAI(LOVABLE_API_KEY, previewSystem, previewUser, MODEL_VOICE);
        } catch (e) {
          console.error("Opening preview failed:", e);
        }
      }

      return new Response(JSON.stringify({ burden, openingPreview }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });

    } else if (action === "generate" || action === "quick-generate") {
      let voiceData: VoiceData | null = null;
      if (supabase) {
        voiceData = await loadVoiceData(authHeader, SUPABASE_URL!, SUPABASE_ANON_KEY!, LOVABLE_API_KEY, body.topic || body.prompt, body.scripture, body.audience, body.tone, body.goal, body.starterTemplate);
      }

      const adaptationSource = voiceData?.profile
        ? "voice_profile"
        : voiceData?.starterTemplate
          ? "starter_template"
          : "universal_only";
      console.log(`Starting multi-engine generation... adaptation: ${adaptationSource}`);

      if (!voiceData) {
        voiceData = { profile: null, kbEntries: [], kbContext: "", voiceBlock: "", traitsUsed: {}, burdenAnalysis: null, architecture: null, sectionRevelations: null, corrections: [], benchmarks: [] };
      }

      const { sermon, voiceMatch } = await multiPassGenerate(LOVABLE_API_KEY, body, voiceData, supabase);
      return new Response(JSON.stringify({ ...sermon, _voiceMatch: { ...voiceMatch, adaptation_source: adaptationSource } }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });

    } else if (action === "enhance") {
      let voiceBlock = "";
      let correctionBlock = "";
      if (supabase) {
        const vd = await loadVoiceData(authHeader, SUPABASE_URL!, SUPABASE_ANON_KEY!, LOVABLE_API_KEY);
        voiceBlock = vd?.voiceBlock || "";
        correctionBlock = buildCorrectionBlock(vd?.corrections || []);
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
      const systemPrompt = `You are a sermon refinement engine. Never say AI.
Match the preacher's voice patterns when enhancing.
${voiceBlock ? `\n${voiceBlock}` : ""}
${correctionBlock}
Return ONLY the enhanced text. No JSON, no markdown.`;
      const response = await callAIStream(LOVABLE_API_KEY, systemPrompt,
        `${enhanceMap[body.section] || "Enhance this content."}\n\nOriginal:\n${body.currentContent}`, MODEL_VOICE);
      if (!response.ok) throw new Error("Enhancement failed");
      return new Response(response.body, { headers: { ...corsHeaders, "Content-Type": "text/event-stream" } });

    } else if (action === "apostolic-insight") {
      let kbContext = "";
      if (supabase) {
        const vd = await loadVoiceData(authHeader, SUPABASE_URL!, SUPABASE_ANON_KEY!, LOVABLE_API_KEY, body.prompt);
        kbContext = vd?.kbContext || "";
      }
      const systemPrompt = `You are a doctrinal study assistant for Apostolic ministers. Never say AI.
Ground in Oneness Pentecostal theology.
${kbContext ? "\nReference the preacher's theological emphasis." : ""}
Return valid JSON: {"topic":"...","apostolicInterpretation":"...","doctrinalThemes":["..."],"supportingScriptures":[{"reference":"...","connection":"..."}],"preachingAngles":["..."],"relatedResources":["..."]}`;
      const response = await callAIStream(LOVABLE_API_KEY, systemPrompt,
        `Apostolic insight for: "${body.prompt}"\nReturn ONLY valid JSON.`, MODEL_EVAL);
      if (!response.ok) throw new Error("Insight generation failed");
      return new Response(response.body, { headers: { ...corsHeaders, "Content-Type": "text/event-stream" } });

    } else if (action === "generate-topics") {
      let voiceBlock = "";
      if (supabase) {
        const vd = await loadVoiceData(authHeader, SUPABASE_URL!, SUPABASE_ANON_KEY!, LOVABLE_API_KEY);
        voiceBlock = vd?.voiceBlock ? "\nMatch this preacher's theological burdens." : "";
      }
      const systemPrompt = `You are a sermon topic generator for Apostolic ministers. Never say AI.
Titles: short, direct, weighty.${voiceBlock}
Return JSON array: [{"title":"...","direction":"...","scripture":"..."},...]`;
      const response = await callAIStream(LOVABLE_API_KEY, systemPrompt,
        `Generate 7 sermon ideas for: "${body.prompt}"\nReturn ONLY valid JSON array.`, MODEL_EVAL);
      if (!response.ok) throw new Error("Topic generation failed");
      return new Response(response.body, { headers: { ...corsHeaders, "Content-Type": "text/event-stream" } });

    } else if (action === "preview") {
      const previewMode = body.previewMode || "opening";
      console.log(`Preview generation (${previewMode}) — running full pipeline...`);

      let voiceData: VoiceData | null = null;
      if (supabase) {
        voiceData = await loadVoiceData(authHeader, SUPABASE_URL!, SUPABASE_ANON_KEY!, LOVABLE_API_KEY, body.topic, undefined, undefined, undefined, undefined, body.starterTemplate);
      }

      if (!voiceData) {
        voiceData = { profile: null, kbEntries: [], kbContext: "", voiceBlock: "", traitsUsed: {}, burdenAnalysis: null, architecture: null, sectionRevelations: null, corrections: [], benchmarks: [] };
      }

      const previewParams = {
        ...body,
        action: "quick-generate",
        prompt: body.topic,
        topic: body.topic,
        scripture: "",
        context: "",
        audience: "General",
        tone: "Revelatory",
        goal: "",
      };

      const { sermon, voiceMatch } = await multiPassGenerate(LOVABLE_API_KEY, previewParams, voiceData!, supabase);

      const sectionMap: Record<string, string> = {
        opening: sermon.openingConnection || sermon.context || "",
        mid_message: [sermon.revelation1?.content, sermon.revelation2?.content].filter(Boolean).join("\n\n") || sermon.tension || "",
        closing: [sermon.application, sermon.propheticBuild].filter(Boolean).join("\n\n") || "",
        altar_call: sermon.altarCall || "",
      };

      const preview = sectionMap[previewMode] || sectionMap.opening;

      const provenance = {
        total_sermons: voiceData?.kbEntries?.length || 0,
        profile_confidence: voiceData?.profile?.overall_confidence || 0,
        confidence_stage: voiceData?.profile?.confidence_stage || "no_profile",
        mode: previewMode,
        pipeline: "multi-engine-v2",
        passes_run: voiceMatch?.passes_run || 4,
        voice_match_score: voiceMatch?.overall_score || null,
        corrections_applied: voiceData?.corrections?.length || 0,
        benchmarks_referenced: voiceData?.benchmarks?.length || 0,
      };

      console.log(`Preview complete (${previewMode}).`);
      return new Response(JSON.stringify({ preview, provenance }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });

    } else if (action === "store-correction") {
      // ═══ ENGINE 13: Store user correction ═══
      if (!supabase) throw new Error("Authentication required");
      const { correction_type, correction_text, context: corrContext, source_output_id } = body;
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
});
