import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";
import { withCredits } from "../_shared/credits.ts";

// ═══════ MODEL ROUTING — OPENAI API (DIRECT) ═══════
const ANTHROPIC_API_URL = "https://api.anthropic.com/v1/messages";
const ANTHROPIC_VERSION = "2023-06-01";
const MODEL_GUIDANCE = "claude-haiku-5-5";
const MODEL_DEEP = MODEL_GUIDANCE;

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

// Plan check and rate limit, at 0 credits (migration 20261215100000_background_metering.sql).
const metered = (h: (req: Request) => Response | Promise<Response>) => withCredits(corsHeaders, "sermon_learning", h);


// ═══════ ONENESS DOCTRINE — NON-NEGOTIABLE ═══════
const ONENESS_DOCTRINE = `

ONENESS DOCTRINE — NON-NEGOTIABLE:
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

function getSupabase(authHeader: string) {
  return createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_ANON_KEY")!,
    { global: { headers: { authorization: authHeader } } }
  );
}

async function callAI(apiKey: string, system: string, user: string, model = MODEL_GUIDANCE, maxTokens = 8192): Promise<string> {
  const response = await fetch(ANTHROPIC_API_URL, {
    method: "POST",
    headers: {
      "x-api-key": apiKey,
      "anthropic-version": ANTHROPIC_VERSION,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      max_tokens: Math.min(maxTokens, 8192),
      system: `${system}${ONENESS_DOCTRINE}`,
      messages: [{ role: "user", content: user }],
    }),
  });
  if (!response.ok) {
    const t = await response.text();
    console.error("Claude error:", response.status, t);
    if (response.status === 429 || response.status === 529) throw new Error("Rate limited — please try again");
    if (response.status === 402) throw new Error("Usage limit reached — please add credits");
    throw new Error(`Claude call failed: ${response.status}`);
  }
  const result = await response.json();
  let text = (result.content?.map((b: { type: string; text?: string }) => b.type === "text" ? (b.text ?? "") : "").join("") || "").trim();
  if (text.startsWith("```")) text = text.replace(/^```(?:json)?\s*/, "").replace(/\s*```$/, "");
  return text;
}



// Maps feedback types to voice profile layers
const FEEDBACK_LAYER_MAP: Record<string, string[]> = {
  "too_polished": ["tone_profile", "cadence_profile"],
  "too_generic": ["phrasebook", "core_identity"],
  "too_accusatory": ["tone_profile", "altar_call_profile"],
  "too_formal": ["tone_profile", "cadence_profile"],
  "too_intense_early": ["cadence_profile", "structural_profile"],
  "unfolded_too_fast": ["cadence_profile", "structural_profile"],
  "not_enough_tension": ["structural_profile"],
  "not_spoken_enough": ["cadence_profile", "tone_profile"],
  "too_point_heavy": ["structural_profile"],
  "too_explanatory": ["structural_profile", "tone_profile"],
  "altar_felt_off": ["altar_call_profile"],
  "opening_felt_off": ["structural_profile"],
  "transition_felt_off": ["cadence_profile"],
  "good_structure_wrong_tone": ["tone_profile"],
  "good_tone_wrong_pacing": ["cadence_profile"],
  "sounds_like_me": ["phrasebook", "core_identity"],
  "doesnt_sound_like_me": ["phrasebook", "tone_profile"],
  "phrase_sounds_like_me": ["phrasebook"],
  "phrase_not_like_me": ["phrasebook"],
};

serve(metered(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const body = await req.json();
    const { action } = body;
    const authHeader = req.headers.get("authorization") || "";
    const supabase = getSupabase(authHeader);
    const ANTHROPIC_API_KEY = Deno.env.get("ANTHROPIC_API_KEY");

    // ═══════ SUBMIT FEEDBACK ═══════
    if (action === "submit") {
      const { sermon_id, feedback_type, target_section, selected_text, notes,
              tone_score, cadence_score, phrase_score, structure_score, altar_score, overall_score } = body;

      if (!feedback_type) throw new Error("feedback_type is required");

      const { data: userData } = await supabase.auth.getUser();
      if (!userData?.user) throw new Error("Not authenticated");
      const userId = userData.user.id;

      // Store feedback
      const { data: fb, error: fbErr } = await supabase.from("voice_feedback").insert({
        user_id: userId,
        sermon_id: sermon_id || null,
        feedback_type,
        target_section: target_section || null,
        selected_text: selected_text || null,
        notes: notes || null,
        tone_score: tone_score ?? null,
        cadence_score: cadence_score ?? null,
        phrase_score: phrase_score ?? null,
        structure_score: structure_score ?? null,
        altar_score: altar_score ?? null,
        overall_score: overall_score ?? null,
      }).select().single();

      if (fbErr) throw fbErr;

      // Auto-create preferences for phrase-level feedback
      if (feedback_type === "phrase_sounds_like_me" && selected_text) {
        await supabase.from("voice_preferences").insert({
          user_id: userId,
          preference_type: "phrase",
          content: selected_text,
          is_preferred: true,
          strength: 0.6,
          source_feedback_ids: [fb.id],
          context: target_section || null,
        });
      } else if (feedback_type === "phrase_not_like_me" && selected_text) {
        await supabase.from("voice_preferences").insert({
          user_id: userId,
          preference_type: "phrase",
          content: selected_text,
          is_preferred: false,
          strength: 0.6,
          source_feedback_ids: [fb.id],
          context: target_section || null,
        });
      }

      return new Response(JSON.stringify({ success: true, feedback_id: fb.id, layers_affected: FEEDBACK_LAYER_MAP[feedback_type] || [] }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });

    // ═══════ PROCESS FEEDBACK (batch learning) ═══════
    } else if (action === "process") {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData?.user) throw new Error("Not authenticated");
      const userId = userData.user.id;

      // Get all unprocessed feedback
      const { data: feedbackItems } = await supabase.from("voice_feedback")
        .select("*")
        .eq("user_id", userId)
        .eq("processed", false)
        .order("created_at", { ascending: true })
        .limit(50);

      if (!feedbackItems || feedbackItems.length === 0) {
        return new Response(JSON.stringify({ processed: 0, changes: [] }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      // Get current voice profile
      const { data: vp } = await supabase.from("voice_profiles")
        .select("*")
        .eq("user_id", userId)
        .maybeSingle();

      // Get current preferences
      const { data: prefs } = await supabase.from("voice_preferences")
        .select("*")
        .eq("user_id", userId);

      // Aggregate feedback patterns
      const typeCounts: Record<string, number> = {};
      const phraseApprovals: string[] = [];
      const phraseRejections: string[] = [];
      const sectionFeedback: Record<string, string[]> = {};
      const scoreAverages = { tone: [] as number[], cadence: [] as number[], phrase: [] as number[], structure: [] as number[], altar: [] as number[] };

      for (const fb of feedbackItems) {
        typeCounts[fb.feedback_type] = (typeCounts[fb.feedback_type] || 0) + 1;
        if (fb.feedback_type === "phrase_sounds_like_me" && fb.selected_text) phraseApprovals.push(fb.selected_text);
        if (fb.feedback_type === "phrase_not_like_me" && fb.selected_text) phraseRejections.push(fb.selected_text);
        if (fb.target_section) {
          if (!sectionFeedback[fb.target_section]) sectionFeedback[fb.target_section] = [];
          sectionFeedback[fb.target_section].push(fb.feedback_type);
        }
        if (fb.tone_score != null) scoreAverages.tone.push(fb.tone_score);
        if (fb.cadence_score != null) scoreAverages.cadence.push(fb.cadence_score);
        if (fb.phrase_score != null) scoreAverages.phrase.push(fb.phrase_score);
        if (fb.structure_score != null) scoreAverages.structure.push(fb.structure_score);
        if (fb.altar_score != null) scoreAverages.altar.push(fb.altar_score);
      }

      // Use AI to interpret patterns and suggest profile adjustments
      if (!ANTHROPIC_API_KEY) throw new Error("ANTHROPIC_API_KEY not configured");

      const analysisPrompt = `Analyze this user feedback on generated sermons and suggest specific voice profile adjustments.

FEEDBACK SUMMARY:
- Total items: ${feedbackItems.length}
- Type counts: ${JSON.stringify(typeCounts)}
- Approved phrases: ${phraseApprovals.map(p => `"${p}"`).join(", ") || "none"}
- Rejected phrases: ${phraseRejections.map(p => `"${p}"`).join(", ") || "none"}
- Section feedback: ${JSON.stringify(sectionFeedback)}
- Average scores: tone=${avg(scoreAverages.tone)}, cadence=${avg(scoreAverages.cadence)}, phrase=${avg(scoreAverages.phrase)}, structure=${avg(scoreAverages.structure)}, altar=${avg(scoreAverages.altar)}

CURRENT VOICE PROFILE (summary):
${vp ? `Confidence: ${vp.confidence_stage} (${vp.overall_confidence}%)
Tone: warmth=${vp.tone_profile?.warmth}, confrontation=${vp.tone_profile?.confrontation}
Style: ${vp.tone_profile?.invitational_vs_accusatory}` : "No profile yet"}

EXISTING PREFERENCES: ${prefs?.length || 0} items

Return JSON:
{
  "changes": [
    {"layer": "tone_profile|cadence_profile|phrasebook|structural_profile|altar_call_profile", "field": "field_name", "adjustment": "description of change", "reason": "which feedback caused this", "confidence": "tentative|moderate|strong"}
  ],
  "new_preferences": [
    {"type": "phrase|tone|pacing|opening|altar|transition|structure", "content": "the pattern", "preferred": true|false, "strength": 0.0-1.0}
  ],
  "summary": "human-readable summary of what the system learned"
}`;

      const analysisRaw = await callAI(ANTHROPIC_API_KEY, "You are a voice profile adjustment engine. Analyze feedback patterns and suggest precise, conservative adjustments. Do not overreact to single feedback items — look for patterns. Return ONLY valid JSON.", analysisPrompt);

      let analysis;
      try { analysis = JSON.parse(analysisRaw); }
      catch { analysis = { changes: [], new_preferences: [], summary: "Could not process feedback" }; }

      // Apply new preferences
      for (const pref of (analysis.new_preferences || [])) {
        // Check for existing similar preference
        const existing = prefs?.find(p => p.preference_type === pref.type && p.content === pref.content);
        if (existing) {
          // Strengthen existing preference (drift safeguard: cap at 0.95)
          const newStrength = Math.min(0.95, existing.strength + 0.1);
          await supabase.from("voice_preferences")
            .update({ strength: newStrength })
            .eq("id", existing.id);
        } else {
          await supabase.from("voice_preferences").insert({
            user_id: userId,
            preference_type: pref.type,
            content: pref.content,
            is_preferred: pref.preferred,
            strength: Math.min(0.7, pref.strength || 0.5), // Start conservative
            source_feedback_ids: feedbackItems.map((f: any) => f.id),
          });
        }
      }

      // Apply profile adjustments to voice_profiles if it exists
      if (vp && analysis.changes?.length > 0) {
        const updates: Record<string, any> = {};
        for (const change of analysis.changes) {
          if (change.layer && vp[change.layer]) {
            if (!updates[change.layer]) updates[change.layer] = { ...vp[change.layer] };
            // Store the adjustment as a feedback_adjustment entry
            if (!updates[change.layer]._feedback_adjustments) {
              updates[change.layer]._feedback_adjustments = vp[change.layer]._feedback_adjustments || [];
            }
            updates[change.layer]._feedback_adjustments.push({
              field: change.field,
              adjustment: change.adjustment,
              reason: change.reason,
              confidence: change.confidence,
              date: new Date().toISOString(),
            });
          }
        }
        if (Object.keys(updates).length > 0) {
          await supabase.from("voice_profiles").update(updates).eq("id", vp.id);
        }
      }

      // Mark feedback as processed
      const feedbackIds = feedbackItems.map((f: any) => f.id);
      for (const id of feedbackIds) {
        await supabase.from("voice_feedback").update({ processed: true }).eq("id", id);
      }

      return new Response(JSON.stringify({
        processed: feedbackItems.length,
        changes: analysis.changes || [],
        new_preferences: analysis.new_preferences || [],
        summary: analysis.summary || "Feedback processed",
      }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });

    // ═══════ GET LEARNING SUMMARY ═══════
    } else if (action === "get_learning") {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData?.user) throw new Error("Not authenticated");
      const userId = userData.user.id;

      const [feedbackResult, prefsResult, unprocessedResult] = await Promise.all([
        supabase.from("voice_feedback").select("feedback_type, created_at, target_section, overall_score").eq("user_id", userId).order("created_at", { ascending: false }).limit(50),
        supabase.from("voice_preferences").select("*").eq("user_id", userId).order("strength", { ascending: false }),
        supabase.from("voice_feedback").select("id", { count: "exact" }).eq("user_id", userId).eq("processed", false),
      ]);

      const feedback = feedbackResult.data || [];
      const preferences = prefsResult.data || [];
      const unprocessedCount = unprocessedResult.count || 0;

      const preferred = preferences.filter(p => p.is_preferred);
      const avoided = preferences.filter(p => !p.is_preferred);

      // Aggregate feedback patterns
      const typeCounts: Record<string, number> = {};
      for (const fb of feedback) {
        typeCounts[fb.feedback_type] = (typeCounts[fb.feedback_type] || 0) + 1;
      }

      return new Response(JSON.stringify({
        total_feedback: feedback.length,
        unprocessed: unprocessedCount,
        feedback_patterns: typeCounts,
        preferred_patterns: preferred.map(p => ({ type: p.preference_type, content: p.content, strength: p.strength, context: p.context })),
        avoided_patterns: avoided.map(p => ({ type: p.preference_type, content: p.content, strength: p.strength, context: p.context })),
        recent_feedback: feedback.slice(0, 10),
      }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });

    // ═══════ GET REVISION SUGGESTIONS ═══════
    } else if (action === "suggest_revisions") {
      const { sermon_content, feedback_types } = body;
      if (!ANTHROPIC_API_KEY) throw new Error("ANTHROPIC_API_KEY not configured");

      const suggestions: string[] = [];
      for (const ft of (feedback_types || [])) {
        const map: Record<string, string> = {
          "too_polished": "soften_language",
          "too_accusatory": "soften_opening",
          "too_intense_early": "delay_intensity",
          "unfolded_too_fast": "slow_revelation",
          "not_spoken_enough": "make_conversational",
          "too_generic": "remove_generic_phrases",
          "too_explanatory": "reduce_explanation",
          "altar_felt_off": "revise_altar",
          "opening_felt_off": "revise_opening",
          "transition_felt_off": "improve_transitions",
        };
        if (map[ft]) suggestions.push(map[ft]);
      }

      const defaultSuggestions = [
        { id: "soften_language", label: "Reduce polish", description: "Make it sound more raw and spoken" },
        { id: "soften_opening", label: "Soften the opening", description: "Start calmer, more relational" },
        { id: "delay_intensity", label: "Delay the revelation", description: "Build more context and tension first" },
        { id: "slow_revelation", label: "Slow the movement", description: "Let insights unfold more gradually" },
        { id: "make_conversational", label: "More conversational", description: "Sound like talking, not writing" },
        { id: "remove_generic_phrases", label: "Remove generic phrases", description: "Cut seminary-speak and AI language" },
        { id: "reduce_explanation", label: "Less explanation", description: "More discovery, less teaching-at" },
        { id: "revise_altar", label: "Revise altar call", description: "Make more invitational, less harsh" },
        { id: "revise_opening", label: "Revise opening", description: "Warm connection before content" },
        { id: "improve_transitions", label: "Fix transitions", description: "Natural spoken bridges between ideas" },
        { id: "simplify_anchor", label: "Simplify anchor", description: "Shorter, more memorable core statement" },
      ];

      // Prioritize suggestions based on feedback
      const prioritized = suggestions.length > 0
        ? defaultSuggestions.filter(s => suggestions.includes(s.id))
        : [];
      const remaining = defaultSuggestions.filter(s => !suggestions.includes(s.id));

      return new Response(JSON.stringify({
        prioritized: prioritized,
        all: [...prioritized, ...remaining],
      }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });

    } else {
      return new Response(JSON.stringify({ error: "Invalid action" }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

  } catch (e) {
    console.error("Error:", e);
    const msg = e instanceof Error ? e.message : "Unknown error";
    const status = msg === "Not authenticated" ? 401 : 500;
    return new Response(JSON.stringify({ error: msg }), {
      status, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
}));

function avg(arr: number[]): string {
  if (arr.length === 0) return "N/A";
  return (arr.reduce((a, b) => a + b, 0) / arr.length).toFixed(0);
}
