import { BookOpen, Compass, PenLine, Zap, type LucideIcon } from "lucide-react";
import type { StudyNoteSource } from "@/hooks/useStudyNotesV2";

/**
 * Where a note came from. The icon and the label carry the difference; the
 * colour is the one accent used everywhere else.
 */
export const NOTE_SOURCES: Record<StudyNoteSource, { label: string; icon: LucideIcon }> = {
  bible_reader: { label: "Bible Reader", icon: BookOpen },
  study_engine: { label: "Study Engine", icon: Zap },
  study_tools: { label: "Verse Reference", icon: Compass },
  manual: { label: "Written here", icon: PenLine },
};

export const NOTE_SOURCE_KEYS = Object.keys(NOTE_SOURCES) as StudyNoteSource[];

/** A source the list does not know reads as a note written here. */
export const noteSource = (s: string | null | undefined): StudyNoteSource =>
  s && s in NOTE_SOURCES ? (s as StudyNoteSource) : "manual";
