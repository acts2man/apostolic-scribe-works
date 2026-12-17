import { withMeter } from "../_shared/meter.ts";
import { onlyFromOurServer } from "../_shared/credits.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

// ═══════════════════════════════════════════════════════════════
//  KINGDOM OS — SYSTEM SELF-AUDIT ENGINE
//  Diagnostic layer: verifies architecture compliance,
//  reasoning depth, voice fidelity, and generic drift.
//  NOT user-facing. Internal diagnostic only.
// ═══════════════════════════════════════════════════════════════

const ANTHROPIC_API_URL = "https://api.anthropic.com/v1/messages";
const ANTHROPIC_VERSION = "2023-06-01";
const MODEL = "claude-sonnet-5-5";
const MODEL_DEEP = MODEL;

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

interface AuditCategory {
  category: string;
  status: "pass" | "partial" | "fail";
  explanation: string;
  what_went_wrong: string | null;
  what_should_have_happened: string | null;
}

interface AuditVerdict {
  fidelity_score: number;
  voice_similarity: number;
  structural_accuracy: number;
  depth_accuracy: number;
  cadence_authenticity: number;
}

interface AuditResult {
  categories: AuditCategory[];
  critical_failures: string[];
  root_causes: Record<string, string>;
  verdict: AuditVerdict;
}

async function callAI(apiKey: string, system: string, user: string, model = MODEL, maxTokens = 6000): Promise<string> {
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



function extractJSON(text: string): any {
  let clean = text.trim();
  if (clean.startsWith("```")) clean = clean.replace(/^```(?:json)?\s*/, "").replace(/\s*```$/, "");
  const s = clean.indexOf("{");
  const e = clean.lastIndexOf("}");
  if (s >= 0 && e > s) clean = clean.slice(s, e + 1);
  return JSON.parse(clean);
}

const AUDIT_SYSTEM_PROMPT = `You are the MinistryOS System Self-Audit Engine — an internal diagnostic tool that evaluates whether the AI system executed its full architecture correctly.

You are NOT evaluating quality alone. You are evaluating COMPLIANCE with the designed reasoning pipeline.

You will receive:
1. The final output (sermon/study/message)
2. Pipeline metadata (engines_executed, engines_skipped, governance decisions)
3. The user's voice profile (if available)
4. The user's preaching mind profile (if available)

EVALUATE THESE 10 CATEGORIES — be STRICT, not generous:

1. MEANING_EXTRACTION: Did the system correctly identify the core burden? Or did it generalize?
2. GOVERNING_TRUTH_PRESERVATION: Did the system preserve the core law/principle? Or reduce it to a general spiritual idea?
3. REVELATION_DEPTH: Did the output uncover something? Or explain what is already obvious?
4. CONCEPT_DWELLING: Did the system stay inside the main idea long enough? Or move too quickly between points?
5. REASONING_STRUCTURE: Did the message build logically from cause → effect? Or drift into disconnected explanations?
6. PREACHING_MIND_FIDELITY: Does this reflect how the user actually builds? Or does it sound like a generic preacher?
7. CADENCE_AUTHENTICITY: Does the rhythm match the user's real delivery? Punch lines, pressure points, variation? Or smooth and even?
8. PRESSURE_CONVICTION_BUILD: Does the message tighten and press truth? Or remain informational?
9. DOCTRINAL_INTEGRITY: Is the interpretation text-driven? Or are there subtle imported assumptions? Any Trinitarian drift?
10. GENERIC_DRIFT_DETECTION: Where did the system fall into devotional language, filler transitions, soft encouragement, cliché phrasing?

For each category return: { category, status: "pass"|"partial"|"fail", explanation, what_went_wrong (null if pass), what_should_have_happened (null if pass) }

CRITICAL FAILURE FLAGS — flag these as HIGH PRIORITY:
- Loss of governing law
- Generic sermon language inserted
- Premature application
- Shallow explanation of deep concept
- Loss of user thinking pattern
- Doctrinal weakening
- Cadence smoothing (loss of punch)

ROOT CAUSE IDENTIFICATION — for each failure, identify which engine likely failed:
- meaning_extraction, revelation_engine, message_architecture, preaching_mind_engine, cadence_layer, doctrinal_filter, voice_realization, draft_engine

FINAL VERDICT — provide scores (0-100):
- fidelity_score: overall faithfulness to designed architecture
- voice_similarity: how closely this matches the user's true voice
- structural_accuracy: how well the structure follows the architecture
- depth_accuracy: how deep the reasoning went
- cadence_authenticity: how authentic the rhythm and delivery feel

SCORING RULES:
- Do NOT be generous. Do NOT reward outputs that are merely "good."
- Penalize generic behavior HEAVILY.
- Prioritize faithfulness over readability.
- An output that reads well but sounds generic should score LOW.
- If engines were skipped, that is an automatic penalty.

Return valid JSON with this exact shape:
{
  "categories": [ { "category": "...", "status": "...", "explanation": "...", "what_went_wrong": "...", "what_should_have_happened": "..." } ],
  "critical_failures": ["..."],
  "root_causes": { "failure_description": "engine_name" },
  "verdict": { "fidelity_score": N, "voice_similarity": N, "structural_accuracy": N, "depth_accuracy": N, "cadence_authenticity": N }
}`;

serve(withMeter(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const ANTHROPIC_API_KEY = Deno.env.get("ANTHROPIC_API_KEY");
    if (!ANTHROPIC_API_KEY) throw new Error("ANTHROPIC_API_KEY not configured");

    const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
    const SUPABASE_ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY")!;
    const authHeader = req.headers.get("Authorization") || "";

    const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      global: { headers: { Authorization: authHeader } },
    });

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error("Not authenticated");
    // The orchestrator's background audit (already paid for), or an admin running one
    // from Admin -> Audit. Anyone else calling directly would run the model for free.
    if (onlyFromOurServer(req, corsHeaders)) {
      const { data: staff } = await supabase.from("user_roles").select("role").eq("user_id", user.id).in("role", ["admin", "owner"]);
      if (!staff?.length) {
        return new Response(JSON.stringify({ ok: false, error: "Not authorized" }), { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }
    }

    const body = await req.json();
    const { output, output_type, output_id, pipeline_metadata } = body;

    if (!output) throw new Error("No output provided for audit");

    // Fetch voice profile for comparison
    const { data: voiceProfile } = await supabase
      .from("voice_profiles")
      .select("core_identity, tone_profile, cadence_profile, structural_profile, preaching_mind, phrasebook, confidence_stage")
      .eq("user_id", user.id)
      .maybeSingle();

    // Build the audit input
    const outputText = typeof output === "string" ? output : JSON.stringify(output);
    const pipelineInfo = pipeline_metadata ? JSON.stringify(pipeline_metadata) : "No pipeline metadata available";
    const voiceInfo = voiceProfile ? JSON.stringify(voiceProfile) : "No voice profile available — score voice_similarity and cadence_authenticity as 0 (cannot evaluate without profile)";

    const userPrompt = `
=== OUTPUT TO AUDIT (type: ${output_type || "sermon"}) ===
${outputText.slice(0, 8000)}

=== PIPELINE METADATA ===
${pipelineInfo}

=== USER VOICE PROFILE ===
${voiceInfo}

Perform the full 10-category audit now. Be strict. Do not be generous.`;

    const rawResult = await callAI(ANTHROPIC_API_KEY, AUDIT_SYSTEM_PROMPT, userPrompt);
    const auditResult: AuditResult = extractJSON(rawResult);

    // Validate structure
    if (!auditResult.categories || !auditResult.verdict) {
      throw new Error("Audit returned invalid structure");
    }

    // Store audit result
    const { error: insertError } = await supabase.from("system_audits").insert({
      user_id: user.id,
      output_id: output_id || null,
      output_type: output_type || "sermon",
      audit_categories: auditResult.categories,
      critical_failures: auditResult.critical_failures || [],
      root_causes: auditResult.root_causes || {},
      verdict: auditResult.verdict,
      engines_executed: pipeline_metadata?.engines_executed || [],
      engines_skipped: pipeline_metadata?.engines_skipped || [],
      raw_output_snapshot: outputText.slice(0, 5000),
    });

    if (insertError) console.error("[AUDIT] Failed to store audit:", insertError);

    return new Response(JSON.stringify({ ok: true, audit: auditResult }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e: any) {
    console.error("[SYSTEM-AUDIT] Error:", e);
    return new Response(
      JSON.stringify({ ok: false, error: e.message || "Audit failed" }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
}));
