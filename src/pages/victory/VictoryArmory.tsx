import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import LoadFailed from "@/components/LoadFailed";
import { useFieldManuals, useSwordDrill } from "@/hooks/useVictoryWatch";
import { ENEMIES, GATE_OF, foeStats, gateBy } from "@/lib/victoryWall";
import { useWall } from "@/components/victory/wall/useWall";

/**
 * The Armory — Ephesians 6:17. A field manual per enemy (written and approved,
 * never generated: victory_field_manuals), its verses, and the sword drill.
 * What it says about *you* — how it comes in, which way it is moving — is read
 * from your own watches.
 */
export default function VictoryArmory() {
  const { watches, today, isLoading, error, refetch } = useWall();
  const M = useFieldManuals();
  const { drills, said } = useSwordDrill();
  const [params, setParams] = useSearchParams();
  const foes = useMemo(() => foeStats(watches, today), [watches, today]);
  const faced = new Set(foes.map((f) => f.enemy));
  const unfaced = M.manuals.filter((m) => m.is_written && !faced.has(m.enemy));
  const asked = params.get("foe");
  const current = asked && ENEMIES.includes(asked) ? asked : foes[0]?.enemy ?? unfaced[0]?.enemy ?? ENEMIES[0];
  const pick = (enemy: string) => setParams((p) => { p.set("foe", enemy); return p; }, { replace: true });

  if (error || M.error) return <section className="vic-view"><LoadFailed what="the armory" error={error ?? M.error} onRetry={() => { void refetch(); void M.refetch(); }} /></section>;

  return (
    <section className="vic-view vic-enter">
      <p className="vic-eyebrow">The armory · Ephesians 6:17</p>
      <h1 className="vic-v">It is written.</h1>
      <p className="vic-sub">When Jesus was tempted, He answered with the Word. Every enemy that comes at you has a field manual here, and the verses to stand on — drill them until they are yours.</p>
      {isLoading || M.isLoading ? <div className="mos-wall-wait" style={{ marginTop: 28 }}><i /></div> : (
        <div className="vic-armory">
          <div className="vic-foes" role="group" aria-label="What you’ve faced">
            {foes.map((f) => (
              <button key={f.enemy} type="button" className="vic-foe" aria-pressed={f.enemy === current} onClick={() => pick(f.enemy)}>
                <strong>{f.enemy}</strong><small>{f.total}</small>
                {f.trend === "up" ? <span className="vic-trend vic-up">↑</span> : f.trend === "down" ? <span className="vic-trend vic-down">↓</span> : null}
              </button>
            ))}
            {unfaced.length > 0 && <p className="vic-label mos-wall-foes-label">{foes.length ? "Written, not yet faced" : "The manuals that are written"}</p>}
            {unfaced.map((m) => (
              <button key={m.enemy} type="button" className="vic-foe" aria-pressed={m.enemy === current} onClick={() => pick(m.enemy)}>
                <strong>{m.enemy}</strong><small>—</small>
              </button>
            ))}
          </div>
          <Manual key={current} enemy={current} manual={M.byEnemy.get(current)} stat={foes.find((f) => f.enemy === current)}
            drills={drills} saying={said.isPending} onSaid={(ref) => said.mutate({ enemy: current, verse_ref: ref })} />
        </div>
      )}
    </section>
  );
}

function Manual({ enemy, manual, stat, drills, saying, onSaid }: {
  enemy: string; manual: ReturnType<typeof useFieldManuals>["manuals"][number] | undefined; stat: ReturnType<typeof foeStats>[number] | undefined;
  drills: ReturnType<typeof useSwordDrill>["drills"]; saying: boolean; onSaid: (ref: string) => void;
}) {
  const g = gateBy(manual?.gate ?? GATE_OF[enemy]);
  const [ref, setRef] = useState<string | null>(null);
  const [hidden, setHidden] = useState(0);
  if (!manual || !manual.is_written) {
    return (
      <div className="vic-panel">
        <div className="vic-manual-head"><div><p className="vic-label">Field manual</p><h2>{enemy}</h2></div><span className="vic-state">Not written yet</span></div>
        <div className="vic-unwritten">
          <strong>This one hasn’t been written yet.</strong>
          <p>Field manuals are written and approved before anyone sees them — never made up on the spot. Until this one is, Michael answers {enemy.toLowerCase()} from scripture alone.</p>
          {stat && <p>{stat.intel}</p>}
        </div>
      </div>
    );
  }
  const v = manual.verses.find((x) => x.ref === ref) ?? manual.verses[0];
  const words = v ? v.text.split(" ") : [];
  const order = words.map((_, i) => i).sort((a, b) => ((a * 7919) % 97) - ((b * 7919) % 97));
  const hide = new Set(order.slice(0, Math.min(hidden, words.length)));
  const pct = words.length ? Math.round((Math.min(hidden, words.length) / words.length) * 100) : 0;
  const times = (r: string) => drills.find((d) => d.enemy === enemy && d.verse_ref === r)?.times_said ?? 0;
  return (
    <div className="vic-panel">
      <div className="vic-manual-head">
        <div><p className="vic-label">Field manual · approved</p><h2>{enemy}</h2></div>
        <span className={`vic-state${stat?.trend === "down" ? " vic-on" : ""}`}>{stat ? stat.trendText : "Not faced yet"}</span>
      </div>
      <div className="vic-intel">
        <div><p className="vic-label">Comes in by</p><p><strong style={{ color: "var(--mx-ink)" }}>The {g.name.toLowerCase()} gate.</strong> {stat ? stat.intel : "Nothing marked on your watches yet."}</p></div>
        <div><p className="vic-label">What it says</p><p className="vic-lie">{manual.lie}</p></div>
        <div><p className="vic-label">The practice</p><p>{manual.practice}</p></div>
      </div>
      <p className="vic-label" style={{ marginTop: 24 }}>What you stand on</p>
      <div className="vic-written">
        {manual.verses.map((x) => (
          <div className="vic-verse-card" key={x.ref}>
            <p className="vic-scripture">“{x.text}”<cite>{x.ref}</cite></p>
            <div className="vic-uses"><b>{times(x.ref)}</b>from memory</div>
          </div>
        ))}
      </div>
      {v && (
        <div className="vic-drill">
          <p className="vic-label">Sword drill</p>
          <div className="vic-chips" style={{ marginTop: 10 }}>
            {manual.verses.map((x) => <button key={x.ref} type="button" className="vic-chip vic-sm" aria-pressed={x.ref === v.ref} onClick={() => { setRef(x.ref); setHidden(0); }}>{x.ref}</button>)}
          </div>
          <p className="vic-drill-text">{words.map((w, i) => <span key={i}><span className={`vic-w${hide.has(i) ? " vic-hide" : ""}`}>{w}</span>{i < words.length - 1 ? " " : ""}</span>)}</p>
          <div className="vic-row">
            {hidden >= words.length
              ? <button type="button" className="vic-btn vic-gold" disabled={saying} onClick={() => { onSaid(v.ref); setHidden(0); }}>I can say it</button>
              : <button type="button" className="vic-btn" onClick={() => setHidden(hidden + 3)}>Hide more words</button>}
            <button type="button" className="vic-btn vic-ghost" onClick={() => setHidden(0)}>Show it all</button>
          </div>
          <div className="vic-drill-meter"><div className="vic-bar"><i style={{ width: `${pct}%` }} /></div><span>{pct}% from memory</span></div>
        </div>
      )}
    </div>
  );
}
