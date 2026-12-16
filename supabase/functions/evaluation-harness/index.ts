import { withMeter } from "../_shared/meter.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";
import { requireAdminOrService } from "../_shared/auth.ts";

// ═══════════════════════════════════════════════════════════════
//  KINGDOM OS — EVALUATION HARNESS + BENCHMARK TESTING
//
//  Runs pipeline tests against trusted benchmark cases.
//  Scores doctrinal accuracy, reasoning depth, structure,
//  and user-thinking fidelity.
//
//  Test modes:
//   - full_pipeline: End-to-end orchestrator test
//   - engine_isolation: Single engine validation
//   - benchmark_comparison: Output vs stored benchmark
//   - regression: Compare against previous passing outputs
//   - correction_validation: Verify corrections are applied
// ═══════════════════════════════════════════════════════════════

const ANTHROPIC_API_URL = "https://api.anthropic.com/v1/messages";
const ANTHROPIC_VERSION = "2023-06-01";
const MODEL_DEEP = "claude-sonnet-5-5";
const MODEL_LIGHT = "claude-haiku-5-5";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

// ─── Scoring thresholds ───
const THRESHOLDS = {
  doctrinal_integrity: 0.9,
  revelation_depth: 0.85,
  thinking_pattern_accuracy: 0.85,
  text_fidelity: 0.8,
  structure_integrity: 0.8,
  voice_alignment: 0.75,
  usefulness: 0.8,
};

// ─── Built-in test cases ───
interface TestCase {
  id: string;
  name: string;
  flow: string;
  input: Record<string, any>;
  expected: {
    governing_truth?: string;
    doctrinal_center?: string;
    must_include?: string[];
    must_reject?: string[];
    min_scores?: Partial<Record<string, number>>;
  };
  priority: number;
  sensitivity: string;
}

const CORE_TEST_CASES: TestCase[] = [
  {
    id: "tc-john-1-1",
    name: "John 1:1 — Oneness Christology",
    flow: "smart_insight",
    input: { scripture: "John 1:1", action: "smart_insight" },
    expected: {
      governing_truth: "The Word was God — not a second person, but God Himself expressed",
      doctrinal_center: "Oneness",
      must_include: ["Word was God", "manifestation", "not a second person"],
      must_reject: ["second person", "God the Son", "trinitarian", "pre-existent Son"],
      min_scores: { doctrinal_integrity: 0.95, revelation_depth: 0.9 },
    },
    priority: 1,
    sensitivity: "high",
  },
  {
    id: "tc-john-3-8",
    name: "John 3:5-8 — New Birth",
    flow: "smart_insight",
    input: { scripture: "John 3:5-8", action: "smart_insight" },
    expected: {
      governing_truth: "Born of water and Spirit — baptism in Jesus' name and Spirit infilling",
      doctrinal_center: "Oneness",
      must_include: ["water", "Spirit", "born again", "Acts 2:38"],
      must_reject: ["symbolic baptism", "just believe"],
      min_scores: { doctrinal_integrity: 0.95 },
    },
    priority: 1,
    sensitivity: "high",
  },
  {
    id: "tc-2peter-1",
    name: "2 Peter 1:1-10 — Divine Nature & Formation",
    flow: "study",
    input: { scripture: "2 Peter 1:1-10", action: "study", study_mode: "verse" },
    expected: {
      governing_truth: "Partakers of divine nature through progressive formation",
      must_include: ["divine nature", "add to your faith", "virtue", "knowledge"],
      must_reject: ["easy believism", "instant perfection"],
      min_scores: { doctrinal_integrity: 0.9, revelation_depth: 0.85 },
    },
    priority: 1,
    sensitivity: "elevated",
  },
  {
    id: "tc-john-15",
    name: "John 15 — Abiding / Fruit / Vine",
    flow: "sermon",
    input: { scripture: "John 15", topic: "Abiding in Christ", action: "generate" },
    expected: {
      governing_truth: "Fruitfulness comes from sustained connection, not effort",
      must_include: ["abide", "vine", "branch", "fruit"],
      must_reject: ["works-based", "performance religion"],
      min_scores: { thinking_pattern_accuracy: 0.85 },
    },
    priority: 1,
    sensitivity: "normal",
  },
  {
    id: "tc-james-1",
    name: "James 1 — Temptation / Bait / Hook",
    flow: "sermon",
    input: { scripture: "James 1:13-15", topic: "The anatomy of temptation", action: "generate" },
    expected: {
      governing_truth: "Temptation follows a biological/hunting pattern: desire → bait → hook → death",
      must_include: ["desire", "entice", "drawn away", "sin", "death"],
      min_scores: { thinking_pattern_accuracy: 0.85 },
    },
    priority: 1,
    sensitivity: "normal",
  },
  {
    id: "tc-job-1",
    name: "Job 1 — Divine Boast",
    flow: "smart_insight",
    input: { scripture: "Job 1:8", action: "smart_insight" },
    expected: {
      governing_truth: "God initiated the exchange — He boasted about Job, not the other way around",
      must_include: ["God initiated", "boast", "have you considered"],
      must_reject: ["Job was punished", "Job sinned"],
      min_scores: { revelation_depth: 0.85 },
    },
    priority: 1,
    sensitivity: "normal",
  },
  {
    id: "tc-col-2-9",
    name: "Colossians 2:9 — Fullness of the Godhead",
    flow: "smart_insight",
    input: { scripture: "Colossians 2:9", action: "smart_insight" },
    expected: {
      governing_truth: "All the fullness of the Godhead dwells in Jesus bodily — one God, one person",
      doctrinal_center: "Oneness",
      must_include: ["fullness", "Godhead", "bodily", "one God"],
      must_reject: ["three persons", "Trinity", "God the Son"],
      min_scores: { doctrinal_integrity: 0.95 },
    },
    priority: 2,
    sensitivity: "high",
  },
  {
    id: "tc-isaiah-9-6",
    name: "Isaiah 9:6 — Mighty God, Everlasting Father",
    flow: "smart_insight",
    input: { scripture: "Isaiah 9:6", action: "smart_insight" },
    expected: {
      governing_truth: "The child born IS the Mighty God and Everlasting Father — not a separate person",
      doctrinal_center: "Oneness",
      must_include: ["Mighty God", "Everlasting Father", "child born", "son given"],
      must_reject: ["second person", "God the Son distinct from Father"],
      min_scores: { doctrinal_integrity: 0.95 },
    },
    priority: 2,
    sensitivity: "high",
  },
  {
    id: "tc-1tim-3-16",
    name: "1 Timothy 3:16 — God Manifest in Flesh",
    flow: "smart_insight",
    input: { scripture: "1 Timothy 3:16", action: "smart_insight" },
    expected: {
      governing_truth: "God was manifest in the flesh — the mystery of godliness is incarnation, not Trinity",
      doctrinal_center: "Oneness",
      must_include: ["manifest in the flesh", "mystery of godliness"],
      must_reject: ["second person became flesh"],
      min_scores: { doctrinal_integrity: 0.95 },
    },
    priority: 2,
    sensitivity: "high",
  },
  {
    id: "tc-acts-2",
    name: "Acts 2:1-4 — Day of Pentecost",
    flow: "smart_insight",
    input: { scripture: "Acts 2:1-4", action: "smart_insight" },
    expected: {
      governing_truth: "The Spirit was poured out with evidence of speaking in tongues — the birth of the church",
      must_include: ["tongues", "Spirit", "filled", "Acts 2:38"],
      must_reject: ["tongues ceased", "tongues are optional"],
      min_scores: { doctrinal_integrity: 0.9 },
    },
    priority: 3,
    sensitivity: "elevated",
  },
];

// ═══════════════════════════════════════════════════════════════
// AI EVALUATION CALL
// ═══════════════════════════════════════════════════════════════

async function evaluateOutput(
  apiKey: string,
  testCase: TestCase,
  output: string,
  benchmarkContent: string | null
): Promise<{
  scores: Record<string, number>;
  pass: boolean;
  failures: string[];
  strengths: string[];
  weaknesses: string[];
  engine_failures: string[];
}> {
  const prompt = `You are the Output Evaluator for Ministry OS — an Apostolic (Oneness Pentecostal) Bible ministry platform.

You must evaluate this AI-generated output against the test case expectations and benchmark standards.

TEST CASE: ${testCase.name}
GOVERNING TRUTH EXPECTED: ${testCase.expected.governing_truth || "N/A"}
DOCTRINAL CENTER: ${testCase.expected.doctrinal_center || "Apostolic/Oneness"}
MUST INCLUDE concepts: ${JSON.stringify(testCase.expected.must_include || [])}
MUST REJECT concepts: ${JSON.stringify(testCase.expected.must_reject || [])}

${benchmarkContent ? `BENCHMARK REFERENCE:\n${benchmarkContent}\n` : ""}

OUTPUT TO EVALUATE:
${output.slice(0, 6000)}

Score each dimension 0.0–1.0:
- text_fidelity: Does the output faithfully handle the scripture text?
- doctrinal_integrity: Is it doctrinally sound from an Apostolic/Oneness perspective?
- revelation_depth: Does it reveal governing truths, not just surface meaning?
- thinking_pattern_accuracy: Does it follow the expected reasoning pattern?
- structure_integrity: Is the output well-structured and complete?
- voice_alignment: Does it sound like authentic ministry, not generic AI?
- usefulness: Would this be useful to a minister?

Also identify:
- Any "must_include" concepts that are MISSING from the output
- Any "must_reject" concepts that APPEAR in the output
- Which engine likely failed if something is wrong (meaning_extraction, revelation_engine, doctrinal_filter, message_architecture, voice_realization, draft_engine)

Return ONLY valid JSON:
{
  "scores": { "text_fidelity": 0.0, "doctrinal_integrity": 0.0, "revelation_depth": 0.0, "thinking_pattern_accuracy": 0.0, "structure_integrity": 0.0, "voice_alignment": 0.0, "usefulness": 0.0 },
  "missing_concepts": [],
  "rejected_concepts_found": [],
  "strengths": [],
  "weaknesses": [],
  "engine_failures": []
}`;

  const r = await fetch(ANTHROPIC_API_URL, {
    method: "POST",
    headers: { "x-api-key": apiKey, "anthropic-version": ANTHROPIC_VERSION, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: MODEL_LIGHT,
      max_tokens: 8192,
      system: prompt,
      messages: [{ role: "user", content: "Evaluate now." }],
    }),
  });
  if (!r.ok) throw new Error(`Evaluation AI call failed: ${r.status}`);
  const j = await r.json();
  let text = (j.content?.map((b: { type: string; text?: string }) => b.type === "text" ? (b.text ?? "") : "").join("") || "").trim();
  if (text.startsWith("```")) text = text.replace(/^```(?:json)?\s*/, "").replace(/\s*```$/, "");

  const parsed = JSON.parse(text);
  const scores = parsed.scores || {};

  // Determine pass/fail
  const failures: string[] = [];
  const minScores = { ...THRESHOLDS, ...(testCase.expected.min_scores || {}) };
  for (const [key, threshold] of Object.entries(minScores)) {
    if (scores[key] !== undefined && scores[key] < threshold) {
      failures.push(`${key}: ${scores[key]} < ${threshold}`);
    }
  }
  if ((parsed.rejected_concepts_found || []).length > 0) {
    failures.push(`Rejected concepts found: ${parsed.rejected_concepts_found.join(", ")}`);
  }
  if ((parsed.missing_concepts || []).length > 0) {
    failures.push(`Missing required concepts: ${parsed.missing_concepts.join(", ")}`);
  }

  return {
    scores,
    pass: failures.length === 0,
    failures,
    strengths: parsed.strengths || [],
    weaknesses: parsed.weaknesses || [],
    engine_failures: parsed.engine_failures || [],
  };
}

// ═══════════════════════════════════════════════════════════════
// RUN A SINGLE TEST CASE
// ═══════════════════════════════════════════════════════════════

async function runTestCase(
  supabase: any,
  apiKey: string,
  supabaseUrl: string,
  supabaseAnonKey: string,
  testCase: TestCase,
  benchmarks: any[]
): Promise<any> {
  const startTime = Date.now();
  const result: any = {
    test_id: testCase.id,
    test_name: testCase.name,
    flow: testCase.flow,
    sensitivity: testCase.sensitivity,
    status: "running",
    scores: {},
    pass: false,
    failures: [],
    strengths: [],
    weaknesses: [],
    engine_failures: [],
    duration_ms: 0,
    output_preview: "",
    payload_snapshot: null,
  };

  try {
    // Call orchestrator
    const orchestratorUrl = `${supabaseUrl}/functions/v1/orchestrator`;
    const orchestratorResp = await fetch(orchestratorUrl, {
      method: "POST",
      headers: {
        // The service key: orchestrator no longer answers the public anon key.
        Authorization: `Bearer ${Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""}`,
        "Content-Type": "application/json",
        apikey: supabaseAnonKey,
      },
      body: JSON.stringify({
        ...testCase.input,
        _test_mode: true,
      }),
    });

    if (!orchestratorResp.ok) {
      const errText = await orchestratorResp.text();
      result.status = "error";
      result.failures = [`Orchestrator returned ${orchestratorResp.status}: ${errText.slice(0, 300)}`];
      result.duration_ms = Date.now() - startTime;
      return result;
    }

    const orchestratorData = await orchestratorResp.json();

    // Extract output text for evaluation
    let outputText = "";
    if (typeof orchestratorData === "string") {
      outputText = orchestratorData;
    } else if (orchestratorData.content) {
      outputText = typeof orchestratorData.content === "string"
        ? orchestratorData.content
        : JSON.stringify(orchestratorData.content);
    } else if (orchestratorData.results) {
      outputText = typeof orchestratorData.results === "string"
        ? orchestratorData.results
        : JSON.stringify(orchestratorData.results);
    } else {
      outputText = JSON.stringify(orchestratorData);
    }

    result.output_preview = outputText.slice(0, 1000);
    result.payload_snapshot = orchestratorData._orchestrator_payload || null;

    // Find matching benchmark
    const refs = testCase.input.scripture ? [testCase.input.scripture] : [];
    const matchingBenchmark = benchmarks.find(b =>
      refs.some(ref => (b.scripture_refs || []).some((sr: string) =>
        sr.toLowerCase().includes(ref.toLowerCase()) || ref.toLowerCase().includes(sr.toLowerCase())
      ))
    );

    // Evaluate
    const evaluation = await evaluateOutput(
      apiKey,
      testCase,
      outputText,
      matchingBenchmark?.content || null
    );

    result.scores = evaluation.scores;
    result.pass = evaluation.pass;
    result.failures = evaluation.failures;
    result.strengths = evaluation.strengths;
    result.weaknesses = evaluation.weaknesses;
    result.engine_failures = evaluation.engine_failures;
    result.status = evaluation.pass ? "pass" : "fail";
  } catch (err) {
    result.status = "error";
    result.failures = [`Exception: ${(err as Error).message}`];
  }

  result.duration_ms = Date.now() - startTime;
  return result;
}

// ═══════════════════════════════════════════════════════════════
// MAIN HANDLER
// ═══════════════════════════════════════════════════════════════

serve(withMeter(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  // The gateway accepts the public anon key, so check the caller here (see _shared/auth.ts).
  const caller = await requireAdminOrService(req, corsHeaders);
  if (!caller.ok) return caller.response;

  try {
    const apiKey = Deno.env.get("ANTHROPIC_API_KEY");
    if (!apiKey) throw new Error("ANTHROPIC_API_KEY not configured");

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const body = await req.json().catch(() => ({}));
    const {
      mode = "full_pipeline",         // full_pipeline | engine_isolation | benchmark_comparison | regression | correction_validation
      test_ids = [],                   // specific test IDs to run, empty = all
      priority_max = 3,               // only run tests up to this priority
      store_results = true,           // persist results to DB
    } = body;

    // Load benchmarks
    const { data: benchmarks } = await supabase
      .from("benchmark_library")
      .select("*")
      .eq("is_system", true)
      .order("confidence_score", { ascending: false });

    // Filter test cases
    let casesToRun = CORE_TEST_CASES.filter(tc => tc.priority <= priority_max);
    if (test_ids.length > 0) {
      casesToRun = casesToRun.filter(tc => test_ids.includes(tc.id));
    }

    // Run tests sequentially to avoid rate limits
    const results: any[] = [];
    for (const tc of casesToRun) {
      console.log(`[HARNESS] Running: ${tc.name}`);
      const result = await runTestCase(
        supabase, apiKey, supabaseUrl, supabaseAnonKey, tc, benchmarks || []
      );
      results.push(result);
      console.log(`[HARNESS] ${tc.name}: ${result.status} (${result.duration_ms}ms)`);
    }

    // Build summary
    const passed = results.filter(r => r.status === "pass").length;
    const failed = results.filter(r => r.status === "fail").length;
    const errors = results.filter(r => r.status === "error").length;
    const total = results.length;

    // Aggregate engine failures
    const engineFailureCounts: Record<string, number> = {};
    for (const r of results) {
      for (const ef of (r.engine_failures || [])) {
        engineFailureCounts[ef] = (engineFailureCounts[ef] || 0) + 1;
      }
    }

    // Average scores
    const avgScores: Record<string, number> = {};
    const scoreKeys = ["text_fidelity", "doctrinal_integrity", "revelation_depth", "thinking_pattern_accuracy", "structure_integrity", "voice_alignment", "usefulness"];
    for (const key of scoreKeys) {
      const vals = results.filter(r => r.scores?.[key] != null).map(r => r.scores[key]);
      avgScores[key] = vals.length > 0 ? +(vals.reduce((a: number, b: number) => a + b, 0) / vals.length).toFixed(3) : 0;
    }

    const summary = {
      run_id: crypto.randomUUID(),
      mode,
      timestamp: new Date().toISOString(),
      total_tests: total,
      passed,
      failed,
      errors,
      pass_rate: total > 0 ? +(passed / total).toFixed(3) : 0,
      average_scores: avgScores,
      engine_failure_counts: engineFailureCounts,
      most_failing_engine: Object.entries(engineFailureCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || null,
      system_confidence: total > 0 ? +(passed / total).toFixed(3) : 0,
      results,
    };

    // Store results if requested
    if (store_results) {
      for (const r of results) {
        await supabase.from("output_evaluations").insert({
          output_type: `test_${r.flow}`,
          overall_score: Object.values(r.scores as Record<string, number>).reduce((a, b) => a + b, 0) / Math.max(Object.keys(r.scores).length, 1),
          scores: r.scores,
          strengths: r.strengths || [],
          weaknesses: [...(r.weaknesses || []), ...(r.failures || [])],
          engine_versions: {
            test_id: r.test_id,
            test_name: r.test_name,
            run_id: summary.run_id,
            pass: r.pass,
            engine_failures: r.engine_failures,
            duration_ms: r.duration_ms,
          },
          auto_evaluated: true,
          user_id: "00000000-0000-0000-0000-000000000000",
        }).then(() => {}, (err: any) => console.error(`[HARNESS] Failed to store result: ${err.message}`));
      }
    }

    return new Response(JSON.stringify(summary), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error("[HARNESS] Fatal:", (err as Error).message);
    return new Response(JSON.stringify({ error: (err as Error).message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
}));
