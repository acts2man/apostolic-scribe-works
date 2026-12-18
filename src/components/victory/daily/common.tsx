import { useState } from "react";
import { toast } from "sonner";
import { ChevronDown, ChevronUp } from "lucide-react";
import { GOAL, type Walk, type WalkGate } from "@/lib/victoryWalk";
import type { GateKey } from "@/lib/victoryWall";

/** Tells the member where it was saved, with a button that goes there (Troy's rule, 2026-12-17). */
export function savedToast(navigate: (to: string) => void, headline: string, where: string, to: string, label = "View") {
  toast.success(headline, { description: where, duration: 6000, action: { label, onClick: () => navigate(to) } });
}

/** The goal, in one line, at the top of every page of the section; opens to the why. */
export function GoalBar() {
  const [open, setOpen] = useState(false);
  return (
    <div className="wv wv-goalbar">
      <div className="wv-goalbar-in" style={{ flexDirection: "column", alignItems: "stretch" }}>
        <div className="wv-row" style={{ gap: 10 }}>
          <p><b>The goal</b>{GOAL.short} <em>{GOAL.shortRef}</em></p>
          <button type="button" className="wv-link" onClick={() => setOpen((v) => !v)} aria-expanded={open}>
            {open ? <>Close <ChevronUp size={14} style={{ verticalAlign: -2 }} /></> : <>Why we do this <ChevronDown size={14} style={{ verticalAlign: -2 }} /></>}
          </button>
        </div>
        {open && <div style={{ padding: "12px 0 6px" }}><GoalPoints /></div>}
      </div>
    </div>
  );
}

function GoalPoints() {
  return (
    <ul className="wv-goal-list" style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: 10 }}>
      {GOAL.points.map((p) => (
        <li key={p.head} style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr)", gap: 2, fontSize: 14, lineHeight: 1.5, color: "var(--wv-ink-2)" }}>
          <b style={{ color: "var(--wv-ink)", fontSize: 13 }}>{p.head}</b><span>{p.text}</span>
        </li>
      ))}
    </ul>
  );
}

/** The goal in full: on Today, every time they open it. */
export function GoalCard() {
  return (
    <section className="wv-goal" aria-label="The goal">
      <p className="wv-label">Why we are here</p>
      <h2>{GOAL.title}</h2>
      <p className="wv-scripture" style={{ fontSize: 17 }}>“{GOAL.verse.text}” <span className="wv-ref">{GOAL.verse.ref.toUpperCase()}</span></p>
      <ul>
        {GOAL.points.map((p) => <li key={p.head}><b>{p.head}</b><span>{p.text}</span></li>)}
      </ul>
    </section>
  );
}

export function Wait() {
  return <div className="wv-wait" role="status" aria-label="Loading"><i /><i /><i /></div>;
}

const ROWS = 10;
/** How many of a column's brick slots (two a row) to fill: true counts up to 20, then relative to the tallest. */
export function fillOf(g: WalkGate, max: number, slots = ROWS * 2): number {
  if (g.bricks <= 0) return 0;
  if (max <= slots) return g.bricks;
  return Math.max(1, Math.round((g.bricks / max) * slots));
}

/** One gate's column of bricks; the top brick shows the crack while it is cracked. */
export function Column({ g, max, rows = ROWS, newKeys }: { g: WalkGate; max: number; rows?: number; newKeys?: Set<GateKey> }) {
  const fill = fillOf(g, max, rows * 2);
  const used = Math.max(1, Math.ceil(fill / 2));
  return (
    <>
      {Array.from({ length: Math.min(rows, Math.max(used, 1)) }, (_, r) => (
        <span key={r}>
          {[0, 1].map((c) => {
            const i = r * 2 + c;
            const isTop = i === fill - 1;
            const cls = i >= fill ? "wv-brick empty"
              : isTop && g.state === "cracked" ? "wv-brick crack"
              : isTop && newKeys?.has(g.key) ? "wv-brick new"
              : "wv-brick";
            return <i key={c} className={cls} />;
          })}
        </span>
      ))}
    </>
  );
}

/** The four-row wall on Today's card: one column per gate, height by bricks laid. */
export function MiniWall({ walk }: { walk: Walk }) {
  const max = Math.max(1, ...walk.gates.map((g) => g.bricks));
  const levels = walk.gates.map((g) => (g.bricks ? Math.max(1, Math.round((g.bricks / max) * 4)) : 0));
  return (
    <div className="wv-mini" aria-hidden="true">
      {[3, 2, 1, 0].map((lvl) => (
        <span key={lvl}>
          {walk.gates.map((g, i) => {
            const on = levels[i] > lvl, top = levels[i] - 1 === lvl;
            return <i key={g.key} className={!on ? "wv-brick empty" : top && g.state === "cracked" ? "wv-brick crack" : "wv-brick"} />;
          })}
        </span>
      ))}
    </div>
  );
}

/** "Thursday, December 18" for a YYYY-MM-DD day. */
export function longDate(day: string): string {
  return new Date(day + "T12:00:00Z").toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", timeZone: "UTC" });
}
export function shortDate(day: string): string {
  return new Date(day + "T12:00:00Z").toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" });
}
