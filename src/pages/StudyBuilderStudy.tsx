import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ArrowLeft, Check, Loader2, Pencil, Plus, Printer, RefreshCw, Undo2 } from "lucide-react";
import { toast } from "sonner";
import LoadFailed from "@/components/LoadFailed";
import PageLoading from "@/components/PageLoading";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { PaperView } from "@/components/study-builder/PaperView";
import { PrintDialog } from "@/components/study-builder/PrintDialog";
import { WeekPlan } from "@/components/study-builder/WeekPlan";
import { Grow } from "@/components/study-builder/Fields";
import { useAuth } from "@/contexts/AuthContext";
import { useBibleStudy, useBibleStudyActions, whyNotWritten, type BibleLesson, type BibleStudy } from "@/hooks/useBibleStudies";
import { useCreditStatus } from "@/hooks/useCreditStatus";
import { emitCreditsChanged, emitOutOfCredits } from "@/lib/creditEvents";
import { displayError } from "@/lib/edgeFunctionError";
import { invokeEdgeFunction, TIMEOUT } from "@/lib/invokeEdgeFunction";
import { findRef } from "@/lib/scriptureRef";
import { AUDIENCE_LABEL, MAX_WEEKS, OUTLINE_CREDITS, WEEK_CREDITS, weeksLabel, type LessonContent } from "@/lib/studyLesson";
import type { Paper } from "@/lib/studyPaper";
import "@/styles/app/studybuilder.css";

const planned = (l: BibleLesson) => !!l.title.trim() && !!findRef(l.scripture);

/** One study: its outline until the member approves it, then the lessons, on paper. */
export default function StudyBuilderStudy() {
  const { id } = useParams();
  const { data, isLoading, error, refetch } = useBibleStudy(id);
  const navigate = useNavigate();
  if (isLoading) return <PageLoading />;
  if (error && !data) return <div className="mx mx-main sb"><LoadFailed what="this study" error={error} onRetry={() => void refetch()} /></div>;
  if (!data) {
    return (
      <div className="mx mx-main sb"><div className="mx-ecol">
        <h1 className="mx-v">This study is not here</h1>
        <p className="mx-lede">It may have been deleted, or the address is not quite right.</p>
        <button type="button" className="mx-btn" style={{ marginTop: 20 }} onClick={() => navigate("/study-builder")}>See your studies</button>
      </div></div>
    );
  }
  return <Study key={data.study.id} study={data.study} lessons={data.lessons} />;
}

function Study({ study, lessons }: { study: BibleStudy; lessons: BibleLesson[] }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const act = useBibleStudyActions(study.id);
  const credits = useCreditStatus();
  const [params, setParams] = useSearchParams();
  const [starting, setStarting] = useState(false);
  const started = lessons.some((l) => l.content || l.status === "writing");

  const openWeek = useCallback((week: number) => setParams({ week: String(week) }, { replace: true }), [setParams]);
  const failed = (e: unknown) => toast.error(displayError(e, "That could not be saved. Check your connection and try again."));
  const saveStudy = (patch: Partial<BibleStudy>) => act.saveStudy.mutateAsync(patch).catch(failed);
  const saveLesson = (lessonId: string, patch: Partial<BibleLesson>) => act.saveLesson.mutateAsync({ lessonId, patch }).catch((e) => { failed(e); throw e; });

  // Say when a week finishes, or why it did not, wherever on the page they are.
  const seen = useRef(new Map(lessons.map((l) => [l.id, l.status])));
  useEffect(() => {
    lessons.forEach((l, i) => {
      const was = seen.current.get(l.id);
      seen.current.set(l.id, l.status);
      if (was !== "writing" || l.status === "writing") return;
      emitCreditsChanged();
      const name = lessons.length > 1 ? `Week ${i + 1}` : "Your lesson";
      void (async () => {
        const why = await whyNotWritten(l, user!.id);
        if (why) toast.error(`${name} was not written`, { description: why, duration: 9000 });
        else toast.success(`${name} is ready`, { description: `“${l.title}” is saved in this study.`, duration: 6000, action: { label: "View", onClick: () => openWeek(i + 1) } });
      })();
    });
  }, [lessons, openWeek, user]);

  const write = async (picked: BibleLesson[], note = "") => {
    const cost = picked.length * WEEK_CREDITS;
    // Stopping halfway through a series is worse than asking first. The server is the real check.
    if (credits.visible && credits.total < cost) {
      emitOutOfCredits();
      toast.error(`This needs ${cost} credits and you have ${Math.floor(credits.total)}.`);
      return false;
    }
    setStarting(true);
    let begun = 0;
    try {
      for (const l of picked) {
        const { error } = await invokeEdgeFunction("job-dispatcher", { job_type: "study_lesson", input_payload: { lesson_id: l.id, ...(note.trim() ? { note: note.trim() } : {}) } }, TIMEOUT.QUICK);
        if (error && error.code !== "already_running") {
          if (error.code !== "out_of_credits") toast.error(error.message);
          break;
        }
        begun += 1;
        if (begun === 1) await act.refresh();
      }
    } finally {
      await act.refresh();
      setStarting(false);
    }
    return begun > 0;
  };

  return (
    <div className="mx mx-main sb sb-study">
      <button type="button" className="mx-backl" onClick={() => navigate("/study-builder")}><ArrowLeft /> Your studies</button>
      {started
        ? <Lessons {...{ study, lessons, starting, openWeek, saveStudy, saveLesson, write }} week={Number(params.get("week"))} />
        : <Outline {...{ study, lessons, starting, saveStudy, saveLesson, write, act }} />}
    </div>
  );
}

type SaveLesson = (id: string, patch: Partial<BibleLesson>) => Promise<unknown>;
type Write = (picked: BibleLesson[], note?: string) => Promise<boolean>;

// ───────────────────────── the outline, before anything is written

function Outline({ study, lessons, starting, saveStudy, saveLesson, write, act }: {
  study: BibleStudy; lessons: BibleLesson[]; starting: boolean; saveStudy: (p: Partial<BibleStudy>) => void; saveLesson: SaveLesson; write: Write;
  act: ReturnType<typeof useBibleStudyActions>;
}) {
  const [title, setTitle] = useState(study.title);
  const [again, setAgain] = useState(false);
  const [planning, setPlanning] = useState(false);
  const n = lessons.length, ready = lessons.every(planned);
  const busy = starting || planning || act.arrange.isPending || act.addLesson.isPending;
  const fail = (e: unknown) => toast.error(displayError(e, "The outline could not be changed. Please try again."));

  const move = (i: number, by: -1 | 1) => {
    const order = lessons.map((l) => l.id);
    [order[i], order[i + by]] = [order[i + by], order[i]];
    act.arrange.mutate({ order }, { onError: fail });
  };
  const planAgain = async () => {
    setAgain(false);
    setPlanning(true);
    const { error } = await invokeEdgeFunction("study-builder", {
      action: "outline", study_id: study.id, start_kind: study.start_kind, subject: study.subject, weeks: n, audience: study.audience,
      minutes: study.minutes, flow: study.flow, direction: study.direction,
    }, TIMEOUT.GENERATION);
    await act.refresh();
    setPlanning(false);
    if (error) { if (error.code !== "out_of_credits") toast.error(error.message); return; }
    toast.success("A new outline is ready", { description: "It took the place of the last one." });
  };

  return (
    <div className="sb-outline mx-enter">
      <header>
        <p className="mx-eyebrow">The outline</p>
        <Grow label="Study title" className="mx-greet sb-name" value={title} maxLength={200} onChange={(v) => setTitle(v.replace(/\n/g, " "))}
          onBlur={() => { const t = title.trim(); if (!t) setTitle(study.title); else if (t !== study.title) saveStudy({ title: t }); }} />
        {study.subtitle && <p className="mx-lede">{study.subtitle}</p>}
        <p className="sb-meta">{weeksLabel(n)} · {AUDIENCE_LABEL[study.audience]} · {study.minutes} minutes</p>
      </header>
      <p className="sb-guide">Read it over and make it yours. Click any line to change it{n > 1 ? ", move a week, or take one out" : ""}. Nothing is written until you say so.</p>
      <ol className="sb-weeks" aria-busy={planning}>
        {lessons.map((l, i) => (
          <WeekPlan key={`${l.id}`} lesson={l} week={i + 1} of={n} onSave={(p) => void saveLesson(l.id, p).catch(() => {})}
            onMove={busy ? undefined : (by) => move(i, by)}
            onRemove={busy ? undefined : () => act.arrange.mutate({ order: lessons.filter((x) => x.id !== l.id).map((x) => x.id), removed: l.id }, { onError: fail })} />
        ))}
      </ol>
      {n < MAX_WEEKS && <button type="button" className="sb-add is-week" disabled={busy} onClick={() => act.addLesson.mutate(n + 1, { onError: fail })}><Plus /> Add a week</button>}

      <div className="sb-approve">
        <div>
          <p className="mx-label">When it looks right</p>
          <h2>{n === 1 ? "Write the lesson" : `Write all ${n} lessons`}</h2>
          <p>Each one comes with a teacher’s guide and a student handout. {n === 1 ? "It takes a minute or two." : "They are written side by side, a few minutes in all."}</p>
        </div>
        <div className="sb-approve-acts">
          <button type="button" className="mx-btn mx-lamp" disabled={busy || !ready} onClick={() => void write(lessons)}>
            {starting ? <Loader2 className="animate-spin" /> : null} {n === 1 ? "Write it" : `Write all ${n}`} · {n * WEEK_CREDITS} credits
          </button>
          {n > 1 && <button type="button" className="mx-btn mx-onink" disabled={busy || !planned(lessons[0])} onClick={() => void write([lessons[0]])}>Just week 1 · {WEEK_CREDITS} credits</button>}
        </div>
        {!ready && <p className="sb-approve-note">Every week needs a title and a scripture first.</p>}
      </div>
      <button type="button" className="sb-again" disabled={busy} onClick={() => setAgain(true)}>
        {planning ? <><Loader2 className="animate-spin" /> Laying out a new one…</> : <><RefreshCw /> Not what you had in mind? Lay out a new one</>}
      </button>

      <Ask open={again} onOpenChange={setAgain} title={<>Lay out a <em>new one</em></>} text="It starts again from the same subject and choices, and takes the place of this outline, with any changes you made to it."
        action={`New outline · ${OUTLINE_CREDITS} credits`} onYes={() => void planAgain()} />
    </div>
  );
}

// ───────────────────────── the lessons

function Lessons({ study, lessons, week, starting, openWeek, saveStudy, saveLesson, write }: {
  study: BibleStudy; lessons: BibleLesson[]; week: number; starting: boolean; openWeek: (w: number) => void; saveStudy: (p: Partial<BibleStudy>) => void; saveLesson: SaveLesson; write: Write;
}) {
  const at = Math.max(0, week >= 1 && week <= lessons.length ? week - 1 : lessons.findIndex((l) => l.content));
  const lesson = lessons[at];
  const [paper, setPaper] = useState<Paper>("teacher");
  const [editing, setEditing] = useState(false);
  const [printing, setPrinting] = useState(false);
  const [rewriting, setRewriting] = useState(false);
  const [note, setNote] = useState("");
  const writing = lesson.status === "writing";
  const left = lessons.filter((l) => !l.content && l.status !== "writing" && planned(l));

  // What is being typed lives here and is saved a moment after the last key.
  const [draft, setDraft] = useState<{ id: string; content?: LessonContent; title?: string; main_point?: string } | null>(null);
  const [saved, setSaved] = useState<"" | "saving" | "saved" | "failed">("");
  const pending = useRef<typeof draft>(null);
  const timer = useRef<number>();
  const save = useRef(saveLesson);
  save.current = saveLesson;
  const flush = useCallback(async () => {
    window.clearTimeout(timer.current);
    const p = pending.current;
    if (!p) return true;
    pending.current = null;
    const { id, ...patch } = p;
    setSaved("saving");
    try {
      await save.current(id, patch);
      setSaved(pending.current ? "saving" : "saved");
      return true;
    } catch {
      // Kept, so the next change or Done sends it again.
      pending.current = { ...p, ...(pending.current ?? {}) } as typeof draft;
      setSaved("failed");
      return false;
    }
  }, []);
  useEffect(() => () => { void flush(); }, [flush]);
  const change = (patch: Omit<NonNullable<typeof draft>, "id">) => {
    setDraft((d) => ({ ...(d?.id === lesson.id ? d : {}), id: lesson.id, ...patch }));
    pending.current = { ...(pending.current?.id === lesson.id ? pending.current : {}), id: lesson.id, ...patch };
    setSaved("saving");
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => void flush(), 800);
  };
  const stop = async () => { if (await flush()) { setEditing(false); setDraft(null); setSaved(""); return true; } return false; };
  const go = async (i: number) => { if (await stop()) { openWeek(i + 1); document.getElementById("main-content")?.scrollTo({ top: 0 }); } };

  const mine = draft?.id === lesson.id ? draft : null;
  const shown: BibleLesson = { ...lesson, title: mine?.title ?? lesson.title, main_point: mine?.main_point ?? lesson.main_point };
  const content = mine?.content ?? lesson.content;

  const rewrite = async () => {
    setRewriting(false);
    if (!(await stop())) return;
    if (await write([lesson], note)) setNote("");
  };
  const bringBack = async () => {
    if (!(await stop())) return;
    try {
      await saveLesson(lesson.id, { content: lesson.previous, previous: lesson.content });
      toast.success("The other version is back", { description: "Press it again to switch the two around." });
    } catch { /* already said */ }
  };

  return (
    <>
      <header className="sb-shead">
        <div>
          <p className="mx-eyebrow">{weeksLabel(lessons.length)} · {AUDIENCE_LABEL[study.audience]}</p>
          <h1 className="mx-v sb-stitle">{study.title}</h1>
        </div>
        {left.length > 1 && (
          <button type="button" className="mx-btn mx-ghost" disabled={starting} onClick={() => void write(left)}>
            {starting && <Loader2 className="animate-spin" />} Write the other {left.length} · {left.length * WEEK_CREDITS} credits
          </button>
        )}
      </header>

      <div className={`sb-desk${lessons.length === 1 ? " is-one" : ""}`}>
        {lessons.length > 1 && (
          <nav className="sb-toc" aria-label="Weeks">
            {lessons.map((l, i) => (
              <button key={l.id} type="button" aria-current={i === at ? "true" : undefined} onClick={() => void go(i)}>
                <span className="sb-num">{i + 1}</span>
                <span className="sb-toc-t"><strong>{l.title || "Untitled week"}</strong>
                  <small className="mx-status" data-s={l.status === "writing" ? "progress" : l.content ? "complete" : "plan"}><i />{l.status === "writing" ? "Being written" : l.content ? "Ready" : l.status === "failed" ? "Not written" : "Planned"}</small></span>
              </button>
            ))}
          </nav>
        )}

        <div className="sb-body">
          {content ? (
            <>
              <div className="sb-bar">
                <div className="mx-seg" role="group" aria-label="Which paper">
                  <button type="button" aria-pressed={paper === "teacher"} onClick={() => setPaper("teacher")}>Teacher’s guide</button>
                  <button type="button" aria-pressed={paper === "student"} onClick={() => setPaper("student")}>Student handout</button>
                </div>
                <span className="sb-saved" role="status">{saved === "saving" ? "Saving…" : saved === "saved" ? "Saved in this study" : saved === "failed" ? <button type="button" onClick={() => void flush()}>Not saved. Try again</button> : ""}</span>
                {editing
                  ? <button type="button" className="mx-btn" onClick={() => void stop()}><Check /> Done</button>
                  : <button type="button" className="mx-btn mx-ghost" disabled={writing} onClick={() => setEditing(true)}><Pencil /> Edit</button>}
                <button type="button" className="mx-btn mx-lamp" onClick={() => void (async () => { if (await stop()) setPrinting(true); })()}><Printer /> Print or download</button>
              </div>
              {writing && <p className="sb-busy" role="status"><Loader2 className="animate-spin" /> A new version is being written. This one stays until it is ready.</p>}
              <PaperView study={study} lesson={shown} content={content} week={at + 1} of={lessons.length} paper={paper} editing={editing && !writing}
                onContent={(c) => change({ content: c })} onLesson={(p) => change(p)} />
              {!editing && !writing && (
                <div className="sb-under">
                  <button type="button" onClick={() => setRewriting(true)}><RefreshCw /> Rewrite this {lessons.length > 1 ? "week" : "lesson"}</button>
                  {lesson.previous && <button type="button" onClick={() => void bringBack()}><Undo2 /> Switch to the other version</button>}
                </div>
              )}
            </>
          ) : writing ? (
            <div className="mx-runp" role="status">
              <p className="mx-eyebrow" style={{ justifyContent: "center" }}>{lessons.length > 1 ? `Week ${at + 1}` : "Your lesson"}</p>
              <h2>Writing “{lesson.title}”</h2>
              <p className="mx-lede">{lesson.scripture}</p>
              <div className="sb-laying" aria-hidden="true">{[0, 1, 2, 3, 4].map((i) => <i key={i} style={{ animationDelay: `${i * 0.18}s` }} />)}</div>
              <p className="sb-note">A lesson takes a minute or two. You can leave this page; it will be in Your studies when you come back.</p>
            </div>
          ) : (
            <div className="sb-unwritten">
              <p className="mx-eyebrow">{lesson.status === "failed" ? "Not written yet" : "Planned"}</p>
              <ol className="sb-weeks"><WeekPlan key={lesson.id} lesson={lesson} week={at + 1} of={1} onSave={(p) => void saveLesson(lesson.id, p).catch(() => {})} /></ol>
              {lesson.status === "failed" && <p className="sb-note is-left">The last try did not finish, and its credits were returned.</p>}
              <button type="button" className="mx-btn mx-lamp" disabled={starting || !planned(lesson)} onClick={() => void write([lesson])}>
                {starting && <Loader2 className="animate-spin" />} Write this {lessons.length > 1 ? "week" : "lesson"} · {WEEK_CREDITS} credits
              </button>
            </div>
          )}
        </div>
      </div>

      {printing && lesson.content && <PrintDialog open onOpenChange={setPrinting} {...{ study, lessons, paper }} current={lesson} onStudy={saveStudy} />}
      <Ask open={rewriting} onOpenChange={setRewriting} title={<>Write it <em>another way</em></>} text="The title, scripture and main point stay. The version you have now is kept, so you can switch back."
        action={`Rewrite · ${WEEK_CREDITS} credits`} onYes={() => void rewrite()}>
        <label><span className="mx-f-label">What should be different? (optional)</span>
          <textarea className="mx-field" rows={3} maxLength={2000} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Shorter teaching, more about Naomi, simpler questions…" />
        </label>
      </Ask>
    </>
  );
}

/** A question before something is spent or replaced. */
function Ask({ open, onOpenChange, title, text, action, onYes, children }: {
  open: boolean; onOpenChange: (o: boolean) => void; title: React.ReactNode; text: string; action: string; onYes: () => void; children?: React.ReactNode;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="mx sb-dialog">
        <DialogTitle className="sb-dialog-t">{title}</DialogTitle>
        <DialogDescription className="sb-dialog-d">{text}</DialogDescription>
        {children}
        <div className="sb-dialog-acts">
          <button type="button" className="mx-btn mx-lamp" onClick={onYes}>{action}</button>
          <button type="button" className="mx-btn mx-ghost" onClick={() => onOpenChange(false)}>Keep what I have</button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
