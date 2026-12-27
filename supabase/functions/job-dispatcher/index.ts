import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { requestKey, sameRequest } from "../_shared/same-request.ts";
import { sermonCredits } from "../_shared/writing-complexity.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};


/** Keep provider internals out of what the app displays. Full text goes to the logs. */
function userFacingFailure(raw: string): string {
  const t = String(raw).toLowerCase();
  if (/429|529|overloaded|rate.?limit/.test(t)) return "The system is busy right now. Please try again in a moment.";
  if (/500|502|503|504|api_error|internal server/.test(t)) return "The system had a problem completing this. Please try again.";
  if (/timeout|timed out|aborted/.test(t)) return "This took too long to finish. Please try again.";
  if (/json|parse|unterminated|unexpected token/.test(t)) return "The response came back incomplete. Please try again.";
  if (/401|403|unauthorized|forbidden|api key|not set/.test(t)) return "The system could not be reached. Please contact support if this continues.";
  return "This could not be completed. Please try again.";
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
    const supabaseServiceKey =
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
    const supabaseAnonKey =
      Deno.env.get("SUPABASE_ANON_KEY") ?? "";

    // Get auth token from request
    const authHeader = req.headers.get("Authorization");
    const supabaseAuth = createClient(
      supabaseUrl,
      supabaseAnonKey,
      { global: { headers: {
        Authorization: authHeader ?? ""
      }}}
    );

    // Verify user
    const { data: { user }, error: authError } =
      await supabaseAuth.auth.getUser();
    if (authError || !user) {
      return new Response(
        JSON.stringify({ error: "Unauthorized" }),
        { status: 401, headers: {
          ...corsHeaders,
          "Content-Type": "application/json"
        }}
      );
    }

    const { job_type, input_payload } = await req.json();

    if (!job_type) {
      return new Response(
        JSON.stringify({ error: "job_type is required" }),
        { status: 400, headers: {
          ...corsHeaders,
          "Content-Type": "application/json"
        }}
      );
    }

    // Nothing to work from: refuse before anything is charged.
    const filled = (k: string) => typeof input_payload?.[k] === "string" && input_payload[k].trim().length > 0;
    if ((job_type === "study" && !filled("scripture")) ||
        (job_type === "sermon" && !filled("scripture") && !filled("topic") && !input_payload?.study_context)) {
      return new Response(
        JSON.stringify({ error: "Please enter a scripture, word or topic first.", code: "nothing_entered" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    // Study Builder: one job writes one week, and the week must be the caller's own.
    if (job_type === "study_lesson") {
      const lessonId = String(input_payload?.lesson_id ?? "");
      const { data: lesson } = /^[0-9a-f-]{36}$/i.test(lessonId)
        ? await createClient(supabaseUrl, supabaseServiceKey).from("bible_study_lessons")
          .select("id, title, scripture, main_point").eq("id", lessonId).eq("user_id", user.id).maybeSingle()
        : { data: null };
      if (!lesson) {
        return new Response(
          JSON.stringify({ error: "That week could not be found. Please reload the page.", code: "not_found" }),
          { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } },
        );
      }
      if (!lesson.title.trim() || !lesson.scripture.trim()) {
        return new Response(
          JSON.stringify({ error: "Give this week a title and a scripture first.", code: "nothing_entered" }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } },
        );
      }
    }

    // One price covers one job, so what goes into it has a ceiling. The largest real one so far was
    // about 43,000 characters; this leaves room for several times that.
    if (JSON.stringify(input_payload ?? {}).length > 250_000) {
      return new Response(
        JSON.stringify({ error: "That is too much text for one request. Please shorten it and try again.", code: "too_long" }),
        { status: 413, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    // Service role client for DB writes
    const supabase = createClient(
      supabaseUrl,
      supabaseServiceKey
    );

    // ── Reaper (H2) ──────────────────────────────────────────────────────────
    // Before creating a new job, sweep this user's stranded jobs. A hard kill of
    // the worker (edge wall-clock timeout / OOM / crash) leaves a row at
    // 'processing' forever — the worker's try/catch/finally cannot run on a hard
    // kill. There is no cron in this stack, so we reap on dispatch: the next
    // generation clears the previous stuck row. Thresholds are based on the real
    // numbers — a run takes ~110-130s and the worker's execution ceiling is 300s,
    // so a job still 'processing' after 6 min is definitively dead; a job still
    // 'pending' after 3 min was never picked up by a worker. Scoped to this user
    // (service role bypasses RLS, so the user_id filter is the guard).
    try {
      const nowMs = Date.now();
      const processingCutoff = new Date(nowMs - 6 * 60 * 1000).toISOString();
      const pendingCutoff = new Date(nowMs - 3 * 60 * 1000).toISOString();
      const { data: reapedProcessing } = await supabase
        .from("ai_jobs")
        .update({
          status: "failed",
          error_message: "This generation timed out — it did not finish within the expected time. Please try generating again.",
        })
        .eq("user_id", user.id)
        .eq("status", "processing")
        .lt("created_at", processingCutoff)
        .select("id");
      const { data: reapedPending } = await supabase
        .from("ai_jobs")
        .update({
          status: "failed",
          error_message: "This generation never started — the worker was not reachable. Please try generating again.",
        })
        .eq("user_id", user.id)
        .eq("status", "pending")
        .lt("created_at", pendingCutoff)
        .select("id");
      const reapedCount = (reapedProcessing?.length ?? 0) + (reapedPending?.length ?? 0);
      if (reapedCount > 0) {
        console.log(`[job-dispatcher] reaped ${reapedCount} stranded job(s) for user ${user.id}`);
      }
    } catch (e) {
      // A reaper failure must never block a new generation.
      console.error("[job-dispatcher] reaper sweep errored:", e instanceof Error ? e.message : String(e));
    }

    // Credits: the ai_jobs insert trigger charges the job's price times
    // `credit_units`. A sermon's units come from its complexity and voice
    // reference, resolved the way generate-direct resolves them (request, then
    // the saved profile, then the default). Only this server sets the field; a
    // value the client sent is overwritten.
    const payload: Record<string, unknown> = { ...(input_payload ?? {}) };
    delete payload.credit_units;
    if (job_type === "sermon") {
      let complexity = typeof payload.writing_complexity === "string" ? payload.writing_complexity : null;
      let tier = typeof payload.context_tier === "string" ? payload.context_tier : null;
      if (!complexity || !tier) {
        const { data: prof } = await supabase
          .from("profiles")
          .select("*")
          .eq("user_id", user.id)
          .maybeSingle();
        complexity = complexity || ((prof as any)?.writing_complexity ?? null);
        tier = tier || ((prof as any)?.context_tier ?? null);
      }
      payload.credit_units = sermonCredits(complexity, tier);
    }

    // The same request sent twice (a double press, two tabs, a retry on a slow connection) is one job
    // and one charge: while an identical one is still running, hand that one back.
    const fingerprint = await requestKey([user.id, job_type, input_payload ?? {}]);
    const { data: first, error: hitError } = await supabase.rpc("rate_limit_hit", {
      p_key: `job:${fingerprint}`, p_max: 1, p_window_seconds: 20,
    });
    // A second press can arrive before the first one's row exists; give it a moment.
    if (!hitError && first === false) await new Promise((r) => setTimeout(r, 1500));
    const { data: running } = await supabase
      .from("ai_jobs")
      .select("id, status, input_payload")
      .eq("user_id", user.id)
      .eq("job_type", job_type)
      .in("status", ["pending", "processing"])
      .order("created_at", { ascending: true })
      .limit(10);
    const same = (running ?? []).find((j) => sameRequest(j.input_payload, payload));
    if (same) {
      console.log(`[job-dispatcher] identical ${job_type} job ${same.id} is already running; not starting another`);
      return new Response(
        JSON.stringify({ success: true, job_id: same.id, status: same.status, sections: getSectionsForJobType(job_type), already_running: true }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    // Take the week before charging for it, so two presses (or two tabs) can never write it twice. A week
    // left "writing" by something that died is free again after ten minutes.
    let release: (() => Promise<void>) | null = null;
    if (job_type === "study_lesson") {
      const stale = new Date(Date.now() - 10 * 60 * 1000).toISOString();
      const { data: before } = await supabase.from("bible_study_lessons")
        .select("status, content").eq("id", payload.lesson_id).eq("user_id", user.id).single();
      const { data: taken } = await supabase.from("bible_study_lessons")
        .update({ status: "writing", job_id: null })
        .eq("id", payload.lesson_id).eq("user_id", user.id)
        .or(`status.neq.writing,updated_at.lt.${stale}`)
        .select("id");
      if (!taken?.length) {
        return new Response(
          JSON.stringify({ error: "This week is already being written.", code: "already_running" }),
          { status: 409, headers: { ...corsHeaders, "Content-Type": "application/json" } },
        );
      }
      const was = before?.status === "writing" ? (before?.content ? "ready" : "failed") : before?.status ?? "planned";
      release = async () => {
        await supabase.from("bible_study_lessons").update({ status: was }).eq("id", payload.lesson_id).eq("user_id", user.id);
      };
    }

    // Create the job record instantly
    const { data: job, error: jobError } = await supabase
      .from("ai_jobs")
      .insert({
        user_id: user.id,
        job_type,
        status: "pending",
        input_payload: payload,
      })
      .select()
      .single();

    if ((jobError || !job) && release) await release();

    // Refused for credits, plan or pace: say so the way every other tool does (see _shared/credits.ts).
    if (jobError?.code === "P0001") {
      const reason = jobError.details;
      const code = reason === "rate_limited" || reason === "byo_no_key" ? reason : reason === "no_credits" ? "out_of_credits" : "plan_locked";
      return new Response(
        JSON.stringify({ success: false, error: jobError.message, code }),
        { status: code === "rate_limited" ? 429 : 402, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }
    if (jobError || !job) {
      throw new Error(
        `Failed to create job: ${jobError?.message}`
      );
    }

    if (job_type === "study_lesson") {
      const { error: linkError } = await supabase.from("bible_study_lessons")
        .update({ job_id: job.id }).eq("id", payload.lesson_id).eq("user_id", user.id);
      if (linkError) {
        // Without the link nothing could put this week back if the job died: stop now, which refunds it.
        await supabase.from("ai_jobs").update({ status: "failed", error_message: "This could not be started. Please try again." }).eq("id", job.id);
        await release?.();
        throw new Error(`Could not link the lesson to its job: ${linkError.message}`);
      }
    }

    // Create pending section records based on job type
    const sections = getSectionsForJobType(job_type);
    if (sections.length > 0) {
      await supabase
        .from("ai_job_sections")
        .insert(
          sections.map((section) => ({
            job_id: job.id,
            user_id: user.id,
            section_name: section,
            status: "pending",
          }))
        );
    }

    // Trigger the worker in the background. Register the promise with
    // EdgeRuntime.waitUntil (guarded — the same pattern analyze-voice uses) so the
    // dispatcher instance is not torn down before the fetch is dispatched, which
    // would strand the job at 'pending'. We still don't await it — the response
    // returns immediately with the job id.
    const workerTrigger = triggerWorker(
      supabaseUrl,
      supabaseServiceKey,
      job.id,
      job_type,
      user.id,
      input_payload
    ).catch(async (err) => {
      console.error("Worker trigger failed:", err);
      // Awaited: a query that nothing awaits is never sent, so the job used to stay "pending" until the
      // sweep found it minutes later. Failing it here also returns the credits at once.
      await supabase
        .from("ai_jobs")
        .update({
          status: "failed",
          error_message: userFacingFailure(err.message),
        })
        .eq("id", job.id)
        // Only a job the worker never picked up. This call can time out while the worker is still
        // writing; that job is the worker's to finish, or the sweep's.
        .eq("status", "pending");
    });
    // deno-lint-ignore no-explicit-any
    const runtime = (globalThis as any).EdgeRuntime;
    if (runtime && typeof runtime.waitUntil === "function") {
      runtime.waitUntil(workerTrigger);
    }

    // Return job ID immediately — don't wait for worker
    return new Response(
      JSON.stringify({
        success: true,
        job_id: job.id,
        status: "pending",
        sections,
      }),
      { headers: {
        ...corsHeaders,
        "Content-Type": "application/json"
      }}
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error("job-dispatcher error:", message);
    return new Response(
      JSON.stringify({
        success: false,
        error: message,
      }),
      { status: 500, headers: {
        ...corsHeaders,
        "Content-Type": "application/json"
      }}
    );
  }
});

function getSectionsForJobType(jobType: string): string[] {
  switch (jobType) {
    case "study":
      return [
        "prior_analysis",
        "commentary",
        "greek_hebrew",
        "cross_references",
        "doctrinal",
        "topical_chains",
      ];
    case "sermon":
      return [
        "opening",
        "context",
        "tension",
        "revelation",
        "application",
        "prophetic_build",
        "altar_call",
      ];
    case "study_lesson":
      return ["lesson"];
    default:
      return [];
  }
}

async function triggerWorker(
  supabaseUrl: string,
  serviceKey: string,
  jobId: string,
  jobType: string,
  userId: string,
  inputPayload: unknown,
): Promise<void> {
  const workerUrl =
    `${supabaseUrl}/functions/v1/job-worker`;

  const response = await fetch(workerUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${serviceKey}`,
    },
    body: JSON.stringify({
      job_id: jobId,
      job_type: jobType,
      user_id: userId,
      input_payload: inputPayload,
    }),
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(
      `Worker responded with ${response.status}: ${
        JSON.stringify(err)
      }`
    );
  }
}
