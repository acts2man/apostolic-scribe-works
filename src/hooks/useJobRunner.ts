/**
 * USE JOB RUNNER — LOCKED
 *
 * The backfillSections() pattern below is critical and must be preserved.
 * It guarantees that local state matches the database even when realtime
 * events are missed, dropped, or arrive out of order.
 *
 * Why this exists:
 *   - Realtime postgres_changes can occasionally drop INSERT/UPDATE events,
 *     leaving sections marked "loading" forever in the UI even though the
 *     database has fully completed content.
 *   - backfillSections() reconciles by reading every row for the job from
 *     ai_job_sections and merging the most useful version into state
 *     (prefer rows that have content; prefer "completed" over earlier
 *     statuses).
 *
 * Backfill is invoked in three places — DO NOT remove any of them:
 *   1. Right after subscribing to a job (rows may exist before subscribe).
 *   2. When the parent ai_jobs row transitions to "completed" or "failed".
 *   3. On-demand via refreshSections() when the UI detects a tab whose
 *      status is "loaded" but whose content is missing.
 *
 * If you change subscription / polling logic, keep all three triggers.
 */
import { useState, useEffect, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";

export type SectionStatus =
  | "pending"
  | "processing"
  | "completed"
  | "failed";

export interface JobSection {
  section_name: string;
  status: SectionStatus;
  // deno-lint-ignore no-explicit-any
  content: any;
  error_message: string | null;
}

export interface JobState {
  job_id: string | null;
  status:
    | "idle"
    | "pending"
    | "processing"
    | "completed"
    | "failed";
  sections: Record<string, JobSection>;
  error: string | null;
}

export function useJobRunner() {
  const [jobState, setJobState] = useState<JobState>({
    job_id: null,
    status: "idle",
    sections: {},
    error: null,
  });

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const subscriptionRef = useRef<any>(null);

  // Backfill all sections directly from the database. Used both as a safety
  // net (in case a realtime event is missed) and on job completion to
  // guarantee state matches the DB.
  const backfillSections = async (jobId: string) => {
    const { data, error } = await supabase
      .from("ai_job_sections")
      .select("section_name, status, content, error_message")
      .eq("job_id", jobId);

    if (error || !data) return;

    setJobState((prev) => {
      const merged: Record<string, JobSection> = { ...prev.sections };
      for (const row of data) {
        const name = row.section_name as string;
        const incoming: JobSection = {
          section_name: name,
          status: row.status as SectionStatus,
          content: row.content,
          error_message: row.error_message ?? null,
        };
        const existing = merged[name];
        // Prefer the row that has actual content; otherwise prefer "completed".
        if (
          !existing ||
          (incoming.status === "completed" && existing.status !== "completed") ||
          (incoming.content && !existing.content)
        ) {
          merged[name] = incoming;
        }
      }
      return { ...prev, sections: merged };
    });
  };

  const subscribeToJob = (jobId: string) => {
    if (subscriptionRef.current) {
      supabase.removeChannel(subscriptionRef.current);
    }

    const handleSectionRow = (payload: { new: JobSection }) => {
      const section = payload.new as JobSection;
      setJobState((prev) => ({
        ...prev,
        sections: {
          ...prev.sections,
          [section.section_name]: section,
        },
      }));
    };

    const channel = supabase
      .channel(`job-${jobId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "ai_job_sections",
          filter: `job_id=eq.${jobId}`,
        },
        handleSectionRow,
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "ai_job_sections",
          filter: `job_id=eq.${jobId}`,
        },
        handleSectionRow,
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "ai_jobs",
          filter: `id=eq.${jobId}`,
        },
        (payload) => {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const job = payload.new as any;
          setJobState((prev) => ({
            ...prev,
            status: job.status,
            error: job.error_message ?? null,
          }));

          if (job.status === "completed" || job.status === "failed") {
            // Backfill from DB to guarantee no missed sections.
            backfillSections(jobId);
            setTimeout(() => {
              if (subscriptionRef.current) {
                supabase.removeChannel(subscriptionRef.current);
                subscriptionRef.current = null;
              }
            }, 2000);
          }
        },
      )
      .subscribe();

    subscriptionRef.current = channel;

    // Initial backfill in case rows already exist before we subscribed.
    backfillSections(jobId);
  };

  const submitJob = async (
    jobType: string,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    inputPayload: any,
  ): Promise<string | null> => {
    try {
      setJobState({
        job_id: null,
        status: "pending",
        sections: {},
        error: null,
      });

      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error("Not authenticated");

      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL ?? "";
      const anonKey =
        (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined) ??
        (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) ??
        "";

      const response = await fetch(
        `${supabaseUrl}/functions/v1/job-dispatcher`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${session.access_token}`,
            "apikey": anonKey,
          },
          body: JSON.stringify({
            job_type: jobType,
            input_payload: inputPayload,
          }),
        },
      );

      if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        throw new Error(
          err.error ?? `Dispatcher error ${response.status}`,
        );
      }

      const data = await response.json();
      const jobId: string = data.job_id;

      const initialSections: Record<string, JobSection> = {};
      ((data.sections ?? []) as string[]).forEach((name) => {
        initialSections[name] = {
          section_name: name,
          status: "pending",
          content: null,
          error_message: null,
        };
      });

      setJobState((prev) => ({
        ...prev,
        job_id: jobId,
        status: "processing",
        sections: initialSections,
      }));

      subscribeToJob(jobId);

      return jobId;
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      setJobState((prev) => ({
        ...prev,
        status: "failed",
        error: message,
      }));
      return null;
    }
  };

  const resetJob = () => {
    if (subscriptionRef.current) {
      supabase.removeChannel(subscriptionRef.current);
      subscriptionRef.current = null;
    }
    setJobState({
      job_id: null,
      status: "idle",
      sections: {},
      error: null,
    });
  };

  useEffect(() => {
    return () => {
      if (subscriptionRef.current) {
        supabase.removeChannel(subscriptionRef.current);
        subscriptionRef.current = null;
      }
    };
  }, []);

  const refreshSections = async () => {
    if (!jobState.job_id) return;
    await backfillSections(jobState.job_id);
  };

  return { jobState, submitJob, resetJob, refreshSections };
}
