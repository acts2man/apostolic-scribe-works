import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, ChevronLeft, Loader2, Moon, X } from "lucide-react";
import {
  GATES, GATE_OF, OF, WHENS, WHERES, gateBy, sealOutcome, weekdayOf, SHORT_DAYS,
  type Mark, type SealOutcome, type Verdict, type Watch, type When, type Where,
} from "@/lib/victoryWall";
import type { useVictoryWatches } from "@/hooks/useVictoryWatch";
import { GateRow, Ring } from "./WallArt";
import { Layer } from "./Sheet";

type Seal = ReturnType<typeof useVictoryWatches>["seal"];

interface Draft {
  step: number; came: string[]; nothing: boolean;
  v: Record<string, Verdict>; when: Record<string, When>; where: Record<string, Where>; lines: Record<string, string>;
  mins: number | null; prayWhen: When | null; spirit: boolean; word: string; said: string; fasted: boolean; sealedLine: string;
}

/**
 * Tonight's watch — the design's four steps (what came, did you hold, what you
 * stood on, seal it), always drawn at night. Sealing writes one row to
 * victory_watches; the result is computed from the watches by the same rules the
 * wall uses, so what it says is exactly what the wall will show.
 */
export default function WatchOverlay({ today, watches, todayRow, fastToday, seal, onClose }: {
  today: string; watches: Watch[]; todayRow: Watch | null; fastToday: boolean; seal: Seal; onClose: () => void;
}) {
  const nights = useMemo(() => watches.filter((w) => w.sealed_at && w.watch_date !== today).length, [watches, today]);
  const lastSealed = useMemo(() => [...watches].filter((w) => w.sealed_at && w.watch_date < today).pop() ?? null, [watches, today]);
  const [w, setW] = useState<Draft>(() => ({
    step: 0, came: [], nothing: false, v: {}, when: {}, where: {}, lines: {},
    mins: todayRow?.prayer_minutes ?? null, prayWhen: todayRow?.prayer_minutes ? todayRow.prayer_when : null,
    spirit: !!todayRow?.prayed_in_spirit, word: todayRow?.word_read ?? "", said: "", fasted: fastToday, sealedLine: "",
  }));
  const [result, setResult] = useState<SealOutcome | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const set = (p: Partial<Draft>) => setW((x) => ({ ...x, ...p }));
  const top = () => box.current?.scrollTo({ top: 0 });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    box.current?.focus();
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = prev; };
  }, [onClose]);

  const toggle = (enemy: string) => set({ nothing: false, came: w.came.includes(enemy) ? w.came.filter((x) => x !== enemy) : [...w.came, enemy] });
  const pick = <K extends "v" | "when" | "where">(k: K, enemy: string, val: Draft[K][string]) => set({ [k]: { ...w[k], [enemy]: val } } as Partial<Draft>);
  const next = () => { set({ step: Math.min(3, w.step + 1) }); top(); };
  const back = () => { set({ step: Math.max(0, w.step - 1) }); top(); };

  const doSeal = async () => {
    const marks: Mark[] = w.nothing ? [] : w.came.map((c) => ({
      enemy: c, gate: GATE_OF[c], verdict: w.v[c], when: w.when[c], where: w.where[c], ...(w.lines[c]?.trim() ? { line: w.lines[c].trim() } : {}),
    }));
    const payload = {
      watch_date: today, marks, nothing_came: w.nothing, thanks: w.nothing ? (w.lines.__nothing?.trim() || null) : null,
      prayer_minutes: w.mins ?? 0, prayer_when: w.mins ? w.prayWhen : null, prayed_in_spirit: !!w.mins && w.spirit,
      word_read: w.word.trim() || null, word_said: w.said.trim() || null, fasted: w.fasted, sealed_line: w.sealedLine.trim() || null,
    };
    try {
      const sealed_at = await seal.mutateAsync(payload);
      const tonight: Watch = { ...payload, sealed_at, prayer_minutes: payload.prayer_minutes };
      setResult(sealOutcome(watches, tonight, today));
      top();
    } catch { /* the hook has already said so */ }
  };

  const stepsBar = (
    <div className="vic-watch-top">
      <p className="vic-label">Night {Math.min(nights + 1, 999)}</p>
      <div className="vic-steps">{[0, 1, 2, 3].map((i) => <i key={i} className={i <= w.step || result ? "vic-on" : undefined} />)}</div>
      <button type="button" className="vic-x" onClick={onClose} aria-label="Close the watch"><X /></button>
    </div>
  );

  let body: React.ReactNode, foot: React.ReactNode = null;
  if (result) {
    body = <Result r={result} />;
  } else if (w.step === 0) {
    body = (
      <>
        <h2>What came at you today?</h2>
        <p className="vic-whisper"><i>“Commune with your own heart upon your bed, and be still.”</i> Tap everything that came — held or not.</p>
        {lastSealed?.sealed_line && (
          <div className="vic-grace mos-wall-lastline">Last night you sealed this for today: <i>“{lastSealed.sealed_line}”</i></div>
        )}
        {GATES.map((g) => (
          <div className="vic-wgroup" key={g.key}>
            <p className="vic-label">{g.name} <em>· {g.ref}</em></p>
            <div className="vic-chips">{g.enemies.map((e) => <button key={e} type="button" className="vic-chip" aria-pressed={w.came.includes(e)} onClick={() => toggle(e)}>{e}</button>)}</div>
          </div>
        ))}
        <div className="vic-wgroup"><div className="vic-chips">
          <button type="button" className="vic-chip" aria-pressed={w.nothing} onClick={() => set({ nothing: !w.nothing, came: !w.nothing ? [] : w.came })}>Nothing came at me today</button>
        </div></div>
      </>
    );
    foot = <button type="button" className="vic-btn vic-gold" onClick={next} disabled={!w.came.length && !w.nothing}>Continue <ArrowRight /></button>;
  } else if (w.step === 1) {
    const ready = w.nothing || w.came.every((c) => w.v[c] && w.when[c] && w.where[c]);
    body = w.nothing ? (
      <>
        <h2>Nothing came.</h2>
        <p className="vic-whisper">That’s worth thanks. Say why you think it was quiet, or just give thanks. A quiet night still lays a stone in the tower.</p>
        <textarea className="vic-field" rows={4} style={{ marginTop: 22 }} placeholder="Thank You for…" aria-label="Give thanks"
          value={w.lines.__nothing ?? ""} onChange={(e) => set({ lines: { ...w.lines, __nothing: e.target.value } })} />
      </>
    ) : (
      <>
        <h2>Did you hold?</h2>
        <p className="vic-whisper">Be honest. A breach you name tonight gets repaired. One you hide stays open.</p>
        {w.came.map((c) => {
          const v = w.v[c];
          return (
            <div className="vic-vcard" key={c}>
              <header><strong>{c}</strong><small>through the {gateBy(GATE_OF[c]).name.toLowerCase()} gate</small></header>
              <div className="vic-vbtns">
                <button type="button" data-v="held" aria-pressed={v === "held"} onClick={() => pick("v", c, "held")}>I held</button>
                <button type="button" data-v="through" aria-pressed={v === "through"} onClick={() => pick("v", c, "through")}>It got through</button>
              </div>
              <span className="vic-f-label">When did it come?</span>
              <div className="vic-chips">{WHENS.map((x) => <button key={x} type="button" className="vic-chip vic-sm" aria-pressed={w.when[c] === x} onClick={() => pick("when", c, x)}>{x}</button>)}</div>
              <span className="vic-f-label">Where were you?</span>
              <div className="vic-chips">{WHERES.map((x) => <button key={x} type="button" className="vic-chip vic-sm" aria-pressed={w.where[c] === x} onClick={() => pick("where", c, x)}>{x}</button>)}</div>
              <span className="vic-f-label">One line, if you want</span>
              <input className="vic-field" placeholder={v === "through" ? "What opened the door?" : "How you held"} aria-label={`${c}: what happened`}
                value={w.lines[c] ?? ""} onChange={(e) => set({ lines: { ...w.lines, [c]: e.target.value } })} />
              {v === "through" && (
                <div className="vic-grace"><i>“If we confess our sins, he is faithful and just to forgive us our sins, and to cleanse us from all unrighteousness.”</i><br />1 John 1:9 — named is confessed. Tonight it’s covered; tomorrow you repair the gate.</div>
              )}
            </div>
          );
        })}
      </>
    );
    foot = <><button type="button" className="vic-btn vic-ghost" onClick={back} aria-label="Back"><ChevronLeft /></button><button type="button" className="vic-btn vic-gold" onClick={next} disabled={!ready}>Continue <ArrowRight /></button></>;
  } else if (w.step === 2) {
    body = (
      <>
        <h2>What were you standing on?</h2>
        <p className="vic-whisper">Watch and pray — the two go together. What you logged today is already here; you won’t be asked twice.</p>
        <div className="vic-vcard">
          <header><strong>Prayer</strong><small>{todayRow?.prayer_minutes ? `logged ${todayRow.prayer_when ? todayRow.prayer_when.toLowerCase() : "today"}` : "not logged today"}</small></header>
          <span className="vic-f-label">How long</span>
          <div className="vic-chips">{[0, 5, 10, 15, 20, 30].map((m) => (
            <button key={m} type="button" className="vic-chip vic-sm" aria-pressed={w.mins === m} onClick={() => set({ mins: m, prayWhen: m ? w.prayWhen : null })}>{m ? `${m} min` : "I didn’t pray"}</button>
          ))}</div>
          {!!w.mins && (
            <>
              <span className="vic-f-label">When did you pray?</span>
              <div className="vic-chips">{WHENS.map((x) => <button key={x} type="button" className="vic-chip vic-sm" aria-pressed={w.prayWhen === x} onClick={() => set({ prayWhen: x })}>{x}</button>)}</div>
              <div className="vic-toggle"><span>In the Spirit<small>Jude 1:20</small></span><button type="button" className="vic-sw" aria-pressed={w.spirit} aria-label="Prayed in the Spirit" onClick={() => set({ spirit: !w.spirit })} /></div>
            </>
          )}
        </div>
        <div className="vic-vcard">
          <header><strong>The Word</strong><small>{todayRow?.word_read ? "read today" : "not marked today"}</small></header>
          <span className="vic-f-label">What you read</span>
          <input className="vic-field" value={w.word} onChange={(e) => set({ word: e.target.value })} placeholder="e.g. James 3" aria-label="What you read" />
          <span className="vic-f-label">What it said to you</span>
          <input className="vic-field" value={w.said} onChange={(e) => set({ said: e.target.value })} placeholder="One line" aria-label="What it said to you" />
        </div>
        <div className="vic-vcard">
          <div className="vic-toggle" style={{ margin: 0, border: 0, padding: 0, background: "none" }}>
            <span>Fasting today<small>Matthew 17:21</small></span>
            <button type="button" className="vic-sw" aria-pressed={w.fasted} aria-label="Fasting today" onClick={() => set({ fasted: !w.fasted })} />
          </div>
        </div>
      </>
    );
    foot = <><button type="button" className="vic-btn vic-ghost" onClick={back} aria-label="Back"><ChevronLeft /></button><button type="button" className="vic-btn vic-gold" onClick={next} disabled={w.mins === null || (!!w.mins && !w.prayWhen)}>Continue <ArrowRight /></button></>;
  } else {
    body = (
      <>
        <h2>Seal the watch.</h2>
        <p className="vic-whisper">This is the night as you’ve told it. When you seal it, the stones go in.</p>
        <div className="vic-sum">
          {w.nothing ? <div><strong>Nothing came at you</strong><span className="vic-badge vic-held">Quiet</span></div>
            : w.came.map((c) => (
              <div key={c}><strong>{c}</strong><small>{w.when[c].toLowerCase()} · {w.where[c].toLowerCase()}</small><span className={`vic-badge vic-${w.v[c]}`}>{w.v[c] === "held" ? "Held" : "Through"}</span></div>
            ))}
          <div><strong>Prayer</strong><small>{w.mins ? `${w.mins} min · ${w.prayWhen!.toLowerCase()}${w.spirit ? " · in the Spirit" : ""}` : "none today"}</small></div>
          <div><strong>The Word</strong><small>{w.word.trim() || "none today"}</small></div>
          {w.fasted && <div><strong>Fasting</strong><small>today</small></div>}
        </div>
        <span className="vic-f-label">One line for tomorrow</span>
        <input className="vic-field" value={w.sealedLine} onChange={(e) => set({ sealedLine: e.target.value })} placeholder="What you’ll keep out tomorrow" aria-label="One line for tomorrow" maxLength={240} />
      </>
    );
    foot = <><button type="button" className="vic-btn vic-ghost" onClick={back} aria-label="Back"><ChevronLeft /></button>
      <button type="button" className="vic-btn vic-gold" onClick={doSeal} disabled={seal.isPending}>{seal.isPending ? <Loader2 className="animate-spin" /> : <>Seal the watch <Moon /></>}</button></>;
  }

  return (
    <Layer>
    <div className="vic-watch vic-enter" role="dialog" aria-modal="true" aria-label="Tonight’s watch" ref={box} tabIndex={-1}>
      <div className="vic-watch-in">
        {stepsBar}
        {body}
        {result ? (
          <div className="vic-rest">
            <p className="vic-scripture">“I will both lay me down in peace, and sleep: for thou, LORD, only makest me dwell in safety.”<cite>Psalm 4:8</cite></p>
            <button type="button" className="vic-btn vic-gold vic-wide" style={{ marginTop: 20 }} onClick={onClose}>Lay down in peace</button>
            <div className="vic-watch-end" />
          </div>
        ) : foot ? <div className="vic-watch-foot">{foot}</div> : <div className="vic-watch-end" />}
      </div>
    </div>
    </Layer>
  );
}

/** Whether a fast set for today's weekday applies. */
export const fastsToday = (days: string[] | undefined, today: string) => !!days?.includes(SHORT_DAYS[weekdayOf(today)]);

function Result({ r }: { r: SealOutcome }) {
  const touched = r.after.gates.filter((g) => r.fresh[g.key] || r.through.some((m) => m.gate === g.key));
  return (
    <>
      <h2>{r.through.length ? "Named, and covered." : "The wall is higher tonight."}</h2>
      <div className="vic-sealed" data-time="night">
        <Ring n={r.night} fresh big />
        {touched.map((g) => <GateRow key={g.key} g={g} fresh={r.fresh} />)}
      </div>
      <div className="vic-result">
        <p><strong className="mos-wall-hi2">Night {r.night} is in the tower.</strong> {r.night >= OF ? "The wall is finished — the doors come next." : `${OF - r.night} to go.`}</p>
        {r.held.map((m) => <p key={`h${m.enemy}`}>You held against <strong className="mos-wall-hi">{m.enemy}</strong> — a stone in the {gateBy(m.gate).name} wall that wasn’t there this morning.</p>)}
        {r.repaired.map((g) => <p key={`r${g.key}`}><strong className="mos-wall-hi">The {g.name} gate is repaired.</strong> The door is back on its hinges.</p>)}
        {r.repairing.map(({ gate, step }) => <p key={`p${gate.key}`}>The {gate.name} {gate.state === "breached" ? "breach" : "crack"} is <strong className="mos-wall-hi">{step} of 3</strong> repaired.</p>)}
        {r.through.map((m) => <p key={`t${m.enemy}`}><strong className="mos-wall-hi2">{m.enemy}</strong> got through the {gateBy(m.gate).name} gate. Named and confessed. It’s covered.</p>)}
        <div className="vic-mword"><b>Michael</b><p>{r.word}</p></div>
        <div className="vic-mword"><b>Tomorrow’s charge</b><p>{r.charge}</p></div>
      </div>
    </>
  );
}
