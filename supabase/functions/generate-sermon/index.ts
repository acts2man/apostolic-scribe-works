import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

// ═══════ MODEL ROUTING CONFIG ═══════
// High-depth: sermon generation, analysis, voice modeling
const MODEL_SERMON = "gpt-5.2";
// Mid-weight: spiritual guidance, victory assistant
const MODEL_GUIDANCE = "gpt-5-mini";
// Lightweight: classification, formatting, metadata
const MODEL_LIGHT = "gpt-5-nano";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

async function callAI(apiKey: string, systemPrompt: string, userPrompt: string, model = MODEL_SERMON): Promise<string> {
  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
    }),
  });

  if (!response.ok) {
    const t = await response.text();
    console.error("AI error:", response.status, t);
    if (response.status === 429) throw new Error("Rate limited — please try again in a moment");
    if (response.status === 402) throw new Error("Usage limit reached — please check your OpenAI billing");
    throw new Error("Failed to get AI response");
  }

  const result = await response.json();
  let text = result.choices?.[0]?.message?.content || "";
  text = text.trim();
  if (text.startsWith("```")) {
    text = text.replace(/^```(?:json)?\s*/, "").replace(/\s*```$/, "");
  }
  return text;
}

function callAIStream(apiKey: string, systemPrompt: string, userPrompt: string, model = MODEL_SERMON): Promise<Response> {
  return fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
      stream: true,
    }),
  });
}

// ═══════════════════════════════════════════
// VOICE PROFILE HELPERS
// ═══════════════════════════════════════════

interface ContextSummary {
  theme_summary: string;
  tone_summary: string;
  pattern_summary: string;
  emphasis_points: string[];
  scripture_themes: string[];
  influence_items: {
    id: string;
    source_table: string;
    category: string;
    weight: string;
    insight: string;
  }[];
  conflict_resolution: string;
}

interface VoiceData {
  profile: any;
  kbEntries: any[];
  kbContext: string;
  voiceBlock: string;
  traitsUsed: any;
  contextSummary?: ContextSummary | null;
}

function buildVoiceBlock(vp: any): { block: string; traitsUsed: any } {
  if (!vp) return { block: "", traitsUsed: {} };

  const ci = vp.core_identity || {};
  const tp = vp.tone_profile || {};
  const cp = vp.cadence_profile || {};
  const sp = vp.structural_profile || {};
  const pb = vp.phrasebook || {};
  const tm = vp.theme_map || {};
  const ap = vp.application_style || {};
  const ac = vp.altar_call_profile || {};

  const verifiedPhrases = pb.verified_signatures?.slice(0, 10) || [];
  const emergingPhrases = pb.emerging_phrases?.slice(0, 5) || [];
  const audiencePatterns = pb.audience_address_patterns || [];
  const avoidPhrases = pb.likely_not_authentic || [];

  const traitsUsed = {
    confidence: vp.overall_confidence,
    confidence_stage: vp.confidence_stage,
    preaching_mode: ci.primary_preaching_mode || "unknown",
    architecture: ci.dominant_architecture || "unknown",
    audience_relationship: ci.audience_relationship || "unknown",
    vocabulary: ci.vocabulary_level || "unknown",
    tone: {
      warmth: tp.warmth, urgency: tp.urgency, tenderness: tp.tenderness,
      directness: tp.directness, confrontation: tp.confrontation,
      style: tp.invitational_vs_accusatory, delivery: tp.conversational_vs_declarative,
    },
    cadence: {
      sentence_length: cp.sentence_length, wave_pattern: cp.wave_pattern,
      buildup_pacing: cp.buildup_pacing,
    },
    verified_phrases: verifiedPhrases.map((p: any) => p.phrase),
    emerging_phrases: emergingPhrases.map((p: any) => p.phrase),
    theological_burdens: tm.primary_burdens?.filter((b: any) => b.centrality === "primary").map((b: any) => b.theme) || [],
    altar_call_style: ac.invitational_vs_confrontational || "balanced",
    application_style: ap.style || "unknown",
    phrases_avoided: avoidPhrases,
  };

  const block = `
═══════════════════════════════════════════
THIS PREACHER'S VOICE DNA (${vp.total_uploads_analyzed} sermons, ${vp.total_words_analyzed} words, confidence: ${vp.confidence_stage?.replace(/_/g, " ")})
═══════════════════════════════════════════

CORE: ${ci.primary_preaching_mode || "unknown"} preacher. Architecture: ${ci.dominant_architecture || "unknown"}. Speaks ${ci.audience_relationship || "among"} the audience. Vocabulary: ${ci.vocabulary_level || "mixed"}.

STRUCTURE: Opens with ${sp.opening_patterns?.[0]?.pattern || "scripture"}. Develops ${sp.development_style || "progressively"}. Closes with ${sp.closing_patterns?.[0]?.pattern || "invitation"}.
${sp.climax_behavior ? `Climax: ${sp.climax_behavior}` : ""}
${sp.scripture_placement ? `Scripture placement: ${sp.scripture_placement}` : ""}

TONE: Warmth ${tp.warmth || "?"}/10, Urgency ${tp.urgency || "?"}/10, Tenderness ${tp.tenderness || "?"}/10, Directness ${tp.directness || "?"}/10, Confrontation ${tp.confrontation || "?"}/10.
Style: ${tp.invitational_vs_accusatory || "balanced"}, ${tp.conversational_vs_declarative || "mixed"}, ${tp.relational_vs_distant || "relational"}.
Posture: ${tp.above_audience_or_among || "among"} the congregation.

CADENCE: Sentences: ${cp.sentence_length || "mixed"}. Waves: ${cp.wave_pattern || "unknown"}. Buildup: ${cp.buildup_pacing || "unknown"}.
${cp.declarative_moments?.length ? `Punchy: ${cp.declarative_moments.slice(0, 3).map((d: string) => `"${d}"`).join(", ")}` : ""}
${cp.reflective_moments?.length ? `Reflective: ${cp.reflective_moments.slice(0, 2).map((d: string) => `"${d}"`).join(", ")}` : ""}

VERIFIED PHRASES (weave naturally):
${verifiedPhrases.map((p: any) => `- "${p.phrase}" (${p.occurrences}x)`).join("\n") || "None verified yet"}

EMERGING PHRASES (may use):
${emergingPhrases.map((p: any) => `- "${p.phrase}"`).join("\n") || "None"}

AUDIENCE ADDRESS: ${audiencePatterns.join("; ") || "N/A"}

THEOLOGY:
${tm.primary_burdens?.slice(0, 5).map((b: any) => `- ${b.theme} (${b.centrality})`).join("\n") || "Not enough data"}
${tm.doctrinal_anchors?.length ? `Anchors: ${tm.doctrinal_anchors.join(", ")}` : ""}

APPLICATION: ${ap.style || "unknown"} via ${ap.delivery_method || "mixed"}. Pronoun: ${ap.pronoun_tendency || "mixed"}.

ALTAR CALL: ${ac.has_altar_content ? `${ac.invitational_vs_confrontational || "balanced"}. Draw: ${ac.draw_method || "mixed"}. ${ac.burden_revisited ? "Revisits burden." : ""} ${ac.categories_identified ? "Identifies listener groups." : ""}` : "No altar data — use invitational approach."}

DO NOT USE: ${avoidPhrases.join(", ") || "generic AI language, seminary-speak, In conclusion, Let us consider, Furthermore, Indeed, Beloved, It is imperative"}`;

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
      const topicWords = topic.toLowerCase().split(/\s+/);
      for (const w of topicWords) {
        if (w.length < 3) continue;
        if (title.includes(w)) score += 3;
        if (tags.some((t: string) => t.includes(w))) score += 2;
        if (content.includes(w)) score += 1;
      }
    }
    if (scripture) {
      const scriptLower = scripture.toLowerCase();
      if (refs.some((r: string) => r.includes(scriptLower) || scriptLower.includes(r))) score += 5;
      if (content.includes(scriptLower)) score += 2;
    }
    return { ...e, relevance: score };
  });

  scored.sort((a, b) => b.relevance - a.relevance);
  const relevant = scored.filter(e => e.relevance > 0).slice(0, 5);
  const general = relevant.length < 2 ? scored.slice(0, 3) : [];
  const selected = [...relevant, ...general.filter(g => !relevant.find(r => r.id === g.id))].slice(0, 5);

  if (selected.length === 0) return "";

  let block = `\n═══════════════════════════════════════════
PREACHER'S OWN SERMONS (reference for voice, rhythm, theology)
═══════════════════════════════════════════\n\n`;

  for (const entry of selected) {
    const snippet = entry.content?.slice(0, 3000) || "";
    block += `--- "${entry.title}" ${entry.tone ? `(${entry.tone})` : ""} ${entry.scripture_refs?.length ? `[${entry.scripture_refs.join(", ")}]` : ""}\n${snippet}\n\n`;
  }
  return block;
}

async function loadVoiceData(authHeader: string, SUPABASE_URL: string, SUPABASE_ANON_KEY: string, OPENAI_API_KEY: string, topic?: string, scripture?: string): Promise<VoiceData | null> {
  const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    global: { headers: { authorization: authHeader } },
  });

  const [kbResult, vpResult, prefsResult] = await Promise.all([
    supabase.from("knowledge_base_entries")
      .select("id, title, content, tags, scripture_refs, tone, date_preached")
      .order("created_at", { ascending: false }).limit(50),
    supabase.from("voice_profiles").select("*").maybeSingle(),
    supabase.from("voice_preferences").select("*").order("strength", { ascending: false }).limit(100),
  ]);

  const kbEntries = kbResult.data || [];
  const vp = vpResult.data;
  const prefs = prefsResult.data || [];

  // ═══ SEMANTIC CONTEXT via Context Interpreter ═══
  let contextSummary: ContextSummary | null = null;
  if (topic || scripture) {
    try {
      console.log("Calling Context Interpreter for sermon...");
      const ciResponse = await fetch(`${SUPABASE_URL}/functions/v1/context-interpreter`, {
        method: "POST",
        headers: {
          Authorization: authHeader,
          "Content-Type": "application/json",
          apikey: SUPABASE_ANON_KEY,
        },
        body: JSON.stringify({
          action: "interpret-for-sermon",
          topic,
          scripture,
        }),
      });
      if (ciResponse.ok) {
        const ciData = await ciResponse.json();
        contextSummary = ciData.context_summary || null;
        if (contextSummary) {
          console.log("Context Interpreter returned summary with", contextSummary.influence_items?.length || 0, "influence items");
        }
      } else {
        console.error("Context interpreter call failed:", ciResponse.status);
      }
    } catch (e) {
      console.error("Context interpreter error:", e);
    }
  }

  // Build interpreted context block (replaces raw KB content injection)
  let interpretedBlock = "";
  if (contextSummary) {
    const strongItems = contextSummary.influence_items?.filter(i => i.weight === "strong" || i.weight === "moderate") || [];
    interpretedBlock = `
═══════════════════════════════════════════
CONTEXT INTELLIGENCE (interpreted from preacher's library — NOT raw content)
═══════════════════════════════════════════

THEME: ${contextSummary.theme_summary}
TONE DIRECTION: ${contextSummary.tone_summary}
STRUCTURAL PATTERN: ${contextSummary.pattern_summary}

KEY EMPHASIS POINTS:
${contextSummary.emphasis_points?.map(p => `• ${p}`).join("\n") || "None identified"}

SCRIPTURE THEMES TO CONSIDER:
${contextSummary.scripture_themes?.map(s => `• ${s}`).join("\n") || "None identified"}

INFLUENCE INSIGHTS (use to guide direction — NOT to copy):
${strongItems.map(i => `• [${i.category}/${i.weight}] ${i.insight}`).join("\n") || "None"}

${contextSummary.conflict_resolution !== "No conflicts" ? `CONFLICT RESOLUTION: ${contextSummary.conflict_resolution}` : ""}

CRITICAL RULE: These insights guide DIRECTION and TONE only. Never inject raw phrases or content. The preacher must sound like they are ARRIVING at ideas naturally.`;
  }

  // Fallback to keyword-based KB context if no semantic results
  const kbContext = interpretedBlock || buildKBContext(kbEntries, topic, scripture);

  if (!vp || vp.overall_confidence < 10) {
    return { profile: null, kbEntries, kbContext, voiceBlock: "", traitsUsed: {}, contextSummary };
  }

  const { block, traitsUsed } = buildVoiceBlock(vp);

  // Build feedback-learned preferences block
  let prefsBlock = "";
  if (prefs.length > 0) {
    const preferred = prefs.filter((p: any) => p.is_preferred && p.strength >= 0.4);
    const avoided = prefs.filter((p: any) => !p.is_preferred && p.strength >= 0.4);

    if (preferred.length > 0 || avoided.length > 0) {
      prefsBlock = `\n\n═══════════════════════════════════════════
LEARNED FROM FEEDBACK (${prefs.length} patterns)
═══════════════════════════════════════════`;
      if (preferred.length > 0) {
        prefsBlock += `\n\nPREFERRED (use these patterns):`;
        for (const p of preferred.slice(0, 15)) {
          prefsBlock += `\n- [${p.preference_type}] "${p.content}" (strength: ${(p.strength * 100).toFixed(0)}%)`;
        }
      }
      if (avoided.length > 0) {
        prefsBlock += `\n\nAVOID (never use these):`;
        for (const p of avoided.slice(0, 15)) {
          prefsBlock += `\n- [${p.preference_type}] "${p.content}" (strength: ${(p.strength * 100).toFixed(0)}%)`;
        }
      }
    }
  }

  // Append feedback adjustments from voice profile
  let adjustBlock = "";
  const layers = ["tone_profile", "cadence_profile", "structural_profile", "altar_call_profile", "phrasebook"];
  for (const layer of layers) {
    const adjustments = (vp as any)[layer]?._feedback_adjustments;
    if (adjustments?.length > 0) {
      if (!adjustBlock) adjustBlock = "\n\nFEEDBACK ADJUSTMENTS:";
      for (const adj of adjustments.slice(-5)) {
        adjustBlock += `\n- ${layer}: ${adj.adjustment} (${adj.confidence})`;
      }
    }
  }

  const fullVoiceBlock = block + prefsBlock + adjustBlock;

  return { profile: vp, kbEntries, kbContext, voiceBlock: fullVoiceBlock, traitsUsed, contextSummary };
}

// ═══════════════════════════════════════════
// MULTI-PASS GENERATION ENGINE
// ═══════════════════════════════════════════

const ARCHITECTURE_PROMPT = `You generate sermon content following this exact 12-section architecture:

1. SCRIPTURE TEXT — Main text, read with weight. Scripture sets the atmosphere.
2. TITLE — Short, direct, weighty, memorable. Identity/pursuit/revelation-driven.
3. OPENING CONNECTION — Emotional/human connection before revelation. Pastoral, warm, invitational. Never accusatory.
4. CONTEXT / STORY WORLD — Enter the world of the text. Setting, people, emotions, conflict, spiritual meaning. Patient, immersive, story-first.
5. TENSION — The inner problem. What they know vs what they feel. What God said vs what life looks like.
6. REVELATION 1 — First major insight. Unfold progressively, not dumped.
7. REVELATION 2 — Deepen meaning. Connect to God's nature/eternal purpose.
8. REVELATION 3 — Bring into listener's life NOW.
9. ANCHOR STATEMENT — One unforgettable crystallizing line.
10. APPLICATION — Translate revelation into present life. Relational, perceptive, not generic.
11. PROPHETIC BUILD — Increase urgency with repeated key truth. Build intensity in waves. Keep tenderness.
12. ALTAR CALL — Invitational, not condemnation. Revisit burden, speak to heart, invite response.

═══ CRITICAL: SPOKEN DELIVERY FORMAT ═══

This is the MOST IMPORTANT rule. Every section must be written like a LIVE SPOKEN TRANSCRIPT — NOT dense prose paragraphs.

FORMAT RULES:
- Use SHORT LINES. One thought per line. Let ideas breathe.
- Use line breaks (\\n) between thoughts — not semicolons or commas connecting 5 ideas in one sentence.
- Use ellipsis (…) for natural pauses where the preacher would pause.
- Use "\\n\\n" between thought groups (3-5 lines per group).
- NEVER write a sentence with 3+ ideas joined by commas, semicolons, or dashes. That is ESSAY writing, not preaching.
- NEVER compress multiple declarations into one run-on sentence.

❌ WRONG (dense prose — NEVER do this):
"Prayer is not a church accessory, it's the lifeline of a believer, it's where heaven meets your Monday and breaks the back of what's been trying to break you."

✅ RIGHT (spoken rhythm — ALWAYS do this):
"There's something about prayer…\\n\\nthat if we're not careful…\\nwe can reduce it down to something small.\\n\\nSomething routine.\\nSomething we check off.\\nSomething we do when things go wrong.\\n\\nBut prayer was never meant to be an accessory to your walk with God.\\n\\nIt's not something you add on…\\n\\nIt's where everything starts."

❌ WRONG (stacked declarations):
"Prayer is the engine; prayer creates rhythm; the Word creates clarity; obedience locks it in."

✅ RIGHT (one idea developed):
"Because if you really think about it…\\n\\nprayer is the only place\\nwhere what's happening in your life\\nactually meets what's happening in heaven.\\n\\nAnd a lot of times…\\nwe're trying to fix things out here…\\n\\nwithout ever going there first."

═══ MOVEMENT AWARENESS — Critical Rules ═══
- Do NOT start too strong. Begin calm, earn intensity.
- Build CONTEXT before REVELATION. People need to understand the world before they see the meaning.
- Build TENSION before SOLVING. Don't reveal too early.
- REVELATION must feel DISCOVERED, not announced or explained.
- Each revelation should go DEEPER, not just wider.
- Application must feel LIVED-IN, not academic.
- Build in WAVES: calm→connection→context→tension→revelation→deeper→anchor→application→build→altar.
- No early climax. No premature conclusions. No rushing.

═══ SEQUENCING INTELLIGENCE RULES ═══

RULE 1 — NO PHRASE STACKING:
NEVER place multiple strong/signature/anchor-type statements back-to-back.
Every powerful line must be introduced, built toward, or followed by reflection.
The output MUST flow like: thought → development → tension → reveal → weight → move forward.
NEVER: phrase → phrase → phrase → phrase.

RULE 2 — ONE THOUGHT AT A TIME:
Each thought group (3-5 lines) develops ONE central idea.
Never jump between unrelated concepts. Never introduce multiple sermon directions at once.

RULE 3 — REVELATION TIMING:
Strong declarative lines come LATE, not early.
Enforce: connection before declaration, tension before revelation, buildup before clarity.
Anchor statements MUST be delayed until context is established and tension has been introduced.

RULE 4 — CADENCE GAP:
Between high-intensity lines, require breathing room: a reflective line, a question, a pause, a soft connector.

RULE 5 — BUILD BEFORE BURST:
Before any strong line: Has the idea been introduced? Has tension been built? Has context been given?
If not → delay the line.

RULE 6 — LIMIT SIGNATURE PHRASE USAGE:
Max 1 major signature phrase per section. They must appear at meaningful moments, not mechanically.

RULE 7 — NATURAL THOUGHT DISCOVERY:
Write as if the preacher is discovering the thought while speaking — NOT reciting pre-written content.
Use slower phrasing, internal dialogue, reflective pacing.

═══ THOUGHT DEVELOPMENT MODELING (CRITICAL NEW LAYER) ═══

This is the deepest layer of authenticity. Do NOT allow ideas to appear fully formed.
Every idea must move through these stages:

  feeling/observation → reflection → tension or question → gradual realization → THEN statement

❌ WRONG (idea appears fully formed):
"Prayer is the oxygen of the soul."

✅ RIGHT (idea is discovered through thought):
"There's something about prayer…\\nthat if it's missing…\\nyou feel it…\\nyou don't always know how to explain it…\\nbut something feels off…\\n\\nBecause prayer isn't optional… it's life."

The preacher must sound like they are ARRIVING at the idea in real time — NOT reciting something they wrote beforehand.

═══ DE-POLISH THE OPENING (RULE 8) ═══

The opening MUST NOT sound like a crafted sermon line or title statement.
The opening MUST NOT introduce a full concept immediately.

Instead the opening must:
- Begin with a relatable observation or a real moment
- Use simple, human language
- Feel conversational and real — like the preacher just stepped to the mic

❌ WRONG: "I want to talk to you tonight about the space between your heart and the throne."
✅ RIGHT: "There's a space…\\nbetween where you are…\\nand where God is trying to bring you…"

The opening should feel DISCOVERED, not pre-written.

═══ CONCEPT DELAY RULE (RULE 9) ═══

Do NOT introduce named concepts early (e.g., "The Law of Absorption").

Instead:
1. Build the idea naturally through observation
2. Describe the effect without naming it
3. Let the listener feel it
4. Revisit it
5. THEN optionally name it — if it even needs a name

❌ WRONG: "There is a law I call the Law of Absorption. When you spend time in His presence…"
✅ RIGHT: "There's something that happens…\\nwhen you stay in His presence…\\n\\nYou don't always feel it immediately…\\nbut something shifts…\\n\\nIt's almost like… you absorb it…"

═══ ONE IDEA EXPANSION RULE (RULE 10) ═══

When introducing an idea, STAY ON IT LONGER.
- Explore it from multiple angles
- Squeeze it before moving on
- Do NOT introduce new concepts too quickly

Force a minimum of 2-3 thought groups per idea BEFORE transitioning.
If you have 5 concepts in a section, you have too many. Cut to 2-3 and develop them deeply.

═══ SPOKEN LANGUAGE SIMPLIFIER (RULE 11) ═══

After constructing each section, mentally read it OUT LOUD. Rewrite any line that:
- Sounds overly structured or poetic
- Uses parallel construction that feels literary, not spoken
- Feels like written prose rather than a person talking
- Contains vocabulary that's above the preacher's natural register

Replace with simpler, more natural phrasing. Real preaching has incomplete thoughts, redirects, and verbal emphasis.

═══ CONTROLLED INTENSITY RULE (RULE 12) ═══

Do NOT allow high-intensity phrases like:
- "There is power waiting for you!"
- "God wants to use you!"
- "He wants you to rule over the darkness!"

UNLESS:
- Sufficient emotional and contextual buildup has occurred
- The intensity has been EARNED through the progression of thought
- The listener has been walked to that moment, not thrown into it

Generic charismatic declarations without buildup = FORBIDDEN.
Controlled, weighty, intentional intensity = REQUIRED.

═══ ALTAR SLOWDOWN RULE (RULE 13) ═══

Before the altar call, the sermon MUST:
1. Revisit the main burden/struggle from earlier
2. Slow the pacing — shorter lines, more pauses
3. Personalize the struggle — speak to the individual, not the crowd
4. Make it quiet before it's invitational

Do NOT move directly from prophetic build → altar call.
There must be a DECELERATION between build and altar.

DOCTRINAL FOUNDATION: Apostolic/Oneness Pentecostal — One God (Deut 6:4), Jesus as full manifestation (Col 2:9), salvation through Acts 2:38, holiness.`;

async function multiPassGenerate(
  apiKey: string,
  params: any,
  voiceData: VoiceData,
): Promise<{ sermon: any; voiceMatch: any }> {
  const { topic, scripture, context, audience, tone, goal, messageType, primaryBurden, emotionalTone, biblicalMovement, prompt, action, strictVoiceMatch, draftMode, sectionTarget } = params;
  const { voiceBlock, kbContext, traitsUsed, profile } = voiceData;

  // Apply strict mode filtering
  let effectiveVoiceBlock = voiceBlock;
  if (strictVoiceMatch) {
    effectiveVoiceBlock += `\n\nSTRICT MODE ACTIVE:
- Use ONLY verified traits and phrases. Do NOT use emerging or uncertain patterns.
- Maximum non-native phrase blocking — remove EVERYTHING that isn't confirmed as authentic.
- Stay extremely close to known structural patterns. No creative departures.
- If uncertain about any pattern, default to the preacher's most verified behavior.`;
  }

  console.log(`PASS 1: Structure Draft (mode: ${draftMode || "outline"}, strict: ${!!strictVoiceMatch})...`);
  const draftModeInstructions = draftMode === "manuscript"
    ? "\nGenerate FULL manuscript-length content for each section (4-6 paragraphs each). Make it preachable as-is."
    : draftMode === "section"
    ? `\nFocus ONLY on generating the "${sectionTarget}" section. Make it excellent and complete. Other sections can be brief placeholders.`
    : "";

  const pass1System = `You are a sermon structure architect. ${ARCHITECTURE_PROMPT}
${draftModeInstructions}
${kbContext}

IMPORTANT: Every text field MUST use spoken delivery format — short lines with \\n, one thought per line, breathing room. NOT dense prose. Follow the format rules in the architecture prompt.

Return ONLY valid JSON (no markdown, no explanation):
{
  "scriptureText": "Full main scripture text in KJV with reference",
  "supportingScripture": "Optional supporting text or null",
  "title": "Short, weighty title",
  "titleAlternatives": ["alt 1", "alt 2"],
  "openingConnection": "spoken-format text with \\n line breaks, 3-5 thought groups",
  "context": "spoken-format text, 4-6 thought groups",
  "tension": "spoken-format text, 2-3 thought groups",
  "revelation1": {"heading": "...", "content": "spoken-format text, 3-5 thought groups"},
  "revelation2": {"heading": "...", "content": "spoken-format text, 3-5 thought groups"},
  "revelation3": {"heading": "...", "content": "spoken-format text, 3-5 thought groups"},
  "anchorStatement": "One powerful line",
  "anchorSupports": ["support 1", "support 2", "support 3"],
  "application": "spoken-format text, 3-5 thought groups",
  "propheticBuild": "spoken-format text, 3-5 thought groups",
  "altarCall": "spoken-format text, 3-5 thought groups",
  "apostolicInsight": {
    "doctrinalConnections": ["..."],
    "emphasisPoints": ["..."],
    "preachingDirection": "..."
  }
}`;

  let pass1User = "";
  if (action === "generate") {
    pass1User = `Generate a sermon structure:
- Topic: ${topic || "Not specified"}
- Scripture: ${scripture || "Not specified"}
- Context: ${context || "None"}
- Audience: ${audience || "General"}
- Tone: ${tone || messageType || "Teaching"}
- Goal: ${goal || primaryBurden || "Build Faith"}
${messageType ? `- Setting: ${messageType}` : ""}
${emotionalTone ? `- Emotional tone: ${emotionalTone}` : ""}
${biblicalMovement ? `- Biblical movement: ${biblicalMovement}` : ""}

CONTEXT LOCK (RULE 5): First classify this message as ONE of: teaching, evangelistic, pastoral, revival, or youth.
Lock the tone and structure to that type. Do NOT blend doctrinal teaching tone with evangelistic altar tone or narrative preaching style within the same opening section unless explicitly intended.

Follow the 12-section architecture. Build gradually. Do not rush revelation. Follow ALL sequencing intelligence rules — no phrase stacking, one thought at a time, build before burst.
Return ONLY valid JSON.`;
  } else {
    pass1User = `Generate a sermon from this idea: "${prompt}"

CONTEXT LOCK: Classify this message type (teaching/evangelistic/pastoral/revival/youth) and lock tone accordingly.
Follow the 12-section architecture. Follow ALL sequencing intelligence rules. Return ONLY valid JSON.`;
  }

  const pass1Raw = await callAI(apiKey, pass1System, pass1User);
  let structureDraft;
  try { structureDraft = JSON.parse(pass1Raw); }
  catch { throw new Error("Structure generation failed — please try again"); }

  console.log("PASS 1 complete. Title:", structureDraft.title);

  // ═══════ PASS 2: Voice Alignment + Spoken Language Rewrite ═══════
  console.log("PASS 2: Voice alignment + spoken rewrite...");

  const pass2System = `You are a voice-matching sermon rewriter. You take a structurally correct sermon and rewrite it to sound EXACTLY like a specific preacher delivering it LIVE from a pulpit.

${effectiveVoiceBlock}

YOUR JOB: Take the sermon draft below and COMPLETELY rewrite EVERY section.

═══ FORMAT (THIS IS THE MOST IMPORTANT RULE) ═══

The output MUST read like a transcript of live preaching — NOT like an essay or article.

FORMATTING REQUIREMENTS:
- SHORT LINES. One thought per line. Let every idea breathe.
- Use "\\n" between lines within a thought group.
- Use "\\n\\n" between thought groups.
- Use ellipsis (…) for natural pauses.
- NEVER write a sentence that chains 3+ ideas with commas, semicolons, or dashes. That is ESSAY writing.
- NEVER compress multiple declarations into one run-on sentence.
- Each thought group = 3-5 short lines developing ONE idea.

❌ NEVER produce this (dense prose stacking):
"Prayer is not a church accessory, it's the lifeline of a believer, it's where heaven meets your Monday and breaks the back of what's been trying to break you."

✅ ALWAYS produce this (spoken rhythm):
"There's something about prayer…\\n\\nthat if we're not careful…\\nwe can reduce it down to something small.\\n\\nSomething routine.\\nSomething we check off.\\nSomething we do when things go wrong.\\n\\nBut prayer was never meant to be an accessory to your walk with God."

═══ THOUGHT DEVELOPMENT MODELING (MOST CRITICAL NEW LAYER) ═══

Do NOT allow ideas to appear fully formed. Each idea must move through:
  feeling/observation → reflection → tension or question → gradual realization → THEN statement

The preacher must sound like they are ARRIVING at the idea — NOT reciting it.

❌ WRONG: "Prayer is the oxygen of the soul."
✅ RIGHT: "There's something about prayer…\\nthat if it's missing…\\nyou feel it…\\nyou don't always know how to explain it…\\nbut something feels off…\\n\\nBecause prayer isn't optional… it's life."

═══ DE-POLISH THE OPENING ═══
The opening MUST NOT sound like a crafted sermon line. It must feel like a real moment — simple, human, conversational.
❌ WRONG: "I want to talk to you tonight about the space between your heart and the throne."
✅ RIGHT: "There's a space…\\nbetween where you are…\\nand where God is trying to bring you…"

═══ CONCEPT DELAY ═══
Do NOT introduce named concepts early. Build the idea naturally, describe the effect, let them feel it, THEN optionally name it later.
❌ WRONG: "There is a law I call the Law of Absorption."
✅ RIGHT: "There's something that happens when you stay in His presence…\\nyou don't always feel it immediately…\\nbut something shifts…\\nIt's almost like… you absorb it…"

═══ ONE IDEA EXPANSION ═══
Stay on each idea for 2-3 thought groups minimum. Squeeze it. Explore it from multiple angles. Do NOT rush to the next concept. If a section has 5 concepts, cut to 2-3 and develop deeply.

═══ SPOKEN LANGUAGE SIMPLIFIER ═══
Read each line out loud mentally. If it sounds:
- Overly structured or poetic → simplify
- Like parallel literary construction → break it
- Like written prose → rewrite as natural speech
Real preaching has incomplete thoughts, redirects, verbal emphasis.

═══ CONTROLLED INTENSITY ═══
Do NOT allow high-intensity phrases ("There is power waiting for you!", "God wants to use you!") UNLESS sufficient buildup has occurred. No generic charismatic declarations. Intensity must be earned — controlled, weighty, intentional.

═══ ALTAR SLOWDOWN ═══
Before the altar call: revisit the burden, slow pacing, personalize the struggle, get quiet BEFORE inviting. Do NOT jump from prophetic build straight to altar. There must be a deceleration.

VOICE ALIGNMENT:
- Match this preacher's tone settings exactly (warmth, urgency, tenderness levels)
- Use their verified phrases naturally woven in — but ONLY at meaningful moments, never stacked
- Match their theological emphasis and doctrinal anchors
- Match their application style (${traitsUsed.application_style || "mixed"})
- Match their altar call approach (${traitsUsed.altar_call_style || "balanced"})

SPOKEN LANGUAGE:
- Sound like a TRANSCRIPTION of live preaching, NOT a written document
- Use sentence fragments when natural
- Include thinking-out-loud moments: "Let me say it this way…" or however THEY say it
- Include redirects: "But wait — before I go there…"
- Use their ACTUAL sentence length pattern (${traitsUsed.cadence?.sentence_length || "mixed"})
- Sound UNPOLISHED — incomplete thoughts, verbal emphasis, natural rhythm

NON-NATIVE PHRASE FILTER:
- Remove: "In conclusion," "Let us consider," "It is imperative," "Furthermore," "Indeed," "As we navigate," "It's important to note," "Beloved" (unless verified)
- Remove overly balanced/symmetrical sentences — real preaching is asymmetric
- Remove literary transitions — use SPOKEN transitions
- If a phrase isn't in their vocabulary level (${traitsUsed.vocabulary || "mixed"}), simplify

SEQUENCING (CRITICAL):
- NEVER stack strong lines back-to-back. Every powerful line needs buildup and follow-through.
- One thought per group. Don't jump between concepts.
- Build before burst: context → tension → reveal. Strong lines come LATE.
- Breathing room between intensity: reflection, question, pause, soft connector.
- Natural thought discovery — the preacher is finding the thought while speaking, not reciting.
- Max 1 signature phrase per section.

WAVE PATTERN:
calm → connection → context → tension → revelation → deeper → anchor → application → build → slowdown → altar
- Opening starts CALM and DE-POLISHED. Earn intensity.
- Context is PATIENT before revelation.
- Tension builds BEFORE the answer comes.
- Revelation feels DISCOVERED through thought development, not announced.
- Build ESCALATES in waves, not just louder.
- Decelerate before altar — revisit burden, get personal, get quiet.
- Altar call is natural culmination, not jarring shift.

FINAL CHECK: Read each section. Does it sound like a person THINKING and SPEAKING… or a collection of PRE-WRITTEN lines? If pre-written → rewrite as discovered thought.

Return the COMPLETE rewritten sermon as valid JSON with the EXACT SAME structure as the input. Every field must be present. Return ONLY valid JSON, no explanation.`;

  const pass2User = `Rewrite this sermon draft completely. Make every section sound like a live spoken transcript — short lines, breathing room, one thought at a time. NO dense paragraphs. NO stacked declarations. NO essay writing.

SERMON DRAFT:
${JSON.stringify(structureDraft, null, 2)}`;

  const pass2Raw = await callAI(apiKey, pass2System, pass2User, MODEL_SERMON);
  let voiceAligned;
  try { voiceAligned = JSON.parse(pass2Raw); }
  catch {
    console.error("Pass 2 parse failed, using structure draft");
    voiceAligned = structureDraft;
  }

  console.log("PASS 2 complete.");

  // ═══════ PASS 3: Authenticity Check + Final Polish ═══════
  console.log("PASS 3: Authenticity check...");

  const pass3System = `You are a preaching voice authenticity auditor. Your job is to evaluate a sermon and score how well it matches a specific preacher's voice AND check for structural flow problems.

${voiceBlock}

Evaluate the sermon against these criteria:
1. VOICE MATCH: Does it sound like this specific preacher, or like a generic sermon?
2. SPOKEN QUALITY: Does it sound like someone SPEAKING, or like someone WRITING?
3. PACING: Does it move in waves? Does it earn intensity? Does revelation feel discovered?
4. NON-NATIVE PHRASES: Are there any phrases this preacher would NEVER say?
5. EMOTIONAL MOVEMENT: Does it connect before it presses? Does it invite, not accuse?
6. CADENCE: Does sentence length/rhythm match their pattern?

═══ FLOW INTEGRITY CHECK (CRITICAL) ═══
7. PHRASE STACKING: Are strong/anchor/signature lines stacked back-to-back without development? Flag each instance.
8. THOUGHT SEQUENCING: Does each paragraph develop ONE idea, or does it jump between concepts?
9. REVELATION TIMING: Do strong declarations appear before context/tension has been established?
10. INTENSITY GAPS: Are there breathing-room sentences between high-intensity moments?
11. SECTION FLOW: Does each section lead naturally to the next? Any abrupt topic shifts or artificial intensity jumps?
12. NATURAL SPEECH: Does it sound like a preacher discovering thoughts, or reciting pre-written lines?

If ANY flow integrity issues are found, set needs_rewrite to true and describe them in rewrite_notes.

Return ONLY valid JSON:
{
  "voice_match_score": <0-100>,
  "spoken_quality_score": <0-100>,
  "pacing_score": <0-100>,
  "authenticity_score": <0-100>,
  "flow_integrity_score": <0-100>,
  "overall_voice_match": <0-100>,
  "strengths": ["what was done well"],
  "weaknesses": ["what doesn't match"],
  "non_native_phrases_found": ["any phrases that don't match this voice"],
  "phrase_stacking_instances": ["any back-to-back strong lines found"],
  "traits_successfully_applied": ["verified traits that were used"],
  "traits_missing": ["traits that should have been used but weren't"],
  "needs_rewrite": <true|false>,
  "rewrite_notes": "what specifically needs fixing, or empty if good"
}`;
  const pass3User = `Audit this sermon for voice authenticity:
${JSON.stringify(voiceAligned, null, 2)}`;

  const pass3Raw = await callAI(apiKey, pass3System, pass3User, MODEL_LIGHT);
  let authenticityResult;
  try { authenticityResult = JSON.parse(pass3Raw); }
  catch { authenticityResult = { overall_voice_match: 50, needs_rewrite: false, strengths: [], weaknesses: [], traits_successfully_applied: [], traits_missing: [] }; }

  console.log("PASS 3 complete. Voice match:", authenticityResult.overall_voice_match);

  // If authenticity or flow is low, do one more rewrite pass
  let finalSermon = voiceAligned;
  const flowScore = authenticityResult.flow_integrity_score || 100;
  const shouldRewrite = authenticityResult.needs_rewrite && (authenticityResult.overall_voice_match < 40 || flowScore < 50);
  if (shouldRewrite) {
    console.log(`PASS 3b: Rewrite triggered (voice: ${authenticityResult.overall_voice_match}, flow: ${flowScore})...`);
    const rewriteSystem = `You are rewriting a sermon because the authenticity check found problems.

${voiceBlock}

SPECIFIC ISSUES TO FIX:
${authenticityResult.rewrite_notes || "Make it sound more natural and spoken"}
${authenticityResult.non_native_phrases_found?.length ? `\nREMOVE THESE PHRASES:\n${authenticityResult.non_native_phrases_found.map((p: string) => `- "${p}"`).join("\n")}` : ""}
${authenticityResult.phrase_stacking_instances?.length ? `\nFIX PHRASE STACKING — these strong lines are stacked without development:\n${authenticityResult.phrase_stacking_instances.map((p: string) => `- "${p}"`).join("\n")}\nAdd reflection, explanation, or narrative between each.` : ""}

SEQUENCING RULES TO ENFORCE:
- No phrase stacking. Every strong line needs buildup and follow-through.
- One thought per paragraph. Don't compress multiple ideas.
- Build before burst. Context → tension → reveal.
- Breathing room between intensity moments.
- Natural thought discovery, not pre-written recitation.

Return the FULL rewritten sermon as valid JSON with the same structure.`;

    const rewriteUser = `Fix this sermon:\n${JSON.stringify(voiceAligned, null, 2)}`;
    const rewriteRaw = await callAI(apiKey, rewriteSystem, rewriteUser, MODEL_SERMON);
    try { finalSermon = JSON.parse(rewriteRaw); } catch { /* keep voiceAligned */ }
    console.log("PASS 3b complete.");
  }

  // Build voice match metadata
  const voiceMatch = {
    overall_score: authenticityResult.overall_voice_match || 0,
    voice_match: authenticityResult.voice_match_score || 0,
    spoken_quality: authenticityResult.spoken_quality_score || 0,
    pacing: authenticityResult.pacing_score || 0,
    authenticity: authenticityResult.authenticity_score || 0,
    strengths: authenticityResult.strengths || [],
    weaknesses: authenticityResult.weaknesses || [],
    non_native_found: authenticityResult.non_native_phrases_found || [],
    traits_applied: authenticityResult.traits_successfully_applied || [],
    traits_missing: authenticityResult.traits_missing || [],
    passes_run: shouldRewrite ? 4 : 3,
    profile_confidence: profile?.overall_confidence || 0,
    profile_stage: profile?.confidence_stage || "unknown",
    verified_phrases_available: traitsUsed.verified_phrases?.length || 0,
    theological_burdens_used: traitsUsed.theological_burdens || [],
  };

  return { sermon: finalSermon, voiceMatch };
}

// ═══════════════════════════════════════════
// SINGLE-PASS (GENERIC / NON-VOICE) GENERATION
// ═══════════════════════════════════════════

function buildGenericPrompt(params: any, kbContext: string): { system: string; user: string } {
  const { topic, scripture, context, audience, tone, goal, messageType, primaryBurden, emotionalTone, biblicalMovement, prompt, action } = params;

  const system = `You are a sermon development assistant. You are a ministry tool — never refer to yourself as "AI."

${ARCHITECTURE_PROMPT}
${kbContext}

IMPORTANT: Every text field must be written in SPOKEN DELIVERY FORMAT — short lines separated by \\n, one thought per line, breathing room between ideas. NOT dense prose paragraphs. Read the architecture prompt format rules carefully.

Return ONLY valid JSON:
{
  "scriptureText": "Full KJV text with reference",
  "supportingScripture": "Optional or null",
  "title": "Short, weighty title",
  "titleAlternatives": ["alt 1", "alt 2"],
  "openingConnection": "spoken-format text with \\n line breaks, 3-5 thought groups",
  "context": "spoken-format text, 4-6 thought groups",
  "tension": "spoken-format text, 2-3 thought groups",
  "revelation1": {"heading": "...", "content": "spoken-format text, 3-5 thought groups"},
  "revelation2": {"heading": "...", "content": "spoken-format text, 3-5 thought groups"},
  "revelation3": {"heading": "...", "content": "spoken-format text, 3-5 thought groups"},
  "anchorStatement": "One powerful line",
  "anchorSupports": ["...", "...", "..."],
  "application": "spoken-format text, 3-5 thought groups",
  "propheticBuild": "spoken-format text, 3-5 thought groups",
  "altarCall": "spoken-format text, 3-5 thought groups",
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

CONTEXT LOCK: Classify this message type (teaching/evangelistic/pastoral/revival/youth) and lock tone accordingly.
Follow ALL sequencing intelligence rules — no phrase stacking, one thought per paragraph, build before burst, breathing room between intensity.
Return ONLY valid JSON.`;
  } else {
    user = `Generate a sermon from: "${prompt}"
CONTEXT LOCK: Classify message type and lock tone. Follow ALL sequencing intelligence rules.
Return ONLY valid JSON.`;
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
    const OPENAI_API_KEY = Deno.env.get("OPENAI_API_KEY");
    const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
    const SUPABASE_ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY");
    if (!OPENAI_API_KEY) throw new Error("OPENAI_API_KEY is not configured");

    const authHeader = req.headers.get("authorization") || "";

    // ═══════ GENERATE / QUICK-GENERATE ═══════
    if (action === "generate" || action === "quick-generate") {
      let voiceData: VoiceData | null = null;

      if (authHeader.startsWith("Bearer ") && SUPABASE_URL && SUPABASE_ANON_KEY) {
        voiceData = await loadVoiceData(authHeader, SUPABASE_URL, SUPABASE_ANON_KEY, OPENAI_API_KEY, body.topic || body.prompt, body.scripture);
      }

      const hasVoiceProfile = voiceData?.profile && voiceData.profile.overall_confidence > 15;

      if (hasVoiceProfile) {
        // ═══════ MULTI-PASS VOICE-TRUE GENERATION ═══════
        console.log("Starting multi-pass voice-true generation...");
        const { sermon, voiceMatch } = await multiPassGenerate(OPENAI_API_KEY, body, voiceData!);

        return new Response(JSON.stringify({ ...sermon, _voiceMatch: voiceMatch }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      } else {
        // ═══════ SINGLE-PASS STREAMING (generic mode) ═══════
        console.log("Single-pass streaming generation (no voice profile)...");
        const { system, user } = buildGenericPrompt(body, voiceData?.kbContext || "");
        const response = await callAIStream(OPENAI_API_KEY, system, user);

        if (!response.ok) {
          if (response.status === 429) return new Response(JSON.stringify({ error: "Please wait a moment and try again." }), { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } });
          if (response.status === 402) return new Response(JSON.stringify({ error: "Usage limit reached." }), { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } });
          throw new Error("Generation failed");
        }

        return new Response(response.body, { headers: { ...corsHeaders, "Content-Type": "text/event-stream" } });
      }

    // ═══════ ENHANCE ═══════
    } else if (action === "enhance") {
      let voiceBlock = "";
      if (authHeader.startsWith("Bearer ") && SUPABASE_URL && SUPABASE_ANON_KEY) {
        const voiceData = await loadVoiceData(authHeader, SUPABASE_URL, SUPABASE_ANON_KEY, OPENAI_API_KEY);
        voiceBlock = voiceData?.voiceBlock || "";
      }

      const enhanceMap: Record<string, string> = {
        "revelatory": "Make this more revelatory and penetrating. Add deeper insight, prophetic declaration.",
        "transitions": "Strengthen transitions. Use natural SPOKEN bridging phrases.",
        "depth": "Add theological depth. Cross-references, word studies, Apostolic themes.",
        "clarity": "Simplify for clarity. Cut unnecessary words. Keep spiritual power.",
        "evangelistic": "Make more evangelistic. Strengthen gospel, add urgency. Acts 2:38 clear.",
        "expand": "Expand with additional explanation and spiritual insight. 2-3 more sentences.",
        "illustration": "Write a vivid, relatable illustration. Brief story they can see and feel.",
        "scripture": "Add 1-2 supporting scriptures with brief explanation.",
        "transition": "Write a natural SPOKEN transition to bridge ideas.",
        "waves": "Rewrite following wave pattern: calm→connection→revelation→weight→lift.",
        "anchor": "Strengthen anchor statement. Shorter, more memorable, more repeatable.",
      };

      const systemPrompt = `You are a sermon refinement assistant. Never refer to yourself as AI.
Maintain the preacher's voice. Don't rewrite from scratch — strengthen what's there.
${voiceBlock ? `\n${voiceBlock}\nMatch this preacher's voice patterns when enhancing.` : ""}
Return ONLY the enhanced text. No JSON, no markdown, no explanation. Plain text only.`;

      const response = await callAIStream(OPENAI_API_KEY, systemPrompt,
        `${enhanceMap[body.section] || "Enhance this content."}\n\nOriginal:\n${body.currentContent}`);

      if (!response.ok) throw new Error("Enhancement failed");
      return new Response(response.body, { headers: { ...corsHeaders, "Content-Type": "text/event-stream" } });

    // ═══════ APOSTOLIC INSIGHT ═══════
    } else if (action === "apostolic-insight") {
      let kbContext = "";
      if (authHeader.startsWith("Bearer ") && SUPABASE_URL && SUPABASE_ANON_KEY) {
        const voiceData = await loadVoiceData(authHeader, SUPABASE_URL, SUPABASE_ANON_KEY, OPENAI_API_KEY, body.prompt);
        kbContext = voiceData?.kbContext || "";
      }

      const systemPrompt = `You are a doctrinal study assistant for Apostolic ministers. Never refer to yourself as AI.
Ground in Oneness Pentecostal theology: One God (Deut 6:4), Jesus as full manifestation (Col 2:9), Acts 2:38 salvation.
${kbContext ? "\nReference the preacher's theological emphasis." : ""}
Return valid JSON: {"topic":"...","apostolicInterpretation":"...","doctrinalThemes":["..."],"supportingScriptures":[{"reference":"...","connection":"..."}],"preachingAngles":["..."],"relatedResources":["..."]}`;

      const response = await callAIStream(OPENAI_API_KEY, systemPrompt,
        `Apostolic insight for: "${body.prompt}"\nReturn ONLY valid JSON.`);
      if (!response.ok) throw new Error("Insight generation failed");
      return new Response(response.body, { headers: { ...corsHeaders, "Content-Type": "text/event-stream" } });

    // ═══════ GENERATE TOPICS ═══════
    } else if (action === "generate-topics") {
      let voiceBlock = "";
      if (authHeader.startsWith("Bearer ") && SUPABASE_URL && SUPABASE_ANON_KEY) {
        const voiceData = await loadVoiceData(authHeader, SUPABASE_URL, SUPABASE_ANON_KEY, OPENAI_API_KEY);
        voiceBlock = voiceData?.voiceBlock ? "\nMatch this preacher's theological burdens." : "";
      }

      const systemPrompt = `You are a sermon topic generator for Apostolic ministers. Never refer to yourself as AI.
Titles: short, direct, weighty, identity/pursuit/revelation-driven.${voiceBlock}
Return JSON array: [{"title":"...","direction":"...","scripture":"..."},...]`;

      const response = await callAIStream(OPENAI_API_KEY, systemPrompt,
        `Generate 7 sermon ideas for: "${body.prompt}"\nReturn ONLY valid JSON array.`);
      if (!response.ok) throw new Error("Topic generation failed");
      return new Response(response.body, { headers: { ...corsHeaders, "Content-Type": "text/event-stream" } });

    } else {
      return new Response(JSON.stringify({ error: "Invalid action" }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

  } catch (e) {
    console.error("Error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
