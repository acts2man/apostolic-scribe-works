import { describe, expect, it } from "vitest";
import {
  blankWords, countBlanks, curlyQuotes, fitMinutes, jsonIn, keepBlanks, plain, plainWords, quoteIsExact, quotesWithRefs, readLesson, readOutline, readSetup,
  toggleWord, toolTalk, verseRefs, words, type LessonContent, type StudySetup,
} from "../../supabase/functions/_shared/study-lesson";
import { enforceDoctrine, readVerdict, type Ask } from "../../supabase/functions/_shared/doctrine-gate";
import { NothingToBuildFrom, writeLesson, writeOutline } from "../../supabase/functions/_shared/study-writer";

const VERSES: Array<{ book: string; chapter: number; verse: number; text_kjv: string }> = [
  { book: "Ruth", chapter: 1, verse: 16, text_kjv: "And Ruth said, Intreat me not to leave thee, or to return from following after thee: for whither thou goest, I will go; and where thou lodgest, I will lodge: thy people shall be my people, and thy God my God:" },
  { book: "Ruth", chapter: 1, verse: 17, text_kjv: "Where thou diest, will I die, and there will I be buried: the LORD do so to me, and more also, if ought but death part thee and me." },
  { book: "Ruth", chapter: 1, verse: 18, text_kjv: "When she saw that she was stedfastly minded to go with her, then she left speaking unto her." },
  { book: "Psalms", chapter: 23, verse: 1, text_kjv: "The LORD is my shepherd; I shall not want." },
];
/** Just enough of the database client to read verses; every other lookup finds nothing. */
function fakeDb() {
  const q = (table: string) => {
    let rows = table === "verses" ? [...VERSES] : [];
    const b: any = {
      select: () => b, order: () => b, in: () => b,
      eq: (k: string, v: unknown) => { rows = rows.filter((r: any) => r[k] === v); return b; },
      gte: (k: string, v: number) => { rows = rows.filter((r: any) => r[k] >= v); return b; },
      lte: (k: string, v: number) => { rows = rows.filter((r: any) => r[k] <= v); return b; },
      limit: (n: number) => Promise.resolve({ data: rows.slice(0, n) }),
      then: (f: any) => Promise.resolve({ data: rows }).then(f),
    };
    return b;
  };
  return { from: q, rpc: async () => ({ data: [] }) };
}

const SETUP: StudySetup = { start_kind: "character", subject: "Ruth", weeks: 1, audience: "adults", minutes: 30, flow: "story", direction: "" };
const PLAN = { title: "Loyal love", scripture: "Ruth 1:16-18", main_point: "Love stays when leaving would be easier." };
const written = (over: Record<string, unknown> = {}) => ({
  key_verse: { ref: "Ruth 1:16", blank_words: ["people", "God"] },
  opening: { minutes: 2, text: "Ask who has moved house.", question: "Who stayed with you?" },
  sections: [
    { title: "The road", minutes: 9, ref: "Ruth 1:16-18", teach: "She said, “whither thou goest, I will go” (Ruth 1:16).\n\nThen “Whither you go I go too” (Ruth 1:16).", points: ["Ruth chose to [[stay]]."] },
    { title: "The vow", minutes: 9, ref: "", teach: "He leads us too (Psalm 23:1).", points: ["Love is a [[promise]] kept."] },
  ],
  discussion_minutes: 5,
  questions: [{ q: "What did it cost her?", a: "Home." }],
  closing: { minutes: 2, this_week: "Call one person.", prayer: "Lord Jesus, help us stay." },
  extra: [{ ref: "Psalm 23:1", note: "He stays." }],
  ...over,
});
const OK = '{"ok": true}';
/** The writer gives these replies in order; the doctrine check says fine unless told otherwise. */
const scripted = (replies: unknown[], check: (user: string) => string = () => OK, proof: (user: string) => string = () => OK) => {
  const seen: string[] = [];
  const ask: Ask = async (system, user) => {
    if (system.startsWith("You check Bible class material")) return check(user);
    if (system.startsWith("You are the last reader")) return proof(user);
    seen.push(user);
    return JSON.stringify(replies[Math.min(seen.length, replies.length) - 1]);
  };
  return { ask, seen };
};
const lessonArgs = (ask: Ask) => ({ db: fakeDb(), ask, setup: SETUP, studyTitle: "Ruth", week: 1, plan: PLAN, outline: [PLAN], note: "" });

describe("fill in the blank", () => {
  it("turns a tapped word into a blank and back", () => {
    const line = "Grace is a gift, not a wage.";
    const i = words(line).findIndex((w) => w.text === "gift");
    const marked = toggleWord(line, i);
    expect(marked).toBe("Grace is a [[gift]], not a wage.");
    expect(toggleWord(marked, words(marked).findIndex((w) => w.blank))).toBe(line);
    expect(toggleWord(line, 1)).toBe(line); // a space is not a word
  });
  it("keeps the answers that survive retyping, whole words only", () => {
    expect(keepBlanks("Grace is a [[gift]], not a [[wage]].", "Grace is always a gift, never earned.")).toBe("Grace is always a [[gift]], never earned.");
    expect(keepBlanks("He [[saves]].", "He is a saviour and saves.")).toBe("He is a saviour and [[saves]].");
    expect(plain(keepBlanks("[[God]] is love", "God is [[ odd"))).toBe("God is  odd");
  });
  it("marks words in a verse without touching its text", () => {
    const v = blankWords("The LORD is my shepherd; I shall not want.", ["Shepherd", "camel"]);
    expect(v).toBe("The LORD is my [[shepherd]]; I shall not want.");
    expect(countBlanks(v)).toBe(1);
  });
});

describe("references and quotations", () => {
  it("keeps study-tool talk out of the lesson", () => {
    expect(plainWords('- H1692 דָּבַק — KJV here: "clave" — to cling\n1 And Ruth clave')).toBe('- — KJV here: "clave" — to cling\n1 And Ruth clave');
    expect(toolTalk("The word is G225 ἀλήθεια.")).toBe("G225");
    expect(toolTalk("In our data it means rest.")).toBe("our data");
    expect(toolTalk("The word behind “clave” means to hold on tight.")).toBeNull();
    expect(curlyQuotes('He said, "Sit down here" (Ruth 4:1), 6" away')).toBe('He said, “Sit down here” (Ruth 4:1), 6" away');
  });
  it("finds written-out references and nothing else", () => {
    expect(verseRefs("See 1 John 4:8 and Psalm 23:1-2, at 3:16 today, Mark 5 people.").map((r) => [r.book, r.chapter, r.from, r.to]))
      .toEqual([["1 John", 4, 8, 8], ["Psalms", 23, 1, 2]]);
  });
  it("knows a true quotation from a changed one", () => {
    const v = VERSES[0].text_kjv;
    expect(quoteIsExact("whither thou goest, I will go … thy God my God", v)).toBe(true);
    expect(quoteIsExact("thy God my God … whither thou goest", v)).toBe(false);
    expect(quoteIsExact("wherever you go, I will go", v)).toBe(false);
    expect(quotesWithRefs("“I shall not want” (Psalm 23:1)")).toHaveLength(1);
  });
});

describe("reading what comes in", () => {
  it("needs a subject and keeps choices to the ones offered", () => {
    expect(readSetup({ subject: "  " })).toHaveProperty("error");
    expect(readSetup({ subject: "Grace", weeks: 99, minutes: 7, audience: "robots", flow: "x", start_kind: "y" }))
      .toEqual({ setup: { start_kind: "topic", subject: "Grace", weeks: 1, audience: "adults", minutes: 30, flow: "topic", direction: "" } });
  });
  it("refuses an outline with the wrong number of weeks and a lesson with a part missing", () => {
    expect(() => readOutline({ title: "x", weeks: [PLAN] }, 4)).toThrow(/1 weeks, not 4/);
    expect(() => readLesson(written({ questions: [] }))).toThrow(/discussion questions/);
    expect(jsonIn('Here it is:\n```json\n{"a":1}\n```')).toEqual({ a: 1 });
  });
  it("makes the minutes add up to the class", () => {
    const l = readLesson(written()) as LessonContent;
    for (const total of [15, 30, 45, 60]) {
      const f = fitMinutes(l, total);
      expect(f.opening.minutes + f.sections.reduce((n, s) => n + s.minutes, 0) + f.discussion_minutes + f.closing.minutes).toBe(total);
    }
  });
});

describe("the doctrine check", () => {
  it("repairs the sentence it names, wherever the line is", async () => {
    let n = 0;
    const ask: Ask = async () => (++n === 1
      ? JSON.stringify({ ok: false, fixes: [{ line: 9, original: "God the Son came down.", replacement: "God was manifest in the flesh." }] })
      : OK);
    const r = await enforceDoctrine({ a: ["Listen. God the Son came down."] }, ask);
    expect(r.work.a[0]).toBe("Listen. God was manifest in the flesh.");
    expect(r.repaired).toBe(1);
  });
  it("refuses work that stays wrong, even when the reader says it is fine", async () => {
    await expect(enforceDoctrine({ a: "The Trinity is…" }, async () => OK)).rejects.toThrow(/doctrine check/);
  });
  it("does not take an unreadable answer as a yes", async () => {
    await expect(enforceDoctrine({ a: "Jesus is Lord." }, async () => "I think so")).rejects.toThrow(/doctrine check/);
  });
});

describe("writing a week", () => {
  it("takes a reader's last answer when it corrects itself", () => {
    const one = (o: string) => JSON.stringify({ ok: false, fixes: [{ line: 1, original: o, replacement: "x {y}" }] });
    expect(readVerdict(`${one("first")}\n\nWait, corrected:\n${one("second")}`).fixes.map((f) => f.original)).toEqual(["second"]);
    expect(readVerdict(`Line 2 {is} fine.\n{"ok": true}`).ok).toBe(true);
    expect(readVerdict("All good").ok).toBe(false);
  });
  it("lets the proofreader put a story fact right in a line that names Jesus", async () => {
    const text = "Boaz paid with silver, while Jesus paid with His own blood.", right = "Boaz paid the price, while Jesus paid with His own blood.";
    const put = () => JSON.stringify({ ok: false, fixes: [{ line: 1, original: text, replacement: right }] });
    const l = written({ opening: { minutes: 2, text, question: "Why?" } });
    expect((await writeLesson(lessonArgs(scripted([l], undefined, put).ask))).content.opening.text).toBe(right);
  });
  it("never lets the proofreader cut a line about salvation", async () => {
    const text = "Receive the gift of the Holy Ghost, with speaking in tongues.";
    const cut = () => JSON.stringify({ ok: false, fixes: [{ line: 1, original: text, replacement: "Receive the gift." }] });
    const l = written({ opening: { minutes: 2, text, question: "Why?" } });
    expect((await writeLesson(lessonArgs(scripted([l], undefined, cut).ask))).content.opening.text).toBe(text);
  });
  it("puts the KJV's own words in, and keeps a true quotation as it was", async () => {
    const { ask } = scripted([written()]);
    const { content } = await writeLesson(lessonArgs(ask));
    expect(content.key_verse.text).toContain("thy [[people]] shall be my people");
    expect(plain(content.key_verse.text)).toBe(VERSES[0].text_kjv);
    expect(content.sections[0].teach).toContain("“whither thou goest, I will go” (Ruth 1:16)");
    expect(content.sections[0].teach).not.toContain("Whither you go");
    expect(content.sections[0].teach.match(/And Ruth said/g)).toHaveLength(1);
    expect(content.sections[0].verse).toContain("Where thou diest");
  });
  it("puts right what the proofreader finds, and carries on when that reading fails", async () => {
    const l = written({ opening: { minutes: 2, text: "Orpah said she would stay.", question: "Why?" } });
    const fix = (user: string) => {
      expect(user).toContain("thy people shall be my people");
      return JSON.stringify({ ok: false, fixes: [{ line: 1, original: "Orpah said she would stay.", replacement: "Ruth said she would stay." }] });
    };
    expect((await writeLesson(lessonArgs(scripted([l], undefined, fix).ask))).content.opening.text).toBe("Ruth said she would stay.");
    const down = () => { throw new Error("Claude error 529"); };
    expect((await writeLesson(lessonArgs(scripted([l], undefined, down).ask))).content.opening.text).toBe("Orpah said she would stay.");
  });
  it("sends an invented reference back once, then takes it out", async () => {
    const bad = written({ opening: { minutes: 2, text: "Think of this (Ruth 1:99).", question: "Why?" } });
    const { ask, seen } = scripted([bad, bad]);
    const { content } = await writeLesson(lessonArgs(ask));
    expect(seen).toHaveLength(2);
    expect(seen[1]).toContain("Ruth 1:99 does not exist");
    expect(content.opening.text).toBe("Think of this.");
  });
  it("plans on passages that exist, and says so when the subject is not a passage", async () => {
    const good = { title: "Ruth", subtitle: "", weeks: [{ ...PLAN, scripture: "Ruth 1:16-40" }] };
    const { ask } = scripted([{ ...good, weeks: [{ ...PLAN, scripture: "Ruth 9:1" }] }, good]);
    const out = await writeOutline(fakeDb(), ask, { ...SETUP, start_kind: "passage", subject: "Ruth 1:16" });
    expect(out.weeks[0].scripture).toBe("Ruth 1:16-18");
    await expect(writeOutline(fakeDb(), ask, { ...SETUP, start_kind: "passage", subject: "Hezekiah 3:4" })).rejects.toBeInstanceOf(NothingToBuildFrom);
  });
});
