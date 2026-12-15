import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";
import { withCredits } from "../_shared/credits.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

// Plan check and rate limit, at 0 credits (migration 20261215100000_background_metering.sql).
const metered = (h: (req: Request) => Response | Promise<Response>) => withCredits(corsHeaders, "sermon_learning", h);


const ANTHROPIC_API_URL = "https://api.anthropic.com/v1/messages";
const ANTHROPIC_VERSION = "2023-06-01";
const MODEL_DEEP = "claude-sonnet-5-5";

// ═══════════════════════════════════════════════════════════════
// AI CALL
// ═══════════════════════════════════════════════════════════════

async function callAI(apiKey: string, system: string, user: string, model = MODEL_DEEP, maxTokens = 8192): Promise<string> {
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
      system,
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
  const clean = text.trim();
  const start = Math.min(
    ...[clean.indexOf("{"), clean.indexOf("[")].filter(i => i >= 0)
  );
  const end = Math.max(clean.lastIndexOf("}"), clean.lastIndexOf("]"));
  if (start >= 0 && end > start) {
    try { return JSON.parse(clean.slice(start, end + 1)); } catch {}
  }
  return JSON.parse(clean);
}

// ═══════════════════════════════════════════════════════════════
// CORRECTION CLASSIFICATION SYSTEM PROMPT
// ═══════════════════════════════════════════════════════════════

const CLASSIFICATION_PROMPT = `You are the Correction Memory Classifier for Ministry OS — an Apostolic Bible ministry platform.

Your job is to analyze user feedback on AI-generated output and classify it into structured correction records.

ALLOWED error_type VALUES:
- generic_entry — output was too generic / template-like
- wrong_thinking_pattern — system used wrong reasoning approach
- theological_drift — doctrinal misalignment (especially Trinitarian drift)
- too_shallow — surface-level, missed depth
- missed_framework — failed to use correct governing law / framework
- wrong_intensity — tone intensity was off (too much or too little)
- wrong_transition — transitions felt wrong
- not_my_voice — didn't sound like the user's voice
- wrong_doctrinal_implication — drew wrong doctrinal conclusion
- wrong_opening_posture — opening approach was wrong
- weak_revelation — revelation depth was insufficient
- wrong_application_logic — application was misguided

ALLOWED artifact_type VALUES:
- opening, insight, study, message_section, doctrinal_output, full_sermon, smart_insight, study_tab_output, altar_call

IMPORTANT:
- If user says something positive (approval), set is_approval=true and error_type="approved_pattern"
- Extract the preferred_pattern — what the system SHOULD do instead
- Determine which engines need to learn from this correction
- Set confidence 0.0-1.0 based on how clear the correction signal is

Return ONLY valid JSON:
{
  "error_type": "one of the allowed values",
  "artifact_type": "one of the allowed values",
  "correction_text": "summary of what went wrong or what was approved",
  "preferred_pattern": "what the system should do instead / preserve",
  "applicable_engines": ["engine names that need to learn"],
  "confidence": 0.0-1.0,
  "is_approval": false,
  "should_create_benchmark": false,
  "benchmark_suggestion": null
}`;

// ═══════════════════════════════════════════════════════════════
// REVISION COMPARISON PROMPT
// ═══════════════════════════════════════════════════════════════

const REVISION_COMPARISON_PROMPT = `You are the Revision Comparison Engine. The user revised AI-generated output. Compare original vs revised to extract what changed and why.

Analyze:
1. What sections changed
2. What was removed (signals rejection)
3. What was added (signals preference)
4. What was rephrased (signals voice/tone correction)
5. Classify the type of correction

Return ONLY valid JSON:
{
  "changes_summary": "brief description of what changed",
  "error_type": "classified error type",
  "artifact_type": "which part was corrected",
  "correction_text": "what the system got wrong",
  "preferred_pattern": "what the user prefers",
  "applicable_engines": ["engines that need to learn"],
  "confidence": 0.0-1.0,
  "is_approval": false,
  "sections_changed": ["list of section types changed"],
  "should_create_benchmark": false
}`;

// ═══════════════════════════════════════════════════════════════
// MAIN HANDLER
// ═══════════════════════════════════════════════════════════════

serve(metered(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const body = await req.json();
    const action = body.action || "submit";
    const ANTHROPIC_API_KEY = Deno.env.get("ANTHROPIC_API_KEY");
    const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
    const SUPABASE_ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY")!;

    if (!ANTHROPIC_API_KEY) throw new Error("ANTHROPIC_API_KEY not configured");

    const authHeader = req.headers.get("authorization") || "";
    const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      global: { headers: { authorization: authHeader } },
    });

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error("Authentication required");

    // ─── ACTION: SUBMIT FEEDBACK ───
    if (action === "submit") {
      return await handleSubmit(body, user.id, ANTHROPIC_API_KEY, supabase);
    }

    // ─── ACTION: COMPARE REVISIONS ───
    if (action === "compare_revision") {
      return await handleRevisionComparison(body, user.id, ANTHROPIC_API_KEY, supabase);
    }

    // ─── ACTION: SUBMIT QUICK FEEDBACK (pre-classified) ───
    if (action === "quick_feedback") {
      return await handleQuickFeedback(body, user.id, supabase);
    }

    // ─── ACTION: SUBMIT APPROVAL ───
    if (action === "approve") {
      return await handleApproval(body, user.id, supabase);
    }

    // ─── ACTION: GET RECENT CORRECTIONS ───
    if (action === "get_recent") {
      const { data } = await supabase
        .from("correction_memory")
        .select("*")
        .eq("active", true)
        .order("created_at", { ascending: false })
        .limit(body.limit || 20);
      return jsonResponse({ corrections: data || [] });
    }

    // ─── ACTION: GET CORRECTION STATS ───
    if (action === "get_stats") {
      return await handleGetStats(user.id, supabase);
    }

    throw new Error(`Unknown action: ${action}`);
  } catch (e: any) {
    console.error("[CORRECTION-INGESTION] Error:", e);
    return new Response(
      JSON.stringify({ error: e.message || "Correction ingestion failed" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
}));

// ═══════════════════════════════════════════════════════════════
// SUBMIT — Full AI-classified correction
// ═══════════════════════════════════════════════════════════════

async function handleSubmit(
  body: Record<string, any>,
  userId: string,
  apiKey: string,
  supabase: any,
) {
  const {
    feedback_text,
    original_output,
    revised_output,
    artifact_type,
    target_section,
    source_feature,
    scripture_refs,
    sermon_id,
    input_id,
  } = body;

  if (!feedback_text && !revised_output) {
    throw new Error("Either feedback_text or revised_output is required");
  }

  // Step 1: Classify the correction using AI
  const userPrompt = [
    `USER FEEDBACK: ${feedback_text || "User revised the output (see revision comparison)"}`,
    artifact_type ? `ARTIFACT TYPE HINT: ${artifact_type}` : "",
    target_section ? `TARGET SECTION: ${target_section}` : "",
    original_output ? `ORIGINAL OUTPUT (first 500 chars): ${original_output.slice(0, 500)}` : "",
    revised_output ? `REVISED OUTPUT (first 500 chars): ${revised_output.slice(0, 500)}` : "",
    scripture_refs?.length ? `SCRIPTURE REFS: ${scripture_refs.join(", ")}` : "",
  ].filter(Boolean).join("\n");

  let classification: any;
  try {
    const raw = await callAI(apiKey, CLASSIFICATION_PROMPT, userPrompt);
    classification = safeParseJSON(raw);
  } catch (e: any) {
    // Fallback classification
    classification = {
      error_type: "generic_entry",
      artifact_type: artifact_type || "full_sermon",
      correction_text: feedback_text || "User revised output",
      preferred_pattern: null,
      applicable_engines: ["draft_engine"],
      confidence: 0.5,
      is_approval: false,
      should_create_benchmark: false,
    };
  }

  // Step 2: Store the structured correction
  const correctionRecord = {
    user_id: userId,
    correction_type: classification.error_type,
    artifact_type: classification.artifact_type || artifact_type || "full_sermon",
    correction_text: classification.correction_text || feedback_text,
    preferred_pattern: classification.preferred_pattern,
    applicable_engines: classification.applicable_engines || ["draft_engine"],
    confidence_level: classification.confidence || 0.7,
    is_approval: classification.is_approval || false,
    source_type: "user_feedback",
    source_feature: source_feature || "sermon_builder",
    related_scripture_refs: scripture_refs || [],
    original_output: original_output?.slice(0, 2000) || null,
    revised_output: revised_output?.slice(0, 2000) || null,
    source_output_id: sermon_id || input_id || null,
    context: target_section || null,
    active: true,
  };

  const { data: correction, error } = await supabase
    .from("correction_memory")
    .insert(correctionRecord)
    .select()
    .single();

  if (error) throw new Error(`Failed to store correction: ${error.message}`);

  // Step 3: Optionally create benchmark from strong correction
  let benchmarkCreated = false;
  if (classification.should_create_benchmark && classification.confidence >= 0.8 && revised_output) {
    try {
      await supabase.from("benchmark_library").insert({
        title: `Correction-derived: ${classification.correction_text?.slice(0, 50)}`,
        category: "correction_pair",
        content: JSON.stringify({
          wrong_output: original_output?.slice(0, 1000),
          corrected_output: revised_output?.slice(0, 1000),
          why_the_first_failed: classification.correction_text,
          what_engine_should_learn: classification.preferred_pattern,
        }),
        scripture_refs: scripture_refs || [],
        tags: [classification.error_type, classification.artifact_type],
        is_system: false,
        user_id: userId,
        sensitivity_level: "normal",
        source_type: "correction_memory_derived",
        applies_to_engines: classification.applicable_engines || [],
      });
      benchmarkCreated = true;
    } catch (e: any) {
      console.error("Benchmark creation failed:", e);
    }
  }

  return jsonResponse({
    ok: true,
    correction_id: correction?.id,
    classification,
    benchmark_created: benchmarkCreated,
  });
}

// ═══════════════════════════════════════════════════════════════
// COMPARE REVISION — Automated diff-based correction
// ═══════════════════════════════════════════════════════════════

async function handleRevisionComparison(
  body: Record<string, any>,
  userId: string,
  apiKey: string,
  supabase: any,
) {
  const { original_output, revised_output, source_feature, scripture_refs, sermon_id } = body;

  if (!original_output || !revised_output) {
    throw new Error("Both original_output and revised_output are required");
  }

  // Use AI to compare and classify
  const userPrompt = `ORIGINAL OUTPUT:\n${original_output.slice(0, 1500)}\n\nREVISED OUTPUT:\n${revised_output.slice(0, 1500)}`;

  let comparison: any;
  try {
    const raw = await callAI(apiKey, REVISION_COMPARISON_PROMPT, userPrompt);
    comparison = safeParseJSON(raw);
  } catch {
    comparison = {
      changes_summary: "User made revisions to the output",
      error_type: "not_my_voice",
      artifact_type: "full_sermon",
      correction_text: "User revised the generated output",
      preferred_pattern: null,
      applicable_engines: ["voice_realization_engine", "draft_engine"],
      confidence: 0.6,
      sections_changed: [],
    };
  }

  // Store the correction record
  const { data: correction, error } = await supabase
    .from("correction_memory")
    .insert({
      user_id: userId,
      correction_type: comparison.error_type || "not_my_voice",
      artifact_type: comparison.artifact_type || "full_sermon",
      correction_text: comparison.correction_text || comparison.changes_summary,
      preferred_pattern: comparison.preferred_pattern,
      applicable_engines: comparison.applicable_engines || ["draft_engine"],
      confidence_level: comparison.confidence || 0.7,
      is_approval: false,
      source_type: "revision_comparison",
      source_feature: source_feature || "sermon_builder",
      related_scripture_refs: scripture_refs || [],
      original_output: original_output.slice(0, 2000),
      revised_output: revised_output.slice(0, 2000),
      source_output_id: sermon_id || null,
      active: true,
    })
    .select()
    .single();

  if (error) throw new Error(`Failed to store revision correction: ${error.message}`);

  return jsonResponse({
    ok: true,
    correction_id: correction?.id,
    comparison,
  });
}

// ═══════════════════════════════════════════════════════════════
// QUICK FEEDBACK — Pre-classified feedback tags
// ═══════════════════════════════════════════════════════════════

async function handleQuickFeedback(
  body: Record<string, any>,
  userId: string,
  supabase: any,
) {
  const { feedback_tag, target_section, source_feature, sermon_id, scripture_refs } = body;

  // Map quick feedback tags to correction types
  const tagMap: Record<string, { type: string; engines: string[]; text: string }> = {
    too_generic: { type: "generic_entry", engines: ["draft_engine", "meaning_extraction_engine"], text: "Output was too generic / template-like" },
    not_my_voice: { type: "not_my_voice", engines: ["voice_realization_engine"], text: "Output doesn't sound like my voice" },
    too_shallow: { type: "too_shallow", engines: ["revelation_engine", "meaning_extraction_engine"], text: "Output was too surface-level" },
    wrong_doctrine: { type: "theological_drift", engines: ["doctrinal_integrity_filter", "high_sensitivity_mode"], text: "Doctrinal alignment was wrong" },
    wrong_opening: { type: "wrong_opening_posture", engines: ["message_architecture_engine", "draft_engine"], text: "Opening approach was wrong" },
    too_fast: { type: "wrong_transition", engines: ["message_architecture_engine", "draft_engine"], text: "Moved through concepts too quickly" },
    weak_revelation: { type: "weak_revelation", engines: ["revelation_engine"], text: "Revelation depth was insufficient" },
    too_intense: { type: "wrong_intensity", engines: ["voice_realization_engine", "draft_engine"], text: "Intensity level was too high" },
    missed_framework: { type: "missed_framework", engines: ["preaching_mind_engine", "revelation_engine"], text: "Failed to use correct governing framework" },
    wrong_application: { type: "wrong_application_logic", engines: ["message_architecture_engine", "draft_engine"], text: "Application logic was wrong" },
    feels_right: { type: "approved_pattern", engines: ["draft_engine", "voice_realization_engine"], text: "This output feels right — preserve this pattern" },
    sounds_like_me: { type: "approved_pattern", engines: ["voice_realization_engine"], text: "This sounds like my voice — preserve this" },
    good_doctrine: { type: "approved_pattern", engines: ["doctrinal_integrity_filter"], text: "Doctrinal handling was correct" },
    good_depth: { type: "approved_pattern", engines: ["revelation_engine", "meaning_extraction_engine"], text: "Depth and insight level was excellent" },
  };

  const mapping = tagMap[feedback_tag] || {
    type: "generic_entry",
    engines: ["draft_engine"],
    text: `User tagged: ${feedback_tag}`,
  };

  const isApproval = feedback_tag === "feels_right" || feedback_tag === "sounds_like_me" || feedback_tag === "good_doctrine" || feedback_tag === "good_depth";

  const { data: correction, error } = await supabase
    .from("correction_memory")
    .insert({
      user_id: userId,
      correction_type: mapping.type,
      artifact_type: target_section || "full_sermon",
      correction_text: mapping.text,
      applicable_engines: mapping.engines,
      confidence_level: 0.8,
      is_approval: isApproval,
      source_type: "quick_feedback",
      source_feature: source_feature || "sermon_builder",
      related_scripture_refs: scripture_refs || [],
      source_output_id: sermon_id || null,
      context: target_section || null,
      active: true,
    })
    .select()
    .single();

  if (error) throw new Error(`Failed to store quick feedback: ${error.message}`);

  return jsonResponse({
    ok: true,
    correction_id: correction?.id,
    is_approval: isApproval,
    type: mapping.type,
  });
}

// ═══════════════════════════════════════════════════════════════
// APPROVE — Store positive pattern approval
// ═══════════════════════════════════════════════════════════════

async function handleApproval(
  body: Record<string, any>,
  userId: string,
  supabase: any,
) {
  const { approved_text, artifact_type, source_feature, sermon_id, scripture_refs, notes } = body;

  const { data: correction, error } = await supabase
    .from("correction_memory")
    .insert({
      user_id: userId,
      correction_type: "approved_pattern",
      artifact_type: artifact_type || "full_sermon",
      correction_text: notes || "User approved this output — preserve this pattern",
      preferred_pattern: approved_text?.slice(0, 2000) || null,
      applicable_engines: ["draft_engine", "voice_realization_engine", "message_architecture_engine"],
      confidence_level: 0.9,
      is_approval: true,
      source_type: "user_approval",
      source_feature: source_feature || "sermon_builder",
      related_scripture_refs: scripture_refs || [],
      original_output: approved_text?.slice(0, 2000) || null,
      source_output_id: sermon_id || null,
      active: true,
    })
    .select()
    .single();

  if (error) throw new Error(`Failed to store approval: ${error.message}`);

  // Strengthen related benchmarks
  if (scripture_refs?.length) {
    try {
      for (const ref of scripture_refs.slice(0, 3)) {
        await supabase
          .from("benchmark_library")
          .update({ confidence_score: 1.0 })
          .contains("scripture_refs", [ref]);
      }
    } catch {}
  }

  return jsonResponse({
    ok: true,
    correction_id: correction?.id,
    is_approval: true,
  });
}

// ═══════════════════════════════════════════════════════════════
// GET STATS — Correction analytics
// ═══════════════════════════════════════════════════════════════

async function handleGetStats(userId: string, supabase: any) {
  const { data: corrections } = await supabase
    .from("correction_memory")
    .select("correction_type, artifact_type, applicable_engines, is_approval, created_at")
    .eq("active", true)
    .order("created_at", { ascending: false })
    .limit(100);

  if (!corrections?.length) {
    return jsonResponse({ total: 0, by_type: {}, by_engine: {}, by_artifact: {}, approvals: 0, corrections_count: 0 });
  }

  const byType: Record<string, number> = {};
  const byEngine: Record<string, number> = {};
  const byArtifact: Record<string, number> = {};
  let approvals = 0;

  for (const c of corrections) {
    byType[c.correction_type] = (byType[c.correction_type] || 0) + 1;
    byArtifact[c.artifact_type] = (byArtifact[c.artifact_type] || 0) + 1;
    if (c.is_approval) approvals++;
    for (const eng of (c.applicable_engines || [])) {
      byEngine[eng] = (byEngine[eng] || 0) + 1;
    }
  }

  return jsonResponse({
    total: corrections.length,
    by_type: byType,
    by_engine: byEngine,
    by_artifact: byArtifact,
    approvals,
    corrections_count: corrections.length - approvals,
    most_corrected_engine: Object.entries(byEngine).sort(([,a],[,b]) => (b as number) - (a as number))[0]?.[0] || null,
    most_common_error: Object.entries(byType).filter(([k]) => k !== "approved_pattern").sort(([,a],[,b]) => (b as number) - (a as number))[0]?.[0] || null,
  });
}

function jsonResponse(data: any) {
  return new Response(JSON.stringify(data), {
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}
