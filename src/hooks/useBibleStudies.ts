import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import type { LessonContent, StudySetup } from "@/lib/studyLesson";

export interface BibleStudy extends StudySetup {
  id: string;
  user_id: string;
  title: string;
  subtitle: string;
  church_name: string;
  teacher_name: string;
  show_blanks: boolean;
  created_at: string;
  updated_at: string;
}
export interface BibleLesson {
  id: string;
  study_id: string;
  user_id: string;
  position: number;
  title: string;
  scripture: string;
  main_point: string;
  status: "planned" | "writing" | "ready" | "failed";
  job_id: string | null;
  content: LessonContent | null;
  previous: LessonContent | null;
  updated_at: string;
}
export type StudyListItem = Pick<BibleStudy, "id" | "title" | "weeks" | "audience" | "church_name" | "teacher_name" | "updated_at"> & {
  lessons: Array<{ status: BibleLesson["status"] }>;
};

// The generated database types do not know these tables yet.
const table = (name: "bible_studies" | "bible_study_lessons") => supabase.from(name as any) as any;

/** The member's studies, newest first. The lessons' text is not fetched here. */
export function useBibleStudies() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["bible-studies", user?.id],
    enabled: !!user,
    queryFn: async (): Promise<StudyListItem[]> => {
      const { data, error } = await table("bible_studies")
        .select("id, title, weeks, audience, church_name, teacher_name, updated_at, lessons:bible_study_lessons(status)")
        .eq("user_id", user!.id).order("updated_at", { ascending: false }).limit(100);
      if (error) throw error;
      return ((data ?? []) as any[]).map((s) => ({ ...s, lessons: s.lessons ?? [] }));
    },
  });
}

/** One study with its weeks. Looks again every few seconds while a week is being written. */
export function useBibleStudy(id: string | undefined) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["bible-study", user?.id, id],
    enabled: !!user && !!id,
    refetchInterval: (q) => (q.state.data?.lessons.some((l) => l.status === "writing") ? 4000 : false),
    queryFn: async (): Promise<{ study: BibleStudy; lessons: BibleLesson[] } | null> => {
      const [s, l] = await Promise.all([
        table("bible_studies").select("*").eq("id", id).eq("user_id", user!.id).maybeSingle(),
        table("bible_study_lessons").select("*").eq("study_id", id).eq("user_id", user!.id).order("position", { ascending: true }),
      ]);
      if (s.error) throw s.error;
      if (l.error) throw l.error;
      return s.data ? { study: s.data as BibleStudy, lessons: (l.data ?? []) as BibleLesson[] } : null;
    },
  });
}

export function useBibleStudyActions(id: string | undefined) {
  const { user } = useAuth();
  const qc = useQueryClient();
  const key = ["bible-study", user?.id, id];
  const refresh = () => Promise.all([
    qc.invalidateQueries({ queryKey: key }),
    qc.invalidateQueries({ queryKey: ["bible-studies", user?.id] }),
  ]);
  /** Shows a change at once. A read already on its way would undo it, so that is stopped first. */
  const show = async (f: (d: { study: BibleStudy; lessons: BibleLesson[] }) => { study: BibleStudy; lessons: BibleLesson[] }) => {
    await qc.cancelQueries({ queryKey: key });
    qc.setQueryData(key, (d: any) => (d ? f(d) : d));
  };
  const must = (r: { error: any; data?: any[] | null }) => {
    if (r.error) throw r.error;
    // A row that is gone, or not theirs, answers with nothing rather than an error.
    if (r.data && !r.data.length) throw new Error("That could not be saved. Please reload the page.");
  };

  const saveStudy = useMutation({
    mutationFn: async (patch: Partial<BibleStudy>) => {
      await show((d) => ({ ...d, study: { ...d.study, ...patch } }));
      must(await table("bible_studies").update(patch).eq("id", id).eq("user_id", user!.id).select("id"));
    },
    onError: () => void refresh(),
  });
  const saveLesson = useMutation({
    mutationFn: async ({ lessonId, patch }: { lessonId: string; patch: Partial<BibleLesson> }) => {
      await show((d) => ({ ...d, lessons: d.lessons.map((l) => (l.id === lessonId ? { ...l, ...patch } : l)) }));
      must(await table("bible_study_lessons").update(patch).eq("id", lessonId).eq("user_id", user!.id).select("id"));
    },
  });
  const addLesson = useMutation({
    mutationFn: async (position: number) => {
      must(await table("bible_study_lessons").insert({ study_id: id, user_id: user!.id, position, title: "", scripture: "", main_point: "", status: "planned", content: null }).select("id"));
      must(await table("bible_studies").update({ weeks: position }).eq("id", id).eq("user_id", user!.id).select("id"));
      await refresh();
    },
  });
  /** Saves the weeks in this order, and takes away any that are no longer in it. */
  const arrange = useMutation({
    mutationFn: async ({ order, removed }: { order: string[]; removed?: string }) => {
      if (removed) must(await table("bible_study_lessons").delete().eq("id", removed).eq("user_id", user!.id).select("id"));
      await show((d) => ({ study: { ...d.study, weeks: order.length }, lessons: order.map((x, i) => ({ ...d.lessons.find((l) => l.id === x)!, position: i + 1 })) }));
      for (const r of await Promise.all(order.map((x, i) => table("bible_study_lessons").update({ position: i + 1 }).eq("id", x).eq("user_id", user!.id).select("id")))) must(r);
      must(await table("bible_studies").update({ weeks: order.length }).eq("id", id).eq("user_id", user!.id).select("id"));
    },
    onSettled: () => void refresh(),
  });
  const removeStudy = useMutation({
    mutationFn: async (studyId: string) => {
      must(await table("bible_studies").delete().eq("id", studyId).eq("user_id", user!.id).select("id"));
      await qc.invalidateQueries({ queryKey: ["bible-studies", user?.id] });
    },
  });
  return { saveStudy, saveLesson, addLesson, arrange, removeStudy, refresh };
}

/**
 * Why a week was not written, in the words the server left for the member, or null when it was. A rewrite that
 * failed leaves the week as it was ("ready"), so only the job can say.
 */
export async function whyNotWritten(lesson: Pick<BibleLesson, "job_id" | "status">, userId: string): Promise<string | null> {
  const plain = "It could not be written this time. Your credits were returned. Please try again.";
  const job = lesson.job_id
    ? (await supabase.from("ai_jobs").select("status, error_message").eq("id", lesson.job_id).eq("user_id", userId).maybeSingle()).data
    : null;
  if (lesson.status !== "failed" && job?.status !== "failed") return null;
  const m = job?.error_message?.trim();
  return m ? (/credits/i.test(m) ? m : `${m} Your credits were returned.`) : plain;
}
