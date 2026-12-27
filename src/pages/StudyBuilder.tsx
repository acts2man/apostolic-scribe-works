import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowRight, Check, Trash2 } from "lucide-react";
import { toast } from "sonner";
import LoadFailed from "@/components/LoadFailed";
import MicButton from "@/components/ui/MicButton";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useAuth } from "@/contexts/AuthContext";
import { useBibleStudies, useBibleStudyActions, type StudyListItem } from "@/hooks/useBibleStudies";
import { useProfile } from "@/hooks/useProfile";
import { displayError } from "@/lib/edgeFunctionError";
import { invokeEdgeFunction, TIMEOUT } from "@/lib/invokeEdgeFunction";
import {
  AUDIENCE_LABEL, AUDIENCES, CLASS_MINUTES, FLOW_LABEL, OUTLINE_CREDITS, STARTS, WEEK_CHOICES, WEEK_CREDITS, weeksLabel,
  type Audience, type Flow, type StartKind,
} from "@/lib/studyLesson";
import "@/styles/app/studybuilder.css";

const SUGGESTIONS: Array<[StartKind, string]> = [
  ["topic", "Forgiveness"], ["character", "Ruth"], ["passage", "Psalm 23"], ["book", "James"], ["topic", "Hearing God's voice"], ["character", "Joseph"],
];
const DRAFT = "mos-study-builder-draft";
interface Draft { start: StartKind; subject: string; weeks: number; audience: Audience; minutes: number; flow: Flow; direction: string }
const EMPTY: Draft = { start: "topic", subject: "", weeks: 4, audience: "adults", minutes: 30, flow: "topic", direction: "" };

/** Study Builder: say what the class is about, shape it, and have the outline built. */
export default function StudyBuilder() {
  const { user } = useAuth();
  const { profile } = useProfile();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const studies = useBibleStudies();
  const draftKey = `${DRAFT}:${user?.id ?? ""}`;
  const [d, setD] = useState<Draft>(() => {
    try { return { ...EMPTY, ...JSON.parse(localStorage.getItem(draftKey) ?? "{}") }; } catch { return EMPTY; }
  });
  const set = (patch: Partial<Draft>) => setD((x) => ({ ...x, ...patch }));
  useEffect(() => { try { localStorage.setItem(draftKey, JSON.stringify(d)); } catch { /* private mode */ } }, [d, draftKey]);

  // The names on the paper: the last study's, so a teacher types them once.
  const last = studies.data?.[0];
  const [church, setChurch] = useState<string | null>(null);
  const [teacher, setTeacher] = useState<string | null>(null);
  const myName = [profile?.ministerial_title, profile?.display_name].filter(Boolean).join(" ");
  const churchName = church ?? last?.church_name ?? "";
  const teacherName = teacher ?? (last ? last.teacher_name : myName);

  const [building, setBuilding] = useState(false);
  const subjectRef = useRef<HTMLTextAreaElement>(null);
  const directionRef = useRef<HTMLTextAreaElement>(null);
  const start = STARTS.find((s) => s.id === d.start)!;
  const total = OUTLINE_CREDITS + d.weeks * WEEK_CREDITS;

  useEffect(() => {
    const t = subjectRef.current;
    if (!t) return;
    t.style.height = "auto";
    t.style.height = `${Math.min(t.scrollHeight + 2, 200)}px`;
  }, [d.subject, building]);

  const build = async () => {
    if (building) return;
    if (!d.subject.trim()) { subjectRef.current?.focus(); toast.error("Tell us what the study is about first."); return; }
    if (d.flow === "own" && !d.direction.trim()) { directionRef.current?.focus(); toast.error("Add your outline or notes, or choose another way for the class to move."); return; }
    setBuilding(true);
    document.getElementById("main-content")?.scrollTo({ top: 0 });
    const { data, error } = await invokeEdgeFunction<{ study_id: string }>("study-builder", {
      action: "outline", start_kind: d.start, subject: d.subject.trim(), weeks: d.weeks, audience: d.audience, minutes: d.minutes, flow: d.flow,
      // Notes typed under "My own direction" are kept on the page but not sent once another way is chosen.
      direction: d.flow === "own" ? d.direction.trim() : "",
      church_name: churchName.trim(), teacher_name: teacherName.trim(),
    }, TIMEOUT.GENERATION);
    setBuilding(false);
    void qc.invalidateQueries({ queryKey: ["bible-studies", user?.id] });
    if (error || !data?.study_id) {
      if (error?.code !== "out_of_credits") toast.error(error?.message ?? "The outline could not be finished. Please try again.");
      return;
    }
    set({ subject: "", direction: "" });
    try { localStorage.removeItem(draftKey); } catch { /* private mode */ }
    navigate(`/study-builder/${data.study_id}`);
    toast.success("Your outline is ready", { description: "Saved in Study Builder, under Your studies." });
  };

  if (building) {
    return (
      <div className="mx mx-main sb">
        <div className="mx-ecol mx-enter">
          <div className="mx-runp" role="status">
            <p className="mx-eyebrow" style={{ justifyContent: "center" }}>Study Builder</p>
            <h2>Laying out your study…</h2>
            <p className="mx-lede">{d.subject.trim()} · {weeksLabel(d.weeks)} · {AUDIENCE_LABEL[d.audience]}</p>
            <div className="sb-laying" aria-hidden="true">{Array.from({ length: Math.min(d.weeks, 8) }, (_, i) => <i key={i} style={{ animationDelay: `${i * 0.18}s` }} />)}</div>
            <p className="sb-note">This usually takes less than a minute. You will read the outline, and change anything you like, before a lesson is written.</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx mx-main sb">
      <header className="sb-top">
        <p className="mx-eyebrow">Study Builder</p>
        <h1 className="mx-greet">Create your own <em>Bible study</em></h1>
        <p className="mx-lede">Say what your class is about and approve the outline. Every lesson comes as a teacher’s guide and a matching handout, ready to print.</p>
      </header>

      <div className="sb-grid">
        <form className="sb-form" onSubmit={(e) => { e.preventDefault(); void build(); }}>
          <div className="mx-modes sb-starts" role="group" aria-label="Where the study starts">
            {STARTS.map((s) => <button key={s.id} type="button" className="mx-mode" aria-pressed={d.start === s.id} onClick={() => { set({ start: s.id }); subjectRef.current?.focus(); }}>{s.label}</button>)}
          </div>
          <div className="mx-askp">
            <p className="mx-label">{start.name}</p>
            <p className="mx-desc">{start.desc}</p>
            <textarea ref={subjectRef} className="mx-big" rows={1} maxLength={200} value={d.subject} aria-label={`${start.name}: what is the study about?`}
              placeholder={`e.g. ${start.eg}`} autoComplete="off" onChange={(e) => set({ subject: e.target.value.replace(/\n/g, " ") })}
              onKeyDown={(e) => { if (e.key === "Enter") e.preventDefault(); }} />
            <div className="sb-voice">
              <MicButton className="sb-mic" size="sm" onTranscript={(t) => setD((x) => ({ ...x, subject: `${x.subject} ${t}`.trim().slice(0, 200) }))} />
              <span>Or say it</span>
            </div>
          </div>
          <div className="mx-chips sb-try">
            {SUGGESTIONS.map(([k, t]) => <button key={t} type="button" className="mx-chip mx-sm" onClick={() => set({ start: k, subject: t })}>{t}</button>)}
          </div>

          <section className="sb-shape">
            <h2 className="mx-sec">Shape it for your class</h2>
            <div className="sb-rows">
              <Choice label="How long">{WEEK_CHOICES.map((n) => <Chip key={n} on={d.weeks === n} onClick={() => set({ weeks: n })}>{weeksLabel(n)}</Chip>)}</Choice>
              <Choice label="Who it is for">{AUDIENCES.map((a) => <Chip key={a} on={d.audience === a} onClick={() => set({ audience: a })}>{AUDIENCE_LABEL[a]}</Chip>)}</Choice>
              <Choice label="Class time">{CLASS_MINUTES.map((m) => <Chip key={m} on={d.minutes === m} onClick={() => set({ minutes: m })}>{m} minutes</Chip>)}</Choice>
            </div>

            <h3 className="mx-label sb-how">How the class moves</h3>
            <div className="sb-flows" role="group" aria-label="How the class moves">
              {FLOW_LABEL.map((f) => (
                <button key={f.id} type="button" className="sb-flow" aria-pressed={d.flow === f.id} onClick={() => set({ flow: f.id })}>
                  <i aria-hidden="true"><Check strokeWidth={3} /></i>
                  <span><strong>{f.label}</strong><small>{f.desc}</small></span>
                </button>
              ))}
            </div>
            {d.flow === "own" && (
              <label className="sb-own">
                <span className="mx-f-label">Your outline or notes</span>
                <textarea ref={directionRef} className="mx-field" rows={6} maxLength={6000} value={d.direction} onChange={(e) => set({ direction: e.target.value })}
                  placeholder={"Paste or type what you already have: your points, the scriptures you want used, what you want the class to leave with."} />
              </label>
            )}
          </section>
        </form>

        <aside className="sb-side">
          <div className="sb-mini" aria-hidden="true">
            <p>{churchName.trim() || "Your church name"}</p>
            <div><span>{d.subject.trim() || start.eg}</span><span>{d.weeks > 1 ? "Week 1" : "Bible study"}</span></div>
            <b>Student handout</b>
            <ul><li><s style={{ width: "46%" }} /><u /><s style={{ width: "20%" }} /></li><li><s style={{ width: "28%" }} /><u /><s style={{ width: "34%" }} /></li><li><s style={{ width: "60%" }} /><u /></li></ul>
            <em>Made with MinistryOS</em>
          </div>
          <label><span className="mx-f-label">Church or class name</span><input className="mx-field" value={churchName} maxLength={120} placeholder="Printed at the top" onChange={(e) => setChurch(e.target.value)} /></label>
          <label><span className="mx-f-label">Teacher</span><input className="mx-field" value={teacherName} maxLength={120} placeholder="Printed on the teacher’s guide" onChange={(e) => setTeacher(e.target.value)} /></label>
          <div className="sb-cost">
            <div><span>The outline</span><b>{OUTLINE_CREDITS} credits</b></div>
            <div><span>{d.weeks === 1 ? "The lesson, once you approve it" : `${d.weeks} lessons, once you approve it`}</span><b>{d.weeks * WEEK_CREDITS} credits</b></div>
            <div className="is-total"><span>In all</span><b>{total} credits</b></div>
          </div>
          <button type="button" className="mx-btn mx-lamp mx-wide sb-go" onClick={() => void build()}>Build the outline · {OUTLINE_CREDITS} credits <ArrowRight /></button>
          <p className="sb-note">Editing, printing and downloading never use credits.</p>
        </aside>
      </div>

      <section className="sb-mine">
        <div className="mx-sechead"><h2 className="mx-sec">Your studies</h2></div>
        {studies.error ? <LoadFailed variant="inline" what="your Bible studies" error={studies.error} onRetry={() => void studies.refetch()} />
          : studies.isLoading ? <p className="sb-none">Opening your studies…</p>
            : studies.data?.length ? <StudyList items={studies.data} />
              : <p className="sb-none">Every study you build is kept here, ready to change, print or teach again.</p>}
      </section>
    </div>
  );
}

function Choice({ label, children }: { label: string; children: React.ReactNode }) {
  return <div className="sb-choice" role="group" aria-label={label}><span className="mx-label">{label}</span><div className="mx-chips">{children}</div></div>;
}
function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return <button type="button" className="mx-chip" aria-pressed={on} onClick={onClick}>{children}</button>;
}

function StudyList({ items }: { items: StudyListItem[] }) {
  const navigate = useNavigate();
  const { removeStudy } = useBibleStudyActions(undefined);
  const [going, setGoing] = useState<StudyListItem | null>(null);
  const rows = useMemo(() => items.map((s) => {
    const ready = s.lessons.filter((l) => l.status === "ready").length, writing = s.lessons.some((l) => l.status === "writing"), n = s.lessons.length;
    const state = writing ? "progress" : n > 0 && ready === n ? "complete" : "draft";
    return { ...s, state, says: writing ? "Being written" : !ready ? "Outline" : ready === n ? "Ready to teach" : `${ready} of ${n} written`, n };
  }), [items]);
  const remove = async () => {
    const s = going!;
    setGoing(null);
    try { await removeStudy.mutateAsync(s.id); toast.success(`“${s.title}” was deleted`); }
    catch (e) { toast.error(displayError(e, "That study could not be deleted. Please try again.")); }
  };
  return (
    <>
      <ul className="mx-rows sb-list">
        {rows.map((s) => (
          <li key={s.id}>
            <button type="button" className="mx-mrow" onClick={() => navigate(`/study-builder/${s.id}`)}>
              <strong>{s.title}</strong>
              <span className="mx-status" data-s={s.state}><i />{s.says}</span>
              <small>{weeksLabel(s.n)} · {AUDIENCE_LABEL[s.audience]}</small>
            </button>
            <button type="button" className="sb-bin" onClick={() => setGoing(s)} aria-label={`Delete ${s.title}`} title="Delete this study"><Trash2 /></button>
          </li>
        ))}
      </ul>
      <AlertDialog open={!!going} onOpenChange={(o) => !o && setGoing(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete “{going?.title}”?</AlertDialogTitle>
            <AlertDialogDescription>The whole study goes, with every lesson in it. This cannot be undone.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep it</AlertDialogCancel>
            <AlertDialogAction onClick={() => void remove()}>Delete the study</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
