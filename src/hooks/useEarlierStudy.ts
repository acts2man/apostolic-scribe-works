import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { OutputStyle, StudyMode } from "@/hooks/useStudyEngine";

/**
 * The member's latest study, when they left it before saving it.
 *
 * A study keeps being written on the server after the page is closed, and it has been paid
 * for. The Study Engine opens on a clean screen by design, so without this the finished study
 * could never be seen again. It is offered in one line on that screen, never opened by itself.
 */
export interface EarlierStudy {
  id: string;
  input: string;
  studyMode: StudyMode;
  outputStyle: OutputStyle;
  focus: string;
  running: boolean;
}

const KEY = "mos-study-done";
const WINDOW_MS = 24 * 60 * 60 * 1000;
/** Past this the cleaner has failed the job and returned its credits. */
const RUNNING_MS = 10 * 60 * 1000;

interface JobRow { id: string; status: string; created_at: string; input_payload: unknown }

export function toEarlierStudy(row: JobRow | null | undefined, doneId: string | null, now = Date.now()): EarlierStudy | null {
  if (!row || row.id === doneId) return null;
  const age = now - new Date(row.created_at).getTime();
  const running = row.status === "pending" || row.status === "processing";
  if (age > WINDOW_MS || (running && age > RUNNING_MS) || (!running && row.status !== "completed")) return null;
  const p = (row.input_payload ?? {}) as Record<string, string | undefined>;
  if (!p.scripture) return null;
  return {
    id: row.id, input: p.scripture, studyMode: (p.study_mode ?? "verse") as StudyMode,
    outputStyle: (p.output_style ?? "deep") as OutputStyle, focus: p.focus ?? "", running,
  };
}

const read = (userId: string) => { try { return localStorage.getItem(`${KEY}:${userId}`); } catch { return null; } };

/** @param onStartScreen look again each time the clean screen shows */
export function useEarlierStudy(userId: string | undefined, onStartScreen: boolean) {
  const [study, setStudy] = useState<EarlierStudy | null>(null);

  useEffect(() => {
    if (!userId || !onStartScreen) return;
    let live = true;
    supabase.from("ai_jobs").select("id, status, created_at, input_payload")
      .eq("user_id", userId).eq("job_type", "study")
      .order("created_at", { ascending: false }).limit(1)
      .then(({ data }) => { if (live) setStudy(toEarlierStudy(data?.[0] as JobRow | undefined, read(userId))); });
    return () => { live = false; };
  }, [userId, onStartScreen]);

  /** Saved, or put away: stop offering it. */
  const finishWith = useCallback((jobId: string | null | undefined) => {
    if (!userId || !jobId) return;
    try { localStorage.setItem(`${KEY}:${userId}`, jobId); } catch { /* private mode: offered again, no harm */ }
    setStudy((s) => (s?.id === jobId ? null : s));
  }, [userId]);

  return { study, finishWith };
}
