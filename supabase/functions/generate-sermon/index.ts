import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

// ═══════ MODEL ROUTING — LOVABLE AI GATEWAY ═══════
const LOVABLE_AI_URL = "https://ai.gateway.lovable.dev/v1/chat/completions";
const MODEL_SERMON = "google/gemini-2.5-pro";
const MODEL_VOICE  = "openai/gpt-5";
const MODEL_EVAL   = "google/gemini-2.5-flash";
const MODEL_LIGHT  = "google/gemini-2.5-flash-lite";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

async function callAI(apiKey: string, systemPrompt: string, userPrompt: string, model = MODEL_SERMON): Promise<string> {
  const response = await fetch(LOVABLE_AI_URL, {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({ model, messages: [{ role: "system", content: systemPrompt }, { role: "user", content: userPrompt }] }),
  });
  if (!response.ok) {
    const t = await response.text();
    console.error("AI error:", response.status, t);
    if (response.status === 429) throw new Error("Rate limited — please try again in a moment");
    if (response.status === 402) throw new Error("Usage limit reached — please add credits in Settings > Workspace > Usage");
    throw new Error("Failed to get AI response");
  }
  const result = await response.json();
  let text = result.choices?.[0]?.message?.content || "";
  text = text.trim();
  if (text.startsWith("```")) text = text.replace(/^```(?:json)?\s*/, "").replace(/\s*```$/, "");
  return text;
}

function callAIStream(apiKey: string, systemPrompt: string, userPrompt: string, model = MODEL_SERMON): Promise<Response> {
  return fetch(LOVABLE_AI_URL, {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({ model, messages: [{ role: "system", content: systemPrompt }, { role: "user", content: userPrompt }], stream: true }),
  });
}

// ═══════════════════════════════════════════
// VOICE PROFILE HELPERS — NEW STRUCTURE
// ═══════════════════════════════════════════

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

  const block = `
═══════════════════════════════════════════
THIS PREACHER'S VOICE DNA (${vp.total_uploads_analyzed} sermons, ${vp.total_words_analyzed} words, confidence: ${vp.confidence_stage?.replace(/_/g, " ")})
═══════════════════════════════════════════

═══ VOICE PHILOSOPHY (CRITICAL — READ FIRST) ═══
The speaker's voice is NOT primarily defined by repeated phrases.
It is defined by: structure (30%), revelation logic (25%), scripture handling (15%), application style (15%), intensity curve (10%), signature language (5%).
Match HOW this preacher builds truth — NOT their catchphrases.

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

DO NOT USE: ${avoidPhrases.join(", ") || "generic AI language, seminary-speak, In conclusion, Furthermore, Indeed, Beloved"}`;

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
// BURDEN / ARCHITECT / REVELATIONS — Direct inline (no context-interpreter)
// ═══════════════════════════════════════════

const BURDEN_SYSTEM_PROMPT = `You are the first stage of a sermon-building engine.

Your job is not to preach or write a sermon yet.

Your job is to understand the real spiritual burden behind the user's input.

You must identify:
- what issue or tension needs to be addressed
- what the listener is likely feeling or facing
- what truth must be revealed
- what kind of message this should become

Rules:
- Be scripture-first
- Be clear and structured
- Do not use preaching language
- Do not imitate the user's phrases
- Do not draft sermon paragraphs
- Think like a preacher preparing, not preaching

Return only valid JSON.

Output schema:
{
  "burden_statement": "",
  "problem_to_address": "",
  "audience_need": "",
  "key_truth_to_reveal": "",
  "suggested_direction": "",
  "tone_of_message": "",
  "possible_outcome_for_listener": ""
}`;

const ARCHITECT_SYSTEM_PROMPT = `You are the second stage of a sermon-building engine.

Your job is to build sermon architecture before any sermon drafting begins.

You must create:
- strong title options
- a clear thesis
- the opening direction
- the movement of the sermon
- where the message should climax
- what kind of response it should call for

Rules:
- Do not write the full sermon
- Do not use filler preaching phrases
- Do not imitate catchphrases
- Build a message that progresses logically and spiritually
- The structure must move from tension to revelation to application to response
- Keep it preachable, not academic

Return only valid JSON.

Output schema:
{
  "title_options": ["", "", ""],
  "thesis": "",
  "opening_direction": "",
  "movements": [{"movement_number": 1, "title": "", "purpose": ""}],
  "climax_point": "",
  "response_direction": ""
}`;

const REVELATIONS_SYSTEM_PROMPT = `You are the third stage of a sermon-building engine.

Your job is to produce the key revelations for each sermon movement before any sermon wording begins.

For each movement, identify:
- what scripture is showing
- what tension exists in that section
- what revelation resolves or exposes that tension
- how that truth connects to the listener
- how the point should move the message forward

Rules:
- Do not write sermon paragraphs
- Do not preach yet
- Do not use repeated signature phrases
- Focus on insight, not performance
- Keep each section spiritually weighty and clear
- Make the progression feel intentional

Return only valid JSON.

Output schema:
{
  "section_revelations": [
    {"section_title": "", "scripture_focus": "", "tension": "", "revelation": "", "application_direction": "", "transition_to_next": ""}
  ]
}`;

const MODEL_BURDEN = "google/gemini-3-flash-preview";

async function loadVoiceData(authHeader: string, SUPABASE_URL: string, SUPABASE_ANON_KEY: string, LOVABLE_API_KEY: string, topic?: string, scripture?: string, audience?: string, tone?: string, goal?: string): Promise<VoiceData | null> {
  const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { global: { headers: { authorization: authHeader } } });
  const [kbResult, vpResult, prefsResult] = await Promise.all([
    supabase.from("knowledge_base_entries").select("id, title, content, tags, scripture_refs, tone, date_preached").order("created_at", { ascending: false }).limit(50),
    supabase.from("voice_profiles").select("*").maybeSingle(),
    supabase.from("voice_preferences").select("*").order("strength", { ascending: false }).limit(100),
  ]);

  const kbEntries = kbResult.data || [];
  const vp = vpResult.data;
  const prefs = prefsResult.data || [];

  // ═══ PASS 0: Burden Analysis (direct — no context-interpreter) ═══
  let burdenAnalysis: BurdenAnalysis | null = null;
  if (topic || scripture) {
    try {
      console.log("PASS 0: Running Burden Interpreter (direct)...");
      const burdenRaw = await callAI(LOVABLE_API_KEY, BURDEN_SYSTEM_PROMPT,
        `Topic: ${topic || "Not specified"}
Scripture: ${scripture || "Not specified"}
Burden: ${goal || "Not specified"}
Audience: ${audience || "General"}
Tone Goal: ${tone || "Not specified"}

Interpret the real burden behind this message idea. Return ONLY valid JSON.`, MODEL_BURDEN);
      try { burdenAnalysis = JSON.parse(burdenRaw); } catch { console.error("Burden parse failed"); }
      if (burdenAnalysis) console.log("PASS 0 complete — Burden:", burdenAnalysis.burden_statement?.slice(0, 80));
    } catch (e) { console.error("Burden analysis error:", e); }
  }

  // ═══ PASS 0b: Sermon Architect (direct) ═══
  let architecture: SermonArchitecture | null = null;
  if (burdenAnalysis) {
    try {
      console.log("PASS 0b: Running Sermon Architect (direct)...");
      const archRaw = await callAI(LOVABLE_API_KEY, ARCHITECT_SYSTEM_PROMPT,
        `Based on the burden analysis below, build the sermon architecture.

BURDEN ANALYSIS:
- Burden Statement: ${burdenAnalysis.burden_statement}
- Problem to Address: ${burdenAnalysis.problem_to_address}
- Audience Need: ${burdenAnalysis.audience_need}
- Key Truth to Reveal: ${burdenAnalysis.key_truth_to_reveal}
- Suggested Direction: ${burdenAnalysis.suggested_direction}
- Tone: ${burdenAnalysis.tone_of_message}
- Desired Outcome: ${burdenAnalysis.possible_outcome_for_listener}

INPUT CONTEXT:
- Topic: ${topic || "Not specified"}
- Scripture: ${scripture || "Not specified"}
- Audience: ${audience || "General"}
- Tone Goal: ${tone || "Not specified"}

Build the architecture now. Return ONLY valid JSON.`, MODEL_BURDEN);
      try { architecture = JSON.parse(archRaw); } catch { console.error("Architecture parse failed"); }
      if (architecture) console.log("PASS 0b complete — Thesis:", architecture.thesis?.slice(0, 80));
    } catch (e) { console.error("Sermon architect error:", e); }
  }

  // ═══ PASS 0c: Section Revelations (direct) ═══
  let sectionRevelations: { section_revelations: SectionRevelation[] } | null = null;
  if (burdenAnalysis && architecture) {
    try {
      console.log("PASS 0c: Running Section Revelations (direct)...");
      const revRaw = await callAI(LOVABLE_API_KEY, REVELATIONS_SYSTEM_PROMPT,
        `Based on the burden analysis and sermon architecture below, produce the key revelations for each movement.

BURDEN ANALYSIS:
- Burden Statement: ${burdenAnalysis.burden_statement}
- Problem to Address: ${burdenAnalysis.problem_to_address}
- Audience Need: ${burdenAnalysis.audience_need}
- Key Truth to Reveal: ${burdenAnalysis.key_truth_to_reveal}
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
      try { sectionRevelations = JSON.parse(revRaw); } catch { console.error("Revelations parse failed"); }
      if (sectionRevelations) console.log("PASS 0c complete —", sectionRevelations.section_revelations?.length || 0, "sections");
    } catch (e) { console.error("Section revelations error:", e); }
  }

  const kbContext = buildKBContext(kbEntries, topic, scripture);

  if (!vp || vp.overall_confidence < 10) {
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

const ARCHITECTURE_PROMPT = `You generate sermon content following this exact 12-section architecture:

1. SCRIPTURE TEXT — Main text, read with weight.
2. TITLE — Short, direct, weighty, memorable.
3. OPENING CONNECTION — Spoken, tension-first. Sound like a preacher discovering truth live, not presenting a written paragraph. Address the listener directly within the first 1-2 sentences ("some of you", "there are people in this room"). Introduce tension or a spiritual problem immediately. No academic phrasing, no complete thought summaries, no polished theological framing. Build thought in real time.
4. CONTEXT / STORY WORLD — Enter the world of the text. Setting, people, emotions, conflict.
5. TENSION — The inner problem. What they know vs what they feel.
6. REVELATION 1 — First major insight. Unfold progressively.
7. REVELATION 2 — Deepen meaning. Connect to God's nature.
8. REVELATION 3 — Bring into listener's life NOW.
9. ANCHOR STATEMENT — One unforgettable crystallizing line.
10. APPLICATION — Translate revelation into present life.
11. PROPHETIC BUILD — Increase urgency with repeated key truth. Build in waves.
12. ALTAR CALL — Invitational, not condemnation. Revisit burden.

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

═══ CRITICAL GENERATION RULES ═══
1. NO PHRASE STACKING — every strong line needs buildup
2. ONE THOUGHT AT A TIME — each group develops ONE idea
3. REVELATION TIMING — strong lines come LATE
4. CADENCE GAP — breathing room between intensity
5. BUILD BEFORE BURST — context and tension before revelation
6. MAX 1 SIGNATURE PHRASE PER SECTION (only at meaningful moments)
7. THOUGHT DISCOVERY — write as if discovering ideas live
8. DE-POLISH THE OPENING — must sound like spoken delivery, not written teaching. Build thought in real time. Address listeners directly early. Introduce tension within first 1-2 sentences. No academic phrasing. No upfront concept summaries.
9. CONCEPT DELAY — describe before naming
10. ONE IDEA EXPANSION — stay on ideas longer, develop deeply
11. SPOKEN LANGUAGE — rewrite anything that sounds literary
12. CONTROLLED INTENSITY — intensity must be earned
13. ALTAR SLOWDOWN — decelerate before the altar call

═══ GLOBAL PREACHING RULE (OPENING STYLE) ═══
Do NOT begin messages with:
- personal stories
- generic illustrations (e.g., nature programs, animals, vague life scenarios)
- soft narrative introductions
- filler analogies or storytelling buildup
- academic phrasing or theological summaries
- complete thought summaries in the first sentence
- overly structured theological framing

The opening MUST:
- Sound like SPOKEN DELIVERY — a preacher discovering and pressing truth live, not presenting a finished paragraph
- Introduce tension or a spiritual problem within the FIRST 1-2 SENTENCES
- Address the listener DIRECTLY early ("some of you…", "there are people here tonight…", "you've been carrying this…")
- Build thought IN REAL TIME — incomplete, pressing, building — not summarizing a concept upfront
- Feel like the preacher is leaning into a room, not reading from a manuscript

Default opening style MUST be:
- tension-first
- listener-addressed
- doctrinally grounded (but discovered live, not presented academically)
- scripture-connected

The preacher opens with weight and directness, not polished explanation.
If an analogy is used, it must be rare, highly relevant, and must NOT dominate the opening.

DOCTRINAL FOUNDATION: Apostolic/Oneness Pentecostal — One God (Deut 6:4), Jesus as full manifestation (Col 2:9), salvation through Acts 2:38, holiness.`;

function buildBurdenBlock(burden: BurdenAnalysis, architecture?: SermonArchitecture | null, revelations?: { section_revelations: SectionRevelation[] } | null): string {
  let block = `
═══ BURDEN ANALYSIS (Pass 0) ═══
BURDEN: ${burden.burden_statement}
PROBLEM: ${burden.problem_to_address}
AUDIENCE NEED: ${burden.audience_need}
KEY TRUTH: ${burden.key_truth_to_reveal}
DIRECTION: ${burden.suggested_direction}
TONE: ${burden.tone_of_message}
OUTCOME: ${burden.possible_outcome_for_listener}
CRITICAL: Let this burden guide every section.`;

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
  const { topic, scripture, context, audience, tone, goal, messageType, primaryBurden, emotionalTone, biblicalMovement, prompt, action, draftMode, sectionTarget } = params;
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

CRITICAL OPENING RULE — CONNECTION BEFORE CONTEXT (MANDATORY):
The opening has TWO phases in strict order. NEVER reverse them.

PHASE 1 — CONNECTION MOMENT (first 3-6 sentences):
- Begin with a direct address, a burden statement, or a lived/emotional reality
- Linger in the HUMAN CONDITION — tension, struggle, what people are carrying
- This must feel like DISCOVERY, TENSION, EMOTIONAL IDENTIFICATION
- Address listeners directly: "some of you…", "there are people in this room…"
- Build thought in real time — incomplete, pressing, raw — NOT explaining
- NO scripture, NO theology, NO structured explanation yet
- NO doctrinal framing, NO historical context, NO polished summaries
- Think: pulling them in, naming what they feel, pressing where it hurts

PHASE 2 — CONTEXT (only AFTER connection is established):
- NOW introduce scripture, doctrinal grounding, theological framing
- Transition naturally from the human reality into the Word
- The listener should feel "he's talking to ME" before they hear "the Bible says"

THE FIRST 3-6 SENTENCES MUST FEEL LIKE:
✓ discovery, tension, emotional identification
✗ NOT explanation, summary, or teaching
✗ NOT academic phrasing or polished theological framing
✗ NOT a complete thought summary as an opener

Think: "pull them in first, then teach" — NEVER "teach immediately"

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
    pass1User = `Generate a sermon:
- Topic: ${topic || "Not specified"}
- Scripture: ${scripture || "Not specified"}
- Context: ${context || "None"}
- Audience: ${audience || "General"}
- Tone: ${tone || messageType || "Teaching"}
- Goal: ${goal || primaryBurden || "Build Faith"}
${messageType ? `- Setting: ${messageType}` : ""}
${emotionalTone ? `- Emotional tone: ${emotionalTone}` : ""}
${biblicalMovement ? `- Biblical movement: ${biblicalMovement}` : ""}

CONTEXT LOCK: Classify (teaching/evangelistic/pastoral/revival/youth) and lock tone.
Return ONLY valid JSON.`;
  } else {
    pass1User = `Generate a sermon from: "${prompt}"
CONTEXT LOCK: Classify and lock tone. Return ONLY valid JSON.`;
  }

  const pass1Raw = await callAI(apiKey, pass1System, pass1User, MODEL_SERMON);
  let structureDraft;
  try { structureDraft = JSON.parse(pass1Raw); }
  catch { throw new Error("Structure generation failed — please try again"); }
  console.log("PASS 1 complete. Title:", structureDraft.title);

  // ═══ PASS 2: Voice Refinement ═══
  console.log("PASS 2: Voice refinement...");
  const pass2System = `You are the voice refinement stage of a sermon-building engine.

Your job is to take a completed sermon draft and refine it so it reflects the speaker's authentic preaching voice.

You must NOT rewrite the sermon from scratch.
You must refine what is already there.

CORE OBJECTIVE
The speaker's voice is not defined by repeated phrases.
It is defined by:
- how truth is built
- how tension is developed
- how revelation is introduced
- how application becomes personal
- how intensity rises toward a response

WHAT YOU MUST DO
1. Strengthen tension — identify where the message introduces a problem, make it more direct and personal where needed
2. Improve transitions — add natural pivot moments between ideas, help the message flow, not feel segmented
3. Sharpen application — make sections speak directly to the listener, move from general statements to personal confrontation
4. Adjust intensity — ensure the message builds in waves, do not make everything intense at once, save strongest pressure for later sections
5. Clarify revelation — make key truths land more clearly, remove vague or generic language

WHAT YOU MUST NOT DO
- Do NOT stack or repeat known phrases
- Do NOT rely on expressions like "hear me this morning", "come on somebody", "let me ask you something" — these may appear at most once if truly natural, but never as a pattern
- Do NOT imitate past sermons
- Do NOT copy structure from previous outputs

STYLE TARGET
The final output should feel like a preacher thinking and building truth in real time — not a performance, not a template, not a collection of catchphrases.

FINAL CHECK
If the sermon sounds like a remix of phrases → FAIL
If the sermon feels like truth being built step by step → PASS

${voiceBlock}
${burdenBlock}

FORMAT: Spoken delivery — short lines, \\n between thoughts, \\n\\n between groups.
Every idea must move through: observation → reflection → tension → realization → statement.
Altar: revisit burden, slow pacing, personalize, get quiet BEFORE inviting.

Return the COMPLETE refined sermon as valid JSON with same structure. Every field present.`;

  const pass2User = `Rewrite this sermon draft. Make every section sound like live spoken delivery.\n\nSERMON DRAFT:\n${JSON.stringify(structureDraft, null, 2)}`;
  const pass2Raw = await callAI(apiKey, pass2System, pass2User, MODEL_VOICE);
  let voiceAligned;
  try { voiceAligned = JSON.parse(pass2Raw); }
  catch { console.error("Pass 2 parse failed, using structure draft"); voiceAligned = structureDraft; }
  console.log("PASS 2 complete.");

  // ═══ PASS 3: Authenticity Check ═══
  console.log("PASS 3: Authenticity check...");
  const pass3System = `You are a preaching voice authenticity auditor.

${voiceBlock}

═══ VOICE MATCHING WEIGHTS (use these exact weights) ═══
- Structural movement: 30%
- Revelation logic: 25%
- Scripture handling: 15%
- Application style: 15%
- Intensity curve: 10%
- Signature language: 5%

A sermon with zero signature phrases but perfect structure/revelation/application should score 95%.

EVALUATE:
STRUCTURE (30%): Does it move tension→revelation→application→response? Matches this preacher's architecture?
REVELATION (25%): Feels discovered, not announced? Built progressively? Matches preacher's revelation style?
SCRIPTURE (15%): Handled like this preacher? Explained before applied? Right placement?
APPLICATION (15%): Matches approach (${traitsUsed.application_approach || "unknown"})? Personal, not generic?
INTENSITY (10%): Curve matches? Opening energy right? Peak placement right? Deceleration authentic?
PHRASES (5%): Used sparingly (max 1-2)? No non-native phrases?

FLOW CHECK: Phrase stacking? Single-idea paragraphs? Revelation timing? Breathing room? Natural transitions? Thought discovery?

Return ONLY valid JSON:
{
  "structure_score": <0-100>,
  "revelation_score": <0-100>,
  "scripture_score": <0-100>,
  "application_score": <0-100>,
  "intensity_score": <0-100>,
  "phrase_score": <0-100>,
  "spoken_quality_score": <0-100>,
  "flow_integrity_score": <0-100>,
  "overall_voice_match": <weighted average>,
  "strengths": [],
  "weaknesses": [],
  "non_native_phrases_found": [],
  "traits_applied": [],
  "traits_missing": [],
  "needs_rewrite": <true|false>,
  "rewrite_notes": ""
}`;

  const pass3User = `Audit this sermon:\n${JSON.stringify(voiceAligned, null, 2)}`;
  const pass3Raw = await callAI(apiKey, pass3System, pass3User, MODEL_EVAL);
  let authenticityResult;
  try { authenticityResult = JSON.parse(pass3Raw); }
  catch { authenticityResult = { overall_voice_match: 50, needs_rewrite: false, strengths: [], weaknesses: [], traits_applied: [], traits_missing: [] }; }
  console.log("PASS 3 complete. Voice match:", authenticityResult.overall_voice_match);

  // Conditional rewrite if scores too low
  let finalSermon = voiceAligned;
  const flowScore = authenticityResult.flow_integrity_score || 100;
  const shouldRewrite = authenticityResult.needs_rewrite && (authenticityResult.overall_voice_match < 40 || flowScore < 50);
  if (shouldRewrite) {
    console.log(`PASS 3b: Rewrite triggered (voice: ${authenticityResult.overall_voice_match}, flow: ${flowScore})...`);
    const rewriteSystem = `You are rewriting a sermon because the authenticity check found problems.
${voiceBlock}
ISSUES: ${authenticityResult.rewrite_notes || "Make it more natural"}
${authenticityResult.non_native_phrases_found?.length ? `REMOVE: ${authenticityResult.non_native_phrases_found.map((p: string) => `"${p}"`).join(", ")}` : ""}
Return the FULL rewritten sermon as valid JSON.`;
    const rewriteRaw = await callAI(apiKey, rewriteSystem, `Fix:\n${JSON.stringify(voiceAligned, null, 2)}`, MODEL_VOICE);
    try { finalSermon = JSON.parse(rewriteRaw); } catch { /* keep voiceAligned */ }
    console.log("PASS 3b complete.");
  }

  // ═══ PASS 3c: Final Voice Validation ═══
  console.log("PASS 3c: Final voice validation...");
  const pass3cSystem = `You are the final voice validation layer.

Your job is to ensure the sermon output fully aligns with the speaker's authentic preaching voice and does not drift into generic or artificial patterns.

═══ OPENING VALIDATION (MANDATORY — NO EXCEPTIONS) ═══
The opening MUST follow CONNECTION → CONTEXT order. NEVER reverse it.

STEP 1: Check — does the opening BEGIN with a CONNECTION MOMENT?
A connection moment is:
- A direct address to the audience ("some of you…", "there are people in this room…")
- A burden statement (naming what people are carrying, feeling, avoiding)
- A lived/emotional reality (the human condition — struggle, tension, weight)

The FIRST 3-6 sentences must LINGER in the human condition BEFORE any:
- scripture reference
- theological explanation
- doctrinal framing
- historical context
- structured teaching

STEP 2: REJECT and REWRITE the opening if it:
- Starts with scripture, theology, or doctrinal framing BEFORE connection
- Opens with a polished summary, thesis statement, or structured explanation
- Leads with academic phrasing or complete theological thought
- Uses storytelling, analogies, illustrations, or narrative buildup
- Feels like "teaching immediately" instead of "pulling them in first"
- Reads like a written essay instead of spoken delivery

STEP 3: Verify the opening FEELS like:
✓ A preacher leaning forward, discovering tension in real time
✓ Emotional identification — naming what the room is feeling
✓ Raw, pressing, incomplete thought building toward something
✓ "He's talking to ME" before "the Bible says"

✗ NOT a written teaching paragraph
✗ NOT an explanation or summary
✗ NOT polished or resolved in the first sentences

TEST: Read the first 3 sentences aloud. If they contain ANY scripture, doctrine, or structured explanation — the opening FAILS. Connection must come FIRST. Always.

If the opening fails, REWRITE it entirely. Do not adjust — replace it.

═══ GENERAL VALIDATION ═══
CHECK FOR THESE PROBLEMS:
- openings that skip connection and jump straight to context/teaching
- soft or slow openings without clear tension
- overuse of analogies anywhere in the message
- lack of direct confrontation or application
- overly polished or "written" tone instead of preached tone

ENFORCE THESE CORRECTIONS:
- opening must begin with CONNECTION (human reality), then move to CONTEXT (scripture/doctrine)
- message must establish tension early through emotional identification
- truth must be doctrinally grounded — but AFTER connection is made
- application must feel direct and personal
- language must feel spoken, not written
- remove anything that feels generic or artificial

IMPORTANT RULE:
- Do NOT add catchphrases
- Do NOT imitate voice using repeated expressions
- Voice must come through: structure, pressure, clarity, progression

${voiceBlock}

If the opening violates the opening rule, rewrite it entirely.
For all other sections, rewrite ONLY the necessary parts to bring them into alignment.
Keep all sections that already work.

Return the COMPLETE sermon as valid JSON with same structure. Every field present.`;

  const pass3cUser = `Validate and correct this sermon:\n${JSON.stringify(finalSermon, null, 2)}`;
  try {
    const pass3cRaw = await callAI(apiKey, pass3cSystem, pass3cUser, MODEL_EVAL);
    const validated = JSON.parse(pass3cRaw);
    finalSermon = validated;
    console.log("PASS 3c complete — voice validated.");
  } catch (e) {
    console.error("PASS 3c parse failed, keeping current version");
  }

  // ═══ PASS 4: Final Formatting ═══
  const deliveryMode = params.deliveryMode || "preachable_draft";
  if (deliveryMode !== "preachable_draft") {
    console.log(`PASS 4: Formatting for ${deliveryMode}...`);
    const pass4System = `You are the final formatting stage. Package the sermon into mode: ${deliveryMode}.
${deliveryMode === "outline" ? "Convert to clean outline with main points, sub-points, scripture refs. Bullet-style." : ""}
${deliveryMode === "teaching_manuscript" ? "Reformat as teaching manuscript — fuller paragraphs, academic transitions." : ""}
${deliveryMode === "altar_call_only" ? "Extract ONLY anchor + prophetic build + altar call." : ""}
${deliveryMode === "closing_only" ? "Extract ONLY application + prophetic build + altar call." : ""}
Return valid JSON with same structure (empty strings for trimmed sections).`;
    const pass4User = `Format into ${deliveryMode}:\n${JSON.stringify(finalSermon, null, 2)}`;
    const pass4Raw = await callAI(apiKey, pass4System, pass4User, MODEL_LIGHT);
    try { finalSermon = JSON.parse(pass4Raw); } catch { /* keep */ }
    console.log("PASS 4 complete.");
  }

  // ═══ PASS 5: Clean Text Assembly ═══
  console.log("PASS 5: Clean text assembly...");
  const pass5System = `You are the final output stage of a sermon engine.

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

  const pass5User = `Convert this sermon into clean flowing text:\n${JSON.stringify(finalSermon, null, 2)}`;
  let fullText = "";
  try {
    fullText = await callAI(apiKey, pass5System, pass5User, MODEL_LIGHT);
  } catch (e) {
    console.error("Pass 5 failed, assembling manually");
    // Manual fallback assembly
    const s = finalSermon;
    const parts = [
      s.title || "",
      "",
      s.scriptureText || "",
      s.supportingScripture || "",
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
      s.application || "",
      "",
      s.propheticBuild || "",
      "",
      s.altarCall || "",
    ];
    fullText = parts.filter(Boolean).join("\n");
  }
  console.log("PASS 5 complete.");

  // Attach fullText to the sermon object
  finalSermon.fullText = fullText;

  // Build voice match metadata
  const voiceMatch = {
    overall_score: authenticityResult.overall_voice_match || 0,
    structure_score: authenticityResult.structure_score || 0,
    revelation_score: authenticityResult.revelation_score || 0,
    scripture_score: authenticityResult.scripture_score || 0,
    application_score: authenticityResult.application_score || 0,
    intensity_score: authenticityResult.intensity_score || 0,
    phrase_score: authenticityResult.phrase_score || 0,
    spoken_quality: authenticityResult.spoken_quality_score || 0,
    voice_match: authenticityResult.overall_voice_match || 0,
    pacing: authenticityResult.revelation_score || 0,
    authenticity: authenticityResult.structure_score || 0,
    strengths: authenticityResult.strengths || [],
    weaknesses: authenticityResult.weaknesses || [],
    non_native_found: authenticityResult.non_native_phrases_found || [],
    traits_applied: authenticityResult.traits_applied || [],
    traits_missing: authenticityResult.traits_missing || [],
    passes_run: shouldRewrite ? 6 : 5,
    profile_confidence: profile?.overall_confidence || 0,
    profile_stage: profile?.confidence_stage || "unknown",
    verified_phrases_available: traitsUsed.verified_phrases?.length || 0,
    delivery_mode: deliveryMode,
  };

  return { sermon: finalSermon, voiceMatch };
}

// ═══════════════════════════════════════════
// SINGLE-PASS (GENERIC / NON-VOICE) GENERATION
// ═══════════════════════════════════════════

function buildGenericPrompt(params: any, kbContext: string, burdenAnalysis?: BurdenAnalysis | null, architecture?: SermonArchitecture | null): { system: string; user: string } {
  const { topic, scripture, context, audience, tone, goal, messageType, primaryBurden, emotionalTone, biblicalMovement, prompt, action } = params;
  const burdenBlock = burdenAnalysis ? buildBurdenBlock(burdenAnalysis, architecture) : "";
  const system = `You are a sermon development assistant. Never refer to yourself as "AI."

${ARCHITECTURE_PROMPT}
${burdenBlock}
${kbContext}

Every text field: SPOKEN DELIVERY FORMAT — short lines, \\n, one thought per line.

Return ONLY valid JSON:
{
  "scriptureText": "Full KJV text with reference",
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

  let user = "";
  if (action === "generate") {
    user = `Generate a sermon:
- Topic: ${topic || "Not specified"}
- Scripture: ${scripture || "Not specified"}
- Context: ${context || "None"}
- Audience: ${audience || "General"}
- Tone: ${tone || messageType || "Teaching"}
- Goal: ${goal || primaryBurden || "Build Faith"}
${messageType ? `- Setting: ${messageType}` : ""}
${emotionalTone ? `- Emotional tone: ${emotionalTone}` : ""}
${biblicalMovement ? `- Biblical movement: ${biblicalMovement}` : ""}
CONTEXT LOCK: Classify and lock tone. Return ONLY valid JSON.`;
  } else {
    user = `Generate a sermon from: "${prompt}"
CONTEXT LOCK: Classify and lock tone. Return ONLY valid JSON.`;
  }
  return { system, user };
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

    if (action === "generate" || action === "quick-generate") {
      let voiceData: VoiceData | null = null;
      if (authHeader.startsWith("Bearer ") && SUPABASE_URL && SUPABASE_ANON_KEY) {
        voiceData = await loadVoiceData(authHeader, SUPABASE_URL, SUPABASE_ANON_KEY, LOVABLE_API_KEY, body.topic || body.prompt, body.scripture, body.audience, body.tone, body.goal);
      }

      const hasVoiceProfile = voiceData?.profile && voiceData.profile.overall_confidence > 15;

      if (hasVoiceProfile) {
        console.log("Starting multi-pass voice-true generation...");
        const { sermon, voiceMatch } = await multiPassGenerate(LOVABLE_API_KEY, body, voiceData!);
        return new Response(JSON.stringify({ ...sermon, _voiceMatch: voiceMatch }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      } else {
        console.log("Single-pass streaming generation (no voice profile)...");
        const { system, user } = buildGenericPrompt(body, voiceData?.kbContext || "", voiceData?.burdenAnalysis, voiceData?.architecture);
        const response = await callAIStream(LOVABLE_API_KEY, system, user, MODEL_SERMON);
        if (!response.ok) {
          if (response.status === 429) return new Response(JSON.stringify({ error: "Please wait and try again." }), { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } });
          if (response.status === 402) return new Response(JSON.stringify({ error: "Usage limit reached." }), { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } });
          throw new Error("Generation failed");
        }
        return new Response(response.body, { headers: { ...corsHeaders, "Content-Type": "text/event-stream" } });
      }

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
        voiceData = await loadVoiceData(authHeader, SUPABASE_URL, SUPABASE_ANON_KEY, LOVABLE_API_KEY, body.topic, undefined, undefined, undefined, undefined);
      }

      const hasVoiceProfile = voiceData?.profile && voiceData.profile.overall_confidence > 15;

      if (!hasVoiceProfile && !voiceData?.kbEntries?.length) {
        return new Response(JSON.stringify({ error: "No voice profile or knowledge base entries found. Upload content first." }), {
          status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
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
        tone: "Teaching",
        goal: "",
      };

      let sermon: any;
      let voiceMatch: any;

      if (hasVoiceProfile) {
        const result = await multiPassGenerate(LOVABLE_API_KEY, previewParams, voiceData!);
        sermon = result.sermon;
        voiceMatch = result.voiceMatch;
      } else {
        // Even without voice profile, run generic pipeline with burden analysis
        const { system, user } = buildGenericPrompt(previewParams, voiceData?.kbContext || "", voiceData?.burdenAnalysis, voiceData?.architecture);
        const raw = await callAI(LOVABLE_API_KEY, system, user, MODEL_SERMON);
        try { sermon = JSON.parse(raw); } catch { sermon = { openingConnection: raw }; }
        voiceMatch = null;
      }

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
      };

      console.log(`Preview complete (${previewMode}). Voice match: ${voiceMatch?.overall_score || "N/A"}`);
      return new Response(JSON.stringify({ preview, provenance }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });

    } else {
      return new Response(JSON.stringify({ error: "Invalid action" }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

  } catch (e) {
    console.error("Error:", e);
    const msg = e instanceof Error ? e.message : "Unknown error";
    const status = msg.includes("Rate limited") ? 429 : msg.includes("Usage limit") ? 402 : 500;
    return new Response(JSON.stringify({ error: msg }), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  }
});
