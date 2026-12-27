import type { BibleLesson, BibleStudy } from "@/hooks/useBibleStudies";
import type { StudySetup } from "@/lib/studyLesson";

export interface SampleStudy extends Omit<StudySetup, "weeks"> { slug: string; title: string; subtitle: string; scripture: string; lessons: number }
type SampleLesson = Pick<BibleLesson, "title" | "scripture" | "main_point" | "content">;

/**
 * Finished studies anyone with the Study Builder can open, print and copy the setup of. They were written by the
 * Study Builder from exactly these setups, then proofread by hand against the KJV. The lessons load when one is opened.
 */
export const SAMPLE_STUDIES: SampleStudy[] = [
  {
    slug: "who-is-jesus", title: "Who Is Jesus?", scripture: "John 1 and Acts 2", lessons: 2,
    subtitle: "Jesus is God Himself come in the flesh, and what that means for how a person comes to Him.",
    start_kind: "topic", subject: "Who is Jesus?", audience: "new_converts", minutes: 30, flow: "topic", direction: "",
  },
  {
    slug: "standing-in-the-evil-day", title: "Standing in the Evil Day", scripture: "Ephesians 6:10-18", lessons: 2,
    subtitle: "What each piece of God’s armour did for a soldier, and what it does for us.",
    start_kind: "passage", subject: "Ephesians 6:10-18", audience: "adults", minutes: 60, flow: "own",
    direction: "Start each week with a short story from everyday life. Spend most of the time on what each piece of armour did for a soldier, then what it does for us. End with a time of prayer together.",
  },
  {
    slug: "joseph", title: "Joseph: Faithful When No One Sees", scripture: "Genesis 39 and 41", lessons: 2,
    subtitle: "How Joseph held on to God through betrayal, temptation and being forgotten.",
    start_kind: "character", subject: "Joseph", audience: "youth", minutes: 30, flow: "discussion", direction: "",
  },
];

const FILES: Record<string, () => Promise<{ default: unknown }>> = {
  "who-is-jesus": () => import("./who-is-jesus.json"),
  "standing-in-the-evil-day": () => import("./standing-in-the-evil-day.json"),
  joseph: () => import("./joseph.json"),
};

/** The sample in the shape of a member's own study, so the same paper and the same printing serve both. */
export async function loadSample(slug: string | undefined): Promise<{ study: BibleStudy; lessons: BibleLesson[] } | null> {
  const s = SAMPLE_STUDIES.find((x) => x.slug === slug);
  if (!s) return null;
  const rows = (await FILES[s.slug]()).default as SampleLesson[];
  return {
    study: {
      id: s.slug, user_id: "", title: s.title, subtitle: s.subtitle, start_kind: s.start_kind, subject: s.subject, weeks: rows.length, audience: s.audience,
      minutes: s.minutes, flow: s.flow, direction: s.direction, church_name: "", teacher_name: "", show_blanks: true, created_at: "", updated_at: "",
    },
    lessons: rows.map((l, i) => ({ ...l, id: `${s.slug}-${i + 1}`, study_id: s.slug, user_id: "", position: i + 1, status: "ready", job_id: null, previous: null, updated_at: "" })),
  };
}
