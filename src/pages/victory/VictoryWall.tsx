import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import LoadFailed from "@/components/LoadFailed";
import { OF, gateBy, weakestGate, type GateKey } from "@/lib/victoryWall";
import { WallPicture, WallStack } from "@/components/victory/wall/WallArt";
import { useWall } from "@/components/victory/wall/useWall";

/** The Wall — Nehemiah 4:6. The picture on desktop, a stack of gates on the phone, and one gate read in detail. */
export default function VictoryWall() {
  const { wall, today, isLoading, error, refetch } = useWall();
  const [focus, setFocus] = useState<GateKey | null>(null);

  if (error) return <section className="vic-view"><LoadFailed what="your wall" error={error} onRetry={() => void refetch()} /></section>;
  if (isLoading) return <section className="vic-view"><div className="mos-wall-wait"><i /><i /></div></section>;

  const key = focus ?? weakestGate(wall, today).key;
  const g = wall.gates.find((x) => x.key === key)!;
  const held = (g.last14.match(/h/g) || []).length, through = (g.last14.match(/t/g) || []).length;
  const line = !wall.nights ? "No stones here yet."
    : g.state === "breached" ? `Something has come through here ${through} ${through === 1 ? "time" : "times"} in fourteen nights.`
    : g.state === "cracked" ? `Holding, but cracked — ${through} through in fourteen nights.`
    : `Standing. ${through ? `${through} through` : "Nothing through"} in fourteen nights.`;

  return (
    <section className="vic-view vic-enter">
      <p className="vic-eyebrow">The wall · Nehemiah 4:6</p>
      <h1 className="vic-v">So built we the wall; for the people had a mind to work.</h1>
      <p className="vic-sub">Each watch you keep lays a stone in the tower. Each time you hold at a gate lays a stone in that gate’s wall. When something gets through, the gate cracks — three held nights repair it. Stones are never taken away.</p>

      {!wall.nights && (
        <div className="vic-early" style={{ marginTop: 22 }}>
          <span><b>Your wall is empty — and that is where every wall starts.</b> Keep the watch tonight and the first stone goes into the tower. <Link className="mos-wall-inline" to="/victory">Today</Link></span>
        </div>
      )}

      <div className="vic-wall-svg vic-panel" style={{ marginTop: 26, padding: "22px 22px 14px" }}>
        <WallPicture wall={wall} focus={key} onGate={setFocus} />
      </div>
      <div className="vic-wall-stack" style={{ marginTop: 20 }}>
        <WallStack wall={wall} focus={key} onGate={setFocus} />
      </div>

      <div className="vic-gate-detail">
        <div className="vic-panel">
          <p className="vic-label">{g.name} gate</p>
          <h3>{line}</h3>
          <div className="vic-strip" aria-label="Last fourteen nights at this gate">{[...g.last14].map((c, i) => <i key={i} className={c === "h" ? "vic-h" : c === "t" ? "vic-t" : undefined} />)}</div>
          <div className="vic-legend"><span><i className="vic-h" />Held here</span><span><i className="vic-t" />Got through</span><span><i />Nothing came</span></div>
          <div className="vic-facts">
            <div className="vic-fact"><b>{g.laid}</b><span>Stones</span></div>
            <div className="vic-fact"><b>{held}</b><span>Held · 14 n</span></div>
            <div className="vic-fact"><b>{through}</b><span>Through</span></div>
          </div>
          {g.state !== "standing" && (
            <div className="vic-repair">
              <strong>{g.state === "breached" ? "Repairing the breach" : "Mending the crack"} — {g.repair} of 3</strong>
              <p>Three held nights at the {g.name} and the {g.state === "breached" ? "door goes back on its hinges" : "crack is closed"}.</p>
              <div className="vic-pips">{[0, 1, 2].map((k) => <i key={k} className={k < g.repair ? "vic-on" : undefined} />)}</div>
            </div>
          )}
        </div>
        <div className="vic-panel">
          <p className="vic-label">The gate’s charge</p>
          <p className="vic-scripture" style={{ marginTop: 10 }}>“{gateBy(g.key).text}”<cite>{g.ref}</cite></p>
          <p className="vic-label" style={{ marginTop: 22 }}>What comes through here</p>
          <div style={{ marginTop: 4 }}>
            {g.enemies.length ? g.enemies.map(([n, c]) => (
              <div className="vic-enemy-line" key={n}><strong>{n}</strong><small>{c} in 8 weeks</small>
                <Link className="vic-link mos-wall-link" to={`/victory/armory?foe=${encodeURIComponent(n)}`}>Manual <ArrowRight /></Link></div>
            )) : <p className="vic-hint">Nothing has come at you through this gate in eight weeks. What can: {gateBy(g.key).enemies.join(", ").toLowerCase()}.</p>}
          </div>
        </div>
      </div>

      <div className="vic-phases">
        <div className="vic-phase" {...(wall.phase === 1 ? { "data-now": "" } : {})}><span className="vic-n">I</span><strong>The wall</strong>
          <p>Fifty-two nights of keeping the watch. Not in a row — a missed night lays nothing and takes nothing.</p>
          <div className="vic-bar"><i style={{ width: `${Math.min(100, (wall.nights / OF) * 100)}%` }} /></div>
          <small>{Math.min(wall.nights, OF)} of {OF} · “in fifty and two days” — Nehemiah 6:15</small></div>
        <div className="vic-phase" {...(wall.phase === 2 ? { "data-now": "" } : {})}><span className="vic-n">II</span><strong>The doors set up</strong>
          <p>Still at night: you close each watch by naming what you’ll keep out tomorrow, and the next night’s watch asks whether that door held.</p>
          <small>Nehemiah 7:1 · opens at night 52</small></div>
        <div className="vic-phase"><span className="vic-n">III</span><strong>Watches appointed</strong>
          <p>You stand watch for someone else — one brother, his weakest gate, your prayer over it each week.</p>
          <small>Nehemiah 7:3 · “every one in his watch”</small></div>
      </div>
    </section>
  );
}
