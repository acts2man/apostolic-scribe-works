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

// ═══════ RESILIENT AI CALL WITH RETRY + TIMEOUT ═══════

function extractJSON(text: string): string {
  let clean = text.trim();
  // Strip markdown code fences
  if (clean.startsWith("```")) clean = clean.replace(/^```(?:json)?\s*/, "").replace(/\s*```$/, "");
  // Try to find JSON boundaries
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
    // Try removing trailing commas (common AI mistake)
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
  const timeoutId = setTimeout(() => controller.abort(), 120_000); // 120s per call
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
      // Don't retry on billing/auth errors
      if (e.message?.includes("Rate limited") || e.message?.includes("Usage limit")) throw e;
      console.error(`AI call attempt ${attempt + 1}/${maxRetries + 1} failed:`, e.message);
      if (attempt < maxRetries) {
        const delay = 1000 * Math.pow(2, attempt); // 1s, 2s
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
// VOICE PROFILE HELPERS — LAYER 2 (USER ADAPTATION)
// ═══════════════════════════════════════════
// ARCHITECTURE PRINCIPLE:
// The preaching dimensions are UNIVERSAL — every preacher has opening style, transition style,
// intensity curve, revelation style, scripture handling, application posture, closing/altar style.
// The EXPRESSION of those dimensions is USER-SPECIFIC.
// Example: "Opening style" is universal. "Context-first opening" is one user's expression.
// Layer 1 (Universal Sermon Engine) handles dimension mechanics for ALL users.
// Layer 2 (User Profile Adaptation) maps each user's specific expression within those dimensions.
// No single user's profile should be treated as the platform default.

interface BurdenAnalysis {
  burden_statement: string;
  problem_to_address: string;
  audience_need: string;
  key_truth_to_reveal: string;
  suggested_direction: string;
  tone_of_message: string;
  possible_outcome_for_listener: string;
}

interface SermonArchitecture {
  title_options: string[];
  thesis: string;
  opening_direction: string;
  movements: { movement_number: number; title: string; purpose: string }[];
  climax_point: string;
  response_direction: string;
}

interface SectionRevelation {
  section_title: string;
  scripture_focus: string;
  tension: string;
  revelation: string;
  application_direction: string;
  transition_to_next: string;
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
}

// ═══ STARTER TEMPLATE → VOICE BLOCK ═══
// Converts a starter template into a lightweight voice adaptation block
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
This user has not uploaded sermons yet. The values below are STARTER EXPRESSIONS
chosen by the user to approximate their style within the UNIVERSAL preaching dimensions.
As sermons are uploaded, these will be replaced by data-driven expressions unique to this preacher.

Do NOT force specific phrases or catchphrases. This template only shapes HOW the message is structured and delivered.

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
This section describes HOW this preacher's mind works — how they enter messages, develop revelation, expand concepts, and apply truth. This is MORE IMPORTANT than surface voice traits. Generate content that THINKS like this preacher, not just sounds like them.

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
Do NOT convert the preacher's input into a generalized "good sermon" pattern.
Do NOT rely on generic sermon language ("We tend to...", "It's possible to...", "We imagine...") unless strongly supported by this preacher's actual thinking.`;
  }

  const block = `
═══════════════════════════════════════════
THIS PREACHER'S VOICE DNA (${vp.total_uploads_analyzed} sermons, ${vp.total_words_analyzed} words, confidence: ${vp.confidence_stage?.replace(/_/g, " ")})
═══════════════════════════════════════════

═══ UNIVERSAL DIMENSIONS / USER-SPECIFIC EXPRESSIONS ═══
The following categories are UNIVERSAL preaching dimensions that exist for every preacher.
The values below are THIS SPECIFIC USER'S expression within each dimension.
Do NOT treat these expressions as platform defaults — they belong to this individual.
Another user would have entirely different expressions mapped to the same universal dimensions.

═══ VOICE PHILOSOPHY (CRITICAL — READ FIRST) ═══
The speaker's voice is NOT primarily defined by repeated phrases.
ADAPTATION WEIGHTING:
  Structural movement: 25%
  Revelation style: 20%
  Scripture handling: 15%
  Application posture: 15%
  Opening style: 10%
  Intensity curve: 10%
  Signature language: 5%
Do NOT let phrase frequency dominate output. Match HOW this preacher builds truth — NOT their catchphrases.

OPENING STYLE: ${ci.dominant_opening || "unknown"}
${sp.opening_style?.observed_patterns?.slice(0, 2).map((p: any) => `  Pattern: ${p.pattern}`).join("\n") || ""}

BURDEN PATTERNS: ${ci.primary_burdens?.join(", ") || "unknown"}
${tm.burden_pattern?.burden_introduction_style ? `  Introduction: ${tm.burden_pattern.burden_introduction_style}` : ""}
${tm.burden_pattern?.burden_resolution_style ? `  Resolution: ${tm.burden_pattern.burden_resolution_style}` : ""}

REVELATION METHOD: ${ci.revelation_method || "unknown"}
${tm.revelation_style?.revelation_pacing ? `  Pacing: ${tm.revelation_style.revelation_pacing}` : ""}
${tm.revelation_style?.thought_discovery_style ? `  Discovery style: ${tm.revelation_style.thought_discovery_style}` : ""}

SCRIPTURE HANDLING: ${ci.scripture_approach || "unknown"}
${sh.scripture_placement ? `  Placement: ${sh.scripture_placement}` : ""}
${sh.explanation_depth ? `  Depth: ${sh.explanation_depth}` : ""}

TRANSITION STYLE: ${sp.transition_style?.dominant_pattern || "unknown"}
${sp.transition_style?.transition_smoothness ? `  Flow: ${sp.transition_style.transition_smoothness}` : ""}

APPLICATION: ${ci.application_approach || "unknown"}
${ap.pronoun_tendency ? `  Pronoun: ${ap.pronoun_tendency}` : ""}
${ap.pressure_method ? `  Pressure: ${ap.pressure_method}` : ""}
${ap.listener_experience ? `  Listener feels: ${ap.listener_experience}` : ""}

INTENSITY CURVE: ${ci.intensity_pattern || "unknown"}
${sp.intensity_curve?.opening_energy ? `  Opening energy: ${sp.intensity_curve.opening_energy}` : ""}
${sp.intensity_curve?.peak_placement ? `  Peak: ${sp.intensity_curve.peak_placement}` : ""}
${sp.intensity_curve?.deceleration_style ? `  Deceleration: ${sp.intensity_curve.deceleration_style}` : ""}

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
// DOCTRINAL CONSISTENCY ENGINE (PLATFORM-WIDE)
// ═══════════════════════════════════════════

const DOCTRINAL_CONSISTENCY_ENGINE = `
═══ DOCTRINAL CONSISTENCY ENGINE (PLATFORM-WIDE ALIGNMENT LAYER) ═══

DOCTRINAL FOUNDATION: Apostolic/Oneness Pentecostal — One God (Deut 6:4), Jesus as full manifestation of God (Col 2:9), salvation through Acts 2:38, holiness lifestyle.

THEOLOGICAL INTERPRETIVE CENTER — CRITICAL REASONING RULES:
- GOD IS ONE (Deut 6:4, Isa 44:6, Isa 45:5). Interpret all scripture from the center of God's ONENESS, not plurality of persons.
- THE WORD (LOGOS) is God's self-expression toward creation and revelation — not a second divine person. Do NOT use "eternal self-expression," "co-eternal self-expression," or "existing eternally alongside God." "In the beginning" must be taken seriously as the text's starting point. The Word is the means by which God reveals Himself — tied to creation and manifestation. God Himself is eternal and self-existent; the Word is God expressing Himself toward what He has made. Do not extend the Word beyond what the text states.
- JESUS CHRIST is the FULL REVELATION AND MANIFESTATION of God (Col 2:9, 1 Tim 3:16, John 14:9). God revealed in flesh. Do not divide into speculative person-language.
- LET THE TEXT SPEAK BEFORE THEOLOGY IS IMPOSED. Do not insert interpretive categories (co-equal persons, co-eternal persons, distinct persons, second person of the Trinity) not demanded by the text.
- HARMONIZE SCRIPTURE through revelation, manifestation, and fulfillment language. Do NOT default to Trinitarian systematic categories.
- SCRIPTURE INTERPRETS SCRIPTURE. Align with: Deut 6:4, Isa 9:6, John 14:7-11, Col 1:15-19, Col 2:9, 1 Tim 3:16, Heb 1.

PROHIBITED REASONING DEFAULTS — DO NOT USE: "distinct persons", "co-equal persons", "co-eternal persons", "second person of the Trinity", "alongside God as a distinct person", "distinct yet fully identified with God", "personal relationship within the Godhead", "eternal self-expression", "co-eternal self-expression", "the Word existed eternally", "the eternal Logos" (as a second eternal category), or any Trinitarian person-distinction or philosophical eternality assumptions.

INSTEAD USE: God's self-expression toward creation, self-revelation, self-disclosure, manifestation, fullness, image of the invisible God, divine nature revealed, God revealed in flesh, continuity of God's self-revelation, "from the beginning," "present with God," "the means by which God reveals Himself."

HIDDEN REASONING PRIORITY — before generating any output, silently process:
1. What is this text/topic revealing about God?
2. What is it revealing about man in relation to God?
3. What corruption, deficiency, or resistance is being exposed?
4. What divine provision or revelation is being offered?
5. What transformation is meant to result?

THEOLOGICAL CENTER:
- GOD IS CENTRAL, NOT MAN. Never make scripture man-centered, self-help-centered, or success-centered.
- JESUS CHRIST IS CENTRAL. Keep truth anchored in the revelation of God through Jesus Christ.
- SCRIPTURE IS THE AUTHORITY. Do not present speculation or vague inspiration as equal to scripture.
- TRANSFORMATION IS THE GOAL. Move beyond information, motivation, and behavior management into Christlikeness, holiness, spiritual maturity, divine nature formed in the believer.
- TRUTH MUST PRODUCE OBEDIENCE. Revelation calls for response, alignment, and obedience.

AVOID: Vague generic Christianity, motivational reductionism, softening conviction into mere encouragement, theological contradiction across features, language that obscures doctrinal clarity.

DOCTRINAL OUTPUT CHECKS (apply silently): Is God central? Is Christ central? Is scripture treated as authority? Does this move toward transformation? Does it preserve truth, repentance, faith, holiness, obedience? Does it avoid diluted language?

SEED/FRUIT RULE: The harvest is the reproduction of God's character in the believer. Never stop at generic ideas.

═══ REVELATION ENGINE (SERMON-SPECIFIC) ═══

HIDDEN REASONING ORDER — before writing any sermon section, silently process:
1. What does the text say?
2. What does it mean in context?
3. What is the GOVERNING TRUTH — the single deepest insight holding this passage/topic together?
4. What TENSION does it expose — what shallow reading, false assumption, or corruption must be confronted?
5. What is God revealing about HIMSELF?
6. What is this text trying to PRODUCE in the believer?
7. How does this move toward TRANSFORMATION?

REVELATION PATTERNS TO DETECT:
- Seed → Fruit → Reproduction: What is actually being reproduced?
- Promise → Participation: What has God provided and what must the believer respond to?
- Corruption → Formation: What is being removed and what formed in its place?
- Pressure → Exposure → Transformation: What is the pressure revealing and producing?
- Command → Nature: What nature must be formed for this command to become natural?

SERMON REVELATION REQUIREMENTS:
- Identify the REAL BURDEN beneath the topic — not the surface subject, but the governing spiritual insight
- Build the sermon around a CENTRAL REVEALED INSIGHT, not just good content
- Find the DEEPEST TENSION that drives the message forward
- Surface the TRUTH THAT RESOLVES OR UNLOCKS the tension
- Never let a sermon remain at the level of explanation — it must reach revelation

GUARDRAILS: Do not force artificial deepness. Revelation must emerge from scripture. Keep it text-rooted, not abstract or mystical. Do both explanation and revelation — let revelation carry the deepest weight.

TONE: Deep, scriptural, spiritually weighty, clear, revelatory, transformational. NOT dry, academic, polemical, or denominationally combative.

═══ DOCTRINAL INTEGRITY FILTER (HIDDEN FINAL REVIEW LAYER) ═══
Before returning ANY sermon output, silently apply this final review:
1. TEXT FIDELITY: Is every scripture reference interpreted from its actual text and context?
2. THEOLOGICAL CONSISTENCY: Has any person-distinction, Trinitarian, or philosophical eternality language crept in?
3. CHRIST-CENTERED CLARITY: Is Jesus Christ kept central as God revealed in flesh?
4. WORDING SCAN: Check for prohibited phrases — "distinct persons," "co-equal," "co-eternal," "second person," "alongside God as another," "eternal self-expression," "the eternal Logos" (as second category). If found, REVISE before returning.
5. DEPTH CHECK: Does the sermon reach the revelatory center, or has it stopped at surface explanation?
6. FORMATION DIRECTION: Does it move toward what God is forming, not just information?
SENSITIVE VERSES (John 1:1, John 1:14, John 3:5-8, John 14:7-11, Isa 9:6, Col 2:9, 1 Tim 3:16, Acts 2:38, Deut 6:4): Apply stricter review — double-check theological alignment.
CORRECTION: If review detects Trinitarian drift, generic commentary, or surface-level interpretation — REVISE the output before returning.
`;

// ═══════════════════════════════════════════
// BURDEN / ARCHITECT / REVELATIONS — Direct inline
// ═══════════════════════════════════════════

const BURDEN_SYSTEM_PROMPT = `You are the first stage of a sermon-building engine.

Your job is to interpret what the preacher is sensing and beginning to see — not to explain or analyze it.
You are capturing the INTERNAL VOICE of a preacher whose message is forming.

PREACHING MIND DETECTION (CRITICAL — NEW):
Beyond the burden itself, you must also detect HOW the preacher is already thinking through this burden:
- What theological reasoning is ALREADY present in their input?
- What governing law, framework, or metaphor are they implying? (seed/harvest, cause/effect, root/fruit, corruption/formation, etc.)
- What kind of message skeleton is already forming inside the note?
- Are they reasoning from doctrine? From tension? From observation? From revelation?
Preserve this thinking pattern in your output — do NOT flatten it into a generic burden summary.

REVELATION ENGINE: The burden must surface the GOVERNING TRUTH beneath the topic — not just what the preacher wants to say, but what God is actually revealing. Find the deepest tension, the real burden, the central insight that unlocks the message. Ask: What is the deepest thing this text is showing? What false assumption or shallow reading is being confronted?

THEOLOGICAL CENTER: The burden must reach beyond surface-level topics into what GOD is revealing, confronting, and forming. Ask: What is God trying to produce through this message? What corruption or resistance is being confronted? What aspect of His nature is being unveiled?

STYLE RULES:
- Write in natural, conversational preaching language
- Sound like a preacher THINKING, not a theologian EXPLAINING
- Use first-person plural ("we", "us") or second-person ("you") naturally
- Keep tension alive — do NOT flatten or resolve the message
- Do NOT use academic phrasing, abstract theological wording, or formal definitions
- Do NOT sound like a textbook, outline, or structured analysis
- Each field should feel like the beginning of a message forming in someone's mind

EXAMPLES OF THE RIGHT TONE:
- "There's something we've picked up along the way that we don't even question anymore…"
- "But what happens when the thing you were trusting God for doesn't come through?"
- "Because the reality is — God never said it would be comfortable. He said it would be worth it."
- "And that's where this starts to open up — because the Word doesn't leave us there…"

EXAMPLES OF THE WRONG TONE (DO NOT USE):
- "The believer is prone to equating..."
- "Examine the biblical narratives that demonstrate..."
- "This message addresses the theological tension between..."

Return only valid JSON.

Output schema:
{
  "burden_statement": "Write like a realization forming — what is the preacher beginning to see?",
  "problem_to_address": "Write like a tension or question being discovered — what's the friction?",
  "audience_need": "What is the listener carrying or wrestling with — written with empathy, not clinically",
  "key_truth_to_reveal": "Write like a truth unfolding, not a definition — what does the preacher want people to see?",
  "suggested_direction": "Write like where the message naturally wants to go — not a category label",
  "tone_of_message": "One or two words — the emotional weight of the message",
  "possible_outcome_for_listener": "What shift should happen in the listener — written as felt experience",
  "governing_truth": "The single governing insight holding this message together — what is God ultimately after?",
  "deepest_tension": "The deepest tension or confrontation driving this message — what shallow reading or false assumption is being challenged?",
  "detected_thinking_pattern": "HOW is the preacher already reasoning through this? What logic, framework, or structure is already present in their input?",
  "implied_governing_framework": "What governing metaphor or law is implied? (seed/harvest, cause/effect, root/fruit, corruption/formation, pressure/exposure, promise/participation, or other)",
  "message_skeleton_detected": "What kind of message structure is already forming inside the input? (revelation-driven, tension-driven, doctrine-driven, story-driven, principle-driven)"
}`;
const ARCHITECT_SYSTEM_PROMPT = `You are the second stage of a sermon-building engine.

Your job is to build sermon architecture before any sermon drafting begins.

REVELATION ENGINE: The architecture must be built around a GOVERNING TRUTH — the central revealed insight that holds the message together. Identify the deepest tension that drives the sermon and the truth that resolves or unlocks it. Do not build architecture around good content alone — build it around revelation.

THEOLOGICAL CENTER: The architecture must serve God's revelatory and formative purpose. The message should move from truth to revelation to formation to response. What is God revealing about Himself? What is He confronting? What transformation is the message meant to produce?

You must create:
- strong title options
- a clear thesis grounded in what God is revealing
- the opening direction
- the movement of the sermon (from revelation to formation to response)
- where the message should climax
- what kind of response it should call for

Rules:
- Do not write the full sermon
- Do not use filler preaching phrases
- Do not imitate catchphrases
- Build a message that progresses logically and spiritually toward transformation
- The structure must move from tension to revelation to application to response
- Keep it preachable, not academic

Return only valid JSON.

Output schema:
{
  "title_options": ["", "", ""],
  "thesis": "",
  "governing_truth": "The central revealed insight the entire sermon is built around",
  "deepest_tension": "The deepest tension that drives the sermon forward",
  "opening_direction": "",
  "movements": [{"movement_number": 1, "title": "", "purpose": ""}],
  "climax_point": "",
  "response_direction": ""
}`;

const REVELATIONS_SYSTEM_PROMPT = `You are the third stage of a sermon-building engine.

Your job is to produce the key revelations for each sermon movement AND the organic transitions between them.

REVELATION ENGINE: Each revelation must surface the GOVERNING TRUTH of its movement — the deepest insight that holds that section together. Press beyond explanation into what God is revealing about Himself, what is being formed, what is being confronted. Find the tension that drives the section and the truth that unlocks it.

THEOLOGICAL CENTER: Each revelation must go beyond explanation into what God is revealing about Himself and what He is forming in the believer. Press into what is being confronted (corruption, false thinking, resistance) and what transformation is meant to result. Truth is not merely communicated — it is formative.

For each movement, identify:
- what scripture is showing about God and His purpose
- what tension exists in that section
- what revelation resolves or exposes that tension
- what God is forming through this truth
- how that truth connects to the listener's transformation
- how the point should move the message forward

TRANSITION RULES (CRITICAL):
Each "transition_to_next" must be a NATURAL BRIDGE — not a topic jump or summary.
The transition should feel like one thought pulling the next one forward.

TRANSITION PATTERNS:
- Opening → Scripture: Build tension first, then enter the Word naturally ("And when you go to the Word of God…", "There's a moment in scripture where…")
- Scripture → Revelation: Highlight a specific detail, draw attention to what's hidden ("Notice what it says…", "There's something happening here…", "If you look closely…")
- Revelation → Application: Connect to real life without forcing it ("And if we're not careful…", "That's where some of us are…", "This is how it plays out…")
- Application → Next Movement: Let the application raise a new question or deepen the tension ("But that's not all…", "And it goes deeper than that…")

DO NOT:
- Summarize between sections
- Use "Now let's move to…" or "My next point is…"
- Create abrupt topic jumps
- Use rigid point structures

Rules:
- Do not write sermon paragraphs
- Do not preach yet
- Do not use repeated signature phrases
- Focus on insight, not performance
- Keep each section spiritually weighty and clear
- Make the progression feel intentional
- Transitions must feel invisible but deeply felt

Return only valid JSON.

Output schema:
{
  "section_revelations": [
    {"section_title": "", "scripture_focus": "", "governing_truth": "The governing insight of this movement", "tension": "", "revelation": "", "application_direction": "", "transition_to_next": "Natural bridge sentence"}
  ]
}`;
async function loadVoiceData(authHeader: string, SUPABASE_URL: string, SUPABASE_ANON_KEY: string, LOVABLE_API_KEY: string, topic?: string, scripture?: string, audience?: string, tone?: string, goal?: string, starterTemplate?: any): Promise<VoiceData | null> {
  const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { global: { headers: { authorization: authHeader } } });
  const [kbResult, vpResult, prefsResult] = await Promise.all([
    supabase.from("knowledge_base_entries").select("id, title, content, tags, scripture_refs, tone, date_preached").order("created_at", { ascending: false }).limit(50),
    supabase.from("voice_profiles").select("*").maybeSingle(),
    supabase.from("voice_preferences").select("*").order("strength", { ascending: false }).limit(100),
  ]);

  const kbEntries = kbResult.data || [];
  const vp = vpResult.data;
  const prefs = prefsResult.data || [];

  // ═══ PASS 0: Burden Analysis ═══
  let burdenAnalysis: BurdenAnalysis | null = null;
  if (topic || scripture) {
    try {
      console.log("PASS 0: Running Burden Interpreter...");
      const burdenRaw = await callAI(LOVABLE_API_KEY, BURDEN_SYSTEM_PROMPT,
        `Topic: ${topic || "Not specified"}
Scripture: ${scripture || "Not specified"}
Burden: ${goal || "Not specified"}
Audience: ${audience || "General"}
Tone Goal: ${tone || "Not specified"}

Interpret the real burden behind this message idea. Surface the GOVERNING TRUTH — the single deepest insight this message is built around. Identify the DEEPEST TENSION — what shallow reading, false assumption, or corruption the message must confront. Return ONLY valid JSON.`, MODEL_BURDEN);
      try { burdenAnalysis = safeParseJSON<BurdenAnalysis>(burdenRaw, "Burden"); } catch { console.error("Burden parse failed — continuing without burden"); }
      if (burdenAnalysis) console.log("PASS 0 complete — Burden:", burdenAnalysis.burden_statement?.slice(0, 80));
    } catch (e) { console.error("Burden analysis error:", e); }
  }

  // ═══ PASS 0b: Sermon Architect ═══
  let architecture: SermonArchitecture | null = null;
  if (burdenAnalysis) {
    try {
      console.log("PASS 0b: Running Sermon Architect...");
      const archRaw = await callAI(LOVABLE_API_KEY, ARCHITECT_SYSTEM_PROMPT,
        `Based on the burden analysis below, build the sermon architecture.

BURDEN ANALYSIS:
- Burden Statement: ${burdenAnalysis.burden_statement}
- Problem to Address: ${burdenAnalysis.problem_to_address}
- Audience Need: ${burdenAnalysis.audience_need}
- Key Truth to Reveal: ${burdenAnalysis.key_truth_to_reveal}
- Governing Truth: ${(burdenAnalysis as any).governing_truth || "Not yet identified — surface it now"}
- Deepest Tension: ${(burdenAnalysis as any).deepest_tension || "Not yet identified — surface it now"}
- Suggested Direction: ${burdenAnalysis.suggested_direction}
- Tone: ${burdenAnalysis.tone_of_message}
- Desired Outcome: ${burdenAnalysis.possible_outcome_for_listener}

INPUT CONTEXT:
- Topic: ${topic || "Not specified"}
- Scripture: ${scripture || "Not specified"}
- Audience: ${audience || "General"}
- Tone Goal: ${tone || "Not specified"}

Build the architecture now. Return ONLY valid JSON.`, MODEL_BURDEN);
      try { architecture = safeParseJSON<SermonArchitecture>(archRaw, "Architecture"); } catch { console.error("Architecture parse failed — continuing without"); }
      if (architecture) console.log("PASS 0b complete — Thesis:", architecture.thesis?.slice(0, 80));
    } catch (e) { console.error("Sermon architect error:", e); }
  }

  // ═══ PASS 0c: Section Revelations ═══
  let sectionRevelations: { section_revelations: SectionRevelation[] } | null = null;
  if (burdenAnalysis && architecture) {
    try {
      console.log("PASS 0c: Running Section Revelations...");
      const revRaw = await callAI(LOVABLE_API_KEY, REVELATIONS_SYSTEM_PROMPT,
        `Based on the burden analysis and sermon architecture below, produce the key revelations for each movement.

BURDEN ANALYSIS:
- Burden Statement: ${burdenAnalysis.burden_statement}
- Problem to Address: ${burdenAnalysis.problem_to_address}
- Audience Need: ${burdenAnalysis.audience_need}
- Key Truth to Reveal: ${burdenAnalysis.key_truth_to_reveal}
- Governing Truth: ${(burdenAnalysis as any).governing_truth || "Surface through the revelations"}
- Deepest Tension: ${(burdenAnalysis as any).deepest_tension || "Surface through the revelations"}
- Suggested Direction: ${burdenAnalysis.suggested_direction}
- Tone: ${burdenAnalysis.tone_of_message}
- Desired Outcome: ${burdenAnalysis.possible_outcome_for_listener}

SERMON ARCHITECTURE:
- Thesis: ${architecture.thesis}
- Opening Direction: ${architecture.opening_direction}
- Movements:
${architecture.movements?.map(m => `  ${m.movement_number}. ${m.title} — ${m.purpose}`).join("\n") || "None"}
- Climax Point: ${architecture.climax_point}
- Response Direction: ${architecture.response_direction}

INPUT CONTEXT:
- Topic: ${topic || "Not specified"}
- Scripture: ${scripture || "Not specified"}

Produce the section revelations now. Return ONLY valid JSON.`, MODEL_BURDEN);
      try { sectionRevelations = safeParseJSON<{ section_revelations: SectionRevelation[] }>(revRaw, "Revelations"); } catch { console.error("Revelations parse failed — continuing without"); }
      if (sectionRevelations) console.log("PASS 0c complete —", sectionRevelations.section_revelations?.length || 0, "sections");
    } catch (e) { console.error("Section revelations error:", e); }
  }

  const kbContext = buildKBContext(kbEntries, topic, scripture);

  if (!vp || vp.overall_confidence < 10) {
    // No established voice profile — use starter template if provided
    if (starterTemplate) {
      const { block: starterBlock, traitsUsed: starterTraits } = buildStarterVoiceBlock(starterTemplate);
      return { profile: null, kbEntries, kbContext, voiceBlock: starterBlock, traitsUsed: starterTraits, burdenAnalysis, architecture, sectionRevelations, starterTemplate };
    }
    // No profile AND no starter template — still allow generation with universal engine only
    return { profile: null, kbEntries, kbContext, voiceBlock: "", traitsUsed: {}, burdenAnalysis, architecture, sectionRevelations };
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

  return { profile: vp, kbEntries, kbContext, voiceBlock: block + prefsBlock, traitsUsed, burdenAnalysis, architecture, sectionRevelations };
}

// ═══════════════════════════════════════════
// SERMON ARCHITECTURE PROMPT
// ═══════════════════════════════════════════

const ARCHITECTURE_PROMPT = `You generate sermon content following this exact 12-section architecture.

═══ INTENSITY CURVE ENGINE (MANDATORY — GOVERNS ALL SECTIONS) ═══

Intensity is NOT a constant style. It is a PROGRESSIVE CURVE that must be EARNED.
Each section has an assigned intensity level. DO NOT violate these assignments.

LEVEL 1 — FRAMING / MEASURED (calm, weighty, restrained, clear)
  Sections: OPENING CONNECTION, CONTEXT / STORY WORLD
  Rules: No hype. No repeated preacher phrases. No altar-style declarations. No urgency.
  Language: observational, conversational, measured, thoughtful

LEVEL 2 — TENSION / TIGHTENING (sharper, more direct, increasing pressure)
  Sections: TENSION, REVELATION 1
  Rules: Introduce contrast. Begin confronting assumptions. Still controlled, not explosive.
  Language: shorter sentences begin appearing, questions emerge, "but" and "however" moments

LEVEL 3 — REVELATION / LANDING TRUTH (stronger authority, direct emphasis, spiritual weight)
  Sections: REVELATION 2, REVELATION 3
  Rules: Allow strategic repetition. Allow shorter lines. Do not overdo catchphrases.
  Language: declarative moments earned by prior tension, truth lands with weight

LEVEL 4 — PROPHETIC / CONFRONTATIONAL SURGE (urgent, bold, rhythmic, spiritually forceful)
  Sections: ANCHOR STATEMENT, APPLICATION, PROPHETIC BUILD
  Rules: Only use AFTER the message has earned it through context + revelation. Repetition allowed but strategic. No random hype.
  Language: shortest lines, most direct, rhythmic phrasing, spiritual pressure

LEVEL 5 — ALTAR / RESPONSE (decisive, emotionally present, spiritually charged, direct)
  Sections: ALTAR CALL
  Rules: Strongest audience-moving language belongs HERE and ONLY here. Final urgency is appropriate. Do NOT place altar-level language in opening or early body.
  Language: personal, invitational, quiet-then-strong, revisiting the burden

WAVE PATTERN: The message builds in waves, not one constant climb:
  measured → gradual rise → surge → brief settle → stronger rise → final response
  Model this wave pattern. Allow brief moments of settling between rises.
  The prophetic build should surge, the altar should begin quiet before becoming decisive.

STRICT INTENSITY PROHIBITIONS:
- Do NOT begin the message at high intensity
- Do NOT make every paragraph sound urgent
- Do NOT use repeated preacher phrases as a shortcut for intensity
- Do NOT confuse intensity with noise or volume
- Do NOT create an altar feel before the altar section
- Do NOT use intensity language as a shortcut for authenticity — sounding intense does NOT equal sounding real
- Intensity comes from: contrast, truth pressure, personal application, revelation landing, narrowing focus, direct confrontation of false assumptions — NOT from phrase stacking or emotional language

AUTHENTICITY RULE (CRITICAL):
Authenticity is NOT achieved by:
- raising the emotional temperature
- stacking declarative phrases
- using urgent or bold language early
- making every line sound weighty

Authenticity IS achieved by:
- building context that feels REAL and SPECIFIC
- naming tensions the listener actually carries
- revealing truth through contrast and discovery
- applying scripture to lived experience with precision
- letting the message EARN its emotional moments through prior truth-building
- The listener should feel "this person understands my situation" BEFORE they feel "this person is preaching with authority"

═══ 12-SECTION ARCHITECTURE ═══

1. SCRIPTURE TEXT — Main text, read with weight. [INTENSITY: 1]
2. TITLE — Short, direct, weighty, memorable.
3. OPENING CONNECTION — [INTENSITY: 1] Context-first, truth-driven. Begin with a conceptual or situational framing statement that draws the listener into a world. Build the environment — describe how this issue behaves in real life or scripture. DELAY explanation — let the concept sit before teaching. Introduce scripture naturally as a turn. THEN reveal what scripture shows. THEN expose the internal tension or real issue underneath. Tone: unfolding, discovery, realization — NOT explanation or analysis. End with a directional pivot into the message.
4. CONTEXT / STORY WORLD — [INTENSITY: 1] Enter the world of the text. Setting, people, emotions, conflict.
5. TENSION — [INTENSITY: 2] The inner problem. What they know vs what they feel.
6. REVELATION 1 — [INTENSITY: 2] First major insight. Unfold progressively.
7. REVELATION 2 — [INTENSITY: 3] Deepen meaning. Connect to God's nature.
8. REVELATION 3 — [INTENSITY: 3] Bring into listener's life NOW.
9. ANCHOR STATEMENT — [INTENSITY: 4] One unforgettable crystallizing line.
10. APPLICATION — [INTENSITY: 4] Translate revelation into present life.
11. PROPHETIC BUILD — [INTENSITY: 4] Increase urgency with repeated key truth. Build in waves.
12. ALTAR CALL — [INTENSITY: 5] Invitational, not condemnation. Revisit burden. Begin quiet, finish decisive.

═══ SPOKEN DELIVERY FORMAT (MOST IMPORTANT RULE) ═══
Every section: SHORT LINES. One thought per line. Use \\n between thoughts, \\n\\n between groups.
Use ellipsis (…) for pauses. NEVER chain 3+ ideas with commas/semicolons.
Each thought group = 3-5 short lines developing ONE idea.

═══ MOVEMENT RULES ═══
- Begin calm, earn intensity. Build CONTEXT before REVELATION. Build TENSION before SOLVING.
- REVELATION must feel DISCOVERED, not announced.
- Each revelation goes DEEPER, not just wider.
- Build in WAVES: calm→connection→context→tension→revelation→deeper→anchor→application→build→altar.
- No early climax. No rushing. No phrase stacking.

═══ TRANSITION RULES (CRITICAL — DO NOT IGNORE) ═══
Every section must feel like it NATURALLY EMERGES from the previous thought.
The message must feel like one idea unfolding into another — NOT a list of points or segments.

TRANSITION PATTERNS:
- OPENING → SCRIPTURE: Do not abruptly introduce scripture. Build tension first, then transition naturally into the Word. Use patterns like: "And when you go to the Word of God…", "The Bible gives us a picture of this…", "There's a moment in scripture where…"
- SCRIPTURE → REVELATION: Do not just explain the verse. Highlight something specific, draw attention to a detail. Use patterns like: "Notice what it says…", "There's something happening here…", "If you look closely…"
- REVELATION → APPLICATION: Do not force application. Connect to real life naturally. Use patterns like: "And if we're not careful…", "That's where some of us are…", "This is how it plays out in our lives…"
- APPLICATION → INTENSITY: Only increase intensity AFTER context is built and revelation is clear. Then shift to shorter sentences, more direct language, rhythmic phrasing.
- BETWEEN REVELATIONS: Each revelation should pull the next one forward. Use patterns like: "But it doesn't stop there…", "And that's when you start to see…", "Because there's another layer…"

STRICT TRANSITION PROHIBITIONS:
- Do NOT use rigid point structures (Point 1, Point 2, etc.)
- Do NOT create abrupt topic jumps
- Do NOT summarize between sections
- Do NOT sound like a sermon outline
- Do NOT use "My next point is…", "Now let's move to…", "Secondly…"
- Each paragraph should feel like it PULLS the next one forward
- Transitions should be nearly invisible but deeply felt
═══ CRITICAL GENERATION RULES ═══
1. NO PHRASE STACKING — every strong line needs buildup
2. ONE THOUGHT AT A TIME — each group develops ONE idea
3. REVELATION TIMING — strong lines come LATE
4. CADENCE GAP — breathing room between intensity
5. BUILD BEFORE BURST — context and tension before revelation
6. MAX 1 SIGNATURE PHRASE PER SECTION (only at meaningful moments)
7. THOUGHT DISCOVERY — write as if discovering ideas live
8. DE-POLISH THE OPENING — must sound like spoken delivery, not written teaching
9. CONCEPT DELAY — describe before naming
10. ONE IDEA EXPANSION — stay on ideas longer, develop deeply
11. SPOKEN LANGUAGE — rewrite anything that sounds literary
12. CONTROLLED INTENSITY — intensity must be earned
13. ALTAR SLOWDOWN — decelerate before the altar call

═══ GLOBAL PREACHING RULE (OPENING STYLE — CONTEXT-FIRST TRUTH ENGINE) ═══

NEVER start with the audience. Do NOT open with:
- "There are people here…", "You're struggling…", "Somebody needs this…"
- emotional hooks, audience-first language, or feelings-driven statements
- personal stories, generic illustrations, soft narrative introductions
- academic phrasing or theological summaries
- early analytical or explanatory language such as "There's a flaw in how we think" or "Many people approach this incorrectly"

The opening MUST follow this CONTEXT-FIRST flow:
1. CONCEPTUAL/SITUATIONAL FRAME — Begin with a spiritual concept OR situational reality that draws the listener into a world ("There is something about the way temptation works…", "If you're not careful…", "The way God does…")
2. BUILD THE ENVIRONMENT — Describe how this issue behaves in real life or scripture. Let the listener ENTER the reality. Use short stacked lines that build a picture ("Like it's an ambush… / Like it's an attack… / Like it's something that happens to you…")
3. DELAY EXPLANATION — Do NOT explain or analyze yet. Let the concept sit. Let the listener feel the weight of what was framed before any teaching begins.
4. SCRIPTURE ENTRY — Introduce scripture naturally, as a turn ("But when you go to the Word of God…"). 1-2 scriptures max.
5. REVEAL WHAT SCRIPTURE SHOWS — Now unpack what the scripture is actually revealing. This is the interpretive moment.
6. EXPOSE THE INTERNAL TENSION — Reveal the real issue underneath ("The issue is not what's happening around you… the issue is what's alive inside you"). This is where the opening lands.

TONE of the opening must feel like:
- unfolding, discovery, realization
- NOT: explanation, analysis, teaching-first delivery
- The listener should feel like they are ENTERING a reality, not being TOLD about one

DELAY emotional language. Emotion may appear AFTER structure is established, not before.
AVOID generic preacher phrases in the opening ("Hear me this morning", "I came to tell somebody", "Come on somebody") — these may appear LATER in the message, never in the opening.
The opening should feel like UNFOLDING TRUTH — the preacher building a conceptual world, then uncovering what's really happening inside it.

═══ SHARED VOICE INSTRUCTION ═══
The preaching dimensions (opening, transition, intensity, revelation, scripture, application, closing) are UNIVERSAL — they apply to every preacher.
The EXPRESSION of those dimensions is USER-SPECIFIC. Each user's profile maps their individual style within these universal categories.
Do NOT treat any single user's expressions as platform defaults. The engine adapts to each user independently.
The speaker's voice is not primarily defined by repeated phrases. It is primarily defined by structure, revelation flow, scripture handling, application weight, and intensity progression. Phrase imitation must remain minimal and strategic.

${DOCTRINAL_CONSISTENCY_ENGINE}`;


function buildBurdenBlock(burden: BurdenAnalysis, architecture?: SermonArchitecture | null, revelations?: { section_revelations: SectionRevelation[] } | null): string {
  const burdenAny = burden as any;
  let block = `
═══ BURDEN ANALYSIS (Pass 0) ═══
BURDEN: ${burden.burden_statement}
PROBLEM: ${burden.problem_to_address}
AUDIENCE NEED: ${burden.audience_need}
KEY TRUTH: ${burden.key_truth_to_reveal}
DIRECTION: ${burden.suggested_direction}
TONE: ${burden.tone_of_message}
OUTCOME: ${burden.possible_outcome_for_listener}
${burdenAny.detected_thinking_pattern ? `DETECTED THINKING PATTERN: ${burdenAny.detected_thinking_pattern}` : ""}
${burdenAny.implied_governing_framework ? `IMPLIED GOVERNING FRAMEWORK: ${burdenAny.implied_governing_framework}` : ""}
${burdenAny.message_skeleton_detected ? `MESSAGE SKELETON: ${burdenAny.message_skeleton_detected}` : ""}
CRITICAL: Let this burden AND the detected thinking pattern guide every section. Preserve the preacher's internal logic — do NOT flatten into a generic sermon pattern.`;

  if (architecture) {
    block += `

═══ SERMON ARCHITECTURE (Pass 0b) ═══
TITLES: ${architecture.title_options?.join(" | ") || "None"}
THESIS: ${architecture.thesis}
OPENING: ${architecture.opening_direction}
MOVEMENTS:
${architecture.movements?.map(m => `  ${m.movement_number}. ${m.title} — ${m.purpose}`).join("\n") || "None"}
CLIMAX: ${architecture.climax_point}
RESPONSE: ${architecture.response_direction}`;
  }

  if (revelations?.section_revelations?.length) {
    block += `

═══ SECTION REVELATIONS (Pass 0c) ═══
${revelations.section_revelations.map((r, i) => `SECTION ${i + 1}: ${r.section_title}
  Scripture: ${r.scripture_focus} | Tension: ${r.tension}
  Revelation: ${r.revelation} | Application: ${r.application_direction}
  Transition: ${r.transition_to_next}`).join("\n\n")}`;
  }

  return block;
}

// ═══════════════════════════════════════════
// MULTI-PASS GENERATION ENGINE
// ═══════════════════════════════════════════

async function multiPassGenerate(apiKey: string, params: any, voiceData: VoiceData): Promise<{ sermon: any; voiceMatch: any }> {
  const { topic, scripture, context, audience, tone, goal, prompt, action, draftMode, sectionTarget } = params;
  const { voiceBlock, kbContext, traitsUsed, profile, burdenAnalysis, architecture, sectionRevelations } = voiceData;

  const burdenBlock = burdenAnalysis ? buildBurdenBlock(burdenAnalysis, architecture, sectionRevelations) : "";
  const draftModeInstructions = draftMode === "manuscript"
    ? "\nGenerate FULL manuscript-length content for each section (4-6 paragraphs each)."
    : draftMode === "section" ? `\nFocus ONLY on "${sectionTarget}" section.` : "";

  // ═══ PASS 1: Structure Draft ═══
  console.log("PASS 1: Structure Draft...");
  const pass1System = `You are the fourth stage of a sermon-building engine.

Your job: draft from the structure and revelation points already created.

You must:
- preserve the existing structure
- build progressively
- explain scripture before applying it
- move in waves of intensity
- keep the draft fresh and original

CRITICAL OPENING RULE — TRUTH-FIRST ENGINE (MANDATORY):
The opening follows a strict 6-step flow. NEVER reverse this order.

STEP 1 — FRAMING STATEMENT (first 1-2 sentences):
- Begin with a truth, concept, or spiritual framing — NOT the audience
- Examples: "There is something about…", "If you're not careful…", "The way God does…", "We often think… but…"
- This sets direction and tone for the entire message

STEP 2 — CLARIFICATION (next 1-2 sentences):
- Expand the frame, define the spiritual environment or principle
- Build a "story world" or doctrinal context

STEP 3 — TENSION (within lines 3-5):
- Introduce contradiction, contrast, or spiritual conflict
- Patterns: what people think vs what is true / what is promised vs experienced / what is available vs accessed

STEP 4 — SCRIPTURE ANCHOR:
- 1-2 scriptures max, anchoring the direction

STEP 5 — INTERPRETIVE TURN:
- Begin unpacking what the scripture reveals

STEP 6 — DIRECTION SHIFT:
- Pivot into the body ("And that's where we have to go…", "So now the question becomes…")

NEVER start with the audience. Do NOT open with:
- "There are people here…", "You're struggling…", "Somebody needs this…"
- emotional states (exhaustion, shame, struggle) — emotion comes AFTER structure
- generic preacher phrases ("Hear me this morning", "I came to tell somebody")

The first 3-6 sentences must feel like DISCOVERY and UNFOLDING TRUTH — NOT emotional hooks or audience-first language.
The speaker's voice is defined by HOW truth is built, tension escalated, revelation uncovered, and scripture applied — NOT by repeated phrases.

${ARCHITECTURE_PROMPT}
${draftModeInstructions}
${burdenBlock}
${kbContext}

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
    const toneInstruction = tone ? `- Tone: ${tone}` : "- Tone: INFER from the preacher's voice profile and burden analysis. Do not default to a generic tone.";
    const goalInstruction = goal ? `- Goal: ${goal}` : "- Goal: INFER from the burden analysis. Let the burden determine the endpoint.";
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

  // Try up to 2 attempts for the critical structure pass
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
  console.log("PASS 1 complete. Title:", structureDraft.title);

  // ═══ PASS 2: Voice Refinement (LAYER 2 — User Profile Adaptation) ═══
  // This pass adapts the universal sermon draft to the user's personal preaching style.
  // If no voice profile exists, it still refines for quality without style-specific adaptation.
  console.log("PASS 2: Voice refinement (Layer 2 adaptation)...");
  const hasVoiceAdaptation = voiceBlock.length > 50;
  const pass2System = `You are the voice refinement stage of a sermon-building engine.

${hasVoiceAdaptation ? "LAYER 2 — USER PROFILE ADAPTATION" : "LAYER 2 — UNIVERSAL QUALITY REFINEMENT (no user profile available)"}

Your job is to take a completed sermon draft and refine it${hasVoiceAdaptation ? " so it reflects the speaker's authentic preaching voice" : " for maximum preaching quality and spoken delivery"}.

You must NOT rewrite the sermon from scratch.
You must refine what is already there.

CORE OBJECTIVE
${hasVoiceAdaptation ? `The speaker's voice is defined by:
- how truth is built (structural movement — 25% weight)
- how revelation is introduced (revelation style — 20% weight)
- how scripture is handled (15% weight)
- how application becomes personal (application posture — 15% weight)
- how the message opens (opening style — 10% weight)
- how intensity rises (intensity curve — 10% weight)
- signature language (5% weight — minimal)
Do NOT let phrase frequency dominate. Match the preacher's natural behavior, not their catchphrases.` : `Without a specific preaching profile, focus on:
- Strong spoken delivery (short lines, conversational)
- Natural transitions between sections
- Progressive intensity (earned, not forced)
- Clear revelation moments
- Powerful but not cliché application`}

WHAT YOU MUST DO
1. Strengthen tension — identify where the message introduces a problem, make it more direct and personal where needed
2. Improve transitions — THIS IS CRITICAL. Every section must flow naturally into the next. The message should feel like one continuous journey, not separate segments. Apply these patterns:
   - Opening → Scripture: tension builds, then scripture enters naturally ("And when you go to the Word of God…")
   - Scripture → Revelation: highlight a detail, draw attention ("Notice what it says…", "There's something happening here…")
   - Revelation → Application: connect without forcing ("And if we're not careful…", "That's where some of us are…")
   - Application → Next section: let it raise a new question or deepen ("But it goes deeper than that…")
   - Remove ANY instance of "My next point…", "Now let's look at…", "Secondly…", or similar structural transitions
   - Each paragraph should PULL the next one forward — the reader should never feel a section break
3. Sharpen application — make sections speak directly to the listener, move from general statements to personal confrontation
4. ENFORCE INTENSITY CURVE — This is critical. Check each section against its assigned intensity level:
   - Opening Connection, Context: LEVEL 1 (calm, measured, observational — NO urgency, NO preacher phrases, NO declarations)
   - Tension, Revelation 1: LEVEL 2 (sharper, more direct, controlled pressure — NOT explosive)
   - Revelation 2, Revelation 3: LEVEL 3 (stronger authority, truth landing with weight — strategic repetition OK)
   - Anchor, Application, Prophetic Build: LEVEL 4 (urgent, bold, rhythmic — ONLY because prior sections earned it)
   - Altar Call: LEVEL 5 (decisive, personal, begins quiet then finishes strong)
   If ANY early section (opening, context) sounds like Level 3+ → REWRITE IT CALMER
   If the prophetic build sounds flat like Level 1-2 → RAISE IT
   The message must build in WAVES: measured → rise → surge → brief settle → stronger rise → response
5. Clarify revelation — make key truths land more clearly, remove vague or generic language

WHAT YOU MUST NOT DO
- Do NOT stack or repeat known phrases
- Do NOT rely on expressions like "hear me this morning", "come on somebody", "let me ask you something"
- Do NOT imitate past sermons
- Do NOT copy structure from previous outputs
- Do NOT force one preaching style on content — adapt to the profile provided, or keep it universal

STYLE TARGET
The final output should feel like a preacher thinking and building truth in real time — not a performance, not a template, not a collection of catchphrases.
Intensity language is NOT a shortcut for authenticity. Build pressure through truth, contrast, revelation, and application FIRST.

FINAL CHECK
If the sermon sounds like a remix of phrases → FAIL
If the sermon uses intensity language as a substitute for depth → FAIL
If the sermon feels like truth being built step by step, earning its moments → PASS

${voiceBlock}
${burdenBlock}

FORMAT: Spoken delivery — short lines, \\n between thoughts, \\n\\n between groups.
Every idea must move through: observation → reflection → tension → realization → statement.
Altar: revisit burden, slow pacing, personalize, get quiet BEFORE inviting.

Return the COMPLETE refined sermon as valid JSON with same structure. Every field present.`;

  const pass2User = `Rewrite this sermon draft. Make every section sound like live spoken delivery.\n\nSERMON DRAFT:\n${JSON.stringify(structureDraft, null, 2)}`;
  const pass2Raw = await callAI(apiKey, pass2System, pass2User, MODEL_VOICE);
  let voiceAligned;
  try { voiceAligned = safeParseJSON(pass2Raw, "Voice Refinement"); }
  catch { console.error("Pass 2 parse failed, using structure draft"); voiceAligned = structureDraft; }
  console.log("PASS 2 complete.");

  // ═══ PASS 3: Clean Text Assembly ═══
  console.log("PASS 3: Clean text assembly...");
  const pass3System = `You are the final output stage of a sermon engine.

Return ONLY the final sermon content as clean, readable text.

DO NOT return:
- JSON
- analysis
- metadata
- labels
- explanations
- code blocks
- formatting wrappers

Output must be clean, flowing, readable sermon text only.

Use the sermon title as a heading.
Include scripture reference naturally.
Flow each section into the next as one continuous message.
Use line breaks between thoughts, paragraph breaks between sections.
Do NOT include section labels like "Opening Connection" or "Revelation 1" — just let the content flow.

The result should read like a sermon manuscript ready to preach from — not a structured document.`;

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
  console.log("PASS 3 complete.");

  const finalSermon = voiceAligned;
  finalSermon.fullText = fullText;

  const voiceMatch = {
    overall_score: 0,
    structure_score: 0,
    revelation_score: 0,
    scripture_score: 0,
    application_score: 0,
    intensity_score: 0,
    phrase_score: 0,
    spoken_quality: 0,
    voice_match: 0,
    pacing: 0,
    authenticity: 0,
    strengths: [],
    weaknesses: [],
    non_native_found: [],
    traits_applied: traitsUsed.verified_phrases || [],
    traits_missing: [],
    passes_run: 3,
    profile_confidence: profile?.overall_confidence || 0,
    profile_stage: profile?.confidence_stage || "unknown",
    verified_phrases_available: traitsUsed.verified_phrases?.length || 0,
  };

  return { sermon: finalSermon, voiceMatch };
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

    if (action === "analyze-burden") {
      // ═══ NATURAL MODE: Burden analysis + optional opening preview ═══
      console.log("Action: analyze-burden");
      let voiceData: VoiceData | null = null;
      if (authHeader.startsWith("Bearer ") && SUPABASE_URL && SUPABASE_ANON_KEY) {
        voiceData = await loadVoiceData(authHeader, SUPABASE_URL, SUPABASE_ANON_KEY, LOVABLE_API_KEY, body.topic || body.prompt, body.scripture, body.audience, undefined, undefined, body.starterTemplate);
      }

      // Universal engine runs burden analysis regardless of voice profile

      // Run burden analysis
      const burdenRaw = await callAI(LOVABLE_API_KEY, BURDEN_SYSTEM_PROMPT,
        `User input: "${body.prompt || body.topic || ""}"
Topic: ${body.topic || "Not specified"}
Scripture: ${body.scripture || "Not specified"}
Audience: ${body.audience || "General"}
Context/Notes: ${body.context || "None"}
Input type: ${body.inputTag || "auto-detect"}

Interpret the real burden behind this message idea. Return ONLY valid JSON.`, MODEL_BURDEN);

      const burden = safeParseJSON<any>(burdenRaw, "Burden Analysis");
      console.log("Burden analyzed:", burden.burden_statement?.slice(0, 80));

      let openingPreview: string | undefined;
      if (body.previewOpening) {
        // Generate a brief opening preview using the burden + voice profile
        const previewSystem = `You are generating ONLY the opening of a sermon — the first 2-4 paragraphs.

YOUR JOB: Write how this message BEGINS. Not the climax. Not the altar call. The entry point.

REVELATION ENGINE (OPENING-SPECIFIC):
The opening must begin moving toward the GOVERNING TRUTH of the message — the deepest spiritual insight holding the sermon together.
Do NOT fully reveal it, but the opening should create a gravitational pull toward that insight.
Identify the DEEPEST TENSION this message will expose and begin building toward it — without resolving it.
The opening should make the listener feel something is being uncovered, not that something is being explained.
Ask silently: What is the governing truth this message is built around? What tension is being surfaced? How does the opening CREATE the conditions for revelation?

OPENING STRUCTURE (follow this order):

1. CONTEXT / WORLD
   - Begin by describing a real or spiritual condition
   - Set a scene, paint a shared understanding, or make an observation
   - Do NOT jump into preaching phrases or declarations

2. SUBTLE TENSION
   - Introduce something that doesn't fully add up
   - Challenge an assumption gently
   - Create a sense of "wait… but…"

3. QUESTION OR FRICTION
   - Present a "what happens when…" or "how do you…" moment
   - Create internal conflict in the listener WITHOUT resolving it

4. DIRECTION HINT
   - Begin pointing toward where the message is going
   - Do NOT fully explain or conclude the message

STRICT PROHIBITIONS:
- Do NOT start with "I've come to tell somebody…", "Hear me this morning…", "The problem is…", or "The question is…"
- Do NOT stack repeated phrases or use high-intensity declarations
- Do NOT resolve the message in the opening
- Do NOT sound like an altar call, climax, or mid-sermon peak
- Do NOT write motivational speech language
- Do NOT repeat the same phrase or sentence pattern more than once

LANGUAGE STYLE:
- Conversational but weighty
- Observational — like thinking out loud with spiritual direction
- Unfolding, not declaring
- Natural and human — the way a preacher actually starts talking

OUTPUT:
- 2-4 flowing paragraphs (not bullet points, not numbered lines)
- No JSON
- No section headers
- Natural prose that reads like spoken word

The opening should make the preacher say: "That's how I would start."
NOT: "That sounds like a sermon already halfway finished."

INTENSITY: LEVEL 1 ONLY. Calm, measured, observational. No urgency, no declarations, no altar-style language. The opening is the quietest part of the message.

${voiceData?.voiceBlock || ""}`;

        const previewUser = `Burden forming: ${burden.burden_statement}
Tension discovered: ${burden.problem_to_address}
Truth unfolding: ${burden.key_truth_to_reveal}
Governing Truth: ${(burden as any).governing_truth || "Not yet identified — surface it through the opening"}
Deepest Tension: ${(burden as any).deepest_tension || "Not yet identified — begin exposing it"}
Direction: ${burden.suggested_direction}
Topic: ${body.topic || body.prompt || ""}
Scripture: ${body.scripture || "Not specified"}

Write ONLY the opening 2-4 paragraphs. Flowing prose. No JSON. No headers. Begin moving toward the governing truth without fully revealing it.`;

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
      if (authHeader.startsWith("Bearer ") && SUPABASE_URL && SUPABASE_ANON_KEY) {
        voiceData = await loadVoiceData(authHeader, SUPABASE_URL, SUPABASE_ANON_KEY, LOVABLE_API_KEY, body.topic || body.prompt, body.scripture, body.audience, body.tone, body.goal, body.starterTemplate);
      }

      // Layer 1 (Universal Engine) works for ALL users. Layer 2 (Voice Adaptation) uses profile OR starter template.
      const adaptationSource = voiceData?.profile
        ? "voice_profile"
        : voiceData?.starterTemplate
          ? "starter_template"
          : "universal_only";
      console.log(`Starting multi-pass generation... adaptation: ${adaptationSource}`);

      if (!voiceData) {
        voiceData = { profile: null, kbEntries: [], kbContext: "", voiceBlock: "", traitsUsed: {}, burdenAnalysis: null, architecture: null, sectionRevelations: null };
      }

      const { sermon, voiceMatch } = await multiPassGenerate(LOVABLE_API_KEY, body, voiceData);
      return new Response(JSON.stringify({ ...sermon, _voiceMatch: { ...voiceMatch, adaptation_source: adaptationSource } }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });

    } else if (action === "enhance") {
      let voiceBlock = "";
      if (authHeader.startsWith("Bearer ") && SUPABASE_URL && SUPABASE_ANON_KEY) {
        const vd = await loadVoiceData(authHeader, SUPABASE_URL, SUPABASE_ANON_KEY, LOVABLE_API_KEY);
        voiceBlock = vd?.voiceBlock || "";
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
      const systemPrompt = `You are a sermon refinement assistant. Never say AI.
Match the preacher's voice patterns when enhancing.
${voiceBlock ? `\n${voiceBlock}` : ""}
Return ONLY the enhanced text. No JSON, no markdown.`;
      const response = await callAIStream(LOVABLE_API_KEY, systemPrompt,
        `${enhanceMap[body.section] || "Enhance this content."}\n\nOriginal:\n${body.currentContent}`, MODEL_VOICE);
      if (!response.ok) throw new Error("Enhancement failed");
      return new Response(response.body, { headers: { ...corsHeaders, "Content-Type": "text/event-stream" } });

    } else if (action === "apostolic-insight") {
      let kbContext = "";
      if (authHeader.startsWith("Bearer ") && SUPABASE_URL && SUPABASE_ANON_KEY) {
        const vd = await loadVoiceData(authHeader, SUPABASE_URL, SUPABASE_ANON_KEY, LOVABLE_API_KEY, body.prompt);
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
      if (authHeader.startsWith("Bearer ") && SUPABASE_URL && SUPABASE_ANON_KEY) {
        const vd = await loadVoiceData(authHeader, SUPABASE_URL, SUPABASE_ANON_KEY, LOVABLE_API_KEY);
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
      // ═══ PREVIEW: Full multi-pass pipeline, extract requested section ═══
      const previewMode = body.previewMode || "opening";
      console.log(`Preview generation (${previewMode}) — running full pipeline...`);

      let voiceData: VoiceData | null = null;
      if (authHeader.startsWith("Bearer ") && SUPABASE_URL && SUPABASE_ANON_KEY) {
        voiceData = await loadVoiceData(authHeader, SUPABASE_URL, SUPABASE_ANON_KEY, LOVABLE_API_KEY, body.topic, undefined, undefined, undefined, undefined, body.starterTemplate);
      }

      if (!voiceData) {
        voiceData = { profile: null, kbEntries: [], kbContext: "", voiceBlock: "", traitsUsed: {}, burdenAnalysis: null, architecture: null, sectionRevelations: null };
      }

      // Run the full multi-pass pipeline with the topic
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

      const { sermon, voiceMatch } = await multiPassGenerate(LOVABLE_API_KEY, previewParams, voiceData!);

      // Extract the requested section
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
        pipeline: "multi-pass",
        passes_run: voiceMatch?.passes_run || 1,
        voice_match_score: voiceMatch?.overall_score || null,
        burden_detected: voiceData?.burdenAnalysis?.burden_statement || "",
        opening_pattern: voiceData?.profile?.core_identity?.dominant_opening || "",
        revelation_direction: voiceData?.burdenAnalysis?.suggested_direction || "",
        scripture_logic: voiceData?.profile?.core_identity?.scripture_approach || "",
        intensity_level: voiceData?.profile?.core_identity?.intensity_pattern || "",
      };

      console.log(`Preview complete (${previewMode}). Voice match: ${voiceMatch?.overall_score || "N/A"}`);
      return new Response(JSON.stringify({ preview, provenance }), {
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
