import { useMemo, useState } from "react";
import { Link, Navigate, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, ChevronRight } from "lucide-react";
import LoadFailed from "@/components/LoadFailed";
import { useFieldManuals, useSwordDrill, useVictoryFast } from "@/hooks/useVictoryWatch";
import { HARDNESS, buildWalk, isGateKey } from "@/lib/victoryWalk";
import { gateBy, standVerse, type GateKey } from "@/lib/victoryWall";
import { askMichael } from "@/components/victory/wall/VicShell";
import { useWall } from "@/components/victory/wall/useWall";
import { FastSheet } from "@/components/victory/daily/StrengthSheets";
import { VictoryReader } from "@/components/victory/VictoryReader";
import { Wait, savedToast, shortDate } from "@/components/victory/daily/common";

/** One gate: how it has held, what comes at it, the person's own notes, and the strength for it. */
export default function VictoryGatePage() {
  const { gate } = useParams();
  const navigate = useNavigate();
  const W = useWall();
  const M = useFieldManuals();
  const { drills, said } = useSwordDrill();
  const { fast, setFast, endFast } = useVictoryFast();
  const [fastOpen, setFastOpen] = useState(false);
  const [saidNow, setSaidNow] = useState(false);
  const [reading, setReading] = useState(false);
  const walk = useMemo(() => buildWalk(W.watches, W.today), [W.watches, W.today]);

  if (!isGateKey(gate)) return <Navigate to="/victory/wall" replace />;
  if (W.error) return <div className="wv wv-page"><LoadFailed what="this gate" error={W.error} onRetry={() => void W.refetch()} /></div>;
  if (W.isLoading) return <div className="wv wv-page"><Wait /></div>;

  const g = walk.gates.find((x) => x.key === gate)!;
  const def = gateBy(gate as GateKey);
  const enemy = g.foes.map(([f]) => f).find((f) => M.byEnemy.get(f)?.is_written)
    ?? def.enemies.find((f) => M.byEnemy.get(f)?.is_written);
  const manual = enemy ? M.byEnemy.get(enemy) : undefined;
  const verse = standVerse(manual, drills, def);
  const times = manual ? drills.find((d) => d.enemy === manual.enemy && d.verse_ref === verse.ref)?.times_said ?? 0 : 0;
  const crackedToday = g.state === "cracked" && g.lastSlip === W.today;

  return (
    <div className="wv wv-page">
      <Link to="/victory/wall" className="wv-link" style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 14, minHeight: 40 }}><ArrowLeft size={18} /> My Wall</Link>
      <div>
        <p className={`wv-label${g.state === "cracked" ? " slip" : ""}`}>
          {g.state === "cracked" ? `${crackedToday ? "Cracked today" : "Cracked"} · mending ${g.mend} of 3` : `Standing · ${g.bricks} ${g.bricks === 1 ? "brick" : "bricks"}`}
        </p>
        <h1 className="wv-h1" style={{ fontSize: 40, marginTop: 6 }}>{g.name}</h1>
        <p className="wv-scripture" style={{ marginTop: 10, fontSize: 18 }}>“{def.text}” <span className="wv-ref">{def.ref.toUpperCase()}</span></p>
      </div>

      <section className="wv-card" aria-label="Last 14 days">
        <div className="wv-between"><b style={{ fontSize: 14 }}>Last 14 days</b><span className="wv-small">{g.bricks} {g.bricks === 1 ? "brick" : "bricks"} here</span></div>
        <div className="wv-days">{g.last14.split("").map((c, i) => <span key={i} className={c === "h" ? "h" : c === "t" ? "t" : "n"} />)}</div>
        <div className="wv-key">
          <span><i style={{ background: "#c9ab70" }} />Held</span>
          <span><i style={{ border: "1px dashed #e0915a" }} />Slipped</span>
          <span><i style={{ background: "#222a35" }} />Not tested</span>
        </div>
        {g.state === "cracked" && (
          <div className="wv-mend">
            <span className="wv-pips">{[0, 1, 2].map((i) => <i key={i} className={i < g.mend ? "on" : ""} />)}</span>
            <span>Hold it three days and the crack is mended. Nothing is taken off the wall.</span>
          </div>
        )}
      </section>

      {g.foes.length > 0 && (
        <section style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <h2 className="wv-label">What comes through here</h2>
          <div className="wv-chips">{g.foes.slice(0, 6).map(([f, n]) => <span key={f} className="wv-chip">{f} · {n}</span>)}</div>
          <p className="wv-small" style={{ margin: 0 }}>The last eight weeks.</p>
        </section>
      )}

      <section className="wv-card soft" aria-label="When it comes, say this">
        <h2 className="wv-label">When it comes, say this</h2>
        <p className="wv-scripture" style={{ fontSize: 18 }}>“{verse.text}”</p>
        <div className="wv-between" style={{ alignItems: "center" }}>
          <span className="wv-small">{verse.ref}{manual ? ` · said ${times + (saidNow ? 1 : 0)} ${times + (saidNow ? 1 : 0) === 1 ? "time" : "times"}` : ""}</span>
          {manual && (
            <button type="button" className="wv-btn sm ghost" disabled={saidNow || said.isPending}
              onClick={() => said.mutate({ enemy: manual.enemy, verse_ref: verse.ref }, { onSuccess: () => setSaidNow(true) })}>
              {saidNow ? "Said it" : "I said it from memory"}
            </button>
          )}
        </div>
      </section>

      <section style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        <h2 className="wv-label">Your notes on this gate</h2>
        {g.notes.length === 0 ? (
          <p className="wv-empty">Nothing written yet. When you check in, tap “Add notes” under this gate: what came at it, how hard it was, how you held or what failed, and how to be stronger next time.</p>
        ) : (
          <div className="wv-card" style={{ gap: 14 }}>
            {g.notes.slice(0, 12).map((n, i) => (
              <div key={n.date + i} className={`wv-note ${n.v === "slip" ? "slip" : "held"}`}>
                <small>{shortDate(n.date)} · {n.v === "slip" ? "slipped" : "held"}{n.hard ? ` · ${HARDNESS.find(([h]) => h === n.hard)![1].toLowerCase()}` : ""}{n.foes.length ? ` · ${n.foes.join(", ")}` : ""}</small>
                {n.came && <p><b>What came:</b> {n.came}</p>}
                {n.how && <p><b>{n.v === "slip" ? "What failed:" : "How I held:"}</b> {n.how}</p>}
                {n.improve && <p><b>Next time:</b> {n.improve}</p>}
              </div>
            ))}
          </div>
        )}
      </section>

      <section style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        <h2 className="wv-label">Strength for this gate</h2>
        <button type="button" className="wv-nav-row" onClick={() => setReading(true)}>
          <span className="wv-grow"><b>Read {def.chapter}</b><small>{def.chapterNote.charAt(0).toUpperCase() + def.chapterNote.slice(1)}</small></span><ChevronRight />
        </button>
        <button type="button" className="wv-nav-row" onClick={() => setFastOpen(true)}>
          <span className="wv-grow"><b>{fast ? `Your fast: ${fast.kind}, ${fast.days.join(", ")}` : "Plan a fast for this gate"}</b><small>“This kind goeth not out but by prayer and fasting.”</small></span><ChevronRight />
        </button>
        {enemy && (
          <Link to={`/victory/armory?foe=${encodeURIComponent(enemy)}`} className="wv-nav-row">
            <span className="wv-grow"><b>Field manual: {enemy}</b><small>The lie it tells, the practice, and the verses to stand on</small></span><ChevronRight />
          </Link>
        )}
      </section>

      <button type="button" className="wv-btn" onClick={() => askMichael(`Can we talk about my ${g.name.toLowerCase()}? `)}>Talk with Michael about this gate</button>

      {fastOpen && (
        <FastSheet row={W.todayRow} gate={g.key} plan={fast} busy={W.saveDay.isPending || setFast.isPending}
          onClose={() => setFastOpen(false)}
          onSave={(x) => W.saveDay.mutate({ watch_date: W.today, ...x }, { onSuccess: () => { setFastOpen(false); savedToast(navigate, x.fasted ? "Fast saved" : "Fast cleared", "In today’s record, and in this week’s recap on Progress.", "/victory/progress"); } })}
          onPlan={(kind, days) => setFast.mutate({ kind, days, gate: g.key }, { onSuccess: () => { setFastOpen(false); savedToast(navigate, "Fast planned", "Today shows it on the days you chose.", "/victory"); } })}
          onEndPlan={() => endFast.mutate(W.today, { onSuccess: () => setFastOpen(false) })} />
      )}
      {reading && <VictoryReader label={def.chapter} onClose={() => setReading(false)} />}
    </div>
  );
}
