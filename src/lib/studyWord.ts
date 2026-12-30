import type { BibleLesson, BibleStudy } from "@/hooks/useBibleStudies";
import { escapeHtml as esc } from "@/lib/manuscriptDoc";
import { pieces, plain, sayRef } from "@/lib/studyLesson";
import type { Paper } from "@/lib/studyPaper";

/** The Study Builder's papers as HTML, for the Word file. The same parts in the same order as the printed ones (`studyPaper`). */
export function papersHtml(study: BibleStudy, all: BibleLesson[], picked: BibleLesson[], papers: Paper[]): string {
  const sheets: string[] = [];
  for (const lesson of picked.filter((l) => l.content)) {
    const week = all.findIndex((l) => l.id === lesson.id) + 1;
    for (const paper of papers) sheets.push(sheet(study, lesson, paper, week, all.length));
  }
  if (!sheets.length) throw new Error("There is nothing written to print yet.");
  return sheets.join("<hr data-page>");
}

const p = (inner: string) => `<p>${inner}</p>`;
const paras = (s: string, tag = "") => s.split(/\n\s*\n/).map((x) => x.trim()).filter(Boolean).map((x) => p(tag ? `<${tag}>${esc(x)}</${tag}>` : esc(x))).join("");
const LINES = p("_".repeat(58)).repeat(2);

function sheet(study: BibleStudy, lesson: BibleLesson, paper: Paper, week: number, of: number): string {
  const c = lesson.content!, teacher = paper === "teacher";
  const marked = (line: string) => (!study.show_blanks ? esc(plain(line))
    : pieces(line).map((x) => (!x.blank ? esc(x.text) : teacher ? `<strong><u>${esc(x.text)}</u></strong>` : "_".repeat(Math.min(28, Math.max(10, Math.round(x.text.length * 1.2)))))).join(""));
  let n = 1;
  const points = (list: string[]) => {
    if (!list.length) return "";
    const from = n;
    n += list.length;
    return `<ol start="${from}">${list.map((x) => `<li>${marked(x)}</li>`).join("")}</ol>`;
  };
  const kind = teacher ? "Teacher’s guide" : of > 1 ? `Week ${week}` : "Bible study";
  const out = [
    study.church_name.trim() && `<p style="text-align:center"><strong>${esc(study.church_name.trim())}</strong></p>`,
    `<h1>${esc(lesson.title)}</h1>`,
    p(esc([study.title, teacher && of > 1 ? `Week ${week}` : "", kind].filter(Boolean).join(" · "))),
    p(`<em>${esc(sayRef(lesson.scripture))}</em>`),
    teacher ? p(esc([study.teacher_name.trim(), `${study.minutes} minutes`].filter(Boolean).join(" · "))) : p("Name ______________________________   Date ______________"),
    "<h3>Main point</h3>", p(`<em>${esc(lesson.main_point)}</em>`),
    `<h3>Key verse · ${esc(c.key_verse.ref)}</h3>`, p(marked(c.key_verse.text)),
  ];
  if (teacher) {
    const timed = (minutes: number | null, name: string, ref = "") => `<h2>${esc([name, ref, minutes ? `${minutes} min` : ""].filter(Boolean).join(" · "))}</h2>`;
    out.push(
      p("<em>Read this through with your Bible open before you teach it. You know your class; change whatever they need changed.</em>"),
      timed(c.opening.minutes, "Open the class"), paras(c.opening.text),
      c.opening.question && p(`<strong>Ask:</strong> <em>${esc(c.opening.question)}</em>`),
      ...c.sections.map((s) => [timed(s.minutes, s.title, s.ref), s.verse && `<blockquote>“${esc(s.verse)}”</blockquote>`, paras(s.teach), s.points.length ? "<h3>On the handout</h3>" : "", points(s.points)].filter(Boolean).join("")),
      timed(c.discussion_minutes, "Talk about it"),
      ...c.questions.map((q, i) => p(`<strong>${i + 1}. ${esc(q.q)}</strong>${q.a ? `<br>${esc(q.a)}` : ""}`)),
      timed(c.closing.minutes, "Close"), p(`<strong>This week:</strong> ${esc(c.closing.this_week)}`), paras(c.closing.prayer, "em"),
      c.extra.length ? timed(null, "More scripture for you") + c.extra.map((e) => p(`<strong>${esc(e.ref)}</strong> ${esc(e.note)}`)).join("") : "",
    );
  } else {
    out.push(
      "<h2>What we learn</h2>",
      ...c.sections.filter((s) => s.points.length).map((s) => p(`<strong>${esc(s.title)}</strong>${s.ref ? ` <em>${esc(s.ref)}</em>` : ""}`) + points(s.points)),
      "<h2>Talk about it</h2>", ...c.questions.map((q) => p(esc(q.q)) + LINES),
      "<h2>This week</h2>", paras(c.closing.this_week), "<h2>Prayer</h2>", paras(c.closing.prayer, "em"),
      '<p style="text-align:center">Made with MinistryOS</p>',
    );
  }
  return out.filter(Boolean).join("");
}
