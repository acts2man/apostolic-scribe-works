import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { Loader2, Check, BookOpen } from "lucide-react";
import { format, startOfISOWeek } from "date-fns";
import type { WalkArea, AreaActivity } from "@/hooks/useVictoryWalk";
import type { AreaProgressionStep } from "@/hooks/useAreaTeachings";

// Per-chapter study capture for the Word area (weekly ladder, study-method rungs).
// Mirrors the Ruling Your Spirit reflection: a gentle capture form, a read-only
// "done this period" view, and a warm history journal. A study aid, not a grade.

export interface WordStudyStep {
  key: string;
  label: string;
  checked: boolean;
  note?: string;
}
export interface WordStudyDetail {
  kind: "word-study";
  chapter?: string;
  steps: WordStudyStep[];
}

// Who / What / When / Where / How — used only if the teaching has no progression.
const FALLBACK_STEPS: { key: string; label: string }[] = [
  { key: "who", label: "Who" },
  { key: "what", label: "What" },
  { key: "when", label: "When" },
  { key: "where", label: "Where" },
  { key: "how", label: "How" },
];

function methodSteps(rungs: AreaProgressionStep[]): { key: string; label: string }[] {
  if (Array.isArray(rungs) && rungs.length > 0) {
    return rungs.map((r, i) => ({ key: r.key || `step-${i}`, label: r.title || `Step ${i + 1}` }));
  }
  return FALLBACK_STEPS;
}

/** Read an activity row's detail jsonb back into a word-study record, if it is one. */
export function parseWordStudy(detail: any): WordStudyDetail | null {
  if (!detail || detail.kind !== "word-study" || !Array.isArray(detail.steps)) return null;
  return detail as WordStudyDetail;
}

function isThisISOWeek(iso: string): boolean {
  return startOfISOWeek(new Date(iso)).getTime() === startOfISOWeek(new Date()).getTime();
}

function thisWeeksStudy(activity: AreaActivity[], slug: string): WordStudyDetail | null {
  const e = activity.find(
    (x) => x.area_slug === slug && x.event_type === "practice" && isThisISOWeek(x.created_at),
  );
  return e ? parseWordStudy(e.detail) : null;
}

// ── Capture form ──────────────────────────────────────────────────────────────
export function WordStudyForm({
  rungs,
  onSubmit,
  submitting,
}: {
  rungs: AreaProgressionStep[];
  onSubmit: (detail: WordStudyDetail) => void;
  submitting: boolean;
}) {
  const steps = methodSteps(rungs);
  const [chapter, setChapter] = useState("");
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const [notes, setNotes] = useState<Record<string, string>>({});

  const submit = () => {
    const payload: WordStudyStep[] = steps.map((s) => ({
      key: s.key,
      label: s.label,
      checked: !!checked[s.key],
      note: notes[s.key]?.trim() || undefined,
    }));
    onSubmit({ kind: "word-study", chapter: chapter.trim() || undefined, steps: payload });
  };

  return (
    <div className="space-y-4">
      <p className="text-[13px] text-warm-white/55 italic leading-relaxed">
        A study aid, not a grade. Work the chapter through the method — check what you walked
        through and jot what you saw. Logging your study keeps the rhythm, however many steps you
        worked this week.
      </p>

      <div className="space-y-2">
        <label className="text-xs font-medium text-warm-white/55">Which chapter did you study?</label>
        <Input
          value={chapter}
          onChange={(e) => setChapter(e.target.value)}
          placeholder="e.g. John 3"
          className="bg-charcoal-black/60 border-warm-white/15 text-warm-white placeholder:text-warm-white/30"
        />
      </div>

      {steps.map((s) => (
        <StepRow
          key={s.key}
          step={s}
          checked={!!checked[s.key]}
          onToggle={() => setChecked((c) => ({ ...c, [s.key]: !c[s.key] }))}
          note={notes[s.key] ?? ""}
          onNote={(v) => setNotes((n) => ({ ...n, [s.key]: v }))}
        />
      ))}

      <Button onClick={submit} disabled={submitting} className="bg-accent text-charcoal-black hover:bg-accent/90">
        {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : "Log this week's study"}
      </Button>
      <p className="text-[11px] text-warm-white/35">
        Your rhythm holds no matter how many steps you worked — completing the study is what counts.
      </p>
    </div>
  );
}

function StepRow({
  step,
  checked,
  onToggle,
  note,
  onNote,
}: {
  step: { key: string; label: string };
  checked: boolean;
  onToggle: () => void;
  note: string;
  onNote: (v: string) => void;
}) {
  const [showNote, setShowNote] = useState(!!note);
  return (
    <div className="rounded-xl border border-accent/15 bg-charcoal-black/40 p-4">
      <button type="button" onClick={onToggle} className="flex items-center gap-3 w-full text-left">
        <span
          className={cn(
            "h-6 w-6 rounded-md border flex items-center justify-center shrink-0 transition-colors",
            checked ? "bg-accent border-accent text-charcoal-black" : "border-warm-white/25 text-transparent",
          )}
        >
          <Check className="h-4 w-4" />
        </span>
        <span className={cn("font-medium", checked ? "text-warm-white" : "text-warm-white/70")}>
          {step.label}
        </span>
      </button>
      {!showNote ? (
        <button
          type="button"
          onClick={() => setShowNote(true)}
          className="mt-2 text-[11px] text-accent/70 hover:text-accent"
        >
          + add a note
        </button>
      ) : (
        <Textarea
          value={note}
          onChange={(e) => onNote(e.target.value)}
          rows={2}
          placeholder="What did you see here?"
          className="mt-3 bg-charcoal-black/60 border-warm-white/15 text-warm-white placeholder:text-warm-white/30 text-sm"
        />
      )}
    </div>
  );
}

// ── Read-only views ──────────────────────────────────────────────────────────
export function WordStudyReadout({ detail }: { detail: WordStudyDetail }) {
  return (
    <div className="space-y-2.5">
      {detail.chapter && (
        <p className="text-sm text-warm-white/85 font-medium flex items-center gap-1.5">
          <BookOpen className="h-3.5 w-3.5 text-accent shrink-0" /> {detail.chapter}
        </p>
      )}
      <div className="space-y-1.5">
        {detail.steps.map((s) => (
          <div key={s.key} className="flex items-start gap-2.5">
            <span
              className={cn(
                "h-5 w-5 rounded-md border flex items-center justify-center shrink-0 mt-0.5",
                s.checked ? "bg-accent/20 border-accent/40 text-accent" : "border-warm-white/15 text-transparent",
              )}
            >
              <Check className="h-3 w-3" />
            </span>
            <div className="min-w-0 flex-1">
              <span className={cn("text-[13px]", s.checked ? "text-warm-white/85" : "text-warm-white/50")}>
                {s.label}
              </span>
              {s.note && <p className="text-[12px] text-warm-white/55 mt-0.5 leading-snug">{s.note}</p>}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// Action surface for the area detail view: this week's form, or this week's study
// read-only once it's logged.
export function WordStudyPanel({
  area,
  activity,
  submitting,
  onSubmit,
}: {
  area: WalkArea;
  activity: AreaActivity[];
  submitting: boolean;
  onSubmit: (detail: WordStudyDetail) => void;
}) {
  const doneThisWeek = area.practicedThisPeriod;
  const study = doneThisWeek ? thisWeeksStudy(activity, area.teaching.slug) : null;

  if (doneThisWeek) {
    return (
      <div className="space-y-3">
        <p className="text-sm text-accent/90">This week's study is logged — the rhythm holds. Well done.</p>
        {study && <WordStudyReadout detail={study} />}
      </div>
    );
  }
  return <WordStudyForm rungs={area.rungs} submitting={submitting} onSubmit={onSubmit} />;
}

// A warm, journal-style record of chapters worked through (not a stats panel).
export function WordStudyJournal({ activity, slug }: { activity: AreaActivity[]; slug: string }) {
  const entries = activity
    .filter((e) => e.area_slug === slug && e.event_type === "practice")
    .map((e) => ({ id: e.id, at: e.created_at, detail: parseWordStudy(e.detail) }))
    .filter((e): e is { id: string; at: string; detail: WordStudyDetail } => !!e.detail)
    .slice(0, 8);

  if (entries.length === 0) return null;

  return (
    <div className="rounded-2xl border border-accent/15 bg-charcoal-black p-5">
      <h3 className="text-[11px] uppercase tracking-[0.2em] font-semibold text-accent/80 mb-4">
        Chapters you've worked through
      </h3>
      <div className="space-y-5">
        {entries.map((e) => (
          <div key={e.id} className="border-l-2 border-accent/20 pl-4">
            <p className="text-[11px] text-warm-white/40 mb-2">{format(new Date(e.at), "MMM d, yyyy")}</p>
            <WordStudyReadout detail={e.detail} />
          </div>
        ))}
      </div>
    </div>
  );
}
