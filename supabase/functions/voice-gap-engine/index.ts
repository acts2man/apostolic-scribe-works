import { withMeter } from "../_shared/meter.ts";
import { onlyFromOurServer } from "../_shared/credits.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const ANTHROPIC_API_URL = "https://api.anthropic.com/v1/messages";
const ANTHROPIC_VERSION = "2023-06-01";
const MODEL = "claude-sonnet-5-5";
const MODEL_DEEP = MODEL;

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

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

// ═══════════════════════════════════════════════════════════
// VOICE GAP ENGINE — Detects underdeveloped areas in a user's
// voice and builds a gap profile used to strategically
// strengthen output without erasing identity.
//
// INPUTS: voice profile, correction memory, output evaluations,
//         contrastive pairs, cadence profile, adaptive profile,
//         KB entries (analyzed transcripts), preaching mind.
//
// OUTPUT: voice_gap_profiles row update + gap development block
//         that can be injected into Draft/Architecture/Voice engines.
// ═══════════════════════════════════════════════════════════

const GAP_CATEGORIES = [
  "confrontation",
  "concept_dwelling",
  "contrast",
  "cadence",
  "pressure_build",
  "revelation",
  "structure",
  "application",
  "doctrinal_articulation",
] as const;

type GapSeverity = "absent" | "mild" | "moderate" | "high";

interface GapProfile {
  confrontation_gap: GapSeverity;
  concept_dwelling_gap: GapSeverity;
  contrast_gap: GapSeverity;
  cadence_gap: GapSeverity;
  pressure_build_gap: GapSeverity;
  revelation_gap: GapSeverity;
  structure_gap: GapSeverity;
  application_gap: GapSeverity;
  doctrinal_articulation_gap: GapSeverity;
  gap_confidence_scores: Record<string, number>;
  development_priority_order: string[];
  development_mode: string;
  total_samples_analyzed: number;
}

async function callAI(apiKey: string, system: string, user: string, model = MODEL, maxTokens = 8192): Promise<string> {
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



function safeParseJSON<T>(text: string): T {
  let clean = text.trim();
  const s = clean.indexOf("{");
  const e = clean.lastIndexOf("}");
  if (s >= 0 && e > s) clean = clean.slice(s, e + 1);
  return JSON.parse(clean);
}

// ═══ Build analysis context from all available data ═══

function buildAnalysisContext(data: {
  voiceProfile: any;
  corrections: any[];
  evaluations: any[];
  contrastivePairs: any[];
  adaptiveProfile: any;
  kbEntries: any[];
}): string {
  const parts: string[] = [];

  // Voice Profile analysis
  if (data.voiceProfile) {
    const vp = data.voiceProfile;
    parts.push("═══ VOICE PROFILE DATA ═══");
    if (vp.core_identity && Object.keys(vp.core_identity).length) parts.push(`Core Identity: ${JSON.stringify(vp.core_identity).slice(0, 500)}`);
    if (vp.tone_profile && Object.keys(vp.tone_profile).length) parts.push(`Tone Profile: ${JSON.stringify(vp.tone_profile).slice(0, 500)}`);
    if (vp.structural_profile && Object.keys(vp.structural_profile).length) parts.push(`Structure: ${JSON.stringify(vp.structural_profile).slice(0, 500)}`);
    if (vp.cadence_profile && Object.keys(vp.cadence_profile).length) parts.push(`Cadence: ${JSON.stringify(vp.cadence_profile).slice(0, 500)}`);
    if (vp.application_style && Object.keys(vp.application_style).length) parts.push(`Application Style: ${JSON.stringify(vp.application_style).slice(0, 300)}`);
    if (vp.altar_call_profile && Object.keys(vp.altar_call_profile).length) parts.push(`Altar Call Profile: ${JSON.stringify(vp.altar_call_profile).slice(0, 300)}`);
    if (vp.emotional_arc && Object.keys(vp.emotional_arc).length) parts.push(`Emotional Arc: ${JSON.stringify(vp.emotional_arc).slice(0, 300)}`);
    if (vp.preaching_mind && Object.keys(vp.preaching_mind).length) parts.push(`Preaching Mind: ${JSON.stringify(vp.preaching_mind).slice(0, 500)}`);
    parts.push(`Confidence: ${vp.overall_confidence}%, Stage: ${vp.confidence_stage}, Uploads: ${vp.total_uploads_analyzed}, Words: ${vp.total_words_analyzed}`);
  }

  // Correction Memory patterns
  if (data.corrections?.length) {
    parts.push("\n═══ CORRECTION MEMORY PATTERNS ═══");
    const byType: Record<string, number> = {};
    const softSignals: string[] = [];
    const sharpSignals: string[] = [];
    for (const c of data.corrections) {
      byType[c.correction_type] = (byType[c.correction_type] || 0) + 1;
      const text = (c.correction_text || "").toLowerCase();
      if (text.includes("too soft") || text.includes("not sharp") || text.includes("too gentle") || text.includes("needs more force")) softSignals.push(c.correction_text);
      if (text.includes("too fast") || text.includes("moved too quickly") || text.includes("more depth") || text.includes("dwell")) sharpSignals.push(c.correction_text);
      if (text.includes("generic") || text.includes("not me") || text.includes("doesn't sound like")) softSignals.push(c.correction_text);
    }
    parts.push(`Correction types: ${JSON.stringify(byType)}`);
    if (softSignals.length) parts.push(`Softness/force signals (${softSignals.length}): ${softSignals.slice(0, 5).join("; ")}`);
    if (sharpSignals.length) parts.push(`Depth/dwelling signals (${sharpSignals.length}): ${sharpSignals.slice(0, 5).join("; ")}`);
    parts.push(`Total active corrections: ${data.corrections.length}`);
  }

  // Output Evaluations — score patterns
  if (data.evaluations?.length) {
    parts.push("\n═══ OUTPUT EVALUATION HISTORY ═══");
    const scores: Record<string, number[]> = {};
    for (const ev of data.evaluations.slice(0, 20)) {
      const s = ev.scores || {};
      for (const key of ["text_fidelity", "doctrinal_integrity", "revelation_depth", "thinking_pattern_accuracy", "opening_accuracy", "voice_alignment", "usefulness"]) {
        if (typeof s[key] === "number") {
          if (!scores[key]) scores[key] = [];
          scores[key].push(s[key]);
        }
      }
    }
    for (const [key, vals] of Object.entries(scores)) {
      const avg = vals.reduce((a, b) => a + b, 0) / vals.length;
      parts.push(`${key}: avg=${avg.toFixed(1)}, min=${Math.min(...vals)}, max=${Math.max(...vals)}, samples=${vals.length}`);
    }
    // Aggregate weaknesses
    const allWeaknesses = data.evaluations.flatMap(e => e.weaknesses || []);
    if (allWeaknesses.length) {
      parts.push(`Common weaknesses: ${allWeaknesses.slice(0, 10).join("; ")}`);
    }
  }

  // Contrastive Pairs
  if (data.contrastivePairs?.length) {
    parts.push(`\n═══ CONTRASTIVE PAIRS: ${data.contrastivePairs.length} pairs available ═══`);
    const categories = [...new Set(data.contrastivePairs.map(p => p.category))];
    parts.push(`Categories covered: ${categories.join(", ")}`);
  }

  // Adaptive Profile
  if (data.adaptiveProfile) {
    const ap = data.adaptiveProfile;
    parts.push("\n═══ ADAPTIVE PROFILE ═══");
    if (ap.preaching_mind_profile) parts.push(`Preaching Mind: ${JSON.stringify(ap.preaching_mind_profile).slice(0, 400)}`);
    if (ap.correction_preference_profile) {
      const cpp = ap.correction_preference_profile;
      if (cpp.avoided_patterns?.length) parts.push(`Avoided patterns: ${cpp.avoided_patterns.slice(0, 5).join("; ")}`);
      if (cpp.preferred_patterns?.length) parts.push(`Preferred patterns: ${cpp.preferred_patterns.slice(0, 5).join("; ")}`);
    }
    parts.push(`Total interactions: ${ap.total_interactions || 0}`);
  }

  // KB entries — sermon transcript snippets
  if (data.kbEntries?.length) {
    parts.push(`\n═══ KNOWLEDGE BASE: ${data.kbEntries.length} sermon transcripts/entries available ═══`);
    for (const e of data.kbEntries.slice(0, 3)) {
      parts.push(`"${e.title}" — ${(e.content || "").slice(0, 300)}`);
    }
  }

  return parts.join("\n");
}

// ═══ Build the gap development block for injection into generation ═══

function buildGapDevelopmentBlock(gapProfile: any, developmentMode: string): string {
  if (!gapProfile) return "";

  const activeGaps: string[] = [];
  const gapFields: [string, string][] = [
    ["confrontation_gap", "confrontation"],
    ["concept_dwelling_gap", "concept_dwelling"],
    ["contrast_gap", "contrast"],
    ["cadence_gap", "cadence"],
    ["pressure_build_gap", "pressure_build"],
    ["revelation_gap", "revelation"],
    ["structure_gap", "structure"],
    ["application_gap", "application"],
    ["doctrinal_articulation_gap", "doctrinal_articulation"],
  ];

  for (const [field, label] of gapFields) {
    const severity = gapProfile[field];
    if (severity && severity !== "absent") {
      activeGaps.push(`${label}: ${severity}`);
    }
  }

  if (activeGaps.length === 0) return "";

  const modeInstructions: Record<string, string> = {
    preserve: "PRESERVE MODE: Match user closely. Apply only the lightest gap compensation — subtle improvements only.",
    light: "LIGHT STRENGTHENING: Preserve user identity. Fill mild gaps subtly. The user should still sound entirely like themselves.",
    moderate: "MODERATE STRENGTHENING: Preserve identity but deliberately improve weaker dimensions. The user should sound like themselves at their best.",
    strong: "STRONG DEVELOPMENT: Strengthen missing layers more aggressively. The user should sound like a more developed version of themselves — still authentic, but sharper.",
  };

  const priorities = gapProfile.development_priority_order || [];
  const confidences = gapProfile.gap_confidence_scores || {};

  let block = `\n═══ VOICE GAP DEVELOPMENT LAYER ═══\n`;
  block += `${modeInstructions[developmentMode] || modeInstructions.light}\n\n`;
  block += `DETECTED GAPS (${activeGaps.length}):\n`;
  for (const g of activeGaps) {
    const [label, severity] = g.split(": ");
    const conf = confidences[label] || 0;
    block += `  • ${label.replace(/_/g, " ").toUpperCase()}: ${severity} (confidence: ${(conf * 100).toFixed(0)}%)\n`;
  }

  if (priorities.length) {
    block += `\nDEVELOPMENT PRIORITY ORDER: ${priorities.map((p: string) => p.replace(/_/g, " ")).join(" → ")}\n`;
  }

  block += `\nENHANCEMENT RULES:\n`;

  // Specific enhancement directives per gap type
  const enhancementMap: Record<string, Record<string, string>> = {
    confrontation: {
      mild: "Slightly increase diagnostic language. Add one more exposure statement where truth confronts false thinking.",
      moderate: "Increase exposure and diagnostic language. Add 'the issue is...' or 'this is where the problem is' framing.",
      high: "Strengthen confrontation significantly. Expose false assumptions. Diagnose spiritual conditions directly.",
    },
    concept_dwelling: {
      mild: "Add one additional turn on major concepts before moving forward.",
      moderate: "Require at least one extra reinforcing turn on each major concept. Do not resolve tension prematurely.",
      high: "Force extended dwelling — establish, explain, turn, reinforce, THEN press. Never rush past a concept.",
    },
    contrast: {
      mild: "Add subtle 'not this, but this' framing where natural.",
      moderate: "Increase contrast usage. Separate false assumptions from revealed truth more clearly.",
      high: "Build strong contrast frameworks. Every major point should expose what it is NOT before revealing what it IS.",
    },
    cadence: {
      mild: "Add slight variation in sentence length. Insert one more impact line.",
      moderate: "Increase rhythm variation. Add impact lines, brevity for emphasis, longer builds for layering.",
      high: "Overhaul cadence — more rhythm breaks, more impact statements, more spoken feel. Vary sentence length deliberately.",
    },
    pressure_build: {
      mild: "Add slight escalation toward the response section.",
      moderate: "Build clear pressure progression: establish → expose → tighten → confront → press.",
      high: "Force significant pressure escalation. The message must move inward, create conviction, demand response.",
    },
    revelation: {
      mild: "Strengthen one governing truth before application.",
      moderate: "Deepen governing truths. Ensure tension matures before resolution. Add what shallow readings miss.",
      high: "Require deep revelation work. Every section must uncover, not just explain. Surface what God is actually revealing.",
    },
    structure: {
      mild: "Tighten one transition between movements.",
      moderate: "Improve movement progression. Ensure each section builds on the previous. Reduce repetition or scatter.",
      high: "Redesign movement flow for clarity. Each movement must logically lead to the next without losing the user's natural style.",
    },
    application: {
      mild: "Make one application point more specific or diagnostic.",
      moderate: "Improve application timing and precision. Add identity-formation focus. Make it personal, not general.",
      high: "Overhaul application — more diagnostic clarity, more specificity, identity-focused not just behavioral.",
    },
    doctrinal_articulation: {
      mild: "Slightly sharpen one doctrinal statement for precision.",
      moderate: "Add additional scriptural witness. Clarify theological precision in key statements.",
      high: "Strengthen doctrinal articulation throughout. Add contextual clarity, scriptural witness, and theological precision.",
    },
  };

  for (const [field, label] of gapFields) {
    const severity = gapProfile[field] as GapSeverity;
    if (severity && severity !== "absent" && enhancementMap[label]?.[severity]) {
      block += `  • ${label.replace(/_/g, " ").toUpperCase()}: ${enhancementMap[label][severity]}\n`;
    }
  }

  block += `\nCRITICAL RULES:\n`;
  block += `- Do NOT erase the user's natural personality or style\n`;
  block += `- Do NOT force every user into one confrontational or law-based style\n`;
  block += `- Do NOT confuse authenticity with weakness\n`;
  block += `- PRESERVE identity. DEVELOP strength. FILL missing layers. AVOID parody.\n`;
  block += `- The goal: this user at their BEST — not a different user\n`;

  return block;
}

serve(withMeter(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  // Only our own functions call this (after charging the member, or with the service
  // key). Called directly with a member's token it would run the model for free.
  const refused = onlyFromOurServer(req, corsHeaders);
  if (refused) return refused;

  try {
    const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
    const SUPABASE_ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY")!;
    const ANTHROPIC_API_KEY = Deno.env.get("ANTHROPIC_API_KEY")!;
    const authHeader = req.headers.get("authorization") || "";

    const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { global: { headers: { authorization: authHeader } } });
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return new Response(JSON.stringify({ error: "Not authenticated" }), { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } });

    const body = await req.json();
    const action = body.action || "analyze";

    if (action === "get-block") {
      // Fast path: just return the gap development block for injection into generation
      const { data: gapProfile } = await supabase.from("voice_gap_profiles").select("*").eq("user_id", user.id).maybeSingle();
      if (!gapProfile) {
        return new Response(JSON.stringify({ block: "", gapProfile: null }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }
      const block = buildGapDevelopmentBlock(gapProfile, gapProfile.development_mode || "light");
      return new Response(JSON.stringify({ block, gapProfile }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    if (action === "set-mode") {
      const mode = body.mode;
      if (!["preserve", "light", "moderate", "strong"].includes(mode)) {
        return new Response(JSON.stringify({ error: "Invalid mode" }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }
      await supabase.from("voice_gap_profiles").update({ development_mode: mode }).eq("user_id", user.id);
      return new Response(JSON.stringify({ ok: true, mode }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    // ═══ FULL ANALYSIS ═══
    console.log(`[VOICE GAP ENGINE] Starting full analysis for user ${user.id}`);

    // Load all data sources in parallel
    const [vpResult, correctionsResult, evalsResult, contrastiveResult, adaptiveResult, kbResult] = await Promise.all([
      supabase.from("voice_profiles").select("*").eq("user_id", user.id).maybeSingle(),
      supabase.from("correction_memory").select("*").eq("user_id", user.id).eq("active", true).order("applied_count", { ascending: false }).limit(50),
      supabase.from("output_evaluations").select("*").eq("user_id", user.id).order("created_at", { ascending: false }).limit(20),
      supabase.from("contrastive_pairs").select("*").or(`user_id.eq.${user.id},is_system.eq.true`).limit(20),
      supabase.from("adaptive_profiles").select("*").eq("user_id", user.id).maybeSingle(),
      supabase.from("knowledge_base_entries").select("id, title, content, tags, scripture_refs, tone").eq("user_id", user.id).order("created_at", { ascending: false }).limit(10),
    ]);

    const analysisData = {
      voiceProfile: vpResult.data,
      corrections: correctionsResult.data || [],
      evaluations: evalsResult.data || [],
      contrastivePairs: contrastiveResult.data || [],
      adaptiveProfile: adaptiveResult.data,
      kbEntries: kbResult.data || [],
    };

    const totalSamples = (analysisData.evaluations.length || 0) + (analysisData.corrections.length || 0) + (analysisData.kbEntries.length || 0);
    const context = buildAnalysisContext(analysisData);

    if (context.length < 100) {
      return new Response(JSON.stringify({
        ok: true,
        message: "Insufficient data for gap analysis. Upload more sermons or generate more outputs to build your gap profile.",
        gapProfile: null,
        block: "",
      }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    // ═══ AI ANALYSIS ═══
    const system = `You are the Voice Gap Engine for MinistryOS — a universal voice development intelligence system.

PURPOSE: Analyze ALL available data about a user's preaching/teaching voice and detect what is MISSING, UNDERDEVELOPED, OVERUSED, or STRUCTURALLY WEAK — WITHOUT erasing their identity.

You are NOT a voice matcher. You are a voice DEVELOPER.

VOICE MATCHING asks: "What does this user sound like now?"
VOICE DEVELOPMENT asks: "What is this user capable of sounding like when their natural voice is STRENGTHENED?"

═══ GAP CATEGORIES TO ANALYZE ═══

1. CONFRONTATION GAP — Does the user avoid pressure? State truth without exposing the issue? Remain too soft or descriptive?
2. CONCEPT DWELLING GAP — Does the user move too quickly? Introduce ideas without staying long enough? Resolve tension prematurely?
3. CONTRAST GAP — Does the user underuse contrast? Fail to separate false assumptions from real truth?
4. CADENCE GAP — Does the user lack sentence variation, impact lines, rhythm, pressure, or spoken feel?
5. PRESSURE BUILD GAP — Does the user explain without tightening? Lack escalation? Keep intensity flat?
6. REVELATION GAP — Does the user summarize more than uncover? Are ideas correct but not deep enough?
7. STRUCTURE GAP — Is flow loose, rushed, repetitive, or scattered?
8. APPLICATION GAP — Does the user apply too early, too late, too softly, or too generally?
9. DOCTRINAL ARTICULATION GAP — Does the user think correctly but not articulate doctrine clearly?

═══ CRITICAL RULES ═══
- Do NOT confuse AUTHENTIC STYLE with UNDERDEVELOPMENT
- A soft teacher is not "weak" — but a soft teacher who NEVER builds pressure HAS a gap
- A narrative communicator is not "unfocused" — but scattered structure IS a gap
- Someone who doesn't use aggressive confrontation is fine — someone who AVOIDS all diagnosis has a gap
- Look for REPEATED patterns across MULTIPLE samples, not isolated instances
- Distinguish between "this user chooses not to do X" and "this user can't do X well"
- Not every gap should be treated equally — prioritize what would most improve their voice

═══ SEVERITY LEVELS ═══
- "absent" — no detectable gap in this area
- "mild" — slight underdevelopment, mostly natural style
- "moderate" — noticeable pattern of weakness that could be improved
- "high" — significant gap that consistently weakens output

Return ONLY valid JSON:
{
  "confrontation_gap": "absent|mild|moderate|high",
  "concept_dwelling_gap": "absent|mild|moderate|high",
  "contrast_gap": "absent|mild|moderate|high",
  "cadence_gap": "absent|mild|moderate|high",
  "pressure_build_gap": "absent|mild|moderate|high",
  "revelation_gap": "absent|mild|moderate|high",
  "structure_gap": "absent|mild|moderate|high",
  "application_gap": "absent|mild|moderate|high",
  "doctrinal_articulation_gap": "absent|mild|moderate|high",
  "gap_confidence_scores": {
    "confrontation": 0.0-1.0,
    "concept_dwelling": 0.0-1.0,
    "contrast": 0.0-1.0,
    "cadence": 0.0-1.0,
    "pressure_build": 0.0-1.0,
    "revelation": 0.0-1.0,
    "structure": 0.0-1.0,
    "application": 0.0-1.0,
    "doctrinal_articulation": 0.0-1.0
  },
  "development_priority_order": ["highest_priority_gap", "second", "third"],
  "voice_strengths": ["list of detected strengths"],
  "voice_gaps_summary": ["list of gap descriptions"],
  "enhancement_recommendations": ["what to enhance and how"],
  "reasoning": "Brief explanation of why these gaps were detected"
}`;

    const userPrompt = `Analyze this user's voice data and detect gaps:\n\n${context}`;

    const raw = await callAI(ANTHROPIC_API_KEY, system, userPrompt);
    const analysis = safeParseJSON<any>(raw);

    console.log(`[VOICE GAP ENGINE] Analysis complete. Gaps detected: ${analysis.development_priority_order?.join(", ") || "none"}`);

    // Get existing gap profile development_mode (preserve user preference)
    const { data: existingProfile } = await supabase.from("voice_gap_profiles").select("development_mode").eq("user_id", user.id).maybeSingle();
    const existingMode = existingProfile?.development_mode || "light";

    // Upsert gap profile
    const gapProfileData = {
      user_id: user.id,
      confrontation_gap: analysis.confrontation_gap || "absent",
      concept_dwelling_gap: analysis.concept_dwelling_gap || "absent",
      contrast_gap: analysis.contrast_gap || "absent",
      cadence_gap: analysis.cadence_gap || "absent",
      pressure_build_gap: analysis.pressure_build_gap || "absent",
      revelation_gap: analysis.revelation_gap || "absent",
      structure_gap: analysis.structure_gap || "absent",
      application_gap: analysis.application_gap || "absent",
      doctrinal_articulation_gap: analysis.doctrinal_articulation_gap || "absent",
      gap_confidence_scores: analysis.gap_confidence_scores || {},
      development_priority_order: analysis.development_priority_order || [],
      development_mode: existingMode,
      gap_signals: [{
        timestamp: Date.now(),
        source: "full_analysis",
        strengths: analysis.voice_strengths || [],
        gaps: analysis.voice_gaps_summary || [],
        recommendations: analysis.enhancement_recommendations || [],
        reasoning: analysis.reasoning || "",
      }],
      total_samples_analyzed: totalSamples,
    };

    // Upsert
    const { data: existing } = await supabase.from("voice_gap_profiles").select("id").eq("user_id", user.id).maybeSingle();
    if (existing) {
      await supabase.from("voice_gap_profiles").update(gapProfileData).eq("user_id", user.id);
    } else {
      await supabase.from("voice_gap_profiles").insert(gapProfileData);
    }

    // Build the development block
    const block = buildGapDevelopmentBlock(gapProfileData, existingMode);

    return new Response(JSON.stringify({
      ok: true,
      gapProfile: gapProfileData,
      block,
      strengths: analysis.voice_strengths || [],
      gaps: analysis.voice_gaps_summary || [],
      recommendations: analysis.enhancement_recommendations || [],
      reasoning: analysis.reasoning || "",
    }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
  } catch (e: any) {
    console.error("[VOICE GAP ENGINE] Error:", e.message);
    return new Response(JSON.stringify({ error: e.message }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  }
}));
