import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const OPENAI_API_URL = "https://api.openai.com/v1/chat/completions";
const MODEL = "gpt-4o";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

function getSupabase(authHeader: string) {
  return createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    { global: { headers: { Authorization: authHeader } } },
  );
}

async function getUserId(authHeader: string): Promise<string> {
  const sb = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_ANON_KEY")!,
    { global: { headers: { Authorization: authHeader } } },
  );
  const { data: { user }, error } = await sb.auth.getUser();
  if (error || !user) throw new Error("Unauthorized");
  return user.id;
}

/* ── Load all voice context for the system prompt ── */
async function loadVoiceContext(userId: string) {
  const sb = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );

  const [vpRes, prefRes, corrRes, gapRes, evalRes] = await Promise.all([
    sb.from("voice_profiles").select("*").eq("user_id", userId).maybeSingle(),
    sb.from("voice_preferences").select("*").eq("user_id", userId).order("strength", { ascending: false }).limit(30),
    sb.from("correction_memory").select("*").eq("user_id", userId).eq("active", true).order("confidence_level", { ascending: false }).limit(20),
    sb.from("voice_gap_profiles").select("*").eq("user_id", userId).maybeSingle(),
    sb.from("voice_evaluations").select("*").eq("user_id", userId).order("created_at", { ascending: false }).limit(3),
  ]);

  return {
    voiceProfile: vpRes.data,
    preferences: prefRes.data || [],
    corrections: corrRes.data || [],
    gapProfile: gapRes.data,
    recentEvaluations: evalRes.data || [],
  };
}

function buildSystemPrompt(ctx: Awaited<ReturnType<typeof loadVoiceContext>>): string {
  const vp = ctx.voiceProfile;
  const sections: string[] = [];

  sections.push(`You are the Voice Studio Assistant inside Kingdom OS. You help this user understand, test, refine, and strengthen their unique preaching voice. You are warm, direct, and collaborative — like a trusted preaching coach who deeply understands this person's patterns.

RULES:
- Never say "AI." You are "the system" or "I."
- Always reference the user's actual voice data when explaining patterns.
- When generating samples, use the voice profile to match their real style.
- When the user corrects you, acknowledge it clearly and explain what you learned.
- Be honest about what you know vs what you're still learning.
- Never force a style — preserve their identity while suggesting development.
- Keep responses conversational but substantive.
- When generating voice samples (openings, paragraphs, closings), write them AS the user would, not about how they would.`);

  if (vp) {
    const ci = vp.core_identity || {};
    const tp = vp.tone_profile || {};
    const sp = vp.structural_profile || {};
    const cp = vp.cadence_profile || {};
    const pm = vp.preaching_mind || {};
    const as_ = vp.application_style || {};
    const acp = vp.altar_call_profile || {};
    const pb = vp.phrasebook || {};

    sections.push(`## CURRENT VOICE PROFILE (Confidence: ${vp.confidence_stage?.replace(/_/g, " ")}, ${vp.overall_confidence}%)
Core Identity: ${JSON.stringify(ci)}
Tone Profile: ${JSON.stringify(tp)}
Structural Profile: ${JSON.stringify(sp)}
Cadence Profile: ${JSON.stringify(cp)}
Preaching Mind: ${JSON.stringify(pm)}
Application Style: ${JSON.stringify(as_)}
Altar Call Profile: ${JSON.stringify(acp)}
Phrasebook (reference only, low weight): ${JSON.stringify(pb)}
Total uploads analyzed: ${vp.total_uploads_analyzed}
Total words analyzed: ${vp.total_words_analyzed}`);
  } else {
    sections.push(`## VOICE PROFILE STATUS
No voice profile exists yet. The user hasn't run an analysis. You can still have a conversation about their preaching style and help them articulate their patterns. Encourage them to upload content and run an analysis.`);
  }

  if (ctx.gapProfile) {
    const g = ctx.gapProfile;
    sections.push(`## VOICE GAP PROFILE (Development Mode: ${g.development_mode})
Confrontation Gap: ${g.confrontation_gap}
Concept Dwelling Gap: ${g.concept_dwelling_gap}
Contrast Gap: ${g.contrast_gap}
Cadence Gap: ${g.cadence_gap}
Pressure Build Gap: ${g.pressure_build_gap}
Revelation Gap: ${g.revelation_gap}
Structure Gap: ${g.structure_gap}
Application Gap: ${g.application_gap}
Doctrinal Articulation Gap: ${g.doctrinal_articulation_gap}
Priority Order: ${JSON.stringify(g.development_priority_order)}`);
  }

  if (ctx.preferences.length > 0) {
    const preferred = ctx.preferences.filter((p: any) => p.is_preferred);
    const avoided = ctx.preferences.filter((p: any) => !p.is_preferred);
    if (preferred.length > 0) {
      sections.push(`## PREFERRED PATTERNS\n${preferred.map((p: any) => `- [${p.preference_type}] ${p.content} (strength: ${p.strength})`).join("\n")}`);
    }
    if (avoided.length > 0) {
      sections.push(`## AVOIDED PATTERNS\n${avoided.map((p: any) => `- [${p.preference_type}] ${p.content} (strength: ${p.strength})`).join("\n")}`);
    }
  }

  if (ctx.corrections.length > 0) {
    sections.push(`## CORRECTION MEMORY (Active Corrections)
${ctx.corrections.map((c: any) => `- [${c.correction_type}] ${c.correction_text}${c.preferred_pattern ? ` → Preferred: ${c.preferred_pattern}` : ""} (confidence: ${c.confidence_level})`).join("\n")}`);
  }

  sections.push(`## WRITEBACK INSTRUCTIONS
When the user provides clear feedback about their voice (approvals, corrections, identity statements), you must include a "profile_updates" object in your response. This signals the system to write refinements back.

Format your response as JSON with this structure:
{
  "message": "Your conversational response here...",
  "profile_updates": {
    "corrections": [
      { "type": "correction_type", "text": "what was wrong", "preferred": "what they want instead", "confidence": 0.7, "engines": ["draft_engine", "voice_realization"] }
    ],
    "preferences": [
      { "type": "preference_type", "content": "the pattern", "is_preferred": true, "strength": 0.6 }
    ],
    "approvals": [
      { "text": "what they approved", "dimension": "opening/cadence/tone/structure/etc" }
    ],
    "profile_notes": "Brief summary of what was learned"
  }
}

WRITEBACK RULES:
- Only include profile_updates when the user gives CLEAR voice identity signals.
- Set higher confidence (0.7-0.9) for direct identity statements ("I always...", "I never...")
- Set moderate confidence (0.5-0.7) for preferences ("I like...", "That feels right")
- Set lower confidence (0.3-0.5) for tentative or situational feedback
- Do NOT update for every casual message — only real voice signals.
- Always include a conversational "message" even when writing updates.`);

  return sections.join("\n\n");
}

/* ── Process profile writebacks ── */
async function processWritebacks(userId: string, updates: any) {
  if (!updates) return { written: false };

  const sb = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );

  const results: string[] = [];

  // Write corrections
  if (updates.corrections?.length) {
    for (const c of updates.corrections) {
      await sb.from("correction_memory").insert({
        user_id: userId,
        correction_type: c.type || "general",
        correction_text: c.text,
        preferred_pattern: c.preferred || null,
        confidence_level: c.confidence || 0.6,
        applicable_engines: c.engines || [],
        artifact_type: "voice_studio",
        source_feature: "voice_studio",
      });
      results.push(`Correction stored: ${c.type}`);
    }
  }

  // Write preferences
  if (updates.preferences?.length) {
    for (const p of updates.preferences) {
      // Check for existing similar preference
      const { data: existing } = await sb.from("voice_preferences")
        .select("id, strength")
        .eq("user_id", userId)
        .eq("preference_type", p.type)
        .eq("content", p.content)
        .maybeSingle();

      if (existing) {
        const newStrength = Math.min(0.95, (existing.strength || 0.5) + 0.1);
        await sb.from("voice_preferences").update({ strength: newStrength }).eq("id", existing.id);
        results.push(`Preference reinforced: ${p.type} (${newStrength})`);
      } else {
        await sb.from("voice_preferences").insert({
          user_id: userId,
          preference_type: p.type,
          content: p.content,
          is_preferred: p.is_preferred !== false,
          strength: p.strength || 0.5,
        });
        results.push(`Preference stored: ${p.type}`);
      }
    }
  }

  // Write approvals as positive corrections
  if (updates.approvals?.length) {
    for (const a of updates.approvals) {
      await sb.from("correction_memory").insert({
        user_id: userId,
        correction_type: a.dimension || "general",
        correction_text: a.text,
        is_approval: true,
        confidence_level: 0.7,
        artifact_type: "voice_studio",
        source_feature: "voice_studio",
        applicable_engines: [],
      });
      results.push(`Approval stored: ${a.dimension}`);
    }
  }

  return { written: true, details: results, notes: updates.profile_notes || null };
}

/* ── Extract JSON from AI response ── */
function extractJSON(text: string): any {
  let clean = text.trim();
  if (clean.startsWith("```")) {
    clean = clean.replace(/^```(?:json)?\s*/, "").replace(/\s*```$/, "");
  }
  const start = clean.indexOf("{");
  const end = clean.lastIndexOf("}");
  if (start >= 0 && end > start) {
    try {
      return JSON.parse(clean.slice(start, end + 1));
    } catch { /* fall through */ }
  }
  // Not JSON — treat as plain message
  return { message: text };
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization") || "";
    const userId = await getUserId(authHeader);
    const { action, messages, conversationHistory } = await req.json();

    const OPENAI_API_KEY = Deno.env.get("OPENAI_API_KEY");
    if (!OPENAI_API_KEY) throw new Error("OPENAI_API_KEY not configured");

    if (action === "chat") {
      // Load voice context
      const ctx = await loadVoiceContext(userId);
      const systemPrompt = buildSystemPrompt(ctx);

      // Build message history
      const aiMessages: any[] = [
        { role: "system", content: systemPrompt },
      ];

      // Add conversation history
      if (conversationHistory?.length) {
        for (const msg of conversationHistory) {
          aiMessages.push({ role: msg.role, content: msg.content });
        }
      }

      // Add latest user message
      if (messages?.length) {
        for (const msg of messages) {
          aiMessages.push({ role: msg.role, content: msg.content });
        }
      }

      // Stream from OpenAI
      const aiResponse = await fetch(OPENAI_API_URL, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${OPENAI_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: MODEL,
          messages: aiMessages,
          temperature: 0.7,
          max_tokens: 2000,
        }),
      });

      if (!aiResponse.ok) {
        const errText = await aiResponse.text();
        console.error("OpenAI error:", aiResponse.status, errText);
        throw new Error(`OpenAI API error: ${aiResponse.status}`);
      }

      const aiData = await aiResponse.json();
      const rawContent = aiData.choices?.[0]?.message?.content || "";

      // Try to parse structured response
      const parsed = extractJSON(rawContent);
      const messageText = parsed.message || rawContent;
      const profileUpdates = parsed.profile_updates || null;

      // Process writebacks if any
      let writebackResult = null;
      if (profileUpdates) {
        writebackResult = await processWritebacks(userId, profileUpdates);
      }

      return new Response(JSON.stringify({
        ok: true,
        message: messageText,
        profile_updated: writebackResult?.written || false,
        update_details: writebackResult?.details || [],
        update_notes: writebackResult?.notes || null,
      }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "get_summary") {
      const ctx = await loadVoiceContext(userId);
      const vp = ctx.voiceProfile;
      
      return new Response(JSON.stringify({
        ok: true,
        has_profile: !!vp,
        confidence_stage: vp?.confidence_stage || "none",
        overall_confidence: vp?.overall_confidence || 0,
        total_uploads: vp?.total_uploads_analyzed || 0,
        total_corrections: ctx.corrections.length,
        total_preferences: ctx.preferences.length,
        has_gap_profile: !!ctx.gapProfile,
        development_mode: ctx.gapProfile?.development_mode || "preserve",
      }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ ok: false, error: "Unknown action" }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

  } catch (e) {
    console.error("voice-studio error:", e);
    const msg = e instanceof Error ? e.message : "Unknown error";
    return new Response(JSON.stringify({ ok: false, error: msg }), {
      status: e instanceof Error && e.message === "Unauthorized" ? 401 : 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
