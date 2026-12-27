/**
 * The long description of each paid plan, for its checkout page (/checkout/:plan).
 * Every line here describes something the app really does today; keep it that way
 * (see "What the public copy may claim" in CLAUDE.md). Prices and credit amounts come
 * from data/plans.ts, never from here.
 */
import type { PlanId } from "./plans";

export interface DetailGroup { title: string; intro: string; items: [string, string][] }

export interface PlanDetail {
  tagline: string;
  forWho: string;
  groups: DetailGroup[];
  /** A plain example of what the monthly credits cover (a yearly plan gets the same, month by month). */
  creditsExample: string;
  /** The short list that sits beside the form: what you get, in selling order. */
  sell: [string, string][];
  /** A plain line shown under the groups. */
  note?: string;
}

const READER: DetailGroup = {
  title: "The Bible Reader",
  intro: "Free on every plan, and never uses a credit.",
  items: [
    ["The KJV, word by word", "Tap any word for its Strong's number, the original Greek or Hebrew, and a short definition."],
    ["Cross-references and search", "The most-linked references for any verse, whole-word search of the whole Bible, and a concordance for any original word."],
    ["Highlights, bookmarks and notes", "Five highlight colours, bookmarks and notes that stay with your account."],
  ],
};

const STUDY: DetailGroup = {
  title: "The Study Engine",
  intro: "Ten ways into a passage, each written in the style you choose.",
  items: [
    ["Ten study modes", "Verse, word, passage, context, chain, theme and character, plus Follow a word, Type and shadow, and Guided study."],
    ["Five styles", "Simple, deep, teaching, preaching or devotional, so the same passage can serve a quiet morning or a Bible class."],
    ["Grounded in the text", "Before a study is written it is handed the KJV text, the Strong's and lexicon data, and the cross-references from the database, and quoted verses are checked against the stored KJV."],
    ["The study assistant", "Ask follow-up questions about the verse or study in front of you, in the Reader and in the Study Engine."],
    ["Guided study", "Observe, interpret and apply a passage yourself, with each answer checked against the text."],
  ],
};

const BUILD: DetailGroup = {
  title: "The Study Builder",
  intro: "Create your own Bible study, from one lesson to eight weeks, ready to print and teach.",
  items: [
    ["Start where you like", "A topic, a person in the Bible, a verse or passage, or a whole book, for adults, new converts, youth or children."],
    ["You approve the outline first", "Rename, reorder, add or remove weeks before a lesson is written, or bring your own direction and have it follow that."],
    ["A teacher’s guide and a matching handout", "Timed teaching notes with every answer for you, and a one or two page handout for the class with your church’s name at the top."],
    ["Fill in the blanks", "Tap a word to make it a blank. The teacher’s guide always shows the answer."],
    ["Print it or save a PDF", "One week or the whole series. Editing, printing and downloading never use credits."],
  ],
};

const PREACH: DetailGroup = {
  title: "The Message Builder",
  intro: "From a burden and a scripture to a working manuscript, in your own voice.",
  items: [
    ["A full working draft", "You bring the burden, the scripture and the direction. It lays out a complete manuscript, drafted from your own preaching, and every line is yours to rewrite."],
    ["Your Knowledge Base", "Upload or record your own sermons. They are what the builder reads to learn how you preach, along with the standing rules you write down."],
    ["Your voice profile", "Record or upload a message and get a written report on how you preach: how you open, how you build, how you apply."],
    ["The manuscript workspace and Pulpit Mode", "Finish the message in a full-screen editor, then preach from it with a view that follows along as you speak."],
    ["The Sermon Assistant", "Talk the message through while you shape it: an outline, a transition, an illustration."],
  ],
};

export const PLAN_DETAILS: Record<Exclude<PlanId, "free">, PlanDetail> = {
  believer: {
    tagline: "For studying the Word deeply.",
    forWho: "For the believer, the Bible student and the teacher who wants to dig into a passage, follow a word through Scripture and understand what they read.",
    groups: [READER, STUDY, BUILD],
    sell: [
      ["Ten ways into any passage", "Verse, word, passage, context, theme, character, Follow a word, Type and shadow, and Guided study, in five styles."],
      ["Written on the text, not from memory", "Every study is handed the KJV, Strong's and the cross-references first, and quoted verses are checked against the stored KJV."],
      ["Create your own Bible study", "One lesson or up to eight weeks, with a teacher’s guide and a student handout ready to print."],
      ["A study assistant beside you", "Ask follow-up questions about the verse or study in front of you, in the Reader and the Study Engine."],
      ["1,500 credits every month", "About 25 full studies, or fewer studies and plenty of questions."],
      ["The whole Bible Reader, free", "Greek and Hebrew, cross-references, search, highlights, bookmarks and notes."],
    ],
    creditsExample: "A full study with every tab is 60 credits and a question to the study assistant is 10, so 1,500 credits is about 25 full studies a month, or fewer studies and plenty of questions.",
  },
  minister: {
    tagline: "For preparing what you preach.",
    forWho: "For the pastor, the evangelist and the teacher who prepares messages every week and wants their study and their drafting in one place, in their own voice.",
    groups: [READER, STUDY, BUILD, PREACH],
    sell: [
      ["The Message Builder, in your voice", "Bring the burden and the scripture. It lays out a complete working manuscript from your own preaching, and every line is yours to rewrite."],
      ["Your Knowledge Base and voice profile", "Your sermons teach it how you open, build and apply, so drafts sound like you."],
      ["Pulpit Mode and the manuscript editor", "Finish the message in a full-screen editor, then preach from a view that follows you as you speak."],
      ["Everything in Believer", "The Study Engine in ten modes and five styles, the Study Builder with printable handouts, and the study assistant."],
      ["3,500 credits every month", "About 40 sermon drafts, or a mix of drafts and studies."],
    ],
    note: "What it will never do: pray for you, receive revelation, or decide what God is saying to your people. That stays with you.",
    creditsExample: "A sermon draft is 40 to 160 credits depending on its length and how much of your own preaching it reads first, and a full study is 60, so 3,500 credits is about 40 sermon drafts a month, or a mix of drafts and studies.",
  },
};

export const VICTORY_DETAIL: DetailGroup = {
  title: "Walk in Victory",
  intro: "A private place to rebuild the wall, night by night.",
  items: [
    ["The nightly watch", "Each night, mark how each gate held, record prayer, the Word you read, fasting and thanks, and seal the day."],
    ["The Wall", "Every watch lays stones. Breaches crack a gate and held nights repair it, and nothing you have built is ever taken away."],
    ["Michael, your companion", "A companion who reads your record and your foundation, and answers from Scripture."],
    ["The Armory and Night Ride", "Field manuals to work through, and the patterns in your nights laid out plainly."],
    ["Locked with its own PIN", "Separate from your sign-in, so it stays yours."],
  ],
};
