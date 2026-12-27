import type { jsPDF as Pdf } from "jspdf";
import type { BibleLesson, BibleStudy } from "@/hooks/useBibleStudies";
import { pieces, plain, sayRef } from "@/lib/studyLesson";
import cg500 from "@/assets/fonts/CormorantGaramond-500.ttf?url";
import cg500i from "@/assets/fonts/CormorantGaramond-500i.ttf?url";
import eb400 from "@/assets/fonts/EBGaramond-400.ttf?url";
import eb400i from "@/assets/fonts/EBGaramond-400i.ttf?url";
import eb600 from "@/assets/fonts/EBGaramond-600.ttf?url";
import mr600 from "@/assets/fonts/Manrope-600.ttf?url";

/**
 * The Study Builder's printed papers: the teacher's guide and the student handout, drawn from the same saved
 * lesson, in the app's own typefaces. Print and Download both use this, so what is printed is what was saved.
 * Letter paper, dark ink on white, no filled areas: it has to look right from a church copier.
 */
export type Paper = "teacher" | "student";

const FONTS = { title: cg500, titleI: cg500i, read: eb400, readI: eb400i, readB: eb600, ui: mr600 } as const;
type Font = keyof typeof FONTS;
const INK = "#1b2028", SOFT = "#555c66", GOLD = "#7a602d", LINE = "#cfc6b0", RULE = "#a9a294";
const PAGE = { w: 612, h: 792, x: 56, top: 50, bottom: 744 };
const WIDTH = PAGE.w - PAGE.x * 2;

type Op =
  | { t: "text"; x: number; y: number; s: string; font: Font; size: number; color: string; track?: number }
  | { t: "line"; x1: number; x2: number; y: number; color: string; w: number };
interface Run { s: string; font: Font; size: number; color?: string; underline?: boolean; /** A line to write on, this wide. */ blank?: number }

/** Characters the typefaces have; anything else would print as an empty box. */
const clean = (s: string) => String(s ?? "").replace(/\t/g, " ").replace(/[\u2028\u2029]/g, "\n").replace(/[\u2009\u200a\u202f]/g, " ").replace(/\u200b/g, "")
  .replace(/[^\n\u0020-\u007e\u00a0-\u017f\u0370-\u03ff\u1f00-\u1fff\u2010-\u2014\u2018-\u201e\u2020\u2022\u2026\u2032\u2033\u2212]/g, "");

class Sheet {
  pages: Op[][] = [[]];
  y = PAGE.top;
  constructor(private pdf: Pdf, readonly k: number) {}
  get ops() { return this.pages[this.pages.length - 1]; }
  turn() { this.pages.push([]); this.y = PAGE.top; }
  /** Starts a new page when this much will not fit. */
  need(h: number) { if (this.y + h > PAGE.bottom) this.turn(); }
  gap(h: number) { this.y += h * this.k; }
  width(s: string, font: Font, size: number) { this.pdf.setFont(font, "normal"); this.pdf.setFontSize(size); return this.pdf.getTextWidth(s); }

  label(s: string, o: { x?: number; color?: string; right?: boolean; size?: number } = {}) {
    const size = (o.size ?? 7.4) * Math.max(this.k, 0.92), text = clean(s).toUpperCase(), track = 1.1;
    const w = this.width(text, "ui", size) + track * Math.max(0, text.length - 1);
    this.ops.push({ t: "text", x: o.right ? PAGE.w - PAGE.x - w : o.x ?? PAGE.x, y: this.y, s: text, font: "ui", size, color: o.color ?? GOLD, track });
    return w;
  }
  rule(color = LINE, w = 0.7, x1 = PAGE.x, x2 = PAGE.w - PAGE.x) { this.ops.push({ t: "line", x1, x2, y: this.y, color, w }); }

  /** Words wrapped to a width. Sizes are given at full scale; `lead` is the line height as a multiple of the size. */
  flow(runs: Run[], o: { x?: number; w?: number; lead?: number; align?: "center"; keep?: number } = {}) {
    const x0 = o.x ?? PAGE.x, max = o.w ?? PAGE.w - PAGE.x - x0, lead = o.lead ?? 1.36;
    type Tok = { s: string; w: number; run: Run; size: number; space: boolean };
    const lines: Tok[][] = [[]];
    let at = 0, wordStart = 0, wordW = 0;
    const put = (t: Tok) => {
      const line = lines[lines.length - 1];
      if (t.space) { if (line.length) { line.push(t); at += t.w; } wordStart = lines[lines.length - 1].length; wordW = 0; return; }
      if (at + t.w > max && line.length && wordStart > 0) {
        // The whole word moves down, even when a style changes inside it ("[[gift]],").
        const carried = line.splice(wordStart);
        lines.push(carried);
        at = wordW; wordStart = 0;
      }
      lines[lines.length - 1].push(t);
      at += t.w; wordW += t.w;
    };
    for (const run of runs) {
      const size = run.size * this.k;
      if (run.blank) { put({ s: "", w: run.blank * Math.max(this.k, 0.9), run, size, space: false }); continue; }
      for (const [i, para] of clean(run.s).split("\n").entries()) {
        if (i) { lines.push([]); at = 0; wordStart = 0; wordW = 0; }
        for (const s of para.split(/( +)/)) if (s) put({ s, w: this.width(s, run.font, size), run, size, space: s.trim() === "" });
      }
    }
    const big = Math.max(...runs.map((r) => r.size)) * this.k, h = big * lead;
    this.need(h * Math.min(lines.length, o.keep ?? 2));
    for (const line of lines) {
      if (this.y + h > PAGE.bottom + 2) this.turn();
      while (line.length && line[line.length - 1].space) line.pop();
      const w = line.reduce((n, t) => n + t.w, 0);
      let x = o.align === "center" ? x0 + (max - w) / 2 : x0;
      const y = this.y + big * 0.86;
      for (const t of line) {
        if (t.run.blank) this.ops.push({ t: "line", x1: x, x2: x + t.w, y: y + 2, color: INK, w: 0.8 });
        else if (!t.space) this.ops.push({ t: "text", x, y, s: t.s, font: t.run.font, size: t.size, color: t.run.color ?? INK });
        if (t.run.underline) this.ops.push({ t: "line", x1: x, x2: x + t.w, y: y + 2, color: GOLD, w: 0.7 });
        x += t.w;
      }
      this.y += h;
    }
  }
}

/** A marked line as runs: a rule to write on for students, the answer underlined for the teacher. */
function marked(line: string, how: "blank" | "answer" | "plain", size: number, font: Font = "read"): Run[] {
  if (how === "plain") return [{ s: plain(line), font, size }];
  return pieces(line).map((p) => (!p.blank ? { s: p.text, font, size }
    : how === "blank" ? { s: "", font, size, blank: Math.min(190, Math.max(62, p.text.length * size * 0.62)) }
      : { s: p.text, font: "readB", size, underline: true }));
}
const paragraphs = (s: string) => clean(s).split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);

function heading(sh: Sheet, study: BibleStudy, lesson: BibleLesson, paper: Paper, week: number, of: number) {
  const church = study.church_name.trim();
  const kind = paper === "teacher" ? "Teacher’s guide" : of > 1 ? `Week ${week}` : "Bible study";
  if (church) sh.flow([{ s: church, font: "title", size: paper === "student" ? 27 : 19 }], { align: "center", lead: 1.12 });
  sh.gap(church ? 6 : 0);
  sh.y += 8;
  sh.label(of > 1 ? `${study.title}${paper === "teacher" ? ` · Week ${week}` : ""}` : study.title, { color: SOFT });
  sh.label(kind, { right: true });
  sh.y += 7;
  sh.rule(GOLD, 0.9);
  sh.gap(17);
  sh.flow([{ s: lesson.title, font: "title", size: paper === "student" ? 29 : 31 }], { lead: 1.06 });
  sh.gap(3);
  sh.flow([{ s: sayRef(lesson.scripture), font: "titleI", size: 16, color: GOLD }], { lead: 1.2 });
}

/** One line of words with a rule after it: Name ______  Date ______ */
function fillIn(sh: Sheet, parts: Array<[string, number]>) {
  sh.gap(10);
  sh.y += 9;
  let x = PAGE.x;
  for (const [i, [name, share]] of parts.entries()) {
    const end = i === parts.length - 1 ? PAGE.w - PAGE.x : x + WIDTH * share;
    const w = sh.label(name, { x, color: SOFT });
    sh.rule(RULE, 0.6, x + w + 6, end);
    x = end + 16;
  }
  sh.gap(6);
}
const part = (sh: Sheet, name: string, room = 46) => { sh.gap(15); sh.need(room * sh.k); sh.y += 7; sh.label(name); sh.gap(5); };

function student(sh: Sheet, study: BibleStudy, lesson: BibleLesson, week: number, of: number, lines: number) {
  const c = lesson.content!;
  const how = study.show_blanks ? "blank" : "plain";
  const size = study.audience === "children" ? 14 : 12.4;
  heading(sh, study, lesson, "student", week, of);
  fillIn(sh, [["Name", 0.6], ["Date", 0.4]]);

  part(sh, "Main point");
  sh.flow([{ s: lesson.main_point, font: "titleI", size: 17 }], { lead: 1.2 });
  part(sh, `Key verse · ${c.key_verse.ref}`);
  sh.flow(marked(c.key_verse.text, how, size + 0.4), { lead: how === "blank" ? 1.55 : 1.38 });

  part(sh, "What we learn", 70);
  let n = 0;
  for (const s of c.sections) {
    if (!s.points.length) continue;
    sh.need(50 * sh.k);
    sh.gap(3);
    sh.flow([{ s: s.title, font: "title", size: 16.5 }, ...(s.ref ? [{ s: `   ${s.ref}`, font: "readI" as Font, size: 11, color: SOFT }] : [])], { lead: 1.25, keep: 3 });
    for (const p of s.points) {
      n += 1;
      const y = sh.y;
      sh.flow(marked(p, how, size), { x: PAGE.x + 20, lead: how === "blank" ? 1.6 : 1.4 });
      const top = sh.y < y ? PAGE.top : y;
      sh.ops.push({ t: "text", x: PAGE.x + 2, y: top + size * sh.k * 0.86, s: String(n), font: "titleI", size: (size + 2) * sh.k, color: GOLD });
      sh.gap(2.5);
    }
  }
  // The heading never stands alone at the foot of a page: it needs room for the first question and its lines too.
  part(sh, "Talk about it", 38 + size * 2.8 + lines * 21);
  for (const q of c.questions) {
    const rows = lines * 19 * Math.max(sh.k, 0.9);
    sh.need(size * 1.4 * sh.k * 2 + rows);
    sh.flow([{ s: q.q, font: "read", size }], { lead: 1.36, keep: 1 });
    for (let i = 0; i < lines; i++) { sh.y += 19 * Math.max(sh.k, 0.9); sh.rule(RULE, 0.5); }
    sh.gap(9);
  }
  part(sh, "This week");
  sh.flow([{ s: c.closing.this_week, font: "read", size }], { lead: 1.36 });
  part(sh, "Prayer");
  sh.flow([{ s: c.closing.prayer, font: "readI", size }], { lead: 1.36 });
}

function teacher(sh: Sheet, study: BibleStudy, lesson: BibleLesson, week: number, of: number) {
  const c = lesson.content!, body = 11.8, gutter = 58, x = PAGE.x + gutter;
  /** Minutes in the margin, the part's name beside them. */
  const timed = (minutes: number | null, name: string, ref = "") => {
    sh.gap(18);
    sh.need(74 * sh.k);
    const y = sh.y;
    if (minutes) { sh.y = y + 13 * sh.k; sh.label(`${minutes} min`); sh.y = y; }
    sh.flow([{ s: name, font: "title", size: 18.5 }, ...(ref ? [{ s: `   ${ref}`, font: "readI" as Font, size: 11.5, color: SOFT }] : [])], { x, lead: 1.2, keep: 1 });
    sh.gap(3);
  };
  const say = (s: string) => paragraphs(s).forEach((p, i) => { if (i) sh.gap(6); sh.flow([{ s: p, font: "read", size: body }], { x }); });

  heading(sh, study, lesson, "teacher", week, of);
  sh.gap(5);
  sh.flow([{ s: [study.teacher_name.trim(), `${study.minutes} minutes`].filter(Boolean).join("  ·  "), font: "read", size: 11, color: SOFT }]);
  part(sh, "Main point");
  sh.flow([{ s: lesson.main_point, font: "titleI", size: 17 }], { lead: 1.2 });
  part(sh, `Key verse · ${c.key_verse.ref}`);
  sh.flow(marked(c.key_verse.text, study.show_blanks ? "answer" : "plain", body + 0.6));
  sh.gap(9);
  sh.flow([{ s: "Read this through with your Bible open before you teach it. You know your class; change whatever they need changed.", font: "readI", size: 10.6, color: SOFT }]);
  sh.gap(6);
  sh.rule();

  timed(c.opening.minutes, "Open the class");
  say(c.opening.text);
  if (c.opening.question) { sh.gap(6); sh.flow([{ s: "Ask: ", font: "readB", size: body }, { s: c.opening.question, font: "readI", size: body }], { x }); }
  let n = 0;
  for (const s of c.sections) {
    timed(s.minutes, s.title, s.ref);
    if (s.verse) { sh.flow([{ s: `“${s.verse}”`, font: "readI", size: body, color: SOFT }], { x: x + 12, w: WIDTH - gutter - 24 }); sh.gap(6); }
    say(s.teach);
    if (s.points.length) {
      sh.gap(9);
      sh.need(40 * sh.k);
      sh.y += 6;
      sh.label("On the handout", { x });
      sh.gap(4);
      for (const p of s.points) {
        // The same numbers the class sees on the handout.
        n += 1;
        sh.flow([{ s: `${n}  `, font: "titleI", size: body + 1.6, color: GOLD }, ...marked(p, study.show_blanks ? "answer" : "plain", body)], { x, lead: 1.42 });
      }
    }
  }
  timed(c.discussion_minutes, "Talk about it");
  c.questions.forEach((q, i) => {
    if (i) sh.gap(7);
    sh.flow([{ s: `${i + 1}.  ${q.q}`, font: "readB", size: body }], { x, keep: 3 });
    if (q.a) sh.flow([{ s: q.a, font: "read", size: body, color: SOFT }], { x });
  });
  timed(c.closing.minutes, "Close");
  sh.flow([{ s: "This week: ", font: "readB", size: body }, { s: c.closing.this_week, font: "read", size: body }], { x });
  sh.gap(6);
  paragraphs(c.closing.prayer).forEach((p) => sh.flow([{ s: p, font: "readI", size: body }], { x }));
  if (c.extra.length) {
    timed(null, "More scripture for you");
    for (const e of c.extra) { sh.flow([{ s: `${e.ref}  `, font: "readB", size: body }, { s: e.note, font: "read", size: body }], { x }); sh.gap(3); }
  }
}

const bytes = new Map<string, Promise<string>>();
const fontData = (url: string) => {
  if (!bytes.has(url)) {
    const p = fetch(url).then(async (r) => {
      if (!r.ok) throw new Error("The typefaces for the paper could not be loaded. Check your connection and try again.");
      const b = new Uint8Array(await r.arrayBuffer());
      let s = "";
      for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000));
      return btoa(s);
    });
    p.catch(() => bytes.delete(url));
    bytes.set(url, p);
  }
  return bytes.get(url)!;
};

/** Draws the papers for these weeks, in week order, and returns the PDF. */
export async function drawPapers(study: BibleStudy, all: BibleLesson[], picked: BibleLesson[], papers: Paper[], load = fontData): Promise<{ pdf: Pdf; pages: number[] }> {
  const { jsPDF } = await import("jspdf");
  const pdf = new jsPDF({ unit: "pt", format: "letter", compress: true, putOnlyUsedFonts: true });
  for (const [name, url] of Object.entries(FONTS)) {
    pdf.addFileToVFS(`${name}.ttf`, await load(url));
    pdf.addFont(`${name}.ttf`, name, "normal");
  }
  pdf.setProperties({ title: study.title, author: study.church_name || study.teacher_name, creator: "MinistryOS" });

  let started = false;
  const pages: number[] = [];
  for (const lesson of picked.filter((l) => l.content)) {
    const week = all.findIndex((l) => l.id === lesson.id) + 1;
    for (const paper of papers) {
      let sheet: Sheet;
      if (paper === "teacher") {
        const at = (k: number) => { const s = new Sheet(pdf, k); teacher(s, study, lesson, week, all.length); return s; };
        sheet = at(1);
        // A few lines alone on a last page are drawn in slightly, so the guide is one sheet shorter.
        const full = sheet.pages.length;
        if (full > 1) for (const k of [0.96, 0.92]) { const s = at(k); if (s.pages.length < full) { sheet = s; break; } }
      }
      else {
        // One side of a page when it fits at a comfortable size; otherwise front and back, never more:
        // less writing room first, then smaller type.
        const oneSide: Array<[number, number]> = [[1, 3], [1, 2], [0.95, 2], [0.9, 2]];
        const tries: Array<[number, number]> = [...oneSide, [1, 3], [1, 2], [0.95, 2], [0.95, 1], [0.88, 1], [0.8, 1], [0.72, 1]];
        for (const [i, [k, lines]] of tries.entries()) {
          sheet = new Sheet(pdf, k);
          student(sheet, study, lesson, week, all.length, lines);
          if (sheet.pages.length <= (i < oneSide.length ? 1 : 2)) break;
        }
      }
      pages.push(sheet!.pages.length);
      sheet!.pages.forEach((ops, i) => {
        if (started) pdf.addPage();
        started = true;
        for (const op of ops) {
          if (op.t === "line") { pdf.setDrawColor(op.color); pdf.setLineWidth(op.w); pdf.line(op.x1, op.y, op.x2, op.y); continue; }
          pdf.setFont(op.font, "normal"); pdf.setFontSize(op.size); pdf.setTextColor(op.color);
          pdf.text(op.s, op.x, op.y, op.track ? { charSpace: op.track } : undefined);
        }
        const foot = new Sheet(pdf, 1);
        foot.y = 766;
        if (paper === "student") {
          const s = "Made with MinistryOS", w = foot.width(s, "read", 8.6);
          foot.ops.push({ t: "text", x: (PAGE.w - w) / 2, y: 766, s, font: "read", size: 8.6, color: SOFT });
        }
        const n = `${i + 1} / ${sheet!.pages.length}`;
        if (sheet!.pages.length > 1) foot.ops.push({ t: "text", x: PAGE.w - PAGE.x - foot.width(n, "read", 8.6), y: 766, s: n, font: "read", size: 8.6, color: SOFT });
        for (const op of foot.ops) if (op.t === "text") { pdf.setFont(op.font, "normal"); pdf.setFontSize(op.size); pdf.setTextColor(op.color); pdf.text(op.s, op.x, op.y); }
      });
    }
  }
  if (!started) throw new Error("There is nothing written to print yet.");
  return { pdf, pages };
}

export function paperFileName(study: BibleStudy, all: BibleLesson[], picked: BibleLesson[], papers: Paper[]): string {
  const which = picked.length === 1 && all.length > 1 ? ` - Week ${all.findIndex((l) => l.id === picked[0].id) + 1}` : "";
  const kind = papers.length === 2 ? "" : papers[0] === "teacher" ? " - Teacher's guide" : " - Student handout";
  return `${study.title.replace(/[\\/:*?"<>|]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 80) || "Bible study"}${which}${kind}.pdf`;
}

/**
 * Opens the print window on the finished papers. Phones and tablets cannot print from inside the page, so there
 * the papers open in a tab of their own (made at the moment of the tap, or the browser blocks it).
 */
export function openPrint(): { show: (pdf: Pdf) => void; cancel: () => void } {
  const touch = window.matchMedia("(pointer: coarse)").matches;
  const tab = touch ? window.open("", "_blank") : null;
  return {
    cancel: () => tab?.close(),
    show: (pdf) => {
      const url = URL.createObjectURL(pdf.output("blob"));
      window.setTimeout(() => URL.revokeObjectURL(url), 5 * 60_000);
      if (tab) { tab.location.href = url; return; }
      document.getElementById("sb-print")?.remove();
      const f = document.createElement("iframe");
      f.id = "sb-print";
      f.title = "Papers to print";
      f.style.cssText = "position:fixed;right:0;bottom:0;width:1px;height:1px;border:0;opacity:0";
      f.onload = () => window.setTimeout(() => {
        try { f.contentWindow!.focus(); f.contentWindow!.print(); } catch { window.open(url, "_blank"); }
      }, 250);
      f.src = url;
      document.body.appendChild(f);
    },
  };
}
