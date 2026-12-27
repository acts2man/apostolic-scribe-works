import type { ReactNode } from "react";
import { Plus, X } from "lucide-react";
import type { BibleLesson, BibleStudy } from "@/hooks/useBibleStudies";
import { countBlanks, type LessonContent } from "@/lib/studyLesson";
import type { Paper } from "@/lib/studyPaper";
import { Grow, Marked, MarkedEdit } from "./Fields";

interface Props {
  study: BibleStudy; lesson: BibleLesson; content: LessonContent; week: number; of: number; paper: Paper; editing: boolean;
  onContent: (c: LessonContent) => void;
  onLesson: (patch: Partial<Pick<BibleLesson, "title" | "main_point">>) => void;
}

const put = <T,>(xs: T[], i: number, x: T) => xs.map((y, j) => (j === i ? x : y));
const drop = <T,>(xs: T[], i: number) => xs.filter((_, j) => j !== i);

/**
 * The lesson as it will be on paper. Teacher's guide and student handout are two readings of the same
 * content; while editing, the words sit in the same places they are printed.
 */
export function PaperView({ study, lesson, content: c, week, of, paper, editing, onContent, onLesson }: Props) {
  const teacher = paper === "teacher";
  const how = !study.show_blanks ? "plain" : teacher ? "answer" : "blank";
  const set = (patch: Partial<LessonContent>) => onContent({ ...c, ...patch });
  const setSection = (i: number, patch: Partial<LessonContent["sections"][number]>) => set({ sections: put(c.sections, i, { ...c.sections[i], ...patch }) });

  const text = (value: string, label: string, save: (v: string) => void, className = "") => (editing
    ? <Grow label={label} value={value} onChange={save} className={className} />
    : <div className={`sb-text ${className}`}>{value.split(/\n\s*\n/).filter((p) => p.trim()).map((p, i) => <p key={i}>{p.trim()}</p>)}</div>);
  const take = (label: string, onClick: () => void) => editing && (
    <button type="button" className="sb-take" onClick={onClick} aria-label={label} title={label}><X /></button>
  );
  const add = (label: string, onClick: () => void) => editing && <button type="button" className="sb-add" onClick={onClick}><Plus /> {label}</button>;

  const points = (i: number, from: number) => (
    <ol className="sb-points" start={from}>
      {c.sections[i].points.map((p, j) => (
        <li key={j} value={from + j}>
          {editing
            ? <MarkedEdit line={p} label={`Point ${from + j}`} onChange={(v) => setSection(i, { points: put(c.sections[i].points, j, v) })} />
            : <Marked line={p} how={how} />}
          {take("Take this point out", () => setSection(i, { points: drop(c.sections[i].points, j) }))}
        </li>
      ))}
    </ol>
  );
  let n = 1;
  const starts = c.sections.map((s) => { const at = n; n += s.points.length; return at; });

  return (
    <article className={`sb-sheet is-${paper}${editing ? " is-editing" : ""}`} aria-label={teacher ? "Teacher’s guide" : "Student handout"}>
      <header className="sb-head">
        {study.church_name.trim() && <p className="sb-church">{study.church_name}</p>}
        <div className="sb-line"><span>{study.title}{teacher && of > 1 ? ` · Week ${week}` : ""}</span><span>{teacher ? "Teacher’s guide" : of > 1 ? `Week ${week}` : "Bible study"}</span></div>
        {editing ? <Grow label="Lesson title" className="sb-title" value={lesson.title} onChange={(v) => onLesson({ title: v.replace(/\n/g, " ").slice(0, 200) })} /> : <h2 className="sb-title">{lesson.title}</h2>}
        <p className="sb-ref">{lesson.scripture}</p>
        {teacher
          ? <p className="sb-who">{[study.teacher_name.trim(), `${study.minutes} minutes`].filter(Boolean).join(" · ")}</p>
          : <div className="sb-fill" aria-hidden="true"><span>Name</span><span>Date</span></div>}
      </header>

      <section>
        <h3 className="sb-k">Main point</h3>
        {text(lesson.main_point, "Main point", (v) => onLesson({ main_point: v.slice(0, 600) }), "sb-main")}
      </section>
      <section>
        <h3 className="sb-k">Key verse · {c.key_verse.ref}</h3>
        <p className="sb-verse">
          {editing ? <MarkedEdit fixed line={c.key_verse.text} label="Key verse" onChange={(v) => set({ key_verse: { ...c.key_verse, text: v } })} /> : <Marked line={c.key_verse.text} how={how} />}
        </p>
      </section>

      {teacher ? (
        <>
          <Timed minutes={c.opening.minutes} title="Open the class">
            {text(c.opening.text, "Opening", (v) => set({ opening: { ...c.opening, text: v } }))}
            <div className="sb-ask"><b>Ask</b>{text(c.opening.question, "Opening question", (v) => set({ opening: { ...c.opening, question: v } }))}</div>
          </Timed>
          {c.sections.map((s, i) => (
            <Timed key={i} minutes={s.minutes} scripture={s.ref}
              title={editing ? <Grow label={`Part ${i + 1} title`} value={s.title} onChange={(v) => setSection(i, { title: v.replace(/\n/g, " ") })} /> : s.title}>
              {s.verse && <blockquote className="sb-quote">“{s.verse}”</blockquote>}
              {text(s.teach, `Teaching for ${s.title}`, (v) => setSection(i, { teach: v }))}
              {(s.points.length > 0 || editing) && (
                <div className="sb-on">
                  <h4 className="sb-k">On the handout</h4>
                  {points(i, starts[i])}
                  {add("Add a point", () => setSection(i, { points: [...s.points, "New point"] }))}
                </div>
              )}
            </Timed>
          ))}
          <Timed minutes={c.discussion_minutes} title="Talk about it">
            <ol className="sb-qs">
              {c.questions.map((q, i) => (
                <li key={i}>
                  {text(q.q, `Question ${i + 1}`, (v) => set({ questions: put(c.questions, i, { ...q, q: v }) }), "sb-q")}
                  {(q.a || editing) && text(q.a, `Suggested answer ${i + 1}`, (v) => set({ questions: put(c.questions, i, { ...q, a: v }) }), "sb-a")}
                  {take("Take this question out", () => set({ questions: drop(c.questions, i) }))}
                </li>
              ))}
            </ol>
            {add("Add a question", () => set({ questions: [...c.questions, { q: "New question", a: "" }] }))}
          </Timed>
          <Timed minutes={c.closing.minutes} title="Close">
            <div className="sb-ask"><b>This week</b>{text(c.closing.this_week, "This week", (v) => set({ closing: { ...c.closing, this_week: v } }))}</div>
            {text(c.closing.prayer, "Prayer", (v) => set({ closing: { ...c.closing, prayer: v } }), "sb-prayer")}
          </Timed>
          {c.extra.length > 0 && (
            <Timed title="More scripture for you">
              <ul className="sb-extra">
                {c.extra.map((e, i) => <li key={i}><b>{e.ref}</b> {e.note}{take("Take this scripture out", () => set({ extra: drop(c.extra, i) }))}</li>)}
              </ul>
            </Timed>
          )}
        </>
      ) : (
        <>
          <section>
            <h3 className="sb-k">What we learn</h3>
            {editing && study.show_blanks && <p className="sb-tip">Tap a word to make it a blank, or tap a blank to give the word back.</p>}
            {c.sections.map((s, i) => (s.points.length > 0 || editing) && (
              <div key={i} className="sb-group">
                <h4>{s.title}{s.ref && <small>{s.ref}</small>}</h4>
                {points(i, starts[i])}
                {add("Add a point", () => setSection(i, { points: [...s.points, "New point"] }))}
              </div>
            ))}
          </section>
          <section>
            <h3 className="sb-k">Talk about it</h3>
            {c.questions.map((q, i) => (
              <div key={i} className="sb-write">
                {text(q.q, `Question ${i + 1}`, (v) => set({ questions: put(c.questions, i, { ...q, q: v }) }))}
                {!editing && <i aria-hidden="true" />}
              </div>
            ))}
          </section>
          <section><h3 className="sb-k">This week</h3>{text(c.closing.this_week, "This week", (v) => set({ closing: { ...c.closing, this_week: v } }))}</section>
          <section><h3 className="sb-k">Prayer</h3>{text(c.closing.prayer, "Prayer", (v) => set({ closing: { ...c.closing, prayer: v } }), "sb-prayer")}</section>
          <footer className="sb-made">Made with MinistryOS</footer>
        </>
      )}
    </article>
  );
}

function Timed({ minutes, title, scripture, children }: { minutes?: number; title: ReactNode; scripture?: string; children: ReactNode }) {
  return (
    <section className="sb-timed">
      <span className="sb-min">{minutes ? <>{minutes}<small>min</small></> : null}</span>
      <div>
        <h3 className="sb-part">{title}{scripture && <small>{scripture}</small>}</h3>
        {children}
      </div>
    </section>
  );
}

export const blanksIn = (c: LessonContent) => countBlanks(c.key_verse.text) + c.sections.reduce((n, s) => n + s.points.reduce((m, p) => m + countBlanks(p), 0), 0);
