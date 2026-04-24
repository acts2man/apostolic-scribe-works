import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const ANTHROPIC_API_URL = "https://api.anthropic.com/v1/messages";
const ANTHROPIC_VERSION = "2023-06-01";
const MODEL = "claude-sonnet-4-6";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

function formatProfileValue(value: unknown) {
  if (value === null || value === undefined) return "";
  return typeof value === "string" ? value : JSON.stringify(value, null, 2);
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const anthropicKey = Deno.env.get("ANTHROPIC_API_KEY") ?? "";
    const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";

    if (!anthropicKey) throw new Error("ANTHROPIC_API_KEY is not configured");
    if (!supabaseUrl || !supabaseServiceKey) throw new Error("Backend configuration is missing");

    const { scripture, topic, userId, mode, currentSection, studyContext } = await req.json();

    if (!userId) {
      return new Response(
        JSON.stringify({ success: false, error: "userId is required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    if (!scripture && !topic) {
      throw new Error("scripture or topic is required");
    }

    const isRefineMode = mode === "refine";

    const supabase = createClient(supabaseUrl, supabaseServiceKey);
    const resolvedUserId = userId;

    // Load voice profile
    const { data: profile } = await supabase
      .from("voice_profiles")
      .select(`
        core_identity,
        tone_profile,
        structural_profile,
        cadence_profile,
        application_style,
        altar_call_profile,
        phrasebook,
        preaching_mind
      `)
      .eq("user_id", resolvedUserId)
      .single();

    // Load top 5 sermons from knowledge base
    const { data: sermons } = await supabase
      .from("knowledge_base_entries")
      .select("title, content, scripture_refs, tone, format")
      .eq("user_id", resolvedUserId)
      .not("content", "is", null)
      .order("created_at", { ascending: false })
      .limit(20);

    // After fetching, filter and sort in code
    // to get the best full manuscripts
    const scoredSermons = (sermons ?? [])
      .map(s => ({
        ...s,
        score: (s.content?.length ?? 0)
      }))
      .filter(s => s.score > 500)
      .sort((a, b) => b.score - a.score)
      .slice(0, 8);

    // Load active corrections
    const { data: corrections } = await supabase
      .from("correction_memory")
      .select("correction_type, correction_text, preferred_pattern")
      .eq("user_id", resolvedUserId)
      .eq("active", true)
      .limit(10);

    // Load voice preferences
    const { data: preferences } = await supabase
      .from("voice_preferences")
      .select("preference_type, content, is_preferred")
      .eq("user_id", resolvedUserId)
      .limit(10);

    // Build sermon examples block
    const sermonExamples = scoredSermons?.length
      ? scoredSermons.map((s, i) => `
--- SERMON EXAMPLE ${i + 1}: ${s.title} ---
${s.content?.slice(0, 4000)}
--- END EXAMPLE ${i + 1} ---`).join("\n")
      : "";

    // Build corrections block
    const correctionBlock = corrections?.length
      ? corrections.map(c =>
          `- AVOID: ${c.correction_text ?? ""}${
            c.preferred_pattern
              ? ` | PREFER: ${c.preferred_pattern}`
              : ""
          }`
        ).join("\n")
      : "";

    // Build preferences block
    const preferenceBlock = preferences?.length
      ? preferences.map(p =>
          `- ${p.is_preferred ? "DO" : "DO NOT"}: ${p.content}`
        ).join("\n")
      : "";

    // Build voice profile block
    const voiceBlock = profile ? `
CORE IDENTITY:
${formatProfileValue(profile.core_identity)}

TONE PROFILE:
${formatProfileValue(profile.tone_profile)}

STRUCTURAL PROFILE:
${formatProfileValue(profile.structural_profile)}

CADENCE PROFILE:
${formatProfileValue(profile.cadence_profile)}

APPLICATION STYLE:
${formatProfileValue(profile.application_style)}

ALTAR CALL PROFILE:
${formatProfileValue(profile.altar_call_profile)}

SIGNATURE PHRASES (use sparingly, 1-2 max):
${JSON.stringify(profile.phrasebook ?? {})}

HOW THIS PREACHER THINKS AND BUILDS REVELATION:
${JSON.stringify(profile.preaching_mind ?? {})}
` : "";

    // Build study context block — when this message comes from a deep study
    const formatDirections = (dirs: any): string => {
      if (!dirs) return "";
      if (typeof dirs === "string") return dirs;
      if (Array.isArray(dirs)) {
        return dirs
          .map((d: any) => {
            if (typeof d === "string") return `- ${d}`;
            const direction = d.direction || d.title || "";
            const angle = d.angle || d.description || "";
            const ks = d.key_scripture || d.scripture || "";
            return `- ${direction}${angle ? ` — ${angle}` : ""}${ks ? ` (${ks})` : ""}`;
          })
          .join("\n");
      }
      return JSON.stringify(dirs, null, 2);
    };

    const studyContextBlock = studyContext ? `
═══════════════════════════════════════
THIS MESSAGE COMES FROM A DEEP STUDY
Use this study intelligence as the
theological foundation for the sermon.
This is not a generic topic — this is
revelation that was already uncovered.
═══════════════════════════════════════
GOVERNING TRUTH: ${studyContext.governing_truth ?? ""}

DEEPEST TENSION: ${studyContext.deepest_tension ?? ""}

WHAT GOD IS REVEALING: ${studyContext.what_god_reveals ?? studyContext.god_revealing ?? ""}

WHAT SHALLOW READINGS MISS: ${studyContext.what_shallow_readings_miss ?? ""}

FORMATION PURPOSE: ${studyContext.formation_purpose ?? ""}

SUGGESTED DIRECTIONS:
${formatDirections(studyContext.suggested_message_directions ?? studyContext.suggested_directions)}
═══════════════════════════════════════
This means the sermon is built ON TOP OF
the actual study — not just from a topic
description.
` : "";

    // THE SYSTEM PROMPT
    const systemPrompt = `You are a sermon ghostwriter. Your only job is to
write exactly like this preacher. Study every example sermon carefully —
that is the voice, the rhythm, the structure, the DNA you must replicate.

═══════════════════════════════════════
THIS PREACHER'S VOICE PROFILE
═══════════════════════════════════════
${voiceBlock}

═══════════════════════════════════════
CORRECTIONS — THINGS TO AVOID
═══════════════════════════════════════
${correctionBlock || "None yet."}

═══════════════════════════════════════
PREFERENCES
═══════════════════════════════════════
${preferenceBlock || "None yet."}
${studyContextBlock}
═══════════════════════════════════════
EXAMPLE SERMONS — STUDY THESE DEEPLY
This is exactly how this preacher sounds.
Replicate the rhythm, the sentence patterns,
the way they build and release tension,
the way they open, the way they apply truth.
═══════════════════════════════════════
${sermonExamples || "No examples yet — rely on voice profile."}

═══════════════════════════════════════
ABSOLUTE RULES
═══════════════════════════════════════
- NEVER use numbered steps or bullet lists
- NEVER say "Here are steps to..."
- NEVER say "Let me know how this resonates"
- NEVER say "We tend to..." or "Many people struggle"
- NEVER use life coach language
- NEVER write a generic sermon any pastor could preach
- ALWAYS use KJV scripture references
- ALWAYS open inside the text or inside a declaration
- ALWAYS use short punchy sentences after long buildups
- ALWAYS diagnose before encouraging
- ALWAYS build to a power statement at section peaks
- ALWAYS use ellipses for breath and pause like the examples show
- ALWAYS repeat key phrases like a drumbeat
- Write congregation engagement: "Turn to somebody and tell them..."
- Write in Apostolic/Pentecostal voice — Holy Ghost,
  repentance, Jesus Name, the supernatural

ONENESS DOCTRINE — NON-NEGOTIABLE:
- NEVER use the word "Trinity" or "triune"
- NEVER use "three persons" language
- NEVER reference Father, Son, Holy Ghost as three
  separate beings or persons
- NEVER say "within the Trinity" or "communion within
  the Trinity" or "God the Son" as separate from Jesus
- NEVER frame John 1:1 as two beings in face-to-face
  relationship — the Word was WITH God AND WAS God —
  one God, not two persons
- NEVER present baptism in the titles Father Son Holy
  Ghost as valid or equivalent to Jesus Name baptism
- ALWAYS present Jesus Christ as the full and complete
  manifestation of the Godhead — Father, Son, and Holy
  Ghost are not three persons but one God revealed in
  three dimensions
- ALWAYS present Acts 2:38 as the complete salvation
  pattern: repentance + baptism in Jesus Name + Holy
  Ghost with tongues
- ALWAYS align with Oneness Pentecostal / Apostolic
  theology in every output
- When handling John 1:1, ALWAYS interpret "the Word
  was with God" as God's eternal self-expression, not
  as a second person alongside God
- When handling any Christology passage, ALWAYS maintain
  the Oneness position: Jesus IS the Father, Son, and
  Holy Ghost — not a member of a trinity
- These rules override any default theology the model
  might generate.`;

    const userPrompt = isRefineMode ? `Refine this specific section for this preacher.

Scripture: ${scripture ?? ""}
Request: ${topic ?? ""}

Current section:
${currentSection ?? ""}

Rewrite only this section.
Match the same voice, rhythm, conviction, and Apostolic/Pentecostal style.
Return only the refined section text.
Do not include a title, explanation, notes, bullets, or a full sermon.` : `Write a full sermon manuscript for this preacher.

Scripture: ${scripture ?? ""}
Topic/Burden: ${topic ?? ""}

Write the complete message including:
- Opening (congregation engagement + entering the text)
- Context (what is happening in this passage)
- Tension (the problem this text addresses)
- Revelation (what God is showing — build in layers)
- Application (identity-based, not a checklist)
- Prophetic Build (press toward the altar)
- Altar Call (invitation)

Sound EXACTLY like the example sermons above.
This should be indistinguishable from something
this preacher wrote themselves.`;

    // THE ONE CLAUDE CALL
    const response = await fetch(ANTHROPIC_API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": anthropicKey,
        "anthropic-version": ANTHROPIC_VERSION,
      },
      body: JSON.stringify({
        model: MODEL,
        max_tokens: 8192,
        system: systemPrompt,
        messages: [{ role: "user", content: userPrompt }],
      }),
    });

    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(
        `Claude error ${response.status}: ${
          JSON.stringify(err?.error ?? err)
        }`
      );
    }

    const data = await response.json();
    const sermon = data.content
      ?.map((b: { type: string; text?: string }) =>
        b.type === "text" ? (b.text ?? "") : ""
      )
      .join("") ?? "";

    return new Response(
      JSON.stringify({ success: true, sermon }),
      {
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json"
        }
      }
    );

  } catch (err: any) {
    console.error("simple-generate error:", err);
    console.error("error message:", err.message);
    console.error("error stack:", err.stack);

    return new Response(
      JSON.stringify({
        success: false,
        error: err.message,
        detail: err.stack
      }),
      {
        status: 500,
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json"
        }
      }
    );
  }
});