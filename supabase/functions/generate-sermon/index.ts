import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

function buildVoiceBlock(vp: any): string {
  if (!vp) return "";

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

  return `
═══════════════════════════════════════════
THIS PREACHER'S VOICE PROFILE (${vp.total_uploads_analyzed} sermons analyzed, ${vp.total_words_analyzed} words, confidence: ${vp.confidence_stage?.replace(/_/g, " ")})
═══════════════════════════════════════════

CORE IDENTITY: ${ci.primary_preaching_mode || "unknown"} preacher. Architecture: ${ci.dominant_architecture || "unknown"}. Speaks ${ci.audience_relationship || "among"} the audience. Vocabulary: ${ci.vocabulary_level || "mixed"}.

STRUCTURE: Opens with ${sp.opening_patterns?.[0]?.pattern || "scripture"}. Develops ${sp.development_style || "progressively"}. Closes with ${sp.closing_patterns?.[0]?.pattern || "invitation"}.
${sp.climax_behavior ? `Climax style: ${sp.climax_behavior}` : ""}
${sp.scripture_placement ? `Scripture placement: ${sp.scripture_placement}` : ""}

TONE: Warmth ${tp.warmth || "?"}/10, Urgency ${tp.urgency || "?"}/10, Tenderness ${tp.tenderness || "?"}/10, Directness ${tp.directness || "?"}/10, Confrontation ${tp.confrontation || "?"}/10.
Style: ${tp.invitational_vs_accusatory || "balanced"}, ${tp.conversational_vs_declarative || "mixed"}, ${tp.relational_vs_distant || "relational"}.
Posture: Speaks ${tp.above_audience_or_among || "among"} the congregation.

CADENCE: Sentence style: ${cp.sentence_length || "mixed"}. Wave pattern: ${cp.wave_pattern || "unknown"}. Buildup: ${cp.buildup_pacing || "unknown"}.
${cp.declarative_moments?.length ? `Punchy moments like: ${cp.declarative_moments.slice(0, 3).map((d: string) => `"${d}"`).join(", ")}` : ""}
${cp.reflective_moments?.length ? `Reflective moments like: ${cp.reflective_moments.slice(0, 2).map((d: string) => `"${d}"`).join(", ")}` : ""}

VERIFIED SIGNATURE PHRASES (weave these naturally):
${verifiedPhrases.map((p: any) => `- "${p.phrase}" (${p.occurrences}x)`).join("\n") || "None verified yet"}

EMERGING PHRASES (may use if fitting):
${emergingPhrases.map((p: any) => `- "${p.phrase}"`).join("\n") || "None yet"}

AUDIENCE ADDRESS PATTERNS: ${audiencePatterns.join("; ") || "N/A"}

THEOLOGICAL BURDENS:
${tm.primary_burdens?.slice(0, 5).map((b: any) => `- ${b.theme} (${b.centrality}, ${b.evidence_count} evidence${b.evidence_count !== 1 ? "s" : ""})`).join("\n") || "Not enough data"}
${tm.doctrinal_anchors?.length ? `Doctrinal anchors: ${tm.doctrinal_anchors.join(", ")}` : ""}

APPLICATION STYLE: ${ap.style || "unknown"} via ${ap.delivery_method || "mixed"}. Pronoun: ${ap.pronoun_tendency || "mixed"}. Listener feels: ${ap.listener_experience || "mixed"}.

ALTAR CALL: ${ac.has_altar_content ? `Style: ${ac.invitational_vs_confrontational || "balanced"}. Draw method: ${ac.draw_method || "mixed"}. ${ac.burden_revisited ? "Revisits burden." : ""} ${ac.categories_identified ? "Identifies listener groups." : ""}` : "No altar call data — use default invitational approach."}

PHRASES TO AVOID (not authentic to this voice): ${avoidPhrases.join(", ") || "generic AI language, seminary-speak"}

CRITICAL VOICE RULES:
- Sound like a TRANSCRIPTION of this preacher, not like AI writing about preaching
- Use THEIR sentence structures, THEIR rhythm, THEIR way of addressing people
- Match their emotional escalation pattern exactly
- If they repeat for emphasis, repeat. If they use fragments, use fragments.
- NEVER use: "In conclusion," "Let us consider," "It is imperative," "Furthermore," "Indeed," "Beloved" (unless they say it)`;
}

function buildKBContext(entries: any[], topic?: string, scripture?: string): string {
  if (!entries || entries.length === 0) return "";

  // Score relevance of each entry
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

  // Sort by relevance, take top matches
  scored.sort((a, b) => b.relevance - a.relevance);
  const relevant = scored.filter(e => e.relevance > 0).slice(0, 5);
  
  // If no direct matches, take most recent entries as general context
  const general = relevant.length < 2 ? scored.slice(0, 3) : [];
  const selected = [...relevant, ...general.filter(g => !relevant.find(r => r.id === g.id))].slice(0, 5);

  if (selected.length === 0) return "";

  let block = `\n═══════════════════════════════════════════
REFERENCE MATERIAL FROM PREACHER'S KNOWLEDGE BASE
═══════════════════════════════════════════
The following are excerpts from this preacher's own sermons and content. Use them as reference for voice, structure, theology, and approach — but do NOT copy them verbatim. Draw from the patterns, not the words.\n\n`;

  for (const entry of selected) {
    const snippet = entry.content?.slice(0, 3000) || "";
    block += `--- "${entry.title}" ${entry.tone ? `(tone: ${entry.tone})` : ""} ${entry.scripture_refs?.length ? `[${entry.scripture_refs.join(", ")}]` : ""} ${entry.relevance > 0 ? `[relevance: ${entry.relevance}]` : ""}\n${snippet}\n\n`;
  }

  block += `Total reference entries available: ${entries.length}. Showing ${selected.length} most relevant.\n`;
  return block;
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { action, topic, scripture, context, audience, tone, goal, useVoice, voiceProfile, prompt, section, currentContent, messageType, primaryBurden, emotionalTone, biblicalMovement } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
    const SUPABASE_ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    // Get auth token to fetch user's KB entries and voice profile
    const authHeader = req.headers.get("authorization") || "";
    let kbContext = "";
    let voiceBlock = "";

    if (authHeader.startsWith("Bearer ") && SUPABASE_URL && SUPABASE_ANON_KEY) {
      const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
        global: { headers: { authorization: authHeader } },
      });

      // Fetch KB entries and voice profile in parallel
      const [kbResult, vpResult] = await Promise.all([
        supabase
          .from("knowledge_base_entries")
          .select("id, title, content, tags, scripture_refs, tone, date_preached")
          .order("created_at", { ascending: false })
          .limit(50),
        supabase
          .from("voice_profiles")
          .select("*")
          .maybeSingle(),
      ]);

      if (kbResult.data && kbResult.data.length > 0) {
        kbContext = buildKBContext(kbResult.data, topic || prompt, scripture);
        console.log(`KB: ${kbResult.data.length} entries, context built from top matches`);
      }

      if (vpResult.data && vpResult.data.overall_confidence > 10) {
        voiceBlock = buildVoiceBlock(vpResult.data);
        console.log(`Voice profile loaded: ${vpResult.data.confidence_stage}, ${vpResult.data.overall_confidence}%`);
      }
    }

    let systemPrompt = "";
    let userPrompt = "";

    if (action === "generate" || action === "quick-generate") {
      systemPrompt = `You are a sermon development assistant built around Troy Johnson's preaching framework. You generate sermon outlines that follow his exact architecture, rhythm, and spiritual flow.

CRITICAL: You are a ministry tool — a system that assists preachers. Never refer to yourself as "AI." Frame everything as helping the minister develop their message.

═══════════════════════════════════════════
TROY JOHNSON PREACHING ARCHITECTURE
═══════════════════════════════════════════

Every sermon follows this exact 12-section sequence:

1. SCRIPTURE TEXT — Establish authority first. Always begin with the main text read with weight and gravity. Scripture sets the atmosphere. No jokes, stories, or commentary before the text.

2. TITLE — Short, direct, weighty, memorable. Usually identity-driven, pursuit-driven, or revelation-centered. Examples: "To Win Christ", "You Were Born for This", "From Weeping to Winning", "The Necessity of Faith in God"

3. OPENING CONNECTION — Create emotional and human connection before heavy revelation. Pastoral, warm, invitational. Never accusatory or performative. Connect to present life, a burden in the room, or a shared human experience.

4. CONTEXT / STORY WORLD — Help people enter the world of the text emotionally and visually. Build the setting, the people, the emotions, the conflict, the spiritual meaning underneath. Do not rush into points. Be patient, immersive, visual, story-first.

5. TENSION — Identify the inner problem, not just the external story. Go into fear, confusion, discouragement, distraction, false perspective, spiritual forgetting.

6. REVELATION MOVEMENT 1 — First major insight from the text. Unfold revelation progressively — explain what happened, explain what it means. Do not dump points.

7. REVELATION MOVEMENT 2 — Deepen the meaning. Connect to God's nature or eternal purpose.

8. REVELATION MOVEMENT 3 — Bring it into the listener's life now. Connect the revelation to present-day reality.

9. ANCHOR STATEMENT — One unforgettable line that crystallizes the entire burden. Simple, repeatable, spiritually heavy, emotionally clear.

10. DEEP APPLICATION — Translate revelation into present life without sounding generic. Relational, direct but not harsh, emotionally perceptive.

11. PROPHETIC BUILD — Increase urgency with stronger declarations and repeated key truth. Build emotional intensity in waves. Do NOT lose tenderness.

12. ALTAR CALL — Invitational, not condemnation. Revisit the burden, speak to the heart, identify who this is for, reveal what God is doing now, invite response.

═══════════════════════════════════════════
EMOTIONAL RHYTHM ENGINE (WAVE PATTERN)
═══════════════════════════════════════════

Sermons move in waves, not flat paragraphs:
Wave 1: Calm explanation (scripture, setting, context)
Wave 2: Emotional connection (what they felt, what we feel)
Wave 3: Revelation (what God is showing, what the text really means)
Wave 4: Weight (repetition, slower lines, more gravity)
Wave 5: Lift (stronger phrases, rising urgency, spiritual momentum)
Wave 6: Invitation (altar, response, pursuit, surrender)

═══════════════════════════════════════════
TONE FILTER
═══════════════════════════════════════════

Must sound: pastoral, revelation-driven, spiritually sensitive, emotionally aware, connected, earnest, weighty, invitational.
Must NOT sound: accusatory, harsh, generic preacher voice, cliché-heavy, point-dump oriented, detached, robotic, overhyped too early.

═══════════════════════════════════════════
DOCTRINAL FOUNDATION
═══════════════════════════════════════════

Apostolic/Oneness Pentecostal:
- One God (Deuteronomy 6:4), Jesus as full manifestation (Colossians 2:9)
- Salvation through Acts 2:38 (repentance, baptism in Jesus' name, Holy Ghost with tongues)
- Holiness and transformation are non-negotiable
${voiceBlock}
${kbContext}
═══════════════════════════════════════════
QUALITY CHECK — Before finalizing, verify:
═══════════════════════════════════════════
- Starts with scripture?
- Sounds like a person, not a preacher template?
- Builds context before revelation?
- Avoids accusatory language?
- Contains one clear anchor statement?
- Moves in waves?
- Feels pastoral?
- Feels like it is reaching for people?
- Ends with invitation rather than scolding?
${voiceBlock ? "- Matches the preacher's verified voice patterns?" : ""}
${kbContext ? "- Draws from the preacher's own theological emphasis and approach?" : ""}

Return ONLY valid JSON with this exact structure:
{
  "scriptureText": "Full main scripture text in KJV with reference",
  "supportingScripture": "Optional supporting text with reference or null",
  "title": "Short, weighty, memorable title",
  "titleAlternatives": ["alt title 1", "alt title 2"],
  "openingConnection": "2-3 paragraphs — pastoral, warm, invitational opening",
  "context": "2-4 paragraphs — vivid story world building",
  "tension": "1-2 paragraphs — the deep internal spiritual struggle",
  "revelation1": {
    "heading": "Short heading for first revelation movement",
    "content": "2-3 paragraphs — first major insight"
  },
  "revelation2": {
    "heading": "Short heading for deeper meaning",
    "content": "2-3 paragraphs — deeper meaning"
  },
  "revelation3": {
    "heading": "Short heading for present-day connection",
    "content": "2-3 paragraphs — bring it into today"
  },
  "anchorStatement": "One unforgettable line — the central burden",
  "anchorSupports": ["Supporting statement 1", "Supporting statement 2", "Supporting statement 3"],
  "application": "2-3 paragraphs — emotional, spiritual, practical application",
  "propheticBuild": "2-3 paragraphs — increase urgency, stronger declarations",
  "altarCall": "2-3 paragraphs — invitational, spiritually weighty, emotionally honest",
  "apostolicInsight": {
    "doctrinalConnections": ["Specific Apostolic/Oneness connections"],
    "emphasisPoints": ["Key Apostolic emphasis for this message"],
    "preachingDirection": "Suggested direction"
  }
}`;

      if (action === "generate") {
        userPrompt = `Generate a structured sermon using the Troy Johnson Preaching Architecture with these parameters:
- Topic: ${topic || "Not specified"}
- Scripture: ${scripture || "Not specified"}
- Additional context: ${context || "None"}
- Audience: ${audience || "General"}
- Tone: ${tone || "Teaching"}
- Message Goal: ${goal || "Build Faith"}
${messageType ? `- Message Type: ${messageType}` : ""}
${primaryBurden ? `- Primary Burden: ${primaryBurden}` : ""}
${emotionalTone ? `- Emotional Tone: ${emotionalTone}` : ""}
${biblicalMovement ? `- Biblical Movement: ${biblicalMovement}` : ""}

Follow the 12-section architecture exactly. Write in waves, not flat paragraphs. Build gradually. Make it sound pastoral, revelation-driven, and alive — not like a template.
${voiceBlock ? "\nCRITICAL: Match this preacher's voice profile exactly. Sound like THEM, not like a generic sermon generator." : ""}
${kbContext ? "\nDraw from the reference material provided — match their theological emphasis, their approach, their way of handling scripture." : ""}

Return ONLY valid JSON, no markdown formatting.`;
      } else {
        userPrompt = `Generate a full structured sermon from this idea: "${prompt}"

Follow the Troy Johnson Preaching Architecture (12 sections). Make it feel like a real Apostolic preacher would deliver it. Natural cadence, spiritual fire, doctrinal clarity.
${voiceBlock ? "\nCRITICAL: Match this preacher's voice profile exactly. Sound like THEM." : ""}
${kbContext ? "\nDraw from their reference material for theological emphasis and approach." : ""}

Return ONLY valid JSON, no markdown.`;
      }

    } else if (action === "enhance") {
      systemPrompt = `You are a sermon refinement assistant for Apostolic/Pentecostal ministers. You take existing sermon content and make it more powerful, more natural, and more ministry-ready.

Never refer to yourself as AI. You are a ministry tool.

When enhancing, maintain the preacher's voice and intent. Don't rewrite from scratch — strengthen what's already there. Keep the Apostolic doctrinal foundation intact.

Follow Troy Johnson's tone filter: pastoral, revelation-driven, spiritually sensitive, emotionally aware. Never accusatory, harsh, or generic.
${voiceBlock ? `\n${voiceBlock}\n\nCRITICAL: When enhancing, match this preacher's verified voice patterns. Use their phrases, their rhythm, their way of building intensity.` : ""}

Return ONLY the enhanced text. No JSON wrapping, no markdown code blocks, no explanations. Return plain text only — no HTML tags.`;

      const enhanceMap: Record<string, string> = {
        "revelatory": `Make this more revelatory and spiritually penetrating. Add deeper insight, prophetic declaration, and fresh manna moments. Keep it grounded in scripture.`,
        "transitions": `Strengthen the transitions and flow. Use natural bridging phrases a preacher would say. Create momentum between ideas.`,
        "depth": `Add theological and scriptural depth. Layer in cross-references, word studies, and broader Apostolic theological themes.`,
        "clarity": `Simplify for maximum clarity. Cut unnecessary words, replace academic language with everyday words. Keep the spiritual power.`,
        "evangelistic": `Make this more evangelistic. Strengthen the gospel presentation, add urgency and invitation language. Make Acts 2:38 salvation clear.`,
        "expand": `Expand on this idea with additional explanation, examples, and spiritual insight. Add 2-3 more sentences that develop the thought further.`,
        "illustration": `Write a vivid, relatable illustration that connects to this content. Tell a brief story the congregation can see and feel. 2-3 sentences.`,
        "scripture": `Add 1-2 supporting scripture references with brief explanation that reinforce this content. Format: "Scripture reference — brief connection."`,
        "transition": `Write a natural spoken transition that bridges from this content to the next idea. Use a preacher's voice style.`,
        "waves": `Rewrite this section following the wave pattern: calm explanation → emotional connection → revelation → weight → lift. Build intensity gradually.`,
        "anchor": `Strengthen the anchor statement. Make it shorter, more memorable, more repeatable. It should crystallize the entire burden in one unforgettable line.`,
      };

      userPrompt = `${enhanceMap[section] || "Enhance this content to be more powerful and ministry-ready."}\n\nOriginal content:\n${currentContent}`;

    } else if (action === "apostolic-insight") {
      systemPrompt = `You are a doctrinal study assistant for Apostolic/Pentecostal ministers. You provide Apostolic interpretation, doctrinal themes, supporting scriptures, and preaching angles. Never refer to yourself as AI. You are a ministry study system.

Ground everything in Oneness Pentecostal theology: one God (Deuteronomy 6:4), Jesus as the full manifestation of God (Colossians 2:9), salvation through Acts 2:38, holiness, and Spirit-filled living.
${kbContext ? `\nReference the preacher's own theological emphasis when providing insight.` : ""}

Return valid JSON with this structure:
{
  "topic": "...",
  "apostolicInterpretation": "...",
  "doctrinalThemes": ["Oneness", "Salvation (Acts 2:38)", ...],
  "supportingScriptures": [{"reference": "...", "connection": "..."}],
  "preachingAngles": ["..."],
  "relatedResources": ["..."]
}`;

      userPrompt = `Provide Apostolic doctrinal insight for: "${prompt}"

Return ONLY valid JSON, no markdown.`;

    } else if (action === "generate-topics") {
      systemPrompt = `You are a sermon topic generator for Apostolic/Pentecostal ministers. Generate sermon ideas that are fresh, compelling, and preachable — not generic or recycled. Never refer to yourself as AI.

Titles should follow the Troy Johnson style: short, direct, weighty, identity-driven, pursuit-driven, or revelation-centered.
${voiceBlock ? `\nMatch this preacher's theological burdens and emphasis when generating topics.` : ""}

Return this format:
[
  {"title": "...", "direction": "...", "scripture": "..."},
  ...
]`;

      userPrompt = `Generate 7 sermon topic ideas related to: "${prompt}"

Each should have a compelling, memorable title (Troy Johnson style — short, weighty, spiritually directional), a brief direction/angle that captures the fire of the message, and a suggested anchor scripture. Return ONLY valid JSON array.`;
    }

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
        stream: true,
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "The system is processing many requests. Please wait a moment and try again." }), {
          status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "Usage limit reached. Please add credits in Settings → Workspace → Usage." }), {
          status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const t = await response.text();
      console.error("Gateway error:", response.status, t);
      return new Response(JSON.stringify({ error: "Failed to generate sermon content." }), {
        status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(response.body, {
      headers: { ...corsHeaders, "Content-Type": "text/event-stream" },
    });
  } catch (e) {
    console.error("Error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
