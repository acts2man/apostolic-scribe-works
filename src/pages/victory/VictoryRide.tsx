import { useMemo } from "react";
import { Link } from "react-router-dom";
import { Flame, Info } from "lucide-react";
import LoadFailed from "@/components/LoadFailed";
import { useVictoryFast } from "@/hooks/useVictoryWatch";
import { Spell, list, nightRide, plural, spell } from "@/lib/victoryWall";
import { useWall } from "@/components/victory/wall/useWall";

const cell = ([h, t]: [number, number]): React.CSSProperties => {
  const total = h + t;
  if (!total) return { background: "var(--vic-panel-2)" };
  const r = h / total;
  return r >= 0.99 ? { background: "var(--vic-laid)", borderColor: "var(--vic-laid-edge)" }
    : r >= 0.6 ? { background: "color-mix(in srgb, var(--vic-laid) 55%, var(--vic-panel-2))", borderColor: "var(--vic-laid-edge)" }
    : { background: "var(--vic-panel-2)", borderColor: "var(--vic-scar)", borderStyle: "dashed" };
};
const ratio = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0);

/** The Night Ride — Nehemiah 2:13. The weekly survey of when, where and what you stood on: a survey, not a score. */
export default function VictoryRide() {
  const { watches, wall, today, isLoading, error, refetch } = useWall();
  const { fast } = useVictoryFast();
  const r = useMemo(() => nightRide(watches, wall, today), [watches, wall, today]);

  if (error) return <section className="vic-view"><LoadFailed what="the night ride" error={error} onRetry={() => void refetch()} /></section>;

  return (
    <section className="vic-view vic-enter">
      <p className="vic-eyebrow">The night ride · Nehemiah 2:13</p>
      <h1 className="vic-v">I went out by night, and viewed the walls.</h1>
      <p className="vic-sub">Nehemiah didn’t start by building. He rode the wall in the dark and looked honestly at where it was broken. Once a week, this is that ride — a survey, not a score.</p>
      {isLoading ? <div className="mos-wall-wait" style={{ marginTop: 22 }}><i /><i /></div> : !r.nights ? (
        <div className="vic-ride">
          <div className="vic-early"><Info /><span><b>Nothing to ride yet.</b> The ride reads what you mark on your watches — when things come, where you were, and what you were standing on. Keep the watch tonight and it starts. <Link className="mos-wall-inline" to="/victory">Today</Link></span></div>
        </div>
      ) : (
        <div className="vic-ride">
          {r.early && (
            <div className="vic-early"><Info /><span><b>Early read.</b> {r.marks ? `${Spell(r.marks)} ${plural(r.marks, "time")} something came at you` : "Nothing has come at you"}, across {spell(r.nights)} {plural(r.nights, "night")}. Patterns firm up at thirty — until then, treat these as leads, not verdicts.</span></div>
          )}
          <div className="vic-panel vic-s7">
            <p className="vic-label">Watch and pray · Matthew 26:41</p>
            <h3>{r.pray.head}</h3>
            {r.marks > 0 && (
              <div className="vic-vs">
                <div className="vic-vs-row"><strong>Prayed before it came <em>{r.pray.withHeld} of {r.pray.withN}</em></strong><div className="vic-vs-track"><i style={{ width: `${ratio(r.pray.withHeld, r.pray.withN)}%` }} /></div></div>
                <div className="vic-vs-row vic-dim"><strong>No prayer before it came <em>{r.pray.withoutHeld} of {r.pray.withoutN}</em></strong><div className="vic-vs-track"><i style={{ width: `${ratio(r.pray.withoutHeld, r.pray.withoutN)}%` }} /></div></div>
              </div>
            )}
            <p className="vic-hint" style={{ marginTop: 14 }}>Times you held. “Before it came” means you logged prayer earlier in the day than the time you marked it coming.</p>
          </div>
          <div className="vic-panel vic-s5">
            <p className="vic-label">When and where it comes</p>
            <h3>{r.where.head}</h3>
            {r.marks > 0 && (
              <div className="vic-split3">
                <div><p className="vic-label">Time</p><b>{r.where.when?.[0] ?? "—"}</b><small>{r.where.when?.[1] ?? 0} of {r.marks}</small></div>
                <div><p className="vic-label">Place</p><b>{r.where.place?.[0] ?? "—"}</b><small>{r.where.place?.[1] ?? 0} of {r.marks}</small></div>
                <div><p className="vic-label">Day</p><b>{r.where.days?.label ?? "—"}</b><small>{r.where.days?.count ?? 0} of {r.marks}</small></div>
              </div>
            )}
            <p className="vic-hint" style={{ marginTop: 14 }}>From what you marked at each watch — nothing guessed.</p>
          </div>
          <div className="vic-panel vic-s7">
            <p className="vic-label">The gates · week by week</p>
            <h3>{r.heat.head}</h3>
            <div className="vic-heat">
              <span />{r.heat.weeks.map((w) => <span key={w} className="vic-wk">{w}</span>)}
              {r.heat.rows.map((row) => [
                <span key={row.gate.key} className="vic-g">{row.gate.name}</span>,
                ...row.cells.map((c, i) => <i key={`${row.gate.key}${i}`} className="vic-c" style={cell(c)} title={`${c[0]} held, ${c[1]} through`} />),
              ])}
            </div>
            <div className="vic-legend"><span><i className="vic-h" />Held every time</span>
              <span><i style={{ background: "color-mix(in srgb, var(--vic-laid) 55%, var(--vic-panel-2))", borderColor: "var(--vic-laid-edge)" }} />Mostly</span>
              <span><i className="vic-t" style={{ borderStyle: "dashed" }} />Lost more</span></div>
          </div>
          <div className="vic-panel vic-s5">
            <p className="vic-label">What’s moving</p>
            <h3>{r.moves.head}</h3>
            <div className="vic-moves">
              {[...r.moves.up, ...r.moves.down].map((f) => (
                <div className="vic-move" key={f.enemy}><span className={`vic-trend vic-${f.trend}`}>{f.trend === "up" ? "↑" : "↓"}</span><strong>{f.enemy}</strong><small>{f.trendText}</small></div>
              ))}
              {!r.moves.up.length && !r.moves.down.length && <p className="vic-hint">An enemy is rising when it comes more these two weeks than the two before; falling when you’ve held it three times running.</p>}
            </div>
          </div>
          <div className="vic-panel vic-s5">
            <p className="vic-label">Fasting · Matthew 17:21</p>
            <h3>{r.fast.ready ? "Fast days, read against the rest." : fast ? "Your fast is set." : r.fast.fastedNights ? `${Spell(r.fast.fastedNights)} fast ${plural(r.fast.fastedNights, "day")} so far.` : "No fasts yet to read."}</h3>
            {r.fast.ready ? (
              <div className="vic-vs">
                <div className="vic-vs-row"><strong>Fasting <em>{r.fast.withHeld} of {r.fast.withN}</em></strong><div className="vic-vs-track"><i style={{ width: `${ratio(r.fast.withHeld, r.fast.withN)}%` }} /></div></div>
                <div className="vic-vs-row vic-dim"><strong>Not fasting <em>{r.fast.withoutHeld} of {r.fast.withoutN}</em></strong><div className="vic-vs-track"><i style={{ width: `${ratio(r.fast.withoutHeld, r.fast.withoutN)}%` }} /></div></div>
              </div>
            ) : (
              <p className="vic-hint">{fast ? `${fast.kind}, ${list(fast.days)}. ` : ""}Once there are four fast days with something marked on them, this shows whether fast days are the days you hold.</p>
            )}
            <div className="vic-row"><Link className="vic-btn vic-ghost mos-wall-link" to="/victory">{fast ? "Change the fast on Today" : "Set a fast on Today"}</Link></div>
          </div>
          {r.read && (
            <div className="vic-word vic-s7">
              <div className="vic-word-head"><span className="vic-mark"><Flame /></span><p className="vic-label">Michael’s read of the ride</p></div>
              {r.read.lines.map((l, i) => <p key={i}>{l}</p>)}
              <ul className="vic-orders">
                {r.read.orders.map((o) => <li key={o.label}><b>{o.label}</b>{o.strong && <strong>{o.strong}</strong>}{o.text}</li>)}
              </ul>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
