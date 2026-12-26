import { wholeHtml, wholeText } from "../_shared/complete-output.ts";
import { recordUsage } from "../_shared/usage.ts";
import { withMeter, unmetered, annotateMeter } from "../_shared/meter.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import {
  buildVoiceBlockV2,
  DOCTRINAL_ENGINE,
  estimateTokens,
} from "../_shared/doctrinal-voice.ts";
import { resolveScaffold, parsePass1, PASS3_SYSTEM, parsePass3 } from "../_shared/preaching-styles.ts";
import { missingSectionLabels, incompleteManuscriptMessage } from "../_shared/manuscript-sections.ts";
import { checkDoctrine } from "../_shared/doctrine-check.ts";
import { groundStudy, correctQuotedVerses } from "../_shared/scripture-grounding.ts";
import { writeLesson } from "../_shared/study-writer.ts";
import type { PlannedWeek, StudySetup } from "../_shared/study-lesson.ts";

const ANTHROPIC_API_URL = "https://api.anthropic.com/v1/messages";
const ANTHROPIC_VERSION = "2023-06-01";
const MODEL_DEEP = "claude-sonnet-5-5";
// Thinking is ON by default on 5.x models and its tokens come out of max_tokens,
// so pin an explicit effort to keep latency and token spend predictable — this
// backend runs under a ~150s edge-function ceiling.
const DEFAULT_EFFORT = "medium";
// Light extraction/HTML tasks need no deep reasoning. "low" keeps thinking
// shallow so it cannot eat the token budget, and is the cheapest/fastest.
const FAST_EFFORT = "low";
const MODEL_FAST = "claude-haiku-5-5";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

// Constant-time string comparison for the service-role key check. A plain ===
// short-circuits on the first differing byte, which can leak the key one byte
// at a time via response timing; this folds length differences in and never
// returns early. Not a substitute for TLS, but the right primitive for a secret
// equality check.
function timingSafeEqualStr(a: string, b: string): boolean {
  const enc = new TextEncoder();
  const ab = enc.encode(a);
  const bb = enc.encode(b);
  let diff = ab.length ^ bb.length;
  const len = Math.max(ab.length, bb.length);
  for (let i = 0; i < len; i++) {
    diff |= (ab[i] ?? 0) ^ (bb[i] ?? 0);
  }
  return diff === 0;
}

// Voice block composition now lives in _shared/doctrinal-voice.ts as the async
// buildVoiceBlockV2 (PR 3) — the single home, imported by both this function and
// simple-generate. The legacy JSON-dump builder remains there as the fallback.

// Returns the joined text AND stop_reason. stop_reason === "max_tokens" means the
// response was cut off at the ceiling — callers producing a manuscript must treat
// that as incomplete, never as success (H1).
async function callClaudeFull(
  system: string,
  user: string,
  model = MODEL_DEEP,
  maxTokens = 4000,
  effort: string = DEFAULT_EFFORT,
  meta?: { userId?: string | null; jobId?: string | null; label?: string | null },
): Promise<{ text: string; stop_reason: string | null }> {
  const anthropicKey = Deno.env.get("ANTHROPIC_API_KEY") ?? "";

  const baseBody: Record<string, unknown> = {
    model,
    max_tokens: maxTokens,
    system,
    messages: [{ role: "user", content: user }],
  };

  // recordUsage below records this call (with its label); the metering wrapper stays out.
  const send = (withEffort: boolean) =>
    unmetered(() => fetch(ANTHROPIC_API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": anthropicKey,
        "anthropic-version": ANTHROPIC_VERSION,
      },
      body: JSON.stringify(
        withEffort ? { ...baseBody, output_config: { effort } } : baseBody,
      ),
    }));

  let response = await send(true);

  // Defensive: if this API version rejects output_config/effort, retry once
  // without it rather than failing the whole generation.
  if (!response.ok && response.status === 400) {
    const errText = await response.text().catch(() => "");
    if (/output_config|effort/i.test(errText)) {
      console.warn("[job-worker] output_config.effort rejected; retrying without it");
      response = await send(false);
    } else {
      throw new Error(`Claude error 400: ${errText}`);
    }
  }

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(
      `Claude error ${response.status}: ${JSON.stringify(err?.error ?? err)}`,
    );
  }

  const data = await response.json();

  // Record spend. Fire-and-forget: bookkeeping must never break a generation.
  recordUsage({
    supabaseUrl: Deno.env.get("SUPABASE_URL") ?? "",
    serviceKey: Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
    functionName: "job-worker",
    label: meta?.label ?? null,
    model,
    usage: data.usage,
    userId: meta?.userId ?? null,
    jobId: meta?.jobId ?? null,
  });

  const text = data.content
    ?.map((b: { type: string; text?: string }) =>
      b.type === "text" ? (b.text ?? "") : ""
    )
    .join("") ?? "";
  return { text, stop_reason: data.stop_reason ?? null };
}

// Text-only convenience wrapper for the call sites that don't need stop_reason
// (study tabs, prior analysis, Pass 1 detection, Pass 3 doctrine scan).
async function callClaude(
  system: string,
  user: string,
  model = MODEL_DEEP,
  maxTokens = 4000,
  effort: string = DEFAULT_EFFORT,
  meta?: { userId?: string | null; jobId?: string | null; label?: string | null },
): Promise<string> {
  return (await callClaudeFull(system, user, model, maxTokens, effort, meta)).text;
}


/**
 * Turns an internal failure into something a preacher can act on.
 *
 * What lands in ai_jobs.error_message is shown directly in the app, so raw
 * provider text must never go in it. Real stored examples that reached users:
 *   Claude error 529: {"type":"overloaded_error","message":"Overloaded"}
 *   Unterminated string in JSON at position 7834 (line 17 column 10)
 *
 * The first leaks raw JSON and names the model, which this project forbids
 * surfacing anywhere in the product. The full text still goes to the logs.
 */
function userFacingFailure(raw: string): string {
  const t = String(raw).toLowerCase();
  if (/429|529|overloaded|rate.?limit/.test(t)) {
    return "The system is busy right now. Please try again in a moment.";
  }
  if (/500|502|503|504|api_error|internal server/.test(t)) {
    return "The system had a problem completing this. Please try again.";
  }
  if (/doctrine check/.test(t)) {
    return "This week did not pass the doctrine check, so it was not kept. Your credits were returned. Please try again.";
  }
  if (/timeout|timed out|aborted/.test(t)) {
    return "This took too long to finish. Please try again.";
  }
  if (/json|parse|unterminated|unexpected token/.test(t)) {
    return "The response came back incomplete. Please try again.";
  }
  if (/401|403|unauthorized|forbidden|api key|not set/.test(t)) {
    return "The system could not be reached. Please contact support if this continues.";
  }
  return "This could not be completed. Please try again.";
}

serve(withMeter(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
  const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  const supabase = createClient(supabaseUrl, supabaseServiceKey);

  let parsedJobId: string | null = null;
  // Track lifecycle so a terminal status is ALWAYS written once we start work.
  // enteredProcessing gates the finally so auth rejections (which return from
  // inside this try before any processing) are never marked failed.
  let enteredProcessing = false;
  let terminalStatusWritten = false;

  try {
    const payload = await req.json();
    const { job_id, job_type, user_id, input_payload } = payload;
    parsedJobId = job_id ?? null;
    annotateMeter({ fn: "job-worker", userId: user_id ?? null, jobId: job_id ?? null, feature: job_type ?? null });

    // ── AUTH ──────────────────────────────────────────────────────────────
    // job-worker runs with verify_jwt = false (config.toml) because
    // job-dispatcher invokes it server-to-server with the service-role key —
    // NOT a user JWT — which a gateway JWT check would reject. So the gate lives
    // here, and it MUST run before any status update, data read, or model call.
    // Accepted caller:
    //   a Bearer token equal to SUPABASE_SERVICE_ROLE_KEY (the dispatcher).
    // Nothing else (2026-12-17: the member-token path was removed). Everything else is 401.
    const jsonHeaders = { ...corsHeaders, "Content-Type": "application/json" };
    const authHeader = req.headers.get("Authorization") ?? "";
    const token = authHeader.startsWith("Bearer ")
      ? authHeader.slice("Bearer ".length).trim()
      : "";

    if (!token) {
      console.error("[job-worker] auth rejected: missing bearer token");
      return new Response(
        JSON.stringify({ error: "Unauthorized" }),
        { status: 401, headers: jsonHeaders },
      );
    }

    const isServiceRole = supabaseServiceKey.length > 0 &&
      timingSafeEqualStr(token, supabaseServiceKey);

    if (!isServiceRole) {
      // A member's own token used to be accepted (a "manual invoke"). Nothing in the app
      // does that, and it let a member re-run any of their jobs with any input, uncharged
      // (jobs are charged once, when the ai_jobs row is created). Dispatcher only.
      console.error("[job-worker] auth rejected: not the dispatcher (service key required)");
      return new Response(
        JSON.stringify({ error: "Unauthorized" }),
        { status: 401, headers: jsonHeaders },
      );
    }
    // Authenticated — safe to touch the database and call the model.

    // Mark job as processing
    await supabase
      .from("ai_jobs")
      .update({ status: "processing" })
      .eq("id", job_id);
    enteredProcessing = true;

    if (job_type === "study") {
      await processStudyJob(supabase, job_id, user_id, input_payload);
    } else if (job_type === "sermon") {
      await processSermonJob(supabase, job_id, user_id, input_payload);
    } else if (job_type === "study_lesson") {
      await processStudyLessonJob(supabase, job_id, user_id, input_payload);
    }

    // Mark job as completed
    await supabase
      .from("ai_jobs")
      .update({ status: "completed" })
      .eq("id", job_id);
    terminalStatusWritten = true;

    return new Response(
      JSON.stringify({ success: true }),
      {
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      },
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error("job-worker error:", message);
    if (parsedJobId) {
      await supabase
        .from("ai_jobs")
        .update({
          status: "failed",
          // Raw text stays in the logs above; this value is shown in the app.
          error_message: userFacingFailure(message),
        })
        .eq("id", parsedJobId);
      terminalStatusWritten = true;
    }
    return new Response(
      JSON.stringify({ error: message }),
      {
        status: 500,
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      },
    );
  } finally {
    // Failsafe: if we began processing but neither the completed nor the failed
    // write landed (e.g. an unexpected return, or the catch's own update threw),
    // force the row to 'failed' so it can never be stranded at 'processing'.
    // A hard kill (edge wall-clock timeout / OOM) cannot run this finally — that
    // case is covered by the dispatcher's on-dispatch reaper.
    if (enteredProcessing && !terminalStatusWritten && parsedJobId) {
      try {
        await supabase
          .from("ai_jobs")
          .update({
            status: "failed",
            error_message: "The worker stopped before completing. Please try generating again.",
          })
          .eq("id", parsedJobId);
      } catch (e) {
        console.error("[job-worker] finally failsafe update errored:", e instanceof Error ? e.message : String(e));
      }
    }
  }
}));

// ─────────────────────────────────────────
// STUDY BUILDER: ONE WEEK
// ─────────────────────────────────────────
// Every read and write is scoped by user_id: this client uses the service key, so RLS does not apply.
async function processStudyLessonJob(
  // deno-lint-ignore no-explicit-any
  supabase: any,
  jobId: string,
  userId: string,
  input: { lesson_id?: string; note?: string } | null,
): Promise<void> {
  await updateSection(supabase, jobId, userId, "lesson", "processing");
  try {
    const { data: lesson, error } = await supabase.from("bible_study_lessons").select("*")
      .eq("id", input?.lesson_id ?? "").eq("user_id", userId).maybeSingle();
    if (error || !lesson) throw new Error("The lesson could not be read");
    const { data: study } = await supabase.from("bible_studies").select("*")
      .eq("id", lesson.study_id).eq("user_id", userId).maybeSingle();
    if (!study) throw new Error("The study could not be read");
    const { data: rows } = await supabase.from("bible_study_lessons").select("id, title, scripture, main_point")
      .eq("study_id", study.id).eq("user_id", userId).order("position", { ascending: true });
    const outline = (rows ?? []) as Array<PlannedWeek & { id: string }>;

    const { content, plan } = await writeLesson({
      db: supabase,
      ask: async (system, user, tier) => {
        const r = await callClaudeFull(
          system, user, tier === "deep" ? MODEL_DEEP : MODEL_FAST,
          // Thinking shares this budget; only what is written is billed.
          16000, tier === "deep" ? DEFAULT_EFFORT : FAST_EFFORT,
          { userId, jobId, label: `study_lesson_${tier}` },
        );
        if (r.stop_reason === "max_tokens") throw new Error("The reply ran out of room: incomplete JSON");
        return r.text;
      },
      setup: study as StudySetup,
      studyTitle: study.title,
      week: Math.max(1, outline.findIndex((w) => w.id === lesson.id) + 1),
      plan: { title: lesson.title, scripture: lesson.scripture, main_point: lesson.main_point },
      outline,
      note: String(input?.note ?? "").trim().slice(0, 2000),
    });

    const { data: saved, error: saveError } = await supabase.from("bible_study_lessons")
      .update({ content, scripture: plan.scripture, previous: lesson.content ?? null, status: "ready" })
      .eq("id", lesson.id).eq("user_id", userId).eq("job_id", jobId).select("id");
    // A week deleted while it was being written has nowhere to go; failing returns its credits.
    if (saveError || !saved?.length) throw new Error(`The lesson could not be saved: ${saveError?.message ?? "it is gone"}`);
    await updateSection(supabase, jobId, userId, "lesson", "completed");
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error(`[job-worker] study lesson job ${jobId} failed: ${message}`);
    await updateSection(supabase, jobId, userId, "lesson", "failed", null, message);
    throw err;
  }
}

// ─────────────────────────────────────────
// STUDY JOB PROCESSOR
// ─────────────────────────────────────────
async function processStudyJob(
  // deno-lint-ignore no-explicit-any
  supabase: any,
  jobId: string,
  userId: string,
  // deno-lint-ignore no-explicit-any
  input: any,
): Promise<void> {
  const { scripture, study_mode, output_style, focus } = input;

  // Frame the input per study mode. For theme/word/character the input is a
  // topic, not a verse — this keeps the model producing structured output.
  const { subject, noun } = describeStudySubject(scripture, study_mode);

  // Optional user steering: aim the study in a requested direction. It is applied
  // ONLY to the free-form study-section prompts below — never to the structured
  // "prior analysis" step, which must return strict JSON: a strong directive
  // there makes the model answer in prose instead and sinks the whole job. It is
  // ALWAYS subordinate to the doctrinal guardrails — a focus can shape emphasis
  // and angle, never doctrine.
  const focusText = (typeof focus === "string" ? focus : "").trim();
  const focusDirective = focusText
    ? `\n\nUSER'S REQUESTED FOCUS — aim this study in the following direction, honoring it within sound Apostolic/Oneness doctrine (never let it override the doctrinal guardrails above):\n${focusText}`
    : "";

  const DOCTRINAL_SYSTEM = `You are a biblical study assistant with strict Apostolic/Oneness Pentecostal doctrinal alignment.

${DOCTRINAL_ENGINE}

Additional rules for study output:
- Water baptism is in Jesus Name only (Acts 2:38) — never Father Son Holy Ghost formula
- The Holy Ghost is the Spirit of Jesus Christ
- New birth = repentance + baptism in Jesus Name + Holy Ghost with evidence of speaking in tongues
- Context governs meaning — never import theology into a text; let the text speak
- Original language meanings matter — prioritize what words meant to the original audience`;

  // STEP 0 — Ground the study in the real data for what was typed: the KJV text,
  // the Strong's numbers and lexicon entries, the cross-reference index, the
  // verses an original word appears in, or the verses that name a theme/person.
  // Additive: a lookup that fails or runs long leaves the study ungrounded, never failed.
  let grounding = "";
  try {
    grounding = await Promise.race([
      groundStudy(supabase, scripture, study_mode),
      new Promise<string>((resolve) => setTimeout(() => resolve(""), 20_000)),
    ]);
  } catch (e) {
    console.warn(`[job-worker] study job ${jobId}: grounding skipped — ${e instanceof Error ? e.message : String(e)}`);
  }
  const groundingPrefix = grounding ? `${grounding}\n\n` : "";

  // The second doctrine check, the one sermons get: everything written is read again by a
  // separate call, and offending sentences are repaired, BEFORE it is saved or shown.
  const secondCheck = async <T>(section: string, value: T): Promise<T> =>
    (await checkDoctrine(value, {
      call: (system, user) =>
        callClaude(system, user, MODEL_FAST, 6000, FAST_EFFORT, { userId, jobId, label: `${section}_doctrine` }),
      log: `[job-worker] study job ${jobId}: ${section}`,
    })).value;

  // STEP 1 — Update section to processing
  await updateSection(supabase, jobId, userId, "prior_analysis", "processing");

  // STEP 2 — Run prior analysis (fast model)
  // deno-lint-ignore no-explicit-any
  let priorAnalysis: any = {};
  try {
    const analysisText = await callClaude(
      `${DOCTRINAL_SYSTEM}

You analyze scripture — passages, words, themes, or
biblical characters — and return
structured analysis in JSON format only.
No preamble. No explanation. JSON only.`,
      `${groundingPrefix}Analyze ${subject} for study.
Study Mode: ${study_mode}
${studyModeFocus(study_mode) ? `Focus for this mode: ${studyModeFocus(study_mode)}\n` : ""}
Return JSON with these exact fields:
{
  "governing_truth": "the central truth this ${noun} teaches",
  "deepest_tension": "the core tension or problem addressed",
  "what_god_reveals": "what God is showing through this ${noun}",
  "what_shallow_readings_miss": "what surface readers overlook",
  "formation_purpose": "what God wants to form in the reader",
  "context_notes": "historical and literary context",
  "key_terms": ["term1", "term2", "term3"],
  "sensitivity": "normal or high",
  "sensitivity_reason": "why if high, empty string if normal",
  "title": "a strong study title for this ${noun}"
}`,
      MODEL_FAST,
      // Headroom: Haiku 5.5 thinks by default and those tokens share this budget.
      // This call must return strict JSON, so it gets room plus shallow thinking.
      4000,
      FAST_EFFORT,
      { userId, jobId, label: "prior_analysis" },
    );

    const clean = analysisText.replace(/```json|```/g, "").trim();
    try {
      priorAnalysis = JSON.parse(clean);
    } catch {
      // The model occasionally wraps the JSON in a sentence of preamble (more
      // likely for theme/word/character inputs). Don't fail the whole job over
      // that — recover the first {...} block, same as the per-tab parser does.
      const match = clean.match(/\{[\s\S]*\}/);
      if (!match) throw new Error("prior analysis did not return a JSON object");
      priorAnalysis = JSON.parse(match[0]);
    }
    // Checked here, not later: every section below is written from this.
    priorAnalysis = await secondCheck("prior_analysis", priorAnalysis);

    await updateSection(
      supabase,
      jobId,
      userId,
      "prior_analysis",
      "completed",
      priorAnalysis,
    );

    await supabase
      .from("study_results")
      .upsert({
        job_id: jobId,
        user_id: userId,
        scripture,
        study_mode,
        title: priorAnalysis.title,
        prior_analysis: priorAnalysis,
        governing_truth: priorAnalysis.governing_truth,
        sensitivity: priorAnalysis.sensitivity,
      });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error(`[job-worker] study job ${jobId}: prior analysis failed — ${message}`);
    await updateSection(
      supabase,
      jobId,
      userId,
      "prior_analysis",
      "failed",
      null,
      message,
    );
    // Prior analysis is the foundation every tab is generated from. If it fails,
    // the study job has failed — throw so the job is marked 'failed' with a clear
    // reason, instead of generating tabs off an empty stub and reporting success.
    //
    // A JSON-shape failure almost always means the input wasn't a verse/word/
    // theme/person at all but an essay-style instruction the model answered in
    // prose. Guide the user to the right input and tool instead of a dead end.
    // Genuine failures (timeouts, API errors) keep the generic retry message.
    const looksLikeBadInput = /JSON|did not return a JSON object/i.test(message);
    throw new Error(
      looksLikeBadInput
        ? "We couldn't analyze that entry. Put just the verse (e.g. Hosea 1:5-7), word, theme, or biblical person in the main box, and your detailed direction in the Focus box."
        : "Study generation failed — the passage analysis could not be produced. Please try again.",
    );
  }

  // STEP 3 — Generate all tabs (parallel)
  const tabJobs = [
    {
      section: "commentary",
      model: MODEL_DEEP,
      prompt: buildCommentaryPrompt(
        subject,
        study_mode,
        output_style,
        priorAnalysis,
      ),
      // Headroom: on 5.x, thinking tokens share this budget with the output. A tab is only
      // billed for what it writes, so these are ceilings, not targets.
      maxTokens: 12000,
    },
    {
      section: "greek_hebrew",
      model: MODEL_DEEP,
      prompt: buildGreekHebrewPrompt(subject, priorAnalysis),
      maxTokens: 10000,
    },
    {
      section: "cross_references",
      model: MODEL_FAST,
      prompt: buildCrossReferencesPrompt(subject, priorAnalysis),
      maxTokens: 10000,
    },
    {
      section: "doctrinal",
      model: MODEL_DEEP,
      prompt: buildDoctrinalPrompt(subject, priorAnalysis),
      maxTokens: 10000,
    },
    {
      section: "topical_chains",
      model: MODEL_FAST,
      prompt: buildTopicalChainsPrompt(subject, priorAnalysis),
      maxTokens: 10000,
    },
  ];

  // Carry the user's focus into every tab so the whole study aims the same way.
  if (focusDirective) {
    for (const tab of tabJobs) {
      tab.prompt = `${tab.prompt}${focusDirective}`;
    }
  }
  // Every tab works from the same verified data.
  if (groundingPrefix) {
    for (const tab of tabJobs) {
      tab.prompt = `${groundingPrefix}${tab.prompt}`;
    }
  }

  const HTML_TABS = new Set(["greek_hebrew", "cross_references", "topical_chains"]);
  const tabResults = await Promise.allSettled(
    tabJobs.map(async (tab): Promise<{ section: string; ok: boolean }> => {
      await updateSection(supabase, jobId, userId, tab.section, "processing");
      try {
        const system = `${DOCTRINAL_SYSTEM}
          
Generate study content in the requested format.
Be thorough, specific, and doctrinally accurate.
This is for an Apostolic minister studying scripture.`;
        const effort = tab.model === MODEL_FAST ? FAST_EFFORT : DEFAULT_EFFORT;
        const meta = { userId, jobId, label: tab.section };
        const isHtml = HTML_TABS.has(tab.section);
        const strip = (t: string) => t.replace(/^```html\s*/i, "").replace(/^```\s*/m, "").replace(/```\s*$/m, "").trim();

        // A section that ran out of room is cut back to its last whole part, never shown
        // mid-sentence. If nothing whole is left, or it came back empty, it is asked for once more.
        let result = "";
        for (let attempt = 1; attempt <= 2 && !result; attempt++) {
          const { text, stop_reason } = await callClaudeFull(system, tab.prompt, tab.model, tab.maxTokens, effort, meta);
          const raw = isHtml ? strip(text) : text.trim();
          result = stop_reason === "max_tokens" ? (isHtml ? wholeHtml(raw) : wholeText(raw)) : raw;
          if (stop_reason === "max_tokens" || !result) {
            console.warn(`[job-worker] study job ${jobId}: ${tab.section} attempt ${attempt} stop=${stop_reason}, kept ${result.length} of ${raw.length} chars`);
          }
        }
        if (!result) throw new Error("This part of the study came back incomplete. Please try again.");

        // deno-lint-ignore no-explicit-any
        let content: any;
        if (isHtml) {
          // These tabs return HTML directly.
          const clean = result;
          content = await secondCheck(tab.section, { html: clean });
          // Quotations are never left to memory: each verse the tab quotes is
          // replaced with the exact KJV text from the database.
          if (tab.section === "cross_references" || tab.section === "topical_chains") {
            try {
              const corrected = await correctQuotedVerses(supabase, content.html);
              content = { html: corrected.html };
            } catch (e) {
              console.warn(`[job-worker] study job ${jobId}: quote check skipped — ${e instanceof Error ? e.message : String(e)}`);
            }
          }
        } else {
          try {
            const clean = result
              .replace(/```json\n?/g, "")
              .replace(/```\n?/g, "")
              .trim();
            content = JSON.parse(clean);
          } catch {
            // Try one more time with aggressive cleaning — find first {...} block
            try {
              const match = result.match(/\{[\s\S]*\}/);
              if (match) {
                content = JSON.parse(match[0]);
              } else {
                content = { text: result };
              }
            } catch {
              content = { text: result };
            }
          }
          content = await secondCheck(tab.section, content);
        }

        await updateSection(
          supabase,
          jobId,
          userId,
          tab.section,
          "completed",
          content,
        );

        await supabase
          .from("study_results")
          .update({ [tab.section]: content })
          .eq("job_id", jobId);
        return { section: tab.section, ok: true };
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        console.error(`[job-worker] study job ${jobId}: tab ${tab.section} failed — ${message}`);
        await updateSection(
          supabase,
          jobId,
          userId,
          tab.section,
          "failed",
          null,
          message,
        );
        return { section: tab.section, ok: false };
      }
    }),
  );

  // Decide the job's fate from the tab outcomes. The inner catch above returns a
  // result for every tab, so allSettled entries are all "fulfilled"; a rejected
  // entry (unexpected) counts as a failure.
  const outcomes = tabResults.map((r) =>
    r.status === "fulfilled" ? r.value : { section: "unknown", ok: false }
  );
  const failedTabs = outcomes.filter((o) => !o.ok).map((o) => o.section);
  const succeededCount = outcomes.length - failedTabs.length;

  if (succeededCount === 0) {
    // Every tab failed — no usable output. Throw so the job is marked 'failed'.
    throw new Error("Study generation failed — all sections failed to generate. Please try again.");
  }
  if (failedTabs.length > 0) {
    // Partial success: deliver the sections that worked, but do NOT let the job
    // read as fully complete. Status stays 'completed' (a distinct 'partial' value
    // would break the study UI's `completed || failed` completion detection in
    // useJobRunner/useStudyEngine); the incompleteness signal rides in
    // error_message, and each failed tab already carries its own failed status +
    // error_message for the per-section view.
    const summary = `${succeededCount} of ${outcomes.length} sections completed — failed: ${failedTabs.join(", ")}.`;
    console.warn(`[job-worker] study job ${jobId} partial — ${summary}`);
    await supabase.from("ai_jobs").update({ error_message: summary }).eq("id", jobId);
  }
}

// ─────────────────────────────────────────
// SERMON JOB PROCESSOR
// ─────────────────────────────────────────
// PR 5: invoke the generate-direct edge function with the service role key.
// Returns its JSON body ({ success, manuscript, meta } or { success:false, error })
// on any 2xx, and throws on a transport or non-2xx HTTP error so the caller can
// fall back to the existing pipeline.
async function invokeGenerateDirect(
  userId: string,
  // deno-lint-ignore no-explicit-any
  brief: { scripture: any; topic: any; study_context: any; preaching_style: any; context_tier?: string | null; writing_complexity?: string | null },
): Promise<{ success?: boolean; manuscript?: string; error?: string; incomplete?: boolean; stop_reason?: string | null; meta?: unknown }> {
  const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  const resp = await fetch(`${supabaseUrl}/functions/v1/generate-direct`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${serviceKey}`,
      "apikey": serviceKey,
    },
    body: JSON.stringify({ user_id: userId, ...brief }),
  });
  const data = await resp.json().catch(() => ({}));
  if (!resp.ok) {
    throw new Error(
      `generate-direct HTTP ${resp.status}: ${JSON.stringify(data).slice(0, 200)}`,
    );
  }
  return data;
}

async function processSermonJob(
  // deno-lint-ignore no-explicit-any
  supabase: any,
  jobId: string,
  userId: string,
  // deno-lint-ignore no-explicit-any
  input: any,
): Promise<void> {
  const { scripture, topic, study_context, preaching_style, context_tier, writing_complexity } = input;

  // Resolve the cognitive scaffold up front. Non-native styles (which fall back
  // to revelatory) gate the KB examples down to a short voice snippet below, so
  // the revelatory exemplars don't override the requested structure.
  const scaffold = resolveScaffold(preaching_style);
  const nativeStyle = scaffold.key === "revelatory";

  await updateSection(supabase, jobId, userId, "opening", "processing");

  try {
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
        preaching_mind,
        phrasebook_v2_confidence,
        use_direct_generation
      `)
      .eq("user_id", userId)
      .single();

    // ── PR 5: direct "corpus" generation path (feature-flagged) ──────────────
    // When the user's use_direct_generation flag is on, produce the manuscript
    // with the single-writing-call generate-direct function instead of the Pass
    // 1/2/3 pipeline below. On ANY failure (throw, non-success, empty manuscript),
    // `sermon` stays null and we fall through to the existing pipeline — a
    // generation request never fails outright. Persistence further down is
    // identical for both paths, so the result lands in the same shape and the UI
    // needs no changes.
    let sermon: string | null = null;
    // Set only on the scaffold path (Pass 2 below); the completeness gate before the
    // upsert reads it to detect a draft cut off at the token ceiling.
    let draftStopReason: string | null = null;
    // Set when generate-direct refuses its own output as incomplete. Handled AFTER the
    // try/catch so it is not swallowed by the fallback catch — an incomplete direct
    // result must fail the job, not silently switch engines.
    let directIncompleteError: string | null = null;
    // Owner, 2026-12-15: the direct path is the default for every account. Only an explicit
    // `false` keeps the older pipeline; a missing voice profile no longer does. With no
    // uploads, generate-direct returns success:false and this falls through to the pipeline.
    if (profile?.use_direct_generation !== false) {
      try {
        const direct = await invokeGenerateDirect(userId, {
          scripture,
          topic,
          study_context,
          preaching_style,
          // How much of the preacher's corpus to send — generate-direct resolves an
          // absent or unknown value to the default tier, so this is safe to pass through.
          context_tier: typeof context_tier === "string" ? context_tier : null,
          // Standard or high writer; resolved the same way (absent → the profile, then standard).
          writing_complexity: typeof writing_complexity === "string" ? writing_complexity : null,
        });
        if (
          direct?.success === true &&
          typeof direct.manuscript === "string" &&
          direct.manuscript.trim().length > 0
        ) {
          sermon = direct.manuscript;
          // Carry generate-direct's stop_reason across the boundary so the pre-persist
          // completeness gate below reflects the real value on the direct path instead
          // of a stale null.
          draftStopReason = direct.stop_reason ?? null;
          console.log(
            `[job-worker] job ${jobId}: direct generation succeeded (${sermon.length} chars, stop_reason: ${direct.stop_reason ?? "null"})`,
          );
        } else if (direct?.incomplete === true) {
          // Produced a manuscript but refused it as truncated/missing a section.
          directIncompleteError = direct.error ||
            "The message was cut off before it finished. Please try generating again.";
          console.warn(
            `[job-worker] job ${jobId}: direct generation incomplete — will fail job: ${directIncompleteError}`,
          );
        } else {
          console.warn(
            `[job-worker] job ${jobId}: direct generation returned no manuscript (${direct?.error ?? "unknown"}); falling back to Pass 1/2/3`,
          );
        }
      } catch (e) {
        console.error(
          `[job-worker] job ${jobId}: direct generation threw; falling back to Pass 1/2/3:`,
          e instanceof Error ? e.message : String(e),
        );
      }
    }

    // An incomplete direct result is a hard failure the user must retry — throw here,
    // outside the fallback try/catch, so it reaches the job's failure handler (and
    // ai_jobs.error_message) instead of falling through to the Pass 1/2/3 pipeline.
    if (directIncompleteError) {
      throw new Error(directIncompleteError);
    }

    // Existing Pass 1/2/3 pipeline — runs only when the direct path did not
    // produce a manuscript (flag off, or generate-direct failed/fell back). Left
    // exactly as-is; only wrapped in this guard.
    if (sermon === null) {

    // Load top sermons from knowledge base
    const { data: sermons } = await supabase
      .from("knowledge_base_entries")
      .select("id, title, content, scripture_refs, tone, format")
      .eq("user_id", userId)
      .not("content", "is", null)
      .order("created_at", { ascending: false })
      .limit(20);

    // After fetching, filter and sort in code
    // to get the best full manuscripts
    const scoredSermons = (sermons ?? [])
      // deno-lint-ignore no-explicit-any
      .map((s: any) => ({
        ...s,
        score: (s.content?.length ?? 0),
      }))
      // deno-lint-ignore no-explicit-any
      .filter((s: any) => s.score > 500)
      // deno-lint-ignore no-explicit-any
      .sort((a: any, b: any) => b.score - a.score)
      .slice(0, 8);

    // Load active corrections
    const { data: corrections } = await supabase
      .from("correction_memory")
      .select("correction_type, correction_text, preferred_pattern")
      .eq("user_id", userId)
      .eq("active", true)
      .limit(10);

    // Build sermon examples block. Native (revelatory) styles get the full set of
    // exemplars; non-native styles get a single short voice snippet so the
    // revelatory cognition in the examples can't override the requested structure.
    const fullExamples = scoredSermons?.length
      // deno-lint-ignore no-explicit-any
      ? scoredSermons.map((s: any, i: number) => `
--- SERMON EXAMPLE ${i + 1}: ${s.title} ---
${s.content?.slice(0, 4000)}
--- END EXAMPLE ${i + 1} ---`).join("\n")
      : "";
    const sermonExamples = nativeStyle
      ? fullExamples
      : (scoredSermons?.[0]
        ? `
--- VOICE SNIPPET: ${scoredSermons[0].title} ---
${scoredSermons[0].content?.slice(0, 800)}
--- END VOICE SNIPPET ---`
        : "");

    // Build corrections block
    const correctionBlock = corrections?.length
      // deno-lint-ignore no-explicit-any
      ? corrections.map((c: any) =>
        `- AVOID: ${c.correction_text ?? ""}${
          c.preferred_pattern
            ? ` | PREFER: ${c.preferred_pattern}`
            : ""
        }`
      ).join("\n")
      : "";

    // Build voice profile block — v2 (PR 3). Cadence excerpts exclude entries
    // sermonExamples already injected — matched by entry ID (titles are not unique
    // in this corpus), so we never pay to inject the same text twice.
    const voiceBlockResult = await buildVoiceBlockV2(supabase, userId, profile, {
      // deno-lint-ignore no-explicit-any
      excludeEntryIds: (scoredSermons ?? []).map((s: any) => s.id).filter(Boolean),
    });
    const voiceBlock = voiceBlockResult.block;
    // Truncation is evaluated against the voice block alone (inside buildVoiceBlockV2);
    // this logs the COMBINED voice-context footprint so real per-sermon cost is visible.
    console.log(
      `[job-worker] voice context tokens ~ voiceBlock:${voiceBlockResult.tokenEstimate}` +
        ` + sermonExamples:${estimateTokens(sermonExamples)}` +
        ` + corrections:${estimateTokens(correctionBlock)}` +
        ` = combined ~${
          voiceBlockResult.tokenEstimate +
          estimateTokens(sermonExamples) +
          estimateTokens(correctionBlock)
        } tokens` +
        `${voiceBlockResult.usedFallback ? " [legacy fallback]" : ""}`,
    );

    // Build study context block — when this message comes from a deep study
    // deno-lint-ignore no-explicit-any
    const formatDirections = (dirs: any): string => {
      if (!dirs) return "";
      if (typeof dirs === "string") return dirs;
      if (Array.isArray(dirs)) {
        return dirs
          // deno-lint-ignore no-explicit-any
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

    const studyContextBlock = study_context ? `
═══════════════════════════════════════
THIS MESSAGE COMES FROM A DEEP STUDY
Use this study intelligence as the
theological foundation for the sermon.
This is not a generic topic — this is
revelation that was already uncovered.
═══════════════════════════════════════
GOVERNING TRUTH: ${study_context.governing_truth ?? ""}

DEEPEST TENSION: ${study_context.deepest_tension ?? ""}

WHAT GOD IS REVEALING: ${study_context.what_god_reveals ?? study_context.god_revealing ?? ""}

WHAT SHALLOW READINGS MISS: ${study_context.what_shallow_readings_miss ?? ""}

FORMATION PURPOSE: ${study_context.formation_purpose ?? ""}

SUGGESTED DIRECTIONS:
${formatDirections(study_context.suggested_message_directions ?? study_context.suggested_directions)}
═══════════════════════════════════════
This means the sermon is built ON TOP OF
the actual study — not just from a topic
description.
` : "";

    // ── 3-pass scaffold generation ──────────────────────────────────────────
    // Style selects the cognitive scaffold (Pass 1 detect + Pass 2 draft prompts),
    // resolved above where the KB examples are gated for non-native styles.
    console.log(`[job-worker] sermon via 3-pass scaffold "${scaffold.key}" (requested: ${preaching_style ?? "revelatory"})`);

    // PASS 1 — detect how THIS preacher would approach THIS message
    const pass1Raw = await callClaude(
      scaffold.pass1System,
      scaffold.buildPass1Prompt(scripture ?? "", topic ?? "", profile?.preaching_mind, profile?.core_identity),
      MODEL_DEEP,
      800,
      undefined,
      { userId, jobId, label: "sermon_pass1" },
    );
    const pass1 = parsePass1(pass1Raw) ?? scaffold.pass1Fallback;
    console.log(`[job-worker] pass1 structural units (${scaffold.key}): ${pass1.topical_points?.length ?? pass1.passage_walk?.length ?? pass1.scene_arc?.length ?? pass1.prophetic_declarations?.length ?? pass1.gospel_moves?.length ?? 0}`);

    // PASS 2 — draft the manuscript. The worker's existing context blocks compose
    // into the scaffold's Pass 2 system prompt in this exact order:
    //   (pass1, voiceBlock, correctionBlock, sermonExamples, studyContextBlock)
    const pass2System = scaffold.buildPass2System(
      pass1,
      voiceBlock,
      correctionBlock,
      sermonExamples,
      studyContextBlock,
    );
    const pass2 = await callClaudeFull(
      pass2System,
      scaffold.buildPass2Prompt(scripture ?? "", topic ?? "", pass1),
      MODEL_DEEP,
      // 16000, not 8000 — a long manuscript exceeded 8000 output tokens and was
      // silently truncated. This callClaude has no per-call abort; the function's
      // 300s execution ceiling governs, ample for a realistic manuscript.
      16000,
      undefined,
      { userId, jobId, label: "sermon_pass2" },
    );
    const draft = pass2.text;
    draftStopReason = pass2.stop_reason;
    console.log(
      `[job-worker] job ${jobId}: Pass 2 draft ${draft.length} chars (stop_reason: ${pass2.stop_reason ?? "null"})`,
    );

    // PASS 3 — doctrinal integrity check (shared filter, fast model)
    const pass3Raw = await callClaude(
      PASS3_SYSTEM,
      `Scan this sermon for doctrinal violations:\n\n${draft}`,
      MODEL_FAST,
      5500,
      FAST_EFFORT,
      { userId, jobId, label: "sermon_pass3" },
    );
      sermon = parsePass3(pass3Raw, draft);
    }

    // ── COMPLETENESS GATE (H1) — never persist a truncated/incomplete manuscript ──
    // Applies to whichever path produced `sermon`. The scaffold's Pass 2 can hit the
    // token ceiling (draftStopReason) or omit a required section header; the direct
    // path already validated itself and failed above if incomplete (so this is a
    // harmless re-check for it). A manuscript missing any of the seven headers would
    // not render as seven sections, so refuse it with a specific reason — surfaced to
    // the user via ai_jobs.error_message when the throw fails the job.
    const missingSections = missingSectionLabels(sermon ?? "");
    const wasTruncated = draftStopReason === "max_tokens";
    console.log(
      `[job-worker] job ${jobId}: completeness — stop_reason=${draftStopReason ?? "null"} ` +
        `missing_headers=${missingSections.length ? missingSections.join(", ") : "none"}`,
    );
    if (wasTruncated || missingSections.length > 0) {
      throw new Error(incompleteManuscriptMessage(missingSections, wasTruncated));
    }

    await supabase
      .from("sermon_results")
      .upsert({
        job_id: jobId,
        user_id: userId,
        scripture,
        topic,
        full_manuscript: sermon,
        source: study_context ? "study_to_message" : "message_builder",
      });

    const sections = [
      "opening",
      "context",
      "tension",
      "revelation",
      "application",
      "prophetic_build",
      "altar_call",
    ];

    for (const section of sections) {
      await updateSection(
        supabase,
        jobId,
        userId,
        section,
        "completed",
        { text: sermon },
      );
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    await updateSection(
      supabase,
      jobId,
      userId,
      "opening",
      "failed",
      null,
      message,
    );
    throw err;
  }
}

// ─────────────────────────────────────────
// HELPER FUNCTIONS
// ─────────────────────────────────────────
async function updateSection(
  // deno-lint-ignore no-explicit-any
  supabase: any,
  jobId: string,
  _userId: string,
  sectionName: string,
  status: string,
  // deno-lint-ignore no-explicit-any
  content: any = null,
  errorMessage: string | null = null,
): Promise<void> {
  await supabase
    .from("ai_job_sections")
    .update({
      status,
      content,
      // Per-tab text is rendered straight into the study UI. Twenty-one tabs
      // have already shown users raw provider JSON naming the model, so this
      // goes through the same filter as the job-level message.
      error_message: errorMessage ? userFacingFailure(errorMessage) : errorMessage,
    })
    .eq("job_id", jobId)
    .eq("section_name", sectionName);
}

// Frame the user's input according to the study mode so prompts read correctly
// for every mode — not just verse/passage. In theme, word, and character modes
// the input is a topic (e.g. "Righteousness"), NOT a scripture reference, so
// injecting it raw as "Scripture: Righteousness" / "commentary on Righteousness"
// makes the model answer with prose instead of the structured output the worker
// expects (which then fails JSON parsing and sinks the whole job). Mirrors the
// theme/character → "topic" branch in study-engine's normalizeStudyInput.
function describeStudySubject(
  rawInput: string,
  studyMode: string,
): { subject: string; noun: string } {
  const input = (rawInput ?? "").trim();
  switch (studyMode) {
    case "word":
      return { subject: `the biblical word/term "${input}"`, noun: "word" };
    case "theme":
      return { subject: `the biblical theme of "${input}"`, noun: "theme" };
    case "character":
      return { subject: `the biblical character ${input}`, noun: "character study" };
    case "word_journey":
      return { subject: `the original word behind "${input}", followed through every place it appears in scripture`, noun: "word" };
    case "type_shadow":
      return { subject: `${input}, as an Old Testament type and shadow fulfilled in Jesus Christ`, noun: "type" };
    // verse / passage / context / chain: the input is a scripture reference,
    // so use it as-is.
    default:
      return { subject: input, noun: "passage" };
  }
}

// What each mode should actually concentrate on. Injected into the prior
// analysis (which feeds every tab) and the commentary so a Theme study reads
// differently from a Verse study rather than all modes producing the same
// shape. Mirrors the mode descriptions shown in the UI (StudyEngine.tsx).
function studyModeFocus(studyMode: string): string {
  switch (studyMode) {
    case "verse":
      return "Focus on this single verse: its precise meaning, key words, immediate context, and doctrinal significance.";
    case "word":
      return "Focus on the word itself: its original Greek/Hebrew term, its semantic range, and how it is used across scripture.";
    case "passage":
      return "Walk through the passage verse by verse: its flow, structure, internal themes, and connections.";
    case "context":
      return "Focus on why this was written: the original audience, the book's purpose, and the argument being made.";
    case "chain":
      return "Focus on the list or progression: break it down step by step, showing how each item builds on the last.";
    case "theme":
      return "Trace this theme across the whole of scripture — how it is introduced, develops, and culminates from Genesis to Revelation.";
    case "character":
      return "Focus on this person's life: their calling, defining moments, failures, growth, and legacy — and what God formed in and through them.";
    case "word_journey":
      return "Follow this one original word through the verses where it appears (listed in the verified data), in Bible order and book by book: where it is first used and what it meant there, how its meaning develops, the different English words the KJV uses for it and why, and where it reaches its fullest sense. Draw every observation from the listed verses.";
    case "type_shadow":
      return "Treat this as an Old Testament type or shadow. First let the picture stand in its own setting. Then show, point by point, how each feature corresponds to its fulfilment in Jesus Christ in the New Testament, citing the verses. Then say plainly where the type stops — what it cannot show — so it is never pressed beyond Scripture.";
    default:
      return "";
  }
}

function buildCommentaryPrompt(
  scripture: string,
  studyMode: string,
  outputStyle: string,
  // deno-lint-ignore no-explicit-any
  analysis: any,
): string {
  const focus = studyModeFocus(studyMode);
  return `Write a deep, thorough commentary on ${scripture}.

Study Mode: ${studyMode}
${focus ? `Focus for this mode: ${focus}\n` : ""}Output Style: ${outputStyle ?? "deep"}

Governing Truth: ${analysis.governing_truth ?? ""}
Context: ${analysis.context_notes ?? ""}
Key Terms: ${(analysis.key_terms ?? []).join(", ")}

Write the full commentary including:
- Passage text and verse-by-verse analysis
- Historical and cultural context
- Key theological insights
- Practical application
- Preaching insights

Be thorough but concise. Target 1500-2000 words. Do not pad with unnecessary repetition.

Be thorough. This is for a minister who 
studies deeply and preaches with authority.
Write in flowing prose, not bullet points.`;
}

function buildGreekHebrewPrompt(
  scripture: string,
  // deno-lint-ignore no-explicit-any
  analysis: any,
): string {
  return `Provide Greek and Hebrew word studies 
for key terms in ${scripture}.

Key terms to study: 
${(analysis.key_terms ?? []).join(", ")}

Return your response as clean HTML only.

Use this structure for each word:

<div class='word-card'>
  <h3 class='original'>[Greek/Hebrew word]</h3>
  <p class='transliteration'>[transliteration] · [strongs]</p>
  <p class='english'>[english word]</p>
  <p class='definition'>[definition]</p>
  <p class='significance'>[significance]</p>
</div>

No JSON. No markdown. Just this HTML.`;
}

function buildCrossReferencesPrompt(
  scripture: string,
  // deno-lint-ignore no-explicit-any
  analysis: any,
): string {
  return `Find strong cross references for ${scripture}.

Governing truth: ${analysis.governing_truth ?? ""}

Find 8-12 strong references. 
Prioritize New Testament connections 
and doctrinal connections.

Return your response as clean HTML only.

Use this structure for each reference:

<div class='ref-card'>
  <h3 class='verse'>[Book Chapter:Verse]</h3>
  <p class='text'>[KJV verse text]</p>
  <p class='connection'>[connection explanation]</p>
  <span class='theme'>[theme]</span>
</div>

No JSON. No markdown. Just this HTML.`;
}

function buildDoctrinalPrompt(
  scripture: string,
  // deno-lint-ignore no-explicit-any
  analysis: any,
): string {
  return `Analyze the doctrinal significance of 
${scripture} from an Apostolic/Oneness perspective.

Governing truth: ${analysis.governing_truth ?? ""}

Cover:
- Primary doctrine taught in this passage
- Connection to salvation (repentance, baptism, Holy Ghost)
- Oneness theology implications
- Formation and sanctification implications
- Common doctrinal errors to avoid when teaching this

Write in flowing paragraphs for a minister 
who preaches Apostolic doctrine.`;
}

function buildTopicalChainsPrompt(
  scripture: string,
  // deno-lint-ignore no-explicit-any
  analysis: any,
): string {
  return `Build topical chains from ${scripture}.

Governing truth: ${analysis.governing_truth ?? ""}

Build 4-5 strong chains with 4-6 
scriptures each. Focus on themes 
relevant to Apostolic preaching.

Return your response as clean HTML only.

Use this structure for each chain:

<div class='chain'>
  <h2 class='theme'>[theme title]</h2>
  [for each scripture:]
  <div class='chain-verse'>
    <h4>[verse reference]</h4>
    <p class='text'>[KJV text]</p>
    <p class='connection'>[connection]</p>
  </div>
  <div class='preaching-angle'>[preaching angle]</div>
</div>

No JSON. No markdown. Just this HTML.`;
}
