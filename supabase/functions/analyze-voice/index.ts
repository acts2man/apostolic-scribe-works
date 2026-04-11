import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

// ═══════ MODEL ROUTING — LOVABLE AI GATEWAY ═══════
const LOVABLE_AI_URL = "https://ai.gateway.lovable.dev/v1/chat/completions";
const MODEL_SERMON = "google/gemini-2.5-pro";
const MODEL_LIGHT = "google/gemini-2.5-flash-lite";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const CONFIDENCE_STAGES = [
  "insufficient_evidence",
  "early_pattern",
  "emerging",
  "moderate",
  "strong",
  "deeply_verified",
] as const;

function computeConfidenceStage(score: number): string {
  if (score < 15) return "insufficient_evidence";
  if (score < 30) return "early_pattern";
  if (score < 50) return "emerging";
  if (score < 70) return "moderate";
  if (score < 85) return "strong";
  return "deeply_verified";
}

function computeOverallConfidence(
  uploadCount: number,
  totalWords: number,
  categoryResults: Record<string, any>
): { score: number; stage: string; categoryConfidence: Record<string, string> } {
  // Confidence penalties
  const uploadPenalty = uploadCount < 3 ? 0.4 : uploadCount < 5 ? 0.6 : uploadCount < 8 ? 0.8 : uploadCount < 12 ? 0.9 : 1.0;
  const wordPenalty = totalWords < 5000 ? 0.3 : totalWords < 15000 ? 0.5 : totalWords < 30000 ? 0.7 : totalWords < 60000 ? 0.85 : 1.0;
  const volumeMultiplier = Math.min(uploadPenalty, wordPenalty);

  const categoryConfidence: Record<string, string> = {};
  let totalCategoryScore = 0;
  let categoryCount = 0;

  for (const [key, val] of Object.entries(categoryResults)) {
    const rawScore = val?.confidence_score ?? 0;
    const adjusted = Math.round(rawScore * volumeMultiplier);
    categoryConfidence[key] = computeConfidenceStage(adjusted);
    totalCategoryScore += adjusted;
    categoryCount++;
  }

  const overallScore = categoryCount > 0 ? Math.round(totalCategoryScore / categoryCount) : 0;
  // Cap overall at moderate if fewer than 5 uploads
  const cappedScore = uploadCount < 5 ? Math.min(overallScore, 49) : uploadCount < 8 ? Math.min(overallScore, 69) : overallScore;

  return {
    score: cappedScore,
    stage: computeConfidenceStage(cappedScore),
    categoryConfidence,
  };
}

function generateUploadGuidance(
  uploadCount: number,
  totalWords: number,
  entries: any[],
  categoryConfidence: Record<string, string>
): string[] {
  const guidance: string[] = [];
  
  if (uploadCount < 5) guidance.push("Upload more sermon manuscripts or transcripts (aim for at least 8-10 total)");
  if (uploadCount < 10) guidance.push("Upload sermons from different seasons of ministry for better pattern detection");
  if (totalWords < 20000) guidance.push("Upload longer, full-length sermon manuscripts — outlines alone don't capture enough voice data");

  const tones = entries.map(e => e.tone).filter(Boolean);
  const uniqueTones = new Set(tones);
  if (uniqueTones.size < 3) guidance.push("Upload messages with different tones (pastoral, evangelistic, teaching, prophetic) for better tone profiling");

  // Check for altar call content
  const hasAltarContent = entries.some(e => 
    e.content?.toLowerCase().includes("altar") || 
    e.content?.toLowerCase().includes("come forward") ||
    e.content?.toLowerCase().includes("respond")
  );
  if (!hasAltarContent) guidance.push("Upload sermons that include your altar call/invitation sections");

  // Check for live vs manuscript
  const hasLive = entries.some(e => e.content?.includes("…") || e.content?.includes("somebody") || e.content?.includes("amen"));
  const hasManuscript = entries.some(e => !e.content?.includes("…") && !e.content?.includes("somebody"));
  if (!hasLive) guidance.push("Upload live preaching transcripts (not just manuscripts) so the system can study your spoken cadence");
  if (!hasManuscript) guidance.push("Upload written sermon manuscripts for comparison with your live delivery");

  if (categoryConfidence.altar_call === "insufficient_evidence") guidance.push("Upload content that includes your altar call patterns and closing invitations");
  if (categoryConfidence.context_coverage === "insufficient_evidence") guidance.push("Upload messages from different settings — youth services, revivals, conferences, teaching sessions");

  return guidance;
}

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
    if (response.status === 402) throw new Error("AI credits exhausted — please check your OpenAI billing");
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

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const OPENAI_API_KEY = Deno.env.get("OPENAI_API_KEY");
    const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
    const SUPABASE_ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY");
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!OPENAI_API_KEY) throw new Error("OPENAI_API_KEY not configured");
    if (!SUPABASE_SERVICE_ROLE_KEY) throw new Error("SUPABASE_SERVICE_ROLE_KEY not configured");

    const authHeader = req.headers.get("authorization") || "";
    if (!authHeader.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const token = authHeader.replace("Bearer ", "");
    const adminSupabase = createClient(SUPABASE_URL!, SUPABASE_SERVICE_ROLE_KEY, {
      auth: { persistSession: false },
    });
    const { data: userData, error: userError } = await adminSupabase.auth.getUser(token);
    if (userError || !userData.user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const userId = userData.user.id;

    const supabase = createClient(SUPABASE_URL!, SUPABASE_ANON_KEY!, {
      global: { headers: { authorization: authHeader } },
    });

    const body = await req.json();
    const { action, topic } = body;

    // Handle analyze_tone early — doesn't need KB entries
    if (action === "analyze_tone") {
      const textToAnalyze = body.content || "";
      if (!textToAnalyze || textToAnalyze.length < 50) {
        return new Response(JSON.stringify({ error: "Not enough content to analyze tone. Add more text first." }), {
          status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const toneResult = await callAI(
        OPENAI_API_KEY,
        `You are a preaching tone classifier. Analyze the sermon/message content and determine which ONE tone best describes it. Choose EXACTLY one from: teaching, revival, pastoral, prophetic, evangelistic. Return ONLY a JSON object: {"tone": "<one of the five>", "reason": "<one sentence why>"}`,
        `Classify the tone of this sermon content:\n\n${textToAnalyze.slice(0, 4000)}`,
        MODEL_LIGHT
      );

      let parsed;
      try { parsed = JSON.parse(toneResult); } catch { parsed = { tone: "teaching", reason: "Could not determine tone" }; }

      return new Response(JSON.stringify(parsed), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Fetch all KB entries
    const { data: entries, error: dbError } = await supabase
      .from("knowledge_base_entries")
      .select("id, title, content, tags, scripture_refs, tone, date_preached, created_at")
      .order("created_at", { ascending: false });

    if (dbError) throw dbError;

    if (!entries || entries.length === 0) {
      return new Response(JSON.stringify({
        error: "No entries found. Upload content to your Knowledge Base first.",
      }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    // Build full content digest — maximize content intake for deeper analysis
    let wordCount = 0;
    const digest: string[] = [];
    for (const entry of entries) {
      const snippet = entry.content?.slice(0, 12000) || "";
      const words = snippet.split(/\s+/).length;
      if (wordCount + words > 40000) break;
      wordCount += words;
      digest.push(`--- SERMON: "${entry.title}" ${entry.tone ? `(marked tone: ${entry.tone})` : ""} ${entry.tags?.length ? `[tags: ${entry.tags.join(", ")}]` : ""} ${entry.scripture_refs?.length ? `[scriptures: ${entry.scripture_refs.join(", ")}]` : ""} ${entry.date_preached ? `[preached: ${entry.date_preached}]` : ""}\n${snippet}`);
    }
    const contentDigest = digest.join("\n\n");
    const totalWords = entries.reduce((sum: number, e: any) => sum + (e.content?.split(/\s+/).length || 0), 0);

    if (action === "analyze") {
      console.log(`Starting deep voice analysis: ${entries.length} uploads, ~${totalWords} total words`);

      // ============ PASS 1: Structural + Cadence + Emotional Arc ============
      const pass1System = `You are a forensic preaching analyst. Analyze these sermon transcripts/manuscripts for STRUCTURAL patterns, CADENCE patterns, and EMOTIONAL movement.

Be skeptical and evidence-based. Only claim patterns you see repeated. Mark anything seen only once as "observed_once" not as a pattern.

Return ONLY valid JSON:
{
  "structural": {
    "confidence_score": <0-100 based on how much evidence you have>,
    "opening_patterns": [{"pattern": "<description>", "evidence_count": <number>, "status": "verified|emerging|observed_once"}],
    "development_style": "<narrative|points|progressive_revelation|mixed — with evidence>",
    "transition_patterns": [{"pattern": "<how they move between sections>", "evidence_count": <number>}],
    "climax_behavior": "<how they build to the peak moment>",
    "closing_patterns": [{"pattern": "<how they close>", "evidence_count": <number>}],
    "dominant_architecture": "<text->tension->revelation->response or other pattern>",
    "scripture_placement": "<first|woven|anchoring — how scripture enters the flow>"
  },
  "cadence": {
    "confidence_score": <0-100>,
    "sentence_length": "<short|long|mixed — with specific examples>",
    "repetition_habits": [{"phrase_pattern": "<e.g. 'I need you to understand...' repeated>", "frequency": "<often|sometimes|once>"}],
    "buildup_pacing": "<how they accelerate toward intensity>",
    "pause_indicators": "<where they likely pause — ellipsis use, short fragments>",
    "wave_pattern": "<do they move in waves of calm-to-intense, or linear build?>",
    "declarative_moments": ["<examples of punchy declarative lines>"],
    "reflective_moments": ["<examples of slower, reflective passages>"]
  },
  "emotional_arc": {
    "confidence_score": <0-100>,
    "typical_movement": "<connection -> burden -> empathy -> urgency -> turn -> invitation -> peak -> resolution>",
    "connection_style": "<how they establish rapport at the start>",
    "burden_introduction": "<how/when the weight of the message appears>",
    "intensity_peak": "<where and how the message reaches maximum intensity>",
    "resolution_style": "<how they bring it home — hope, surrender, action, encounter>"
  }
}

CRITICAL: If you only have 1-3 sermons, keep confidence_score LOW (under 40). Patterns need repetition to be trusted.`;

      const pass1User = `Analyze these ${entries.length} sermons for structural DNA, cadence DNA, and emotional movement:\n\n${contentDigest}`;

      // ============ PASS 2: Voice/Tone + Language + Phrases ============
      const pass2System = `You are a forensic preaching voice analyst. Analyze these sermons for TONE profile, LANGUAGE signature, and PHRASE patterns.

You must quote EXACT phrases from the content. Do not paraphrase. Do not invent phrases.

Return ONLY valid JSON:
{
  "tone": {
    "confidence_score": <0-100>,
    "warmth": <1-10>,
    "urgency": <1-10>,
    "tenderness": <1-10>,
    "directness": <1-10>,
    "confrontation": <1-10>,
    "invitational_vs_accusatory": "<invitational|accusatory|balanced — with evidence>",
    "relational_vs_distant": "<relational|distant|balanced>",
    "conversational_vs_declarative": "<conversational|declarative|mixed>",
    "above_audience_or_among": "<above|among|shifts — does the preacher speak DOWN to people or WITH them?>"
  },
  "phrasebook": {
    "confidence_score": <0-100>,
    "verified_signatures": [{"phrase": "<exact quote>", "occurrences": <number>, "contexts": ["<which sermons>"]}],
    "emerging_phrases": [{"phrase": "<exact quote>", "occurrences": 1, "note": "<why it might be signature>"}],
    "audience_address_patterns": ["<exact ways they address the congregation>"],
    "transition_phrases": ["<exact phrases used to move between points>"],
    "emphasis_language": ["<exact phrases used for emphasis>"],
    "identity_language": ["<how they speak about who people ARE in God>"],
    "pursuit_language": ["<how they speak about seeking/pursuing God>"],
    "surrender_language": ["<how they speak about yielding/submitting>"],
    "likely_not_authentic": ["<any phrases that sound generic/AI-generated/not native to this voice>"]
  },
  "vocabulary": {
    "level": "<formal_theological|conversational|street_level|mixed>",
    "examples_formal": ["<if any>"],
    "examples_conversational": ["<if any>"],
    "recurring_verbs": ["<verbs they use often>"],
    "recurring_theological_words": ["<theological terms they favor>"]
  }
}

CRITICAL: Only mark phrases as "verified_signatures" if they appear in MULTIPLE sermons. Phrases seen once are "emerging" at best.`;

      const pass2User = `Extract the voice DNA, phrase patterns, and language signature from these ${entries.length} sermons:\n\n${contentDigest}`;

      // ============ PASS 3: Theology + Application + Altar Call ============
      const pass3System = `You are a forensic theological analyst for Apostolic preaching. Analyze these sermons for THEOLOGICAL emphasis, APPLICATION style, and ALTAR CALL patterns.

Return ONLY valid JSON:
{
  "theology": {
    "confidence_score": <0-100>,
    "primary_burdens": [{"theme": "<theological emphasis>", "evidence_count": <number>, "centrality": "primary|secondary|emerging"}],
    "recurring_tensions": ["<contrasts or tensions the preacher returns to>"],
    "revelation_patterns": ["<how they unveil truth — progressively, dramatically, through story>"],
    "doctrinal_anchors": ["<specific doctrines emphasized — Oneness, Holy Ghost, baptism, etc.>"]
  },
  "application": {
    "confidence_score": <0-100>,
    "style": "<gentle|piercing|reflective|corrective|invitational|mixed>",
    "delivery_method": "<through_story|contrast|direct_appeal|revelation|mixed>",
    "pronoun_tendency": "<we|you|I|mixed — do they include themselves or speak AT the audience?>",
    "listener_experience": "<seen|challenged|comforted|confronted|mixed>",
    "practical_vs_spiritual": "<practical|spiritual|emotional|doctrinal|mixed>"
  },
  "altar_call": {
    "confidence_score": <0-100>,
    "has_altar_content": <true|false>,
    "opening_style": "<how they begin the invitation — if visible>",
    "burden_revisited": "<do they circle back to the core burden?>",
    "categories_identified": <true|false>,
    "draw_method": "<hope|hunger|remembrance|surrender|urgency|brokenness|mixed>",
    "invitational_vs_confrontational": "<invitational|confrontational|balanced>",
    "notes": "<any other observations about their altar approach>"
  },
  "context_coverage": {
    "confidence_score": <0-100>,
    "detected_contexts": ["<sunday_morning|sunday_night|revival|youth|conference|teaching|manuscript|live_transcript|outline>"],
    "missing_contexts": ["<contexts NOT represented in the uploads>"],
    "diversity_score": <0-100>
  }
}

CRITICAL: If there is NO altar call content visible, set altar_call.confidence_score to 0 and altar_call.has_altar_content to false. Do not invent altar call patterns.`;

      const pass3User = `Analyze the theological center, application style, altar call patterns, and context diversity of these ${entries.length} sermons:\n\n${contentDigest}`;

      // Run all 3 passes in parallel
      console.log("Running 3-pass deep analysis...");
      const [pass1Raw, pass2Raw, pass3Raw] = await Promise.all([
        callAI(OPENAI_API_KEY, pass1System, pass1User),
        callAI(OPENAI_API_KEY, pass2System, pass2User),
        callAI(OPENAI_API_KEY, pass3System, pass3User),
      ]);

      let pass1, pass2, pass3;
      try { pass1 = JSON.parse(pass1Raw); } catch { console.error("Pass 1 parse failed:", pass1Raw.slice(0, 200)); throw new Error("Analysis pass 1 failed to parse"); }
      try { pass2 = JSON.parse(pass2Raw); } catch { console.error("Pass 2 parse failed:", pass2Raw.slice(0, 200)); throw new Error("Analysis pass 2 failed to parse"); }
      try { pass3 = JSON.parse(pass3Raw); } catch { console.error("Pass 3 parse failed:", pass3Raw.slice(0, 200)); throw new Error("Analysis pass 3 failed to parse"); }

      // Compute confidence
      const categoryResults = {
        structural: pass1.structural,
        cadence: pass1.cadence,
        tone: pass2.tone,
        phrase: pass2.phrasebook,
        theological: pass3.theology,
        application: pass3.application,
        altar_call: pass3.altar_call,
        context_coverage: pass3.context_coverage,
      };

      const { score, stage, categoryConfidence } = computeOverallConfidence(
        entries.length, totalWords, categoryResults
      );

      const uploadGuidance = generateUploadGuidance(entries.length, totalWords, entries, categoryConfidence);

      // Build core identity summary
      const coreIdentity = {
        primary_preaching_mode: pass2.tone?.conversational_vs_declarative || "unknown",
        dominant_architecture: pass1.structural?.dominant_architecture || "unknown",
        strongest_burdens: pass3.theology?.primary_burdens?.filter((b: any) => b.centrality === "primary").map((b: any) => b.theme) || [],
        strongest_voice_markers: pass2.phrasebook?.verified_signatures?.slice(0, 5).map((p: any) => p.phrase) || [],
        audience_relationship: pass2.tone?.above_audience_or_among || "unknown",
        vocabulary_level: pass2.vocabulary?.level || "unknown",
      };

      // Build analysis log entry
      const logEntry = {
        timestamp: new Date().toISOString(),
        uploads_analyzed: entries.length,
        words_analyzed: totalWords,
        entries_analyzed: entries.map((e: any) => ({ id: e.id, title: e.title })),
        result_stage: stage,
        result_score: score,
      };

      // Upsert to voice_profiles
      const profileData = {
        core_identity: coreIdentity,
        structural_profile: pass1.structural || {},
        tone_profile: pass2.tone || {},
        cadence_profile: pass1.cadence || {},
        phrasebook: pass2.phrasebook || {},
        theme_map: pass3.theology || {},
        emotional_arc: pass1.emotional_arc || {},
        application_style: pass3.application || {},
        altar_call_profile: pass3.altar_call || {},
        delivery_variation: { vocabulary: pass2.vocabulary || {} },
        context_coverage: pass3.context_coverage || {},
        category_confidence: categoryConfidence,
        overall_confidence: score,
        confidence_stage: stage,
        total_uploads_analyzed: entries.length,
        total_words_analyzed: totalWords,
        upload_guidance: uploadGuidance,
      };

      // Check if profile exists
      const { data: existing } = await supabase
        .from("voice_profiles")
        .select("id, analysis_log")
        .maybeSingle();

      if (existing) {
        const existingLog = Array.isArray(existing.analysis_log) ? existing.analysis_log : [];
        await supabase
          .from("voice_profiles")
          .update({
            ...profileData,
            analysis_log: [...existingLog, logEntry],
          })
          .eq("id", existing.id);
      } else {
        await supabase
          .from("voice_profiles")
          .insert({
            user_id: userId,
            ...profileData,
            analysis_log: [logEntry],
          });
      }

      console.log(`Analysis complete. Stage: ${stage}, Score: ${score}, Categories:`, categoryConfidence);

      return new Response(JSON.stringify({
        ...profileData,
        analysis_log: existing ? [...(existing.analysis_log || []), logEntry] : [logEntry],
      }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });

    } else if (action === "preview") {
      if (!topic) throw new Error("Topic is required for preview");

      // Load the stored voice profile
      const { data: storedProfile } = await supabase
        .from("voice_profiles")
        .select("*")
        .maybeSingle();

      // Build provenance metadata — what exactly are we using?
      const provenance: any = {
        sermons_referenced: entries.slice(0, 10).map((e: any) => ({
          title: e.title,
          tone: e.tone || "unclassified",
          word_count: e.content?.split(/\s+/).length || 0,
        })),
        total_sermons_in_digest: digest.length,
        total_words_in_digest: wordCount,
        profile_confidence: storedProfile?.overall_confidence || 0,
        confidence_stage: storedProfile?.confidence_stage || "no_profile",
        voice_traits_used: {},
        phrases_injected: [],
        tone_settings: {},
        structural_cues: {},
        what_was_missing: [],
      };

      let profileContext = "";
      if (storedProfile && storedProfile.overall_confidence > 15) {
        const pb = storedProfile.phrasebook as any;
        const tp = storedProfile.tone_profile as any;
        const cp = storedProfile.cadence_profile as any;
        const sp = storedProfile.structural_profile as any;
        const ci = storedProfile.core_identity as any;

        // Track exactly what we're feeding to the model
        const verifiedPhrases = pb?.verified_signatures?.slice(0, 8) || [];
        const emergingPhrases = pb?.emerging_phrases?.slice(0, 5) || [];
        const audiencePatterns = pb?.audience_address_patterns || [];
        const avoidPhrases = pb?.likely_not_authentic || [];

        provenance.phrases_injected = [
          ...verifiedPhrases.map((p: any) => ({ phrase: p.phrase, status: "verified", occurrences: p.occurrences })),
          ...emergingPhrases.map((p: any) => ({ phrase: p.phrase, status: "emerging", occurrences: p.occurrences || 1 })),
        ];
        provenance.tone_settings = {
          warmth: tp?.warmth,
          urgency: tp?.urgency,
          tenderness: tp?.tenderness,
          directness: tp?.directness,
          style: tp?.invitational_vs_accusatory,
          delivery: tp?.conversational_vs_declarative,
          position: tp?.above_audience_or_among,
        };
        provenance.structural_cues = {
          opening: sp?.opening_patterns?.[0]?.pattern || "unknown",
          development: sp?.development_style || "unknown",
          closing: sp?.closing_patterns?.[0]?.pattern || "unknown",
          architecture: ci?.dominant_architecture || "unknown",
        };
        provenance.voice_traits_used = {
          preaching_mode: ci?.primary_preaching_mode || "unknown",
          vocabulary_level: ci?.vocabulary_level || "unknown",
          audience_relationship: ci?.audience_relationship || "unknown",
          sentence_style: cp?.sentence_length || "unknown",
          wave_pattern: cp?.wave_pattern || "unknown",
          buildup_pacing: cp?.buildup_pacing || "unknown",
        };
        provenance.audience_address_patterns = audiencePatterns;
        provenance.phrases_to_avoid = avoidPhrases;

        // What's missing?
        if (!verifiedPhrases.length) provenance.what_was_missing.push("No verified signature phrases yet — need more uploads with repeated patterns");
        if (!tp?.warmth) provenance.what_was_missing.push("Tone profile incomplete — upload more diverse content");
        if (!sp?.opening_patterns?.length) provenance.what_was_missing.push("No opening patterns detected — upload full sermon manuscripts");
        if ((storedProfile.overall_confidence || 0) < 50) provenance.what_was_missing.push("Overall confidence below 50% — model is still learning your voice, upload more content");

        profileContext = `

DEEP VOICE PROFILE (forensically extracted from ${storedProfile.total_uploads_analyzed} sermons, ${storedProfile.total_words_analyzed} words):

CORE IDENTITY: ${ci?.primary_preaching_mode || "unknown"} preacher. Architecture: ${ci?.dominant_architecture || "unknown"}. Speaks ${ci?.audience_relationship || "among"} the audience. Vocabulary: ${ci?.vocabulary_level || "mixed"}.

VERIFIED SIGNATURE PHRASES (use these naturally):
${verifiedPhrases.map((p: any) => `- "${p.phrase}"`).join("\n") || "None verified yet"}

EMERGING PHRASES (may use if fitting):
${emergingPhrases.map((p: any) => `- "${p.phrase}"`).join("\n") || "None yet"}

AUDIENCE ADDRESS PATTERNS: ${audiencePatterns.join("; ") || "N/A"}

TONE: Warmth ${tp?.warmth || "?"}/10, Urgency ${tp?.urgency || "?"}/10, Tenderness ${tp?.tenderness || "?"}/10, Directness ${tp?.directness || "?"}/10. Style: ${tp?.invitational_vs_accusatory || "balanced"}, ${tp?.conversational_vs_declarative || "mixed"}.

CADENCE: Sentence style: ${cp?.sentence_length || "mixed"}. Wave pattern: ${cp?.wave_pattern || "unknown"}. Buildup: ${cp?.buildup_pacing || "unknown"}.
${cp?.declarative_moments?.length ? `Punchy moments like: ${cp.declarative_moments.slice(0, 3).map((d: string) => `"${d}"`).join(", ")}` : ""}

STRUCTURE: Opens with ${sp?.opening_patterns?.[0]?.pattern || "scripture"}. Develops ${sp?.development_style || "progressively"}. Closes with ${sp?.closing_patterns?.[0]?.pattern || "invitation"}.

PHRASES TO AVOID (not authentic to this voice): ${avoidPhrases.join(", ") || "generic AI language"}`;
      } else {
        provenance.what_was_missing.push("No voice profile exists or confidence too low — generating from raw transcripts only");
      }

      const systemPrompt = `You are ghostwriting a sermon excerpt that MUST sound EXACTLY like this specific preacher — not like a generic AI sermon.

YOUR #1 JOB: Copy their ACTUAL voice patterns from the transcripts below. Read them carefully. Notice how they talk — their sentence length, their way of addressing the audience, their rhythm, their raw unpolished spoken delivery.

ABSOLUTE RULES:
- Write as SPOKEN WORD — this is raw pulpit delivery, not a written essay
- COPY their sentence structures directly from the transcripts. If they use fragments, use fragments. If they repeat for emphasis, repeat.
- Use their EXACT phrases you find in the transcripts — weave them in naturally
- Match their Scripture handling — if they quote then riff, do that
- Match how they address the congregation — "somebody," "can I tell you," "listen to me," or however THEY do it
- Match their emotional rhythm — if they build slow then punch hard, do that
- Sound UNPOLISHED like real preaching — incomplete thoughts, redirects, spoken repetition
- FORBIDDEN PHRASES (never use these): "In conclusion," "Let us consider," "It is imperative," "Furthermore," "Indeed," "Beloved" (unless they say it), "Let me remind you," "I want to encourage you," "As we navigate," "It's important to note"
- FORBIDDEN STYLE: Perfect grammar, balanced sentence structure, essay-like transitions, any phrase a seminary professor would use but a real preacher wouldn't
${profileContext}

Write ONE substantial paragraph (6-10 sentences) on the given topic. Sound like a TRANSCRIPTION of them actually preaching, not like AI writing about preaching. Just write it. No labels, no explanation.`;

      const userPrompt = `STUDY THESE TRANSCRIPTS CAREFULLY — absorb the exact rhythm, exact phrases, exact way this preacher strings thoughts together:\n\n${contentDigest}\n\n---\n\nNow write a sermon excerpt on "${topic}" as if you are TRANSCRIBING this preacher speaking live. Match their voice exactly.`;

      const previewText = await callAI(OPENAI_API_KEY, systemPrompt, userPrompt, MODEL_SERMON);

      return new Response(JSON.stringify({ preview: previewText.trim(), provenance }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });

    } else if (action === "get_profile") {
      // Just return the stored profile
      const { data: storedProfile } = await supabase
        .from("voice_profiles")
        .select("*")
        .maybeSingle();

      if (!storedProfile) {
        return new Response(JSON.stringify({ exists: false }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      return new Response(JSON.stringify({ exists: true, ...storedProfile }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ error: "Invalid action" }), {
      status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

  } catch (e) {
    console.error("Error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
