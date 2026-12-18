import { useMemo } from "react";
import { Link } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import LoadFailed from "@/components/LoadFailed";
import { buildWalk, focusGate } from "@/lib/victoryWalk";
import { dayName } from "@/lib/victoryWall";
import { useWall } from "@/components/victory/wall/useWall";
import { Column, Wait, longDate } from "@/components/victory/daily/common";

const FOUND = ["#222a35", "#5b4f3b", "#8c7650", "#d5bb89"];

/** My Wall: five columns, one for each gate, a brick for every day it held. */
export default function VictoryWall() {
  const W = useWall();
  const walk = useMemo(() => buildWalk(W.watches, W.today), [W.watches, W.today]);
  if (W.error) return <div className="wv wv-page"><LoadFailed what="your wall" error={W.error} onRetry={() => void W.refetch()} /></div>;
  if (W.isLoading) return <div className="wv wv-page"><Wait /></div>;
  const focus = focusGate(walk, W.today);
  const max = Math.max(1, ...walk.gates.map((g) => g.bricks));

  return (
    <div className="wv wv-page">
      <div>
        <p className="wv-date">{walk.firstDay ? `Building since ${longDate(walk.firstDay).split(", ").slice(1).join(", ")}` : "Your first brick is one check-in away"}</p>
        <h1 className="wv-h1">My Wall</h1>
      </div>
      <div className="wv-stats">
        <div className="wv-stat"><b>{walk.bricks}</b><small>{walk.bricks === 1 ? "brick laid" : "bricks laid"}</small></div>
        <div className="wv-stat"><b>{walk.standing} of 5</b><small>gates standing</small></div>
        <div className="wv-stat"><b>{walk.daysKept}</b><small>{walk.daysKept === 1 ? "day kept" : "days kept"}</small></div>
      </div>

      <div className="wv-card deep" style={{ padding: "18px 12px 14px", gap: 0 }}>
        <div className="wv-bigwall">
          {walk.gates.map((g) => (
            <Link key={g.key} to={`/victory/wall/${g.key}`} aria-label={`${g.name}: ${g.bricks} bricks, ${g.state === "cracked" ? "cracked" : "standing"}`}
              className={`wv-bigcol${g.state === "cracked" ? " cracked" : ""}${g.key === focus.key && g.state === "cracked" ? " focus" : ""}`}>
              <span className="wv-merlons"><i /><i /><i /><i /><i /></span>
              <span className="wv-bricks"><Column g={g} max={max} /></span>
            </Link>
          ))}
        </div>
        <div className="wv-found" aria-label="Your foundation this week">
          {walk.week.map((d) => <span key={d.date} title={`${dayName(d.date)}: ${["nothing", "one of prayer, the Word or fasting", "two of three", "prayer, the Word and fasting"][d.strength]}`} style={{ background: FOUND[d.strength] }} />)}
        </div>
        <div className="wv-collabels" style={{ gap: 6, marginTop: 10 }}>
          {walk.gates.map((g) => <span key={g.key} className={g.state === "cracked" ? "slip" : ""}>{g.short}</span>)}
        </div>
        <p className="wv-small" style={{ margin: "12px 4px 0" }}>The strip underneath is your foundation: each day this week you prayed, read or fasted makes it brighter.</p>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {walk.gates.map((g) => (
          <Link key={g.key} to={`/victory/wall/${g.key}`} className="wv-nav-row">
            <span className="wv-grow"><b>{g.name}</b>
              <small>{g.state === "cracked" ? `Mending · ${g.mend} of 3` : g.held14 ? `Held ${g.held14} of the last 14 days` : "Not tested lately"}{g.foes[0] ? ` · ${g.foes[0][0]} most` : ""}</small></span>
            <span className={`wv-chip-state${g.state === "cracked" ? " cracked" : ""}`}>{g.state === "cracked" ? "Cracked" : "Standing"}</span>
            <ChevronRight />
          </Link>
        ))}
      </div>
      <p className="wv-small" style={{ margin: 0 }}>A held gate lays a brick. A slip cracks that gate, and three days holding it mend the crack. A missed day takes nothing away. Bricks are never removed.</p>
    </div>
  );
}
