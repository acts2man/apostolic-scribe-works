// The Study Builder's rules, shared with the server so both read a lesson the same way.
export * from "../../supabase/functions/_shared/study-lesson.ts";

import type { Audience, Flow, StartKind } from "../../supabase/functions/_shared/study-lesson.ts";

export const OUTLINE_CREDITS = 20;
export const WEEK_CREDITS = 25;

export const STARTS: Array<{ id: StartKind; label: string; name: string; desc: string; eg: string }> = [
  { id: "topic", label: "A topic", name: "Start from a topic", desc: "One subject, followed through the scriptures that explain it.", eg: "Prayer that gets answered" },
  { id: "character", label: "A person", name: "Start from a person", desc: "One life in the Bible, and what God did with it.", eg: "Ruth" },
  { id: "passage", label: "A passage", name: "Start from a verse or passage", desc: "A few verses, opened up slowly enough to live in.", eg: "Psalm 23" },
  { id: "book", label: "A book", name: "Start from a book of the Bible", desc: "A whole book, carried from its first chapter to its last.", eg: "James" },
];
export const AUDIENCE_LABEL: Record<Audience, string> = { adults: "Adults", new_converts: "New converts", youth: "Youth", children: "Children" };
export const FLOW_LABEL: Array<{ id: Flow; label: string; desc: string }> = [
  { id: "story", label: "Tell the story", desc: "Scene by scene, the way you would tell it to friends." },
  { id: "passage", label: "Walk through the passage", desc: "Verse by verse: what it says, means and asks." },
  { id: "topic", label: "Follow the topic", desc: "One truth, built from several scriptures." },
  { id: "discussion", label: "Talk it through", desc: "Short teaching and more conversation." },
  { id: "own", label: "My own direction", desc: "Bring your outline or notes. It follows yours." },
];
export const weeksLabel = (n: number) => (n === 1 ? "One lesson" : `${n} weeks`);
