/**
 * The words on hover / tap hints, in one place so they stay consistent and easy to change.
 *
 * Rules for this copy: plain words a new believer would understand; say what it is and what it
 * is for; one or two short sentences. In-app wording never says "AI" — "written for you" or
 * "the assistant" instead. Only claim what the feature really does.
 */
import type { HintCopy } from "@/components/ui/hint";
import type { StudyMode } from "@/hooks/useStudyEngine";

export const HINTS = {
  // ── Verse Reference: the verse card ─────────────────────────────────────────
  interlinearLoaded: {
    title: "Interlinear loaded",
    text: "The original Greek or Hebrew word behind each English word of this verse is ready. Open Greek / Hebrew and tap a word to see it.",
  },
  referenceTables: {
    title: "From your reference tables",
    text: "This verse, its Strong’s numbers and its cross-references come from the Bible library built into MinistryOS: the full King James text, a Greek and Hebrew dictionary, and a standard cross-reference list. Looked up, not written, so it is the same every time.",
  },
  bibleApiOnly: {
    title: "No interlinear yet",
    text: "The text of this verse came from an outside Bible service, so the word-by-word Greek or Hebrew is not available for it. The other tabs still work.",
  },
  exportPdf: {
    title: "Export",
    text: "Save the tabs you have opened for this verse as a PDF you can print or share.",
  },

  // ── Verse Reference: the tabs ───────────────────────────────────────────────
  tabGreekHebrew: {
    title: "Greek / Hebrew",
    text: "Every English word with the original word behind it. The New Testament was written in Greek, the Old in Hebrew. Tap a word to see what it meant.",
  },
  tabDoctrinal: {
    title: "Doctrinal",
    text: "A study written for this verse: what it teaches, what it means, points you could preach, and commentary. If you tapped a word, it looks at that word too.",
  },
  tabCrossRefs: {
    title: "Cross References",
    text: "Other verses that speak to the same thing, from a standard cross-reference list. Tap one to open it here.",
  },
  tabTopical: {
    title: "Topical Chains",
    text: "The themes this verse belongs to, each followed through the Bible as a chain of scriptures that carry it.",
  },
  tabWordChain: {
    title: "Word Chain",
    text: "Follows a word from this verse through the Bible, in order, and shows what all its uses add up to. Tap a word in Greek / Hebrew to choose which one.",
  },
  tabDoctrine: {
    title: "Doctrine",
    text: "The teaching this verse carries, and where scripture first lays it down, builds on it and brings it to fulfilment.",
  },
  tabTranslations: {
    title: "Translations",
    text: "The King James beside other translations: where the wording differs, and which one keeps the meaning.",
  },
  tabPerspectives: {
    title: "Perspectives",
    text: "The different ways this verse has been read, and which reading the rest of scripture supports.",
  },

  // ── Original-language terms ─────────────────────────────────────────────────
  strongs: {
    title: "Strong’s number",
    text: "A reference number for the original word, from Strong’s Concordance. G is Greek (New Testament), H is Hebrew (Old Testament). The same number means the same original word wherever it appears.",
  },
  lexicon: {
    title: "The word behind it",
    text: "The dictionary form of the original word, how to say it, and what it meant, from a Greek and Hebrew dictionary.",
  },

  // ── Bible Reader toolbar ────────────────────────────────────────────────────
  readerSearch: { title: "Search", text: "Find any word or phrase anywhere in the Bible." },
  readerCompare: { title: "Compare", text: "Show a second translation beside this one, verse by verse." },
  readerRefs: { title: "Refs", text: "Mark each verse with how many cross-references it has. Tap a number to see the verses it links to." },
  readerSaved: { title: "Saved", text: "Your bookmarks and highlights, in one place." },
  readerGreek: { title: "Greek", text: "Show the original Greek word under each English word. Tap a word for its meaning." },
  readerHebrew: { title: "Hebrew", text: "Show the original Hebrew word under each English word. Tap a word for its meaning." },
  readerMap: { title: "Map", text: "Where the places in this chapter are." },
  readerHistory: { title: "History", text: "The chapters you read most recently." },
  readerText: { title: "Text", text: "Reading settings: text size, spacing, the words of Jesus in red, and more." },
  readerNotes: { title: "Notes", text: "Open your notes and workspace to write down what you find." },
  readerStudy: { title: "Study", text: "The study assistant: ask questions about what you are reading and get answers grounded in scripture." },

  // ── Study Engine results ────────────────────────────────────────────────────
  studyCommentary: { title: "Commentary", text: "The main written study: what the passage says and means, section by section." },
  studyGreekHebrew: { title: "Greek / Hebrew", text: "The key original-language words, with their Strong’s numbers and what they meant." },
  studyCrossRefs: { title: "Cross References", text: "Other scriptures that bear on this passage, chosen for this study. Quoted verses are checked against the King James text." },
  studyDoctrinal: { title: "Doctrinal", text: "What the passage teaches, and how it fits the rest of scripture." },
  studyTopical: { title: "Topical Chains", text: "Themes from the passage followed through the Bible as chains of verses." },

  // ── Credits ─────────────────────────────────────────────────────────────────
  credits: {
    title: "Credits",
    text: "Writing tools such as studies, messages and the assistants use credits. Your plan gives you an allowance each month. Tap to see what each action costs.",
  },

  // ── Message Builder ─────────────────────────────────────────────────────────
  builderVoice: {
    title: "Voice reference",
    text: "How many of your own chosen messages the builder reads to match the way you preach. More gives a closer match and uses more credits.",
  },
  builderType: {
    title: "Message type",
    text: "The shape of this message: one deep truth, a few clear points, a Bible story, verse-by-verse teaching, a prophetic word, or a build to the altar call.",
  },
  builderComplexity: {
    title: "Complexity",
    text: "How fully the message is developed. High reasons further and fills out each part, and uses more credits.",
  },

  // ── Knowledge Base ──────────────────────────────────────────────────────────
  kbPhrases: {
    title: "Phrases",
    text: "Expressions that sound like you, pulled from your chosen messages so drafts can use your own way of saying things.",
  },
  kbRules: {
    title: "Standing rules",
    text: "Instructions you saved for every message, such as how you like to close. The builder follows them each time it writes.",
  },

  // ── Walk in Victory ─────────────────────────────────────────────────────────
  vicToday: { title: "Today", text: "Tonight’s watch: mark each gate, pray, read, and seal the day." },
  vicWall: { title: "The Wall", text: "Your record built as a wall. Every watch you keep lays a stone; a gate that something got through cracks, and three held nights repair it." },
  vicArmory: { title: "Armory", text: "Field manuals for the temptations you face, with the verses to stand on and drills to make them yours." },
  vicRide: { title: "Night Ride", text: "Once a week, look honestly at where the wall is breaking. A survey, not a score." },
  vicFoundation: { title: "Foundation", text: "What Michael knows about you: the things you have told him, which he reads before he answers." },
  vicAssembly: { title: "Assembly", text: "Once a month, step back and answer for where you serve and who you are under." },
} satisfies Record<string, HintCopy>;

export type HintKey = keyof typeof HINTS;

/** What each Study Engine mode does. Shown under the chosen mode and in each mode button's hint. */
export const STUDY_MODE_TEXT = {
  verse: "Take a single verse and uncover its meaning, key words, immediate context, and doctrinal significance.",
  word: "Trace a biblical word back to its original language and explore how it's used across scripture.",
  passage: "Walk through a passage verse by verse, examining flow, themes, and connections.",
  context: "Understand why a passage was written — the audience, the book's purpose, the argument being made.",
  chain: "Break down a biblical list or progression step by step.",
  theme: "Trace a theme across the whole of scripture — how it develops from Genesis to Revelation.",
  character: "Study a biblical person's life, calling, failures, growth, and legacy.",
  word_journey: "Follow one Greek or Hebrew word through every verse it appears in — how its meaning grows from first use to fullest sense.",
  type_shadow: "Take an Old Testament picture — the Passover lamb, the brazen serpent — and trace it to its fulfilment in Jesus Christ, point by point.",
  guided: "Study a passage yourself, step by step — observe, interpret, apply. Answer each question and get a response to what you saw.",
} satisfies Record<StudyMode, string>;
