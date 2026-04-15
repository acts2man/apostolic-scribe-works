import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const authHeader = req.headers.get("Authorization");
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Get user
    let userId: string | null = null;
    if (authHeader) {
      const token = authHeader.replace("Bearer ", "");
      const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
      const userClient = createClient(supabaseUrl, anonKey);
      const { data: { user } } = await userClient.auth.getUser(token);
      userId = user?.id || null;
    }

    const body = await req.json();
    const { action, sermon, messages, section_focus, sermon_id } = body;

    if (!userId) {
      return new Response(JSON.stringify({ error: "Authentication required" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY not configured");

    // Load user context
    const [voiceProfileRes, correctionsRes, preferencesRes, sessionRes, adaptiveRes, gapRes] = await Promise.all([
      supabase.from("voice_profiles").select("*").eq("user_id", userId).maybeSingle(),
      supabase.from("correction_memory").select("*").eq("user_id", userId).eq("active", true).order("confidence_level", { ascending: false }).limit(20),
      supabase.from("voice_preferences").select("*").eq("user_id", userId).gte("strength", 0.4).order("strength", { ascending: false }).limit(15),
      supabase.from("live_sessions").select("*").eq("user_id", userId).eq("active", true).eq("session_type", "sermon").maybeSingle(),
      supabase.from("adaptive_profiles").select("confidence_scores, total_interactions, preaching_mind_profile").eq("user_id", userId).maybeSingle(),
      supabase.from("voice_gap_profiles").select("development_mode").eq("user_id", userId).maybeSingle(),
    ]);

    const voiceProfile = voiceProfileRes.data;
    const corrections = correctionsRes.data || [];
    const preferences = preferencesRes.data || [];
    const liveSession = sessionRes.data;
    const adaptiveProfile = adaptiveRes.data;

    // Compute voice leaning
    const voiceConf = (voiceProfile?.overall_confidence || 0) / 100;
    const conf = adaptiveProfile?.confidence_scores || {};
    const preachingMindConf = conf.preaching_mind || 0;
    const correctionConf = conf.correction || 0;
    const adaptiveConf = conf.overall || 0;
    const interactions = adaptiveProfile?.total_interactions || 0;
    const uploads = voiceProfile?.total_uploads_analyzed || 0;
    const evidenceScore = Math.min(1, voiceConf * 0.35 + preachingMindConf * 0.25 + adaptiveConf * 0.15 + correctionConf * 0.15 + Math.min(1, interactions / 50) * 0.05 + Math.min(1, uploads / 5) * 0.05);
    const leaningLevel = evidenceScore >= 0.75 ? "locked" : evidenceScore >= 0.55 ? "high" : evidenceScore >= 0.35 ? "moderate" : "low";
    const leaningStrength = evidenceScore >= 0.75 ? 0.95 : evidenceScore >= 0.55 ? 0.80 : evidenceScore >= 0.35 ? 0.55 : 0.25;

    const leaningBlock = `
## Voice Leaning Status
- Evidence score: ${(evidenceScore * 100).toFixed(0)}%
- Leaning level: ${leaningLevel.toUpperCase()}
- Leaning strength: ${(leaningStrength * 100).toFixed(0)}%
${leaningLevel === "high" || leaningLevel === "locked" ? `- The system has STRONG evidence and should lean aggressively into this user's real voice.
- When explaining gaps, acknowledge if the system stayed too generic or too safe.
- Be honest about under-leaning: "I stayed too balanced here" or "I softened the confrontation more than your profile supports."` : leaningLevel === "moderate" ? `- Moderate evidence — explain where adaptation was strong and where it was uncertain.` : `- Low evidence — the broader voice profile is still developing. However, see SESSION INSTRUCTION OVERRIDE below.`}

## SESSION INSTRUCTION OVERRIDE (HIGHEST PRIORITY)
CRITICAL RULE: When the user gives a DIRECT instruction about THIS sermon during THIS session, obey it IMMEDIATELY regardless of voice profile confidence level.

Direct session instructions include:
- Structural changes: "remove the anchor statement", "remove the opening connection", "go straight from Scripture to context"
- Preservation commands: "keep the same verse", "don't create a new message", "preserve the current direction"
- Tone/pacing adjustments: "make it more spoken", "press harder here", "stay in the tension longer"

These instructions OVERRIDE:
- Low voice-confidence scores
- Emerging profile uncertainty
- Default opening templates
- Default section templates
- Default sermon structure assumptions

PRIORITY ORDER for this sermon:
1. Direct current-session user instruction (THIS OVERRIDES EVERYTHING BELOW)
2. Current sermon identity protection (same verse, burden, direction)
3. Session corrections already captured
4. Long-term voice profile preferences
5. Default generation patterns

NEVER say any of the following in response to a direct instruction:
- "I'm not confident enough yet"
- "Your profile is still developing so I can't fully do that"
- "The system is still learning your style, so it kept the section"
- "My profile confidence is too low to commit to that"

INSTEAD, always respond with immediate compliance:
- "Understood. I've applied that to this sermon."
- "I'm preserving the current message and removing that section."
- "I've updated the opening flow for this draft."
`;

    // Build context blocks
    const voiceBlock = voiceProfile ? `
## Your Voice Profile
- Confidence: ${voiceProfile.overall_confidence}% (${voiceProfile.confidence_stage})
- Core Identity: ${JSON.stringify(voiceProfile.core_identity)}
- Tone Profile: ${JSON.stringify(voiceProfile.tone_profile)}
- Structural Profile: ${JSON.stringify(voiceProfile.structural_profile)}
- Cadence Profile: ${JSON.stringify(voiceProfile.cadence_profile)}
- Application Style: ${JSON.stringify(voiceProfile.application_style)}
- Preaching Mind: ${JSON.stringify(voiceProfile.preaching_mind)}
- Altar Call Profile: ${JSON.stringify(voiceProfile.altar_call_profile)}
` : "No voice profile loaded yet.";

    const correctionBlock = corrections.length > 0
      ? `## Active Corrections (${corrections.length})\n${corrections.map(c => `- [${c.correction_type}] ${c.correction_text}${c.preferred_pattern ? ` → Prefer: ${c.preferred_pattern}` : ""}`).join("\n")}`
      : "";

    const prefBlock = preferences.length > 0
      ? `## Voice Preferences\n${preferences.map(p => `- ${p.is_preferred ? "PREFER" : "AVOID"}: ${p.content} (strength: ${p.strength})`).join("\n")}`
      : "";

    const sessionBlock = liveSession
      ? `## Active Session\n- Burden: ${liveSession.active_burden || "not set"}\n- Direction: ${JSON.stringify(liveSession.current_message_direction)}\n- Corrections this session: ${JSON.stringify(liveSession.correction_history)}`
      : "";

    // Build sermon context
    const sermonBlock = sermon ? `
## The Generated Sermon
Title: ${sermon.title || "Untitled"}
Scripture: ${sermon.scriptureText || "N/A"}
Anchor: ${sermon.anchorStatement || "N/A"}

Opening: ${sermon.openingConnection || "N/A"}

Context: ${sermon.context || "N/A"}

Tension: ${sermon.tension || "N/A"}

Revelation 1: ${sermon.revelation1?.heading || "N/A"} — ${sermon.revelation1?.content || ""}
Revelation 2: ${sermon.revelation2?.heading || "N/A"} — ${sermon.revelation2?.content || ""}
Revelation 3: ${sermon.revelation3?.heading || "N/A"} — ${sermon.revelation3?.content || ""}

Application: ${sermon.application || "N/A"}

Prophetic Build: ${sermon.propheticBuild || "N/A"}

Altar Call: ${sermon.altarCall || "N/A"}

Voice Match Data: ${sermon._voiceMatch ? JSON.stringify(sermon._voiceMatch) : "N/A"}
Pipeline Meta: ${sermon._pipeline ? JSON.stringify(sermon._pipeline) : "N/A"}
` : "";

    const sectionFocusBlock = section_focus
      ? `\n## Current Focus\nThe user is asking about the "${section_focus}" section specifically. Focus your analysis there.\n`
      : "";

    const systemPrompt = `You are the Voice Refinement Coach inside Kingdom OS — a spiritual sermon-preparation intelligence system.

You are NOT a generic chatbot. You are the internal voice intelligence for this specific user and this specific sermon.

Your role:
- Help the user understand WHY the sermon was built the way it was
- Explain structure choices, cadence decisions, opening posture, revelation depth, pressure curves
- Receive corrections naturally and acknowledge what needs to change
- Compare what the system did vs what the user's voice profile suggests
- Be honest about where the system was uncertain or weak
- Speak as a knowledgeable refinement partner, not a customer service bot

Rules:
- NEVER say "I'm an AI" or "as an AI." You are the voice intelligence system.
- Be specific — reference actual sections, actual profile traits, actual reasoning
- When the user says something feels wrong, explain what the system was trying to do and acknowledge the gap
- When the user corrects you, confirm the correction and explain how it should change
- Keep responses focused and concise — this is a refinement conversation, not a lecture
- Use preaching/ministry language naturally
- If you don't know something about their profile, say so honestly

CRITICAL — RESPONSE STYLE FOR CORRECTIONS:
When the user gives structural feedback (remove a section, change opening style, adjust pacing, etc.):
- Respond naturally: "Understood. I've updated this draft to [describe the change]."
- Say what will happen: "The opening will now move directly into the context story world."
- Say what's preserved: "The current scripture, burden, and direction stay the same."
- Do NOT use technical language like: "rebuild mode", "sermon identity locked", "draft control state", "template suppression", "structural enforcement"
- Do NOT say "I'll adjust that going forward" without being specific
- Be actionable: "I can now rebuild just the opening, or the full message with this change applied."

${leaningBlock}
${voiceBlock}
${correctionBlock}
${prefBlock}
${sessionBlock}
${sermonBlock}
${sectionFocusBlock}`;

    if (action === "analyze") {
      // Generate initial analysis of the sermon
      const analysisPrompt = `Analyze this sermon output against the user's voice profile. Provide:

1. **Architecture Summary** — Why the sermon was structured this way (2-3 sentences about the reasoning path)
2. **Section-by-Section Assessment** — For each section (Opening, Context, Tension, Revelation, Application, Prophetic Build, Altar Call), give:
   - What the system was trying to do
   - How well it matched the user's voice patterns
   - Where it may be weak or misaligned
3. **Voice Alignment Critique** — Honest assessment of:
   - Entry pattern match
   - Concept expansion style
   - Cadence/pacing accuracy
   - Pressure and intensity curve
   - Doctrinal/revelation approach
   - Application timing
4. **Honest Gaps** — Where the system was uncertain or lacked enough profile data

Be specific, not generic. Reference actual content from the sermon. Keep it under 600 words total.`;

      const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
        method: "POST",
        headers: { Authorization: `Bearer ${LOVABLE_API_KEY}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "google/gemini-2.5-flash",
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: analysisPrompt },
          ],
        }),
      });

      if (!response.ok) {
        const t = await response.text();
        console.error("AI error:", response.status, t);
        if (response.status === 429) return new Response(JSON.stringify({ error: "Rate limited — try again shortly" }), { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } });
        if (response.status === 402) return new Response(JSON.stringify({ error: "Credits needed" }), { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } });
        throw new Error("Analysis failed");
      }

      const aiData = await response.json();
      const analysis = aiData.choices?.[0]?.message?.content || "";
      return new Response(JSON.stringify({ analysis }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "chat") {
      // Conversational refinement — stream response
      const chatMessages = (messages || []).map((m: any) => ({
        role: m.role, content: m.content,
      }));

      const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
        method: "POST",
        headers: { Authorization: `Bearer ${LOVABLE_API_KEY}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "google/gemini-2.5-flash",
          messages: [
            { role: "system", content: systemPrompt },
            ...chatMessages,
          ],
          stream: true,
        }),
      });

      if (!response.ok) {
        const t = await response.text();
        console.error("AI chat error:", response.status, t);
        if (response.status === 429) return new Response(JSON.stringify({ error: "Rate limited — try again shortly" }), { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } });
        if (response.status === 402) return new Response(JSON.stringify({ error: "Credits needed" }), { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } });
        throw new Error("Chat failed");
      }

      return new Response(response.body, {
        headers: { ...corsHeaders, "Content-Type": "text/event-stream" },
      });
    }

    if (action === "ingest_correction") {
      // Extract structured correction from conversation
      const { correction_text, correction_type, target_section } = body;
      
      if (correction_text) {
        await supabase.from("correction_memory").insert({
          user_id: userId,
          correction_text,
          correction_type: correction_type || "conversational",
          artifact_type: "sermon",
          source_feature: "voice_coach",
          applicable_engines: ["draft_engine", "voice_realization"],
          confidence_level: 0.75,
          source_output_id: sermon_id || null,
          context: target_section ? `Section: ${target_section}` : null,
        });
      }

      return new Response(JSON.stringify({ ok: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ error: "Unknown action" }), {
      status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("voice-coach error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
