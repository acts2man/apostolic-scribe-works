// Study Builder: writes the outline and the lessons, and checks them before anyone sees them.
//
// Every scripture is looked up in our own KJV. A reference that does not exist sends the work back once,
// and is taken out if it is still there. Words in quotation marks followed by a reference are compared
// with the verse and replaced when they differ. Then the doctrine gate reads every line.

import { BOOKS, bookOf, findRef, groundStudy, versesOf, type Ref } from "./scripture-grounding.ts";
import { DOCTRINAL_ENGINE } from "./doctrinal-voice.ts";
import { applyFixes, type Ask, enforceDoctrine, readVerdict, walkStrings } from "./doctrine-gate.ts";
import {
  blankWords, curlyQuotes, fitMinutes, jsonIn, lessonPrompt, plainWords, toolTalk, type LessonContent, type Outline, outlinePrompt, type PlannedWeek,
  quoteIsExact, quotesWithRefs, readLesson, readOutline, sayRef, type StudySetup, TEACHING_RULES, verseRefs,
} from "./study-lesson.ts";

// deno-lint-ignore no-explicit-any
type Client = any;
type Verse = { verse: number; text: string };

const SYSTEM = `${TEACHING_RULES}\n\n${DOCTRINAL_ENGINE}`;

export class NothingToBuildFrom extends Error {}

/** Whole chapters, read once each. */
class Kjv {
  private chapters = new Map<string, Promise<Verse[]>>();
  constructor(private db: Client) {}
  chapter(book: string, chapter: number): Promise<Verse[]> {
    const k = `${book} ${chapter}`;
    if (!this.chapters.has(k)) this.chapters.set(k, versesOf(this.db, { book, chapter, from: null, to: null, label: k }, 200));
    return this.chapters.get(k)!;
  }
  /** The words of a passage, or null when it does not exist. */
  async text(r: { book: string; chapter: number; from: number; to: number }): Promise<string | null> {
    const vs = await this.chapter(r.book, r.chapter);
    if (r.to < r.from || !vs.some((v) => v.verse === r.from) || !vs.some((v) => v.verse === r.to)) return null;
    return vs.filter((v) => v.verse >= r.from && v.verse <= r.to).map((v) => v.text).join(" ");
  }
}

const labelOf = (r: Ref) => sayRef(r.label);

/** One passage in one chapter that is really there, with its end brought back inside the chapter. */
async function passage(kjv: Kjv, raw: string): Promise<{ ref: Ref; label: string } | null> {
  const ref = findRef(raw);
  if (!ref) return null;
  const vs = await kjv.chapter(ref.book, ref.chapter);
  if (!vs.length) return null;
  if (ref.from === null) return { ref, label: labelOf(ref) };
  const last = vs[vs.length - 1].verse;
  if (ref.from > last || ref.from < 1) return null;
  const to = Math.min(ref.to ?? ref.from, last);
  const label = `${ref.book} ${ref.chapter}:${ref.from}${to > ref.from ? `-${to}` : ""}`;
  return { ref: { ...ref, to, label }, label: sayRef(label) };
}

const within = <T>(p: Promise<T>, ms: number, or: T): Promise<T> => {
  let t: ReturnType<typeof setTimeout>;
  return Promise.race([p, new Promise<T>((r) => { t = setTimeout(() => r(or), ms); })]).finally(() => clearTimeout(t));
};

/** Asks, reads the reply, and says once what was wrong with it if it could not be used. */
async function askUntil<T>(ask: Ask, prompt: string, read: (reply: string) => Promise<{ value: T; problems: string[] }>): Promise<T> {
  let problems: string[] = [];
  let best: T | undefined;
  let last: unknown;
  for (let attempt = 1; attempt <= 2; attempt++) {
    const again = attempt === 1 ? "" : `\n\nYour last answer could not be used as it was. Put these right and return the whole JSON again:\n${problems.map((p) => `- ${p}`).join("\n")}`;
    try {
      const r = await read(await ask(SYSTEM, prompt + again, "deep"));
      best = r.value;
      problems = r.problems;
      if (!problems.length) return r.value;
    } catch (e) {
      last = e;
      const m = e instanceof Error ? e.message : String(e);
      // The service being down or busy is not something a second wording fixes.
      if (/^Claude error/.test(m)) throw e;
      problems = [m];
    }
  }
  if (best !== undefined) return best;
  throw last;
}

// ───────────────────────── outline

export async function writeOutline(db: Client, ask: Ask, setup: StudySetup): Promise<Outline> {
  const kjv = new Kjv(db);
  let bookNote = "";
  let grounding = "";
  if (setup.start_kind === "book") {
    const book = bookOf(setup.subject) ?? BOOKS.find((b) => setup.subject.toLowerCase().includes(b.toLowerCase())) ?? null;
    if (!book) throw new NothingToBuildFrom(`We could not find a book of the Bible called "${setup.subject}". Please check the name.`);
    const { data } = await db.from("verses").select("chapter").eq("book", book).order("chapter", { ascending: false }).limit(1);
    bookNote = `The book is ${book}, ${data?.[0]?.chapter ?? "?"} chapter(s) long. Every week's scripture is from ${book}, in order, and together the weeks carry the class through the whole book. Do not stop short of an event the story turns on: where a chapter is one scene, take all of it, even past 25 verses.`;
  } else if (setup.start_kind === "passage") {
    const p = await passage(kjv, setup.subject);
    if (!p) throw new NothingToBuildFrom(`We could not find "${setup.subject}" in the Bible. Write it like John 3:16 or Romans 8.`);
    grounding = await within(groundStudy(db, p.ref.label, "passage"), 15_000, "");
    bookNote = `The study is built on ${p.label}. Week by week it may take that passage apart, or bring in others that open it up.`;
  } else {
    grounding = await within(groundStudy(db, setup.subject, setup.start_kind === "character" ? "character" : "theme"), 15_000, "");
    if (setup.start_kind === "character" && !grounding) {
      throw new NothingToBuildFrom(`We could not find "${setup.subject}" by name in the KJV. Please check the spelling, or start from a topic instead.`);
    }
  }

  const outline = await askUntil(ask, outlinePrompt(setup, grounding, bookNote), async (reply) => {
    const value = readOutline(jsonIn(reply), setup.weeks);
    const problems: string[] = [];
    for (const w of value.weeks) {
      const p = await passage(kjv, w.scripture);
      if (p) w.scripture = p.label;
      else problems.push(`"${w.scripture}" (${w.title}) is not a passage in the KJV. Use one real passage in one chapter.`);
    }
    return { value, problems };
  });
  for (const w of outline.weeks) {
    if (!(await passage(kjv, w.scripture))) throw new Error(`The outline used a scripture that does not exist: ${w.scripture}`);
  }
  return (await enforceDoctrine(outline, ask)).work;
}

// ───────────────────────── one week

export async function writeLesson(p: {
  db: Client; ask: Ask; setup: StudySetup; studyTitle: string; week: number; plan: PlannedWeek; outline: PlannedWeek[]; note: string;
}): Promise<{ content: LessonContent; plan: PlannedWeek }> {
  const kjv = new Kjv(p.db);
  const base = await passage(kjv, p.plan.scripture);
  if (!base) throw new Error(`The scripture for this week could not be found: ${p.plan.scripture}`);
  const plan = { ...p.plan, scripture: base.label };
  const grounding = plainWords(await within(groundStudy(p.db, base.ref.label, "passage"), 20_000, ""));

  const draft = await askUntil(p.ask, lessonPrompt({ ...p, plan, grounding }), async (reply) => {
    const value = readLesson(jsonIn(reply));
    return { value, problems: [...await wrongRefs(kjv, value), ...studyTools(value)] };
  });

  const { blank_words, ...lesson } = draft;
  const read = await proofread(p.ask, kjv, lesson as LessonContent, base.ref, p.week > 1 ? p.outline[p.week - 2] : undefined);
  const checked = (await enforceDoctrine(read, p.ask)).work;
  return { content: fitMinutes(await settleScripture(kjv, checked, blank_words, base.ref), p.setup.minutes), plan };
}

const PROOF_SYSTEM = `You are the last reader of a Bible lesson before a teacher stands up with it. You have the passage in front of you. Find only real mistakes:
- Something said to be in the story that the passage does not say, or says differently: who said or did a thing, to whom, when, how many, with what. (Example: "Boaz paid with silver" when no silver is mentioned.)
- Another week's event or words given to the wrong person.
- A sentence that is broken, garbled or missing a word.
- A blank, marked [[like this]], whose answer is wrong.
A picture the teacher plainly invites ("Picture a man who…"), an application, an opinion or a style you would not choose is not a mistake. Never touch the words of a verse. Do not add anything, and never change what is said about God, Jesus or salvation: if a sentence holds both that and a wrong story fact, put only the fact right and keep every other word.

The lesson comes as numbered lines. Reply with one JSON object and nothing else, no working:
- Nothing wrong: {"ok": true}
- Otherwise: {"ok": false, "fixes": [{"line": 12, "original": "the one wrong sentence, copied exactly", "replacement": "the sentence put right, same voice and length"}]}
Keep any [[double brackets]] in a sentence you change.`;

// What a lesson says about God and salvation belongs to the doctrine check. A correction must keep every one of these words.
const DOCTRINE_WORDS = /bapti[sz]|holy ghost|holy spirit|tongues|repent|remission|new birth|born again|acts 2:|manifest|godhead|the father\b|son of god|jesus|blood/gi;
const doctrineIn = (t: string) => (t.toLowerCase().match(DOCTRINE_WORDS) ?? []).join("|");
const blanksIn = (t: string) => (t.match(/\[\[/g) ?? []).length;

/** Slips no lookup can catch. If this reading fails, the lesson goes on as it was: the checks that must pass come after it. */
async function proofread(ask: Ask, kjv: Kjv, lesson: LessonContent, base: Ref, before?: PlannedWeek): Promise<LessonContent> {
  const textOf = async (r: Ref) => {
    const vs = (await kjv.chapter(r.book, r.chapter)).filter((v) => r.from === null || (v.verse >= r.from && v.verse <= (r.to ?? r.from)));
    return `${labelOf(r)} (KJV)\n${vs.map((v) => `${v.verse} ${v.text}`).join("\n")}`;
  };
  try {
    const last = before ? await passage(kjv, before.scripture) : null;
    const out = structuredClone(lesson);
    const lines = walkStrings(out).filter((l) => l.text.trim());
    const reply = await ask(PROOF_SYSTEM, `THIS WEEK'S PASSAGE\n${await textOf(base)}\n\n${last ? `LAST WEEK'S PASSAGE\n${await textOf(last.ref)}\n\n` : ""}THE LESSON\n${
      lines.map((l, i) => `[${i + 1}] ${l.text}`).join("\n\n")}`, "deep");
    applyFixes(out, lines, readVerdict(reply).fixes.filter((f) =>
      blanksIn(f.original) === blanksIn(f.replacement) && doctrineIn(f.original) === doctrineIn(f.replacement)));
    return out;
  } catch (e) {
    console.warn("[study-writer] the proofreading was skipped:", e instanceof Error ? e.message : e);
    return lesson;
  }
}

async function wrongRefs(kjv: Kjv, lesson: LessonContent): Promise<string[]> {
  const bad = new Set<string>();
  for (const { text } of walkStrings(lesson)) {
    for (const r of verseRefs(text)) if ((await kjv.text(r)) === null) bad.add(r.raw);
  }
  return [...bad].map((r) => `${r} does not exist in the KJV. Use a real reference or leave it out.`);
}

function studyTools(lesson: LessonContent): string[] {
  const found = new Set(walkStrings(lesson).map((x) => toolTalk(x.text)).filter(Boolean));
  return [...found].map((x) => `"${x}" is study-tool talk. Say what the word means in plain English, or leave it out.`);
}

/** After this, every reference in the lesson exists and every quotation with a reference is the KJV's own words. */
export async function settleScripture(kjv: Kjv, lesson: LessonContent, blank: string[], base: Ref): Promise<LessonContent> {
  const fix = async (text: string): Promise<string> => {
    let out = curlyQuotes(text);
    for (const q of quotesWithRefs(out)) {
      const verse = await kjv.text(q.ref);
      if (verse === null || quoteIsExact(q.quoted.replace(/\[\[|\]\]/g, ""), verse)) continue;
      // Not what the verse says. A short passage is put in as it is written; a long one is pointed to, not quoted.
      out = out.replace(q.whole, () => (q.ref.to - q.ref.from <= 2 ? `“${verse}” (${sayRef(q.ref.raw)})` : `(${sayRef(q.ref.raw)})`));
    }
    for (const r of verseRefs(out)) {
      if ((await kjv.text(r)) !== null) continue;
      const esc = r.raw.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      out = out.replace(new RegExp(`\\s*\\(\\s*${esc}\\s*\\)`), "").replace(r.raw, () => `${sayRef(r.book)} ${r.chapter}`);
    }
    return out;
  };
  const all = <T>(xs: T[], f: (x: T) => Promise<T>) => Promise.all(xs.map(f));

  const l: LessonContent = structuredClone(lesson);
  l.opening.text = await fix(l.opening.text);
  l.opening.question = await fix(l.opening.question);
  l.sections = await all(l.sections, async (s) => {
    const p = s.ref ? await passage(kjv, s.ref) : null;
    const short = p && p.ref.from !== null && (p.ref.to ?? p.ref.from) - p.ref.from <= 2;
    return {
      ...s, ref: p?.label ?? "", teach: await fix(s.teach), points: await all(s.points, fix),
      verse: short ? (await kjv.text({ ...p!.ref, from: p!.ref.from!, to: p!.ref.to ?? p!.ref.from! })) ?? "" : "",
    };
  });
  l.questions = await all(l.questions, async (q) => ({ q: await fix(q.q), a: await fix(q.a) }));
  l.closing.this_week = await fix(l.closing.this_week);
  l.closing.prayer = await fix(l.closing.prayer);
  l.extra = (await Promise.all(l.extra.map(async (e) => {
    const p = await passage(kjv, e.ref);
    return p ? { ref: p.label, note: await fix(e.note) } : null;
  }))).filter((e): e is { ref: string; note: string } => !!e);

  // The key verse: at most two verses, and always from the database.
  let key = await passage(kjv, l.key_verse.ref);
  if (!key || key.ref.from === null) key = { ref: { ...base, from: base.from ?? 1, to: base.from ?? 1 }, label: "" };
  const from = key.ref.from!, to = Math.min(key.ref.to ?? from, from + 1);
  const text = (await kjv.text({ book: key.ref.book, chapter: key.ref.chapter, from, to })) ?? "";
  l.key_verse = { ref: sayRef(`${key.ref.book} ${key.ref.chapter}:${from}${to > from ? `-${to}` : ""}`), text: blankWords(text, blank) };
  return l;
}

export { Kjv };
