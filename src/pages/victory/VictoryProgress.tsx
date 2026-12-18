import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronLeft, ChevronRight } from "lucide-react";
import LoadFailed from "@/components/LoadFailed";
import { buildWalk, pctOf, strengthWorks, weekRecap, weeklyHeld, type StrengthKind } from "@/lib/victoryWalk";
import { addDays } from "@/lib/victoryWall";
import { askMichael } from "@/components/victory/wall/VicShell";
import { useWall } from "@/components/victory/wall/useWall";
import { Wait, shortDate } from "@/components/victory/daily/common";

type Period = "week" | "month" | "all";
const PERIODS: [Period, string][] = [["week", "Week"], ["month", "Month"], ["all", "All"]];
const KINDS: [StrengthKind, string, string][] = [["prayer", "Prayer", "prayed"], ["word", "The Word", "read the Word"], ["fast", "Fasting", "fasted"]];

/** Progress: what strength does for the gates, how the weeks are going, and this week's recap. */
export default function VictoryProgress() {
  const W = useWall();
  const [period, setPeriod] = useState<Period>("month");
  const [weeksBack, setWeeksBack] = useState(0);
  const { watches, today } = W;

  const from = period === "week" ? addDays(today, -6) : period === "month" ? addDays(today, -29) : null;
  const works = useMemo(() => strengthWorks(watches, from, today), [watches, from, today]);
  const weeks = useMemo(() => weeklyHeld(watches, today, 8), [watches, today]);
  const walk = useMemo(() => buildWalk(watches, today), [watches, today]);
  const recapEnd = addDays(today, -7 * weeksBack);
  const recap = useMemo(() => weekRecap(watches, recapEnd), [watches, recapEnd]);

  if (W.error) return <div className="wv wv-page"><LoadFailed what="your progress" error={W.error} onRetry={() => void W.refetch()} /></div>;
  if (W.isLoading) return <div className="wv wv-page"><Wait /></div>;

  const pray = works.prayer;
  const enough = pray.withN > 0 && pray.withoutN > 0;
  const maxW = Math.max(1, ...weeks.map((w) => w.held));
  const tested = walk.gates.filter((g) => g.held14 + g.slip14 > 0);
  const strongest = [...tested].sort((a, b) => (a.slip14 - b.slip14) || (b.held14 - a.held14))[0];
  const care = [...walk.gates].sort((a, b) => (b.slip14 - a.slip14) || ((a.state === "cracked" ? 0 : 1) - (b.state === "cracked" ? 0 : 1)))[0];
  const month = new Date(today + "T12:00:00Z").toLocaleDateString("en-US", { month: "long", timeZone: "UTC" });

  return (
    <div className="wv wv-page wv-wide">
      <div className="wv-between" style={{ alignItems: "flex-end" }}>
        <h1 className="wv-h1">Progress</h1>
      </div>

      <div className="wv-split">
        <div>
          {/* this week's recap */}
          <section className="wv-card" aria-label="Your week">
            <div className="wv-between" style={{ alignItems: "center" }}>
              <p className="wv-label">{weeksBack === 0 ? "Your week" : weeksBack === 1 ? "Last week" : `${weeksBack} weeks ago`}</p>
              <div className="wv-row" style={{ gap: 4 }}>
                <button type="button" className="wv-round" style={{ width: 34, height: 34 }} aria-label="The week before" onClick={() => setWeeksBack((n) => Math.min(51, n + 1))}><ChevronLeft /></button>
                <button type="button" className="wv-round" style={{ width: 34, height: 34 }} aria-label="The week after" disabled={weeksBack === 0} onClick={() => setWeeksBack((n) => Math.max(0, n - 1))}><ChevronRight /></button>
              </div>
            </div>
            <p className="wv-small" style={{ margin: 0 }}>{shortDate(recap.from)} to {shortDate(recap.to)}</p>
            <div className="wv-stats">
              <div className="wv-stat" style={{ background: "var(--wv-bg)" }}><b>{recap.bricks}</b><small>{recap.bricks === 1 ? "brick laid" : "bricks laid"}</small></div>
              <div className="wv-stat" style={{ background: "var(--wv-bg)" }}><b>{recap.slips}</b><small>{recap.slips === 1 ? "slip" : "slips"}</small></div>
              <div className="wv-stat" style={{ background: "var(--wv-bg)" }}><b>{recap.daysKept} of 7</b><small>days kept</small></div>
            </div>
            <p className="wv-small" style={{ margin: 0 }}>Prayer {recap.prayerDays} of 7 days ({recap.prayerMinutes} min) · the Word {recap.wordDays} of 7 · fasting {recap.fastDays}</p>

            {recap.daysKept === 0 && recap.journal.length === 0 ? (
              <p className="wv-empty">Nothing recorded this week yet. Check in on Today and this fills in.</p>
            ) : (
              <>
                {recap.strong.length > 0 && <div><p className="wv-q" style={{ margin: "4px 0 8px" }}>Strong points</p><ul className="wv-list">{recap.strong.map((s) => <li key={s}>{s}</li>)}</ul></div>}
                {recap.weak.length > 0 && <div><p className="wv-q" style={{ margin: "4px 0 8px" }}>Weak points</p><ul className="wv-list weak">{recap.weak.map((s) => <li key={s}>{s}</li>)}</ul></div>}
                {recap.next.length > 0 && <div><p className="wv-q" style={{ margin: "4px 0 8px" }}>Going into next week</p><ul className="wv-list next">{recap.next.map((s) => <li key={s}>{s}</li>)}</ul></div>}
              </>
            )}
            <button type="button" className="wv-btn sm ghost" style={{ alignSelf: "flex-start" }}
              onClick={() => askMichael(`Go over my week with me (${shortDate(recap.from)} to ${shortDate(recap.to)}): where I was strong, where I was weak, and how to be more vigilant next week.`)}>
              Go over this week with Michael
            </button>
          </section>

          <section className="wv-card" aria-label="Your notes this week">
            <p className="wv-label">Your notes this week</p>
            {recap.journal.length === 0 ? (
              <p className="wv-empty">Notes you add to prayer, the Word, fasting and your gates gather here, day by day.</p>
            ) : recap.journal.map((d) => (
              <div key={d.date} className="wv-journal-day">
                <h4>{shortDate(d.date)}</h4>
                {d.lines.map((l, i) => (
                  <div key={i} className={`wv-note${l.label.includes("slipped") ? " slip" : l.kind === "gate" ? " held" : ""}`}>
                    <small>{l.label}</small>
                    {l.text && <p>{l.text}</p>}
                  </div>
                ))}
              </div>
            ))}
          </section>
        </div>

        <div>
          <section className="wv-card" aria-label="Strength works">
            <div className="wv-between" style={{ alignItems: "center" }}>
              <p className="wv-label">Strength works</p>
              <div className="wv-periods" role="group" aria-label="Period">
                {PERIODS.map(([k, l]) => <button key={k} type="button" aria-pressed={period === k} onClick={() => setPeriod(k)}>{l}</button>)}
              </div>
            </div>
            <p className="wv-big-line">
              {enough
                ? `On days you prayed, you held ${pctOf(pray.withHeld, pray.withN)}% of your gates. On days you didn’t, ${pctOf(pray.withoutHeld, pray.withoutN)}%.`
                : "Check in for a few days, some with prayer and some without, and this shows what prayer does for your gates."}
            </p>
            {KINDS.map(([k, name, verb]) => {
              const c = works[k];
              const w = pctOf(c.withHeld, c.withN), wo = pctOf(c.withoutHeld, c.withoutN);
              return (
                <div key={k} style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                  <b style={{ fontSize: 13 }}>{name}</b>
                  <div className="wv-cmp">
                    <span>With</span>
                    <span className="track" title={`Days you ${verb}: ${c.withHeld} of ${c.withN} tested gates held`}><span className="fill" style={{ width: `${w}%` }} /></span>
                    <b>{c.withN ? `${w}%` : "–"}</b>
                    <span>Without</span>
                    <span className="track" title={`Other days: ${c.withoutHeld} of ${c.withoutN} tested gates held`}><span className="fill without" style={{ width: `${wo}%` }} /></span>
                    <b>{c.withoutN ? `${wo}%` : "–"}</b>
                  </div>
                </div>
              );
            })}
            <p className="wv-small" style={{ margin: 0 }}>Counts every gate that was tested on a day you checked in.</p>
          </section>

          <section className="wv-card" aria-label="Gates held each week">
            <div className="wv-between">
              <b style={{ fontSize: 14 }}>Gates held each week</b>
              <span className="wv-small">{weeks[0].held === weeks[7].held ? `${weeks[7].held} this week` : `${weeks[7].held > weeks[0].held ? "up" : "down"} from ${weeks[0].held} to ${weeks[7].held}`}</span>
            </div>
            <div className="wv-bars">
              {weeks.map((w, i) => (
                <span key={w.end} className={i === 7 ? "last" : ""} style={{ height: `${Math.round((w.held / maxW) * 112)}px` }}
                  title={`Week to ${shortDate(w.end)}: ${w.held} held, ${w.slips} slipped`} />
              ))}
            </div>
            <div className="wv-barlabels">{weeks.map((w, i) => <span key={w.end}>{i === 7 ? "Now" : `−${7 - i}`}</span>)}</div>
            <p className="wv-small" style={{ margin: 0 }}>Weeks back from this one.</p>
          </section>

          {tested.length > 0 && (
            <div className="wv-grid2">
              {strongest && (
                <Link to={`/victory/wall/${strongest.key}`} className="wv-card" style={{ textDecoration: "none", color: "var(--wv-ink)", gap: 4, padding: 14 }}>
                  <span className="wv-small">Strongest gate</span>
                  <span style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 24, fontWeight: 600 }}>{strongest.short}</span>
                  <span className="wv-small">{strongest.slip14 ? `${strongest.held14} held, ${strongest.slip14} slipped in 14 days` : "Nothing through in 14 days"}</span>
                </Link>
              )}
              {care && care.slip14 > 0 && (
                <Link to={`/victory/wall/${care.key}`} className="wv-card warn" style={{ textDecoration: "none", color: "var(--wv-ink)", gap: 4, padding: 14 }}>
                  <span className="wv-small">Needs care</span>
                  <span style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 24, fontWeight: 600 }}>{care.short}</span>
                  <span className="wv-small">{care.slip14} {care.slip14 === 1 ? "slip" : "slips"} in 14 days{care.foes[0] ? ` · ${care.foes[0][0]}` : ""}</span>
                </Link>
              )}
            </div>
          )}

          <button type="button" className="wv-nav-row" onClick={() => askMichael(`Let’s look back over ${month} together: my prayer, the Word, fasting, my gates, and where I serve.`)}>
            <span className="wv-grow"><b>{month} look-back with Michael</b><small>Once a month · five minutes · your walk, your church, your service</small></span><ChevronRight />
          </button>
        </div>
      </div>
    </div>
  );
}
