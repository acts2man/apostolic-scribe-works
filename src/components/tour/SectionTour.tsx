import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useLocation } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useTours } from "@/hooks/useTours";
import { useAccess } from "@/hooks/useAccess";
import { stepsForPlan, tourFor, type PlannedStep, type TourDef } from "./tours";
import "@/styles/app/tour.css";

interface Box { left: number; top: number; width: number; height: number }
const PAD = 8;

/**
 * The first-visit tour of a section: dims the page, lights up one part of it at a time and says what it
 * is for. The page stays usable underneath, so "click here" can really be clicked. Next, Back and Skip are
 * always on the card, and Escape skips. A tour is marked as seen the moment it starts, so it never nags:
 * Settings → "Show the guided tours again" brings them back.
 */
export default function SectionTour() {
  const { pathname } = useLocation();
  const { user } = useAuth();
  const { seen, ready, markSeen } = useTours();
  // The tour speaks only of what this member's plan opens, so it waits until the plan is known.
  const access = useAccess();
  const plan = access.loading ? null : { study: access.study, preach: access.preach, victory: access.victory };
  const planKey = plan ? `${+plan.study}${+plan.preach}${+plan.victory}` : "";
  const [tour, setTour] = useState<{ def: TourDef; steps: PlannedStep[] } | null>(null);
  const [i, setI] = useState(0);
  const [box, setBox] = useState<Box | null>(null);
  const [cardH, setCardH] = useState(180);
  const cardRef = useRef<HTMLDivElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  const def = useMemo(() => tourFor(pathname), [pathname]);
  const startedFor = useRef<string | null>(null);

  // Leaving the page ends its tour.
  useEffect(() => { setTour(null); setI(0); setBox(null); startedFor.current = null; }, [pathname]);

  // Start once the section is really on screen, and only if this member has not seen it.
  useEffect(() => {
    if (!user || !ready || !def || !plan || seen[def.id] || startedFor.current === def.id) return;
    // A section the plan does not open shows no tour (and is not marked seen, so it waits for an upgrade).
    if (def.when && !def.when(plan)) return;
    const steps = stepsForPlan(def, plan);
    if (!steps.length) return;
    let tries = 0;
    const timer = window.setInterval(() => {
      tries += 1;
      const busy = Array.from(document.querySelectorAll<HTMLElement>('[role="dialog"], [role="alertdialog"]')).some((el) => {
        if (el.classList.contains("mos-tour-card")) return false;
        if (el.getAttribute("data-state") === "closed" || el.closest("[aria-hidden='true']")) return false;
        const r = el.getBoundingClientRect();
        const cs = getComputedStyle(el);
        return r.width > 0 && r.height > 0 && cs.visibility !== "hidden" && cs.display !== "none";
      });
      if (def.anchor() && !busy) {
        window.clearInterval(timer);
        window.setTimeout(() => {
          if (startedFor.current === def.id || !def.anchor()) return;
          startedFor.current = def.id;
          void markSeen(def.id);
          setI(0);
          setTour({ def, steps });
        }, 900);
      } else if (tries > 20) window.clearInterval(timer);
    }, 300);
    return () => window.clearInterval(timer);
  }, [user, ready, def, seen, markSeen, planKey]); // eslint-disable-line react-hooks/exhaustive-deps

  const steps = tour?.steps ?? [];
  const step = steps[i];
  const end = useCallback(() => { setTour(null); setBox(null); }, []);

  const find = useCallback((): HTMLElement | null => {
    const el = step?.target?.() ?? null;
    return el && el.getBoundingClientRect().width > 0 ? el : null;
  }, [step]);

  // A step whose part of the screen is not there (hidden on a phone, not in this plan) is passed over.
  useEffect(() => {
    if (!tour || !step) return;
    if (step.target && !step.center && !find()) {
      if (i + 1 < steps.length) setI(i + 1); else end();
    }
  }, [tour, step, i, steps.length, find, end]);

  // Bring the highlighted part into view, then follow it (it can move: scrolling, animation, resize).
  useEffect(() => {
    if (!tour || !step) return;
    const el = find();
    if (el) {
      const r = el.getBoundingClientRect();
      const phone = window.innerWidth < 640;
      const off = r.top < 70 || r.bottom > window.innerHeight - (phone ? 220 : 140);
      if (off) el.scrollIntoView({ block: phone ? "start" : "center", behavior: "smooth" });
    }
    let raf = 0;
    const loop = () => {
      const t = find();
      if (!t) setBox(null);
      else {
        const r = t.getBoundingClientRect();
        setBox((b) => (b && Math.abs(b.left - r.left) < 0.5 && Math.abs(b.top - r.top) < 0.5 && Math.abs(b.width - r.width) < 0.5 && Math.abs(b.height - r.height) < 0.5
          ? b : { left: r.left, top: r.top, width: r.width, height: r.height }));
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [tour, step, find]);

  useLayoutEffect(() => { if (cardRef.current) setCardH(cardRef.current.offsetHeight); }, [i, tour, box === null]);
  useEffect(() => { if (tour) nextRef.current?.focus({ preventScroll: true }); }, [tour, i]);
  useEffect(() => {
    if (!tour) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") end(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [tour, end]);

  if (!tour || !step) return null;

  const vw = window.innerWidth, vh = window.innerHeight;
  const phone = vw < 640;
  const cardW = Math.min(360, vw - 24);
  const hole = box && !step.center
    ? { left: Math.max(4, box.left - PAD), top: Math.max(4, box.top - PAD), width: Math.min(vw - 8, box.width + PAD * 2), height: Math.min(vh - 8, box.height + PAD * 2) }
    : null;

  let style: React.CSSProperties;
  if (!hole) style = { left: (vw - cardW) / 2, top: Math.max(16, (vh - cardH) / 2), width: cardW };
  else if (phone) style = { left: 12, bottom: 84, width: vw - 24 };
  else {
    const below = hole.top + hole.height + 14;
    const above = hole.top - cardH - 14;
    const top = below + cardH < vh - 12 ? below : above > 12 ? above : Math.max(12, vh - cardH - 16);
    style = { left: Math.min(Math.max(12, hole.left + hole.width / 2 - cardW / 2), vw - cardW - 12), top, width: cardW };
  }

  const last = i === steps.length - 1;
  return createPortal(
    <div className="mos-tour" role="presentation">
      {hole
        ? <div className="mos-tour-hole" style={{ left: hole.left, top: hole.top, width: hole.width, height: hole.height }} />
        : <div className="mos-tour-dim" />}
      <div ref={cardRef} className="mos-tour-card" style={style} role="dialog" aria-label={`${step.title}. Step ${i + 1} of ${steps.length}`} aria-live="polite">
        <p className="mos-tour-count">{i + 1} of {steps.length}</p>
        <h3>{step.title}</h3>
        <p>{step.body}</p>
        <div className="mos-tour-dots" aria-hidden="true">{steps.map((_, n) => <i key={n} data-on={n <= i} />)}</div>
        <div className="mos-tour-actions">
          <button type="button" className="mos-tour-skip" onClick={end}>Skip tour</button>
          <span />
          {i > 0 && <button type="button" className="mos-tour-back" onClick={() => setI(i - 1)}>Back</button>}
          <button ref={nextRef} type="button" className="mos-tour-next" onClick={() => (last ? end() : setI(i + 1))}>{last ? "Done" : i === 0 && step.center ? "Show me around" : "Next"}</button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
