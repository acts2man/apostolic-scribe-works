import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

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

    // Service role client for DB writes
    const supabase = createClient(
      supabaseUrl,
      supabaseServiceKey
    );

    // Create the job record instantly
    const { data: job, error: jobError } = await supabase
      .from("ai_jobs")
      .insert({
        user_id: user.id,
        job_type,
        status: "pending",
        input_payload: input_payload ?? {},
      })
      .select()
      .single();

    if (jobError || !job) {
      throw new Error(
        `Failed to create job: ${jobError?.message}`
      );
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

    // Trigger the worker asynchronously
    // We do NOT await this — it runs in background
    triggerWorker(
      supabaseUrl,
      supabaseServiceKey,
      job.id,
      job_type,
      user.id,
      input_payload
    ).catch((err) => {
      console.error("Worker trigger failed:", err);
      // Update job status to failed
      supabase
        .from("ai_jobs")
        .update({
          status: "failed",
          error_message: err.message,
        })
        .eq("id", job.id);
    });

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
