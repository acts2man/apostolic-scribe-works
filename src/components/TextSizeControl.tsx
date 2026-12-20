import { useEffect, useRef, useState, useCallback, type CSSProperties } from "react";
import { ALargeSmall, Minus, Plus } from "lucide-react";
import "@/styles/app/textsize.css";

/**
 * A quick "Aa" button for people who need bigger letters (owner, 2026-12-20).
 * It opens a small panel with A− / A+ that steps through `steps`, so the size can
 * be changed in two taps without hunting through a settings sheet. The caller
 * stores the value; `useStoredScale` below is the usual way.
 */
export function TextSizeControl({
  steps, value, onChange, baseline, className = "", label = "Text size",
}: {
  steps: number[];
  value: number;
  onChange: (v: number) => void;
  /** The ordinary size; the panel shows the size as a percentage of it. */
  baseline: number;
  className?: string;
  label?: string;
}) {
  const [open, setOpen] = useState(false);
  // The panel opens toward the middle of the screen, so it never runs off an edge.
  const [side, setSide] = useState<"left" | "right">("right");
  const wrap = useRef<HTMLDivElement>(null);
  const i = nearestIndex(steps, value);

  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => { if (wrap.current && !wrap.current.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("pointerdown", away); document.removeEventListener("keydown", esc); };
  }, [open]);

  const pct = Math.round((value / baseline) * 100);
  return (
    <div className={`mos-tsize ${className}`} ref={wrap}>
      <button type="button" className="mos-tsize-btn" aria-label={label} aria-expanded={open} title={label} onClick={() => {
        const r = wrap.current?.getBoundingClientRect();
        if (r) setSide(r.left + r.width / 2 < window.innerWidth / 2 ? "left" : "right");
        setOpen((o) => !o);
      }}>
        <ALargeSmall />
      </button>
      {open && (
        <div className="mos-tsize-pop" data-side={side} role="group" aria-label={label}>
          <button type="button" onClick={() => onChange(steps[Math.max(0, i - 1)])} disabled={i <= 0} aria-label="Smaller text"><Minus /><span className="mos-tsize-a sm">A</span></button>
          <output aria-live="polite">{pct}%</output>
          <button type="button" onClick={() => onChange(steps[Math.min(steps.length - 1, i + 1)])} disabled={i >= steps.length - 1} aria-label="Bigger text"><span className="mos-tsize-a lg">A</span><Plus /></button>
          {value !== baseline && <button type="button" className="mos-tsize-reset" onClick={() => onChange(baseline)}>Reset</button>}
        </div>
      )}
    </div>
  );
}

export function nearestIndex(steps: number[], v: number) {
  let best = 0;
  steps.forEach((s, k) => { if (Math.abs(s - v) < Math.abs(steps[best] - v)) best = k; });
  return best;
}

/** A number kept in this browser under `key`, for a size choice that should outlast the visit. */
export function useStoredScale(key: string, fallback: number, min: number, max: number) {
  const [v, setV] = useState<number>(() => {
    try {
      const n = Number(localStorage.getItem(key));
      return Number.isFinite(n) && n >= min && n <= max && n !== 0 ? n : fallback;
    } catch { return fallback; }
  });
  // Two controls on one key (the study page and its results) stay in step.
  useEffect(() => {
    const on = (e: Event) => setV((e as CustomEvent<number>).detail);
    window.addEventListener(`mos-scale:${key}`, on);
    return () => window.removeEventListener(`mos-scale:${key}`, on);
  }, [key]);
  const set = useCallback((n: number) => {
    setV(n);
    try { localStorage.setItem(key, String(n)); } catch { /* this visit only */ }
    window.dispatchEvent(new CustomEvent(`mos-scale:${key}`, { detail: n }));
  }, [key]);
  return [v, set] as const;
}

/** The Study Engine's text sizes, as a share of the ordinary size; remembered in this browser. */
export const STUDY_SCALES = [0.9, 1, 1.15, 1.3, 1.5, 1.75];
export const useStudyTextScale = () => useStoredScale("mos-study-text-scale", 1, 0.8, 2);
/** Zoom for a block of study text: it scales every size inside and reflows to the width. */
export const zoomOf = (scale: number) => (scale !== 1 ? ({ zoom: scale } as CSSProperties) : undefined);
