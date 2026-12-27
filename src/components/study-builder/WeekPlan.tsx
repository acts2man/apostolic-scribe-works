import { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUp, X } from "lucide-react";
import type { BibleLesson } from "@/hooks/useBibleStudies";
import { findRef } from "@/lib/scriptureRef";
import { sayRef } from "@/lib/studyLesson";
import { Grow } from "./Fields";

type Plan = Pick<BibleLesson, "title" | "scripture" | "main_point">;

/** One week of the outline: its title, scripture and main point, all of them the member's to change. */
export function WeekPlan({ lesson, week, of, onSave, onMove, onRemove }: {
  lesson: BibleLesson; week: number; of: number;
  onSave: (patch: Partial<Plan>) => void; onMove?: (by: -1 | 1) => void; onRemove?: () => void;
}) {
  const [draft, setDraft] = useState<Plan>({ title: lesson.title, scripture: lesson.scripture, main_point: lesson.main_point });
  const timer = useRef<number>();
  const waiting = useRef<Partial<Plan> | null>(null);
  const save = useRef(onSave);
  save.current = onSave;
  const flush = () => {
    window.clearTimeout(timer.current);
    if (waiting.current) save.current(waiting.current);
    waiting.current = null;
  };
  // Leaving the page keeps the last words typed.
  useEffect(() => flush, []);
  const edit = (patch: Partial<Plan>) => {
    setDraft((d) => ({ ...d, ...patch }));
    waiting.current = { ...waiting.current, ...patch };
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(flush, 700);
  };
  const ref = findRef(draft.scripture);

  return (
    <li className="sb-week">
      {of > 1 && <span className="sb-num" aria-hidden="true">{week}</span>}
      <div className="sb-week-in">
        <Grow label={`Week ${week} title`} className="sb-week-t" placeholder="Give this week a title" value={draft.title} maxLength={200} onChange={(v) => edit({ title: v.replace(/\n/g, " ") })} onBlur={flush} />
        <input aria-label={`Week ${week} scripture`} className="sb-week-s" placeholder="Scripture, like Ruth 1:1-18" value={draft.scripture} maxLength={80}
          onChange={(e) => edit({ scripture: e.target.value })}
          onBlur={() => { if (ref) edit({ scripture: sayRef(ref.label) }); flush(); }} />
        {draft.scripture.trim() && !ref && <p className="sb-warn">Write one passage in one chapter, like John 3:16 or Romans 8:1-11.</p>}
        <Grow label={`Week ${week} main point`} className="sb-week-m" placeholder="The one thing the class should take home" value={draft.main_point} maxLength={600} onChange={(v) => edit({ main_point: v })} onBlur={flush} />
      </div>
      {of > 1 && (
        <div className="sb-week-acts">
          {onMove && <button type="button" disabled={week === 1} onClick={() => { flush(); onMove(-1); }} aria-label={`Move week ${week} earlier`}><ArrowUp /></button>}
          {onMove && <button type="button" disabled={week === of} onClick={() => { flush(); onMove(1); }} aria-label={`Move week ${week} later`}><ArrowDown /></button>}
          {onRemove && <button type="button" onClick={onRemove} aria-label={`Take week ${week} out`}><X /></button>}
        </div>
      )}
    </li>
  );
}
