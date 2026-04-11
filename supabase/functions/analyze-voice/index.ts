import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

// ═══════ MODEL ROUTING — LOVABLE AI GATEWAY ═══════
const LOVABLE_AI_URL = "https://ai.gateway.lovable.dev/v1/chat/completions";
const MODEL_DEEP = "google/gemini-2.5-pro";
const MODEL_LIGHT = "google/gemini-2.5-flash-lite";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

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
  if (uniqueTones.size < 3) guidance.push("Upload messages with different tones (pastoral, evangelistic, teaching, prophetic) for better profiling");

  const hasAltarContent = entries.some(e =>
    e.content?.toLowerCase().includes("altar") ||
    e.content?.toLowerCase().includes("come forward") ||
    e.content?.toLowerCase().includes("respond")
  );
  if (!hasAltarContent) guidance.push("Upload sermons that include your altar call/invitation sections");

  if (categoryConfidence.intensity_curve === "insufficient_evidence") guidance.push("Upload full-length sermons so the system can study how you build intensity across a message");
  if (categoryConfidence.revelation_style === "insufficient_evidence") guidance.push("Upload sermons with clear revelation moments — where truth unfolds or redefines understanding");

  return guidance;
}

async function callAI(apiKey: string, systemPrompt: string, userPrompt: string, model = MODEL_DEEP): Promise<string> {
  const response = await fetch(LOVABLE_AI_URL, {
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
    if (response.status === 402) throw new Error("Usage limit reached — please add credits");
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
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
    const SUPABASE_ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY");
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY not configured");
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
    const { action, topic, previewMode } = body;

    // Handle analyze_tone early
    if (action === "analyze_tone") {
      const textToAnalyze = body.content || "";
      if (!textToAnalyze || textToAnalyze.length < 50) {
        return new Response(JSON.stringify({ error: "Not enough content to analyze tone." }), {
          status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const toneResult = await callAI(
        LOVABLE_API_KEY,
        `You are a preaching tone classifier. Analyze and return ONE tone from: teaching, revival, pastoral, prophetic, evangelistic. Return ONLY JSON: {"tone": "<one>", "reason": "<one sentence>"}`,
        `Classify:\n\n${textToAnalyze.slice(0, 4000)}`,
        MODEL_LIGHT
      );
      let parsed;
      try { parsed = JSON.parse(toneResult); } catch { parsed = { tone: "teaching", reason: "Could not determine tone" }; }
      return new Response(JSON.stringify(parsed), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    // Fetch all KB entries
    const { data: entries, error: dbError } = await supabase
      .from("knowledge_base_entries")
      .select("id, title, content, tags, scripture_refs, tone, date_preached, created_at")
      .order("created_at", { ascending: false });

    if (dbError) throw dbError;
    if (!entries || entries.length === 0) {
      return new Response(JSON.stringify({ error: "No entries found. Upload content to your Knowledge Base first." }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Build content digest
    let wordCount = 0;
    const digest: string[] = [];
    for (const entry of entries) {
      const snippet = entry.content?.slice(0, 12000) || "";
      const words = snippet.split(/\s+/).length;
      if (wordCount + words > 40000) break;
      wordCount += words;
      digest.push(`--- SERMON: "${entry.title}" ${entry.tone ? `(tone: ${entry.tone})` : ""} ${entry.tags?.length ? `[tags: ${entry.tags.join(", ")}]` : ""} ${entry.scripture_refs?.length ? `[scriptures: ${entry.scripture_refs.join(", ")}]` : ""}\n${snippet}`);
    }
    const contentDigest = digest.join("\n\n");
    const totalWords = entries.reduce((sum: number, e: any) => sum + (e.content?.split(/\s+/).length || 0), 0);

    // ═══════════════════════════════════════════
    // ACTION: ANALYZE — Deep 3-pass voice analysis
    // ═══════════════════════════════════════════
    if (action === "analyze") {
      console.log(`Starting deep voice analysis: ${entries.length} uploads, ~${totalWords} total words`);

      // ═══ PASS 1: Opening Style + Burden Pattern + Revelation Style + Scripture Handling ═══
      const pass1System = `You are a forensic preaching analyst. Analyze these sermon transcripts for the preacher's OPENING STYLE, BURDEN PATTERNS, REVELATION STYLE, and SCRIPTURE HANDLING.

Be skeptical and evidence-based. Only claim patterns you see repeated. Mark anything seen once as "observed_once".

Return ONLY valid JSON:
{
  "opening_style": {
    "confidence_score": <0-100>,
    "dominant_pattern": "<scripture_first|doctrinal_declaration|problem_exposure|contrast_opening|pastoral_burden|story_entry|question_driven>",
    "observed_patterns": [{"pattern": "<description>", "evidence_count": <number>, "status": "verified|emerging|observed_once", "examples": ["<brief example from text>"]}],
    "typical_warmup_length": "<short|medium|long — how long before main content begins>",
    "audience_connection_method": "<how they establish rapport>"
  },
  "burden_pattern": {
    "confidence_score": <0-100>,
    "recurring_burdens": [{"burden": "<identity|transformation|faith|repentance|carnality|spiritual_stagnation|doctrinal_clarity|holiness|victory|pursuit_of_God|surrender|obedience>", "frequency": "<primary|secondary|occasional>", "evidence_count": <number>}],
    "burden_introduction_style": "<how/when the weight of the message appears>",
    "burden_resolution_style": "<how they resolve or direct the listener through the burden>"
  },
  "revelation_style": {
    "confidence_score": <0-100>,
    "dominant_method": "<misunderstanding_to_clarity|redefines_familiar_concepts|doctrine_to_lived_reality|reveals_hidden_tension|progressive_layering|dramatic_unveiling>",
    "observed_methods": [{"method": "<description>", "evidence_count": <number>, "status": "verified|emerging|observed_once"}],
    "revelation_pacing": "<gradual_build|sudden_insight|wave_pattern|layered_deepening>",
    "thought_discovery_style": "<arrives_at_ideas_live|announces_conclusions|builds_through_questions|uses_story_to_reveal>"
  },
  "scripture_handling": {
    "confidence_score": <0-100>,
    "primary_approach": "<anchor_text|confirming_texts|explain_before_applying|doctrinal_synthesis|practical_exposition|narrative_immersion>",
    "observed_approaches": [{"approach": "<description>", "evidence_count": <number>}],
    "scripture_placement": "<opens_with|weaves_throughout|anchoring_at_key_moments|clusters_at_revelation>",
    "explanation_depth": "<brief_reference|moderate_exposition|deep_exegesis|contextual_immersion>",
    "translation_preference": "<KJV|mixed|modern>"
  }
}

CRITICAL: If you only have 1-3 sermons, keep confidence_score LOW (under 40).`;

      const pass1User = `Analyze these ${entries.length} sermons for opening style, burden patterns, revelation style, and scripture handling:\n\n${contentDigest}`;

      // ═══ PASS 2: Transition Style + Application Style + Intensity Curve ═══
      const pass2System = `You are a forensic preaching movement analyst. Analyze these sermons for TRANSITION STYLE, APPLICATION STYLE, and INTENSITY CURVE.

Return ONLY valid JSON:
{
  "transition_style": {
    "confidence_score": <0-100>,
    "dominant_pattern": "<explanation_to_confrontation|doctrine_to_application|tension_to_revelation|revelation_to_response|story_to_principle|question_to_answer>",
    "observed_patterns": [{"pattern": "<description>", "evidence_count": <number>, "status": "verified|emerging|observed_once"}],
    "transition_smoothness": "<seamless|distinct_breaks|bridging_phrases|rhetorical_questions>",
    "section_linking_method": "<how they connect major sections>"
  },
  "application_style": {
    "confidence_score": <0-100>,
    "dominant_approach": "<direct|inclusive|exposing|pastoral|urgent|identity_centered>",
    "observed_approaches": [{"approach": "<description>", "evidence_count": <number>, "status": "verified|emerging|observed_once"}],
    "pronoun_tendency": "<we|you|I|mixed>",
    "pressure_method": "<conviction|invitation|identity_reminder|practical_challenge|emotional_appeal>",
    "listener_experience": "<seen|challenged|comforted|confronted|invited|convicted>"
  },
  "intensity_curve": {
    "confidence_score": <0-100>,
    "dominant_pattern": "<measured_opening_progressive_rise|intensity_in_waves|strong_late_climax|controlled_release_and_rerise|steady_build|explosive_peaks>",
    "observed_patterns": [{"pattern": "<description>", "evidence_count": <number>}],
    "opening_energy": "<calm|warm|moderate|strong>",
    "peak_placement": "<early|middle|late|multiple_peaks>",
    "deceleration_style": "<gradual_wind_down|sudden_shift_to_tender|sustained_intensity|quiet_landing>",
    "wave_description": "<detailed description of how intensity moves through their sermons>"
  }
}

CRITICAL: If only 1-3 sermons, keep confidence_score under 40.`;

      const pass2User = `Analyze these ${entries.length} sermons for transition style, application style, and intensity curve:\n\n${contentDigest}`;

      // ═══ PASS 3: Altar Call Pattern + Tone Profile + Signature Language (low priority) ═══
      const pass3System = `You are a forensic preaching analyst. Analyze these sermons for ALTAR CALL PATTERNS, TONE PROFILE, and SIGNATURE LANGUAGE.

IMPORTANT: Signature language is the LOWEST priority category. Do NOT treat repeated phrases as the main signal of the preacher's voice. The preacher's voice is defined by structure, revelation flow, tension-building, scripture handling, application weight, and intensity progression — NOT catchphrases.

Return ONLY valid JSON:
{
  "altar_call_pattern": {
    "confidence_score": <0-100>,
    "has_altar_content": <true|false>,
    "dominant_style": "<urgent_appeal|praise_release|identity_invitation|mercy_appeal|worship_turn|mixed>",
    "observed_patterns": [{"pattern": "<description>", "evidence_count": <number>, "status": "verified|emerging|observed_once"}],
    "deceleration_before_call": "<true|false — do they slow down before the altar?>",
    "burden_revisited": "<true|false — do they circle back to the core burden?>",
    "categories_addressed": "<true|false — do they identify specific listener groups?>",
    "draw_method": "<hope|hunger|remembrance|surrender|urgency|brokenness|mixed>"
  },
  "tone_profile": {
    "confidence_score": <0-100>,
    "warmth": <1-10>,
    "urgency": <1-10>,
    "tenderness": <1-10>,
    "directness": <1-10>,
    "confrontation": <1-10>,
    "posture": "<invitational|confrontational|balanced>",
    "delivery": "<conversational|declarative|mixed>",
    "audience_position": "<speaks_among|speaks_above|shifts>"
  },
  "signature_language": {
    "confidence_score": <0-100>,
    "note": "This is LOW PRIORITY (5% weight). Phrases must never dominate generation.",
    "verified_phrases": [{"phrase": "<exact quote>", "occurrences": <number>, "contexts": ["<which sermons>"]}],
    "emerging_phrases": [{"phrase": "<exact quote>", "occurrences": 1}],
    "audience_address_patterns": ["<exact ways they address congregation>"],
    "phrases_to_avoid": ["<generic/AI-sounding phrases NOT native to this voice>"],
    "vocabulary_level": "<formal_theological|conversational|street_level|mixed>"
  }
}

CRITICAL: Only mark phrases as "verified" if in MULTIPLE sermons. If no altar content, set confidence to 0.`;

      const pass3User = `Analyze these ${entries.length} sermons for altar call patterns, tone profile, and signature language:\n\n${contentDigest}`;

      // Run all 3 passes in parallel
      console.log("Running 3-pass deep analysis...");
      const [pass1Raw, pass2Raw, pass3Raw] = await Promise.all([
        callAI(LOVABLE_API_KEY, pass1System, pass1User),
        callAI(LOVABLE_API_KEY, pass2System, pass2User),
        callAI(LOVABLE_API_KEY, pass3System, pass3User),
      ]);

      let pass1, pass2, pass3;
      try { pass1 = JSON.parse(pass1Raw); } catch { console.error("Pass 1 parse failed"); throw new Error("Analysis pass 1 failed to parse"); }
      try { pass2 = JSON.parse(pass2Raw); } catch { console.error("Pass 2 parse failed"); throw new Error("Analysis pass 2 failed to parse"); }
      try { pass3 = JSON.parse(pass3Raw); } catch { console.error("Pass 3 parse failed"); throw new Error("Analysis pass 3 failed to parse"); }

      // Compute confidence using NEW categories
      const categoryResults = {
        opening_style: pass1.opening_style,
        burden_pattern: pass1.burden_pattern,
        revelation_style: pass1.revelation_style,
        scripture_handling: pass1.scripture_handling,
        transition_style: pass2.transition_style,
        application_style: pass2.application_style,
        intensity_curve: pass2.intensity_curve,
        altar_call: pass3.altar_call_pattern,
        signature_language: pass3.signature_language,
      };

      const { score, stage, categoryConfidence } = computeOverallConfidence(entries.length, totalWords, categoryResults);
      const uploadGuidance = generateUploadGuidance(entries.length, totalWords, entries, categoryConfidence);

      // Build core identity from new categories
      const coreIdentity = {
        dominant_opening: pass1.opening_style?.dominant_pattern || "unknown",
        primary_burdens: pass1.burden_pattern?.recurring_burdens?.filter((b: any) => b.frequency === "primary").map((b: any) => b.burden) || [],
        revelation_method: pass1.revelation_style?.dominant_method || "unknown",
        scripture_approach: pass1.scripture_handling?.primary_approach || "unknown",
        application_approach: pass2.application_style?.dominant_approach || "unknown",
        intensity_pattern: pass2.intensity_curve?.dominant_pattern || "unknown",
        altar_style: pass3.altar_call_pattern?.dominant_style || "unknown",
        audience_position: pass3.tone_profile?.audience_position || "unknown",
        vocabulary_level: pass3.signature_language?.vocabulary_level || "mixed",
      };

      const logEntry = {
        timestamp: new Date().toISOString(),
        uploads_analyzed: entries.length,
        words_analyzed: totalWords,
        entries_analyzed: entries.map((e: any) => ({ id: e.id, title: e.title })),
        result_stage: stage,
        result_score: score,
      };

      // Store in NEW structure
      const profileData = {
        core_identity: coreIdentity,
        structural_profile: {
          opening_style: pass1.opening_style || {},
          transition_style: pass2.transition_style || {},
          intensity_curve: pass2.intensity_curve || {},
        },
        tone_profile: pass3.tone_profile || {},
        cadence_profile: pass2.intensity_curve || {},
        phrasebook: pass3.signature_language || {},
        theme_map: {
          burden_pattern: pass1.burden_pattern || {},
          revelation_style: pass1.revelation_style || {},
        },
        emotional_arc: pass2.intensity_curve || {},
        application_style: pass2.application_style || {},
        altar_call_profile: pass3.altar_call_pattern || {},
        delivery_variation: { scripture_handling: pass1.scripture_handling || {} },
        context_coverage: {
          opening_style: pass1.opening_style || {},
          burden_pattern: pass1.burden_pattern || {},
        },
        category_confidence: categoryConfidence,
        overall_confidence: score,
        confidence_stage: stage,
        total_uploads_analyzed: entries.length,
        total_words_analyzed: totalWords,
        upload_guidance: uploadGuidance,
      };

      // Upsert
      const { data: existing } = await supabase
        .from("voice_profiles")
        .select("id, analysis_log")
        .maybeSingle();

      if (existing) {
        const existingLog = Array.isArray(existing.analysis_log) ? existing.analysis_log : [];
        await supabase
          .from("voice_profiles")
          .update({ ...profileData, analysis_log: [...existingLog, logEntry] })
          .eq("id", existing.id);
      } else {
        await supabase
          .from("voice_profiles")
          .insert({ user_id: userId, ...profileData, analysis_log: [logEntry] });
      }

      console.log(`Analysis complete. Stage: ${stage}, Score: ${score}`);

      return new Response(JSON.stringify({
        ...profileData,
        analysis_log: existing ? [...(existing.analysis_log || []), logEntry] : [logEntry],
      }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });

    // ═══════════════════════════════════════════
    // ACTION: PREVIEW — Burden-driven preview generation
    // ═══════════════════════════════════════════
    } else if (action === "preview") {
      if (!topic) throw new Error("Topic is required for preview");

      const mode = previewMode || "opening";

      // Load stored voice profile
      const { data: storedProfile } = await supabase.from("voice_profiles").select("*").maybeSingle();

      // Build voice intelligence block from NEW profile structure
      let voiceIntelligence = "";
      const provenance: any = {
        total_sermons: entries.length,
        total_words: totalWords,
        profile_confidence: storedProfile?.overall_confidence || 0,
        confidence_stage: storedProfile?.confidence_stage || "no_profile",
        mode,
        burden_detected: "",
        opening_pattern: "",
        revelation_direction: "",
        scripture_logic: "",
        intensity_level: "",
        gaps: [],
      };

      if (storedProfile && storedProfile.overall_confidence > 15) {
        const ci = storedProfile.core_identity as any;
        const sp = storedProfile.structural_profile as any;
        const tp = storedProfile.tone_profile as any;
        const tm = storedProfile.theme_map as any;
        const ap = storedProfile.application_style as any;
        const ac = storedProfile.altar_call_profile as any;
        const ic = sp?.intensity_curve || storedProfile.cadence_profile as any;
        const pb = storedProfile.phrasebook as any;
        const sh = (storedProfile.delivery_variation as any)?.scripture_handling || {};

        provenance.opening_pattern = ci?.dominant_opening || "unknown";
        provenance.revelation_direction = ci?.revelation_method || "unknown";
        provenance.scripture_logic = ci?.scripture_approach || "unknown";
        provenance.intensity_level = ci?.intensity_pattern || "unknown";

        voiceIntelligence = `
═══ PREACHER'S VOICE DNA (${storedProfile.total_uploads_analyzed} sermons analyzed, confidence: ${storedProfile.confidence_stage?.replace(/_/g, " ")}) ═══

CRITICAL PHILOSOPHY: The preacher's voice is NOT about repeated phrases.
It is defined by HOW they build truth, escalate tension, uncover revelation, handle scripture, and apply to the hearer.
Phrase imitation must be minimal (max 1 natural use if it truly fits).

OPENING STYLE: ${ci?.dominant_opening || "unknown"}
${sp?.opening_style?.observed_patterns?.slice(0, 2).map((p: any) => `  - ${p.pattern}`).join("\n") || ""}

BURDEN PATTERNS: ${ci?.primary_burdens?.join(", ") || "unknown"}
${tm?.burden_pattern?.burden_introduction_style ? `  Introduction: ${tm.burden_pattern.burden_introduction_style}` : ""}

REVELATION METHOD: ${ci?.revelation_method || "unknown"}
${tm?.revelation_style?.revelation_pacing ? `  Pacing: ${tm.revelation_style.revelation_pacing}` : ""}
${tm?.revelation_style?.thought_discovery_style ? `  Discovery: ${tm.revelation_style.thought_discovery_style}` : ""}

SCRIPTURE HANDLING: ${ci?.scripture_approach || "unknown"}
${sh?.scripture_placement ? `  Placement: ${sh.scripture_placement}` : ""}
${sh?.explanation_depth ? `  Depth: ${sh.explanation_depth}` : ""}

APPLICATION: ${ci?.application_approach || "unknown"}
${ap?.pronoun_tendency ? `  Pronoun: ${ap.pronoun_tendency}` : ""}
${ap?.pressure_method ? `  Pressure: ${ap.pressure_method}` : ""}

INTENSITY: ${ci?.intensity_pattern || "unknown"}
${ic?.opening_energy ? `  Opening energy: ${ic.opening_energy}` : ""}
${ic?.peak_placement ? `  Peak: ${ic.peak_placement}` : ""}
${ic?.deceleration_style ? `  Deceleration: ${ic.deceleration_style}` : ""}

TONE: Warmth ${tp?.warmth || "?"}/10, Urgency ${tp?.urgency || "?"}/10, Tenderness ${tp?.tenderness || "?"}/10, Directness ${tp?.directness || "?"}/10
Posture: ${tp?.posture || "balanced"}, Delivery: ${tp?.delivery || "mixed"}, Position: ${tp?.audience_position || "among"}

ALTAR CALL: ${ac?.dominant_style || "unknown"}
${ac?.deceleration_before_call ? "  Decelerates before call." : ""} ${ac?.burden_revisited ? "  Revisits burden." : ""}

SIGNATURE LANGUAGE (LOW PRIORITY — max 1 natural use):
${pb?.verified_phrases?.slice(0, 3).map((p: any) => `  - "${p.phrase}"`).join("\n") || "  None verified"}

DO NOT USE: ${pb?.phrases_to_avoid?.join(", ") || "generic AI language, seminary-speak, In conclusion, Furthermore, Indeed, Beloved"}`;

        if (!pb?.verified_phrases?.length) provenance.gaps.push("No verified phrases yet");
        if ((storedProfile.overall_confidence || 0) < 50) provenance.gaps.push("Profile still developing — upload more content");
      } else {
        provenance.gaps.push("No voice profile — generating from raw transcripts only");
      }

      // Mode-specific instructions
      const modeInstructions: Record<string, string> = {
        opening: "Write an OPENING paragraph (6-10 sentences). Begin calm, relatable, conversational. Earn the listener's attention. Do NOT start with a thesis statement or big declaration.",
        mid_message: "Write a MID-MESSAGE paragraph (6-10 sentences). This should feel like the revelation is being uncovered. Build tension, then let insight land. Progressive, not declarative.",
        closing: "Write a CLOSING paragraph (6-10 sentences). This should feel like truth is being pressed into the listener's life. Application, urgency, identity. Build intensity but keep tenderness.",
        altar_call: "Write an ALTAR CALL paragraph (6-10 sentences). Slow down. Revisit the burden. Personalize. Invite response with hope and urgency, not condemnation.",
      };

      const systemPrompt = `You are generating a sermon excerpt that reflects this preacher's authentic voice.

YOUR PRIMARY JOB: Match how this preacher BUILDS TRUTH — their revelation flow, tension-building, scripture handling, application pressure, and intensity curve. NOT their catchphrases.

${voiceIntelligence}

GENERATION APPROACH:
1. First, INFER the likely burden behind this topic
2. Then, infer the doctrinal direction this preacher would take
3. Identify the opening pattern they'd use
4. Identify the revelation movement
5. Generate ORIGINAL wording that captures their thought process
6. Ensure it sounds like live spoken delivery — NOT an essay

${modeInstructions[mode] || modeInstructions.opening}

ABSOLUTE RULES:
- Write as SPOKEN WORD — raw pulpit delivery with fragments, pauses, spoken rhythm
- Use short lines, ellipsis for pauses, one thought per line
- Sound UNPOLISHED like real preaching — incomplete thoughts, redirects, natural repetition
- Generate ORIGINAL language — do NOT recycle phrases from the transcripts
- Match the preacher's THOUGHT PROCESS, not their word choices
- FORBIDDEN: "In conclusion," "Let us consider," "Furthermore," "Indeed," "As we navigate"

After generating, also output a brief JSON analysis. Return ONLY valid JSON:
{
  "preview": "<the generated paragraph>",
  "analysis": {
    "burden_detected": "<what burden you inferred>",
    "opening_pattern_used": "<which opening pattern>",
    "revelation_direction": "<how truth would unfold>",
    "scripture_logic": "<how scripture would be handled>",
    "intensity_level": "<calm|moderate|building|peak>"
  }
}`;

      const userPrompt = `STUDY THESE TRANSCRIPTS — absorb HOW this preacher thinks, structures revelation, handles tension, and applies truth:\n\n${contentDigest}\n\n---\n\nGenerate a ${mode.replace("_", " ")} excerpt on "${topic}". Match their THOUGHT PROCESS, not their catchphrases. Return only valid JSON.`;

      const previewRaw = await callAI(LOVABLE_API_KEY, systemPrompt, userPrompt, MODEL_DEEP);

      let previewData;
      try {
        previewData = JSON.parse(previewRaw);
      } catch {
        // If it's just text, wrap it
        previewData = { preview: previewRaw.trim(), analysis: {} };
      }

      // Merge analysis into provenance
      if (previewData.analysis) {
        provenance.burden_detected = previewData.analysis.burden_detected || "";
        provenance.opening_pattern = previewData.analysis.opening_pattern_used || provenance.opening_pattern;
        provenance.revelation_direction = previewData.analysis.revelation_direction || provenance.revelation_direction;
        provenance.scripture_logic = previewData.analysis.scripture_logic || provenance.scripture_logic;
        provenance.intensity_level = previewData.analysis.intensity_level || "";
      }

      return new Response(JSON.stringify({
        preview: previewData.preview || previewRaw.trim(),
        provenance,
      }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });

    // ═══════════════════════════════════════════
    // ACTION: GET_PROFILE
    // ═══════════════════════════════════════════
    } else if (action === "get_profile") {
      const { data: storedProfile } = await supabase.from("voice_profiles").select("*").maybeSingle();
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
