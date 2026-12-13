import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, Check, ChevronRight, Flame, Footprints, Moon, Sandwich, TrendingUp, Users } from "lucide-react";
import LoadFailed from "@/components/LoadFailed";
import { useFieldManuals, useSwordDrill, useVictoryAssembly, useVictoryFast } from "@/hooks/useVictoryWatch";
import {
  OF, Spell, dayName, gateBy, monthOf, morningCharge, nightRide, nightsAway, spell, standVerse, whenOfClock, list, SHORT_DAYS,
  type GateKey,
} from "@/lib/victoryWall";
import { askMichael } from "@/components/victory/wall/VicShell";
import { Rich, Sheet } from "@/components/victory/wall/Sheet";
import { Ring } from "@/components/victory/wall/WallArt";
import WatchOverlay, { fastsToday } from "@/components/victory/wall/WatchOverlay";
import { useWall } from "@/components/victory/wall/useWall";

const QS: [string, string][] = [
  ["Who", "Who is speaking, and to whom?"], ["What", "What is said — and what is God saying beneath it?"],
  ["When & where", "What’s happening around this passage?"], ["Why it matters", "How does it touch your life right now?"],
  ["Who God is here", "What does it show you about Him?"],
];
const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const KINDS = ["Skip a meal", "Sunrise to sunset", "Full day", "Daniel fast"];

/**
 * Today — one charge each morning, drawn from the weakest gate; the day set out
 * under it; and from 6 pm the watch. "Returning" when nights have passed without
 * one. Morning or night is the local clock, not a switch.
 */
export default function VictoryToday() {
  const navigate = useNavigate();
  const W = useWall();
  const { wall, today, todayRow, night, watches } = W;
  const { byEnemy } = useFieldManuals();
  const { drills } = useSwordDrill();
  const { fast, setFast, endFast } = useVictoryFast();
  const { assembly } = useVictoryAssembly(monthOf(today));
  const [watchOpen, setWatchOpen] = useState(false);
  const [layer, setLayer] = useState<null | "word" | "fast">(null);
  const [showDay, setShowDay] = useState(false);
  const [backAnyway, setBackAnyway] = useState(false);

  const charge = useMemo(() => morningCharge(wall, watches, today), [wall, watches, today]);
  const ride = useMemo(() => nightRide(watches, wall, today), [watches, wall, today]);
  const away = nightsAway(wall, today);
  const fastToday = !!fast && fastsToday(fast.days, today);
  const sealed = wall.todaySealed;
  const isNew = wall.nights === 0;

  if (W.error) return <section className="vic-view"><LoadFailed what="your wall" error={W.error} onRetry={() => void W.refetch()} /></section>;
  if (W.isLoading) return <section className="vic-view"><div className="mos-wall-wait"><i /><i /><i /></div></section>;

  const overlays = (
    <>
      {watchOpen && <WatchOverlay today={today} watches={watches} todayRow={todayRow} fastToday={fastToday} seal={W.seal} onClose={() => setWatchOpen(false)} />}
      {layer === "word" && <WordSheet gate={charge.gate.key} answers={todayRow?.word_answers ?? {}} read={!!todayRow?.word_read}
        onClose={() => setLayer(null)}
        onRead={(answers) => W.saveDay.mutate({ watch_date: today, word_read: gateBy(charge.gate.key).chapter, word_answers: answers }, { onSuccess: () => setLayer(null) })} />}
      {layer === "fast" && <FastSheet gate={charge.gate.key} current={fast} hardDays={ride.hardDays}
        onClose={() => setLayer(null)}
        onSet={(kind, days) => setFast.mutate({ kind, days, gate: fast?.gate as GateKey ?? charge.gate.key }, { onSuccess: () => setLayer(null) })}
        onEnd={() => endFast.mutate(today, { onSuccess: () => setLayer(null) })} />}
    </>
  );

  /* ── after time away: nothing was taken ── */
  if (away !== null && !backAnyway) {
    return (
      <>
        <section className="vic-view vic-enter">
          <section className="vic-dawn"><div className="vic-dawn-in">
            <p className="vic-eyebrow">{Spell(away)} {away === 1 ? "night" : "nights"} away</p>
            <p className="vic-charge">When I fall, I shall arise.</p>
            <p className="vic-charge-verse">“Rejoice not against me, O mine enemy: when I fall, I shall arise; when I sit in darkness, the LORD shall be a light unto me.” <b>Micah 7:8</b></p>
          </div></section>
          <div className="vic-col">
            <div className="vic-return-wall"><Ring n={wall.nights} big /><div>
              <p>Your wall is still here. Every stone you laid is still in it.</p>
              <p>Nothing was taken while you were gone. A missed night lays nothing — it never removes anything.</p>
            </div></div>
            <div className="vic-word" style={{ marginTop: 24 }}>
              <div className="vic-word-head"><span className="vic-mark"><Flame /></span><p className="vic-label">Michael</p></div>
              <p>No lecture. You don’t owe me the {spell(away)} {away === 1 ? "night" : "nights"} — you only owe tonight. If you want to tell me what happened, I’m here. If you don’t, just keep the watch, and we’ll start from where you are.</p>
              <div className="vic-row">
                {night
                  ? <button type="button" className="vic-btn vic-gold vic-wide" onClick={() => setWatchOpen(true)}>Keep the watch tonight</button>
                  : <button type="button" className="vic-btn vic-gold vic-wide" disabled>The watch opens at 6 pm</button>}
                <button type="button" className="vic-btn vic-ghost vic-wide" onClick={() => askMichael("Here’s what happened while I was away: ")}>Tell him what happened</button>
              </div>
            </div>
            <p className="vic-scripture" style={{ marginTop: 26 }}>“It is of the LORD’s mercies that we are not consumed, because his compassions fail not. They are new every morning: great is thy faithfulness.”<cite>Lamentations 3:22–23</cite></p>
            <div className="vic-row"><button type="button" className="vic-link" onClick={() => setBackAnyway(true)}>See today’s charge <ArrowRight /></button></div>
          </div>
        </section>
        {overlays}
      </>
    );
  }

  const g = charge.gate, def = charge.def;
  const asNight = night && !showDay;
  const repairLeft = 3 - g.repair;
  const status = (
    <button type="button" className="vic-status" onClick={() => navigate("/victory/wall")}>
      <Ring n={wall.nights} fresh={false} />
      <div>
        {isNew ? <><strong>The wall starts with your first watch</strong><small>{OF} nights to finish it — not in a row</small></>
          : g.state !== "standing" ? <><strong>The {g.name} gate is {g.state === "breached" ? "open" : "cracked"}</strong><small>Repairing · {g.repair} of 3 held nights</small></>
          : <><strong>Every gate is standing</strong><small>{Math.max(0, OF - wall.nights)} nights to finish the wall</small></>}
      </div>
      <ChevronRight />
    </button>
  );
  const eyebrow = `${dayName(today)}${asNight ? " night" : ""} · ${isNew ? "the first night is tonight" : `night ${wall.nights} of ${OF}`}`;

  /* ── night: the watch is open ── */
  if (asNight) {
    return (
      <>
        <section className="vic-view vic-enter">
          <section className="vic-dawn"><div className="vic-dawn-in">
            <p className="vic-eyebrow">{eyebrow}</p>
            <p className="vic-charge">{sealed ? "Lay down in peace." : "Commune with your own heart."}</p>
            <p className="vic-charge-verse">{sealed
              ? <>“I will both lay me down in peace, and sleep: for thou, LORD, only makest me dwell in safety.” <b>Psalm 4:8</b></>
              : <>“Stand in awe, and sin not: commune with your own heart upon your bed, and be still.” <b>Psalm 4:4</b></>}</p>
            {status}
          </div></section>
          <div className="vic-col">
            {sealed ? (
              <div className="vic-call"><span className="vic-moon" /><p className="vic-label">Kept</p><h3>Night {wall.nights} is laid.</h3>
                <p>Tomorrow’s charge will be waiting in the morning. There’s nothing left to do tonight.</p>
                <button type="button" className="vic-btn" onClick={() => navigate("/victory/wall")}>See the wall <ArrowRight /></button></div>
            ) : (
              <div className="vic-call"><span className="vic-moon" /><p className="vic-label">It’s dark</p><h3>The watch is open.</h3>
                <p>About two minutes. What came at you, when and where, whether you held, and what you were standing on. A breach you name is a breach that gets repaired.</p>
                <button type="button" className="vic-btn vic-wide" onClick={() => setWatchOpen(true)}>Begin the watch <ArrowRight /></button></div>
            )}
            {!sealed && !isNew && <div className="vic-because"><b>Tonight Michael will ask about the {g.name} gate</b> — the one you were charged with this morning.</div>}
            {!sealed && isNew && <div className="vic-because"><b>Your first watch.</b> Your wall is empty tonight, and that is where every wall starts. Keep the watch, and the first stone goes in.</div>}
            <div className="vic-row"><button type="button" className="vic-link" onClick={() => setShowDay(true)}>See today’s charge <ArrowRight /></button></div>
          </div>
        </section>
        {overlays}
      </>
    );
  }

  /* ── the morning: one charge, and the day under it ── */
  const p = todayRow;
  const prayed = !!p?.prayer_minutes;
  const manual = byEnemy.get(charge.enemy);
  const verse = standVerse(manual, drills, def);
  const assemblyClosed = !!assembly?.closed_at;
  return (
    <>
      <section className="vic-view vic-enter">
        <section className="vic-dawn"><div className="vic-dawn-in">
          <p className="vic-eyebrow">{eyebrow}</p>
          <p className="vic-charge">{isNew ? "Keep the watch tonight." : def.charge}</p>
          <p className="vic-charge-verse">{isNew
            ? <>“He that hath no rule over his own spirit is like a city that is broken down, and without walls.” <b>Proverbs 25:28</b></>
            : <>“{def.text}” <b>{def.ref}</b></>}</p>
          {status}
        </div></section>
        <div className="vic-col">
          <div className="vic-day">
            <PrayerStep logged={prayed} mins={p?.prayer_minutes ?? null} spirit={!!p?.prayed_in_spirit} when={p?.prayer_when ?? null}
              busy={W.saveDay.isPending}
              onLog={(mins, spirit, brought) => W.saveDay.mutate({ watch_date: today, prayer_minutes: mins, prayer_when: whenOfClock(new Date()), prayed_in_spirit: spirit, prayer_note: brought || null })} />
            {fastToday && fast && (
              <div className="vic-step" data-done><span className="vic-node"><Check /></span>
                <div><p className="vic-when">All day · fasting</p><h4>You’re fasting today.</h4><p>{fast.kind}, against the {gateBy((fast.gate as GateKey) ?? g.key).name} gate. When the hunger comes, let it remind you why.</p></div></div>
            )}
            {!isNew && (
              <div className="vic-step" {...(p?.word_read ? { "data-done": "" } : {})}>
                <span className="vic-node"><Check /></span>
                <div>
                  <p className="vic-when">The Word</p>
                  <h4>{def.chapter} — {def.chapterNote}</h4>
                  {p?.word_read ? <p className="vic-done-line">Read — it’ll be in tonight’s watch already.</p>
                    : <><p>Chosen for the {g.name} gate. Five questions if you want them; none are required.</p>
                      <div className="vic-row" style={{ marginTop: 12 }}><button type="button" className="vic-btn vic-ghost" onClick={() => setLayer("word")}>Open {def.chapter} <ArrowRight /></button></div></>}
                </div>
              </div>
            )}
            {!isNew && (
              <div className="vic-step"><span className="vic-node" />
                <div>
                  <p className="vic-when">When it comes</p>
                  <h4>When {charge.enemy.toLowerCase()} comes, answer with what is written.</h4>
                  <p>“{verse.text}” — {verse.ref}. Say it under your breath before you say anything else.</p>
                  <div className="vic-row" style={{ marginTop: 8 }}><Link className="vic-link mos-wall-link" to={`/victory/armory?foe=${encodeURIComponent(charge.enemy)}`}>Drill it in the armory <ArrowRight /></Link></div>
                </div>
              </div>
            )}
            <div className="vic-step" data-night><span className="vic-node"><Moon /></span>
              <div>
                <p className="vic-when">Tonight · from 6 pm</p>
                <h4>{sealed ? "The watch is kept." : "Keep the watch."}</h4>
                <p>{sealed ? `Night ${wall.nights} is in the tower.`
                  : isNew ? "About two minutes. Michael will ask what came at you, and whether you held. The first stone goes in when you seal it."
                  : `Michael will ask how the ${g.name} gate held.${g.state !== "standing" ? ` ${repairLeft === 1 ? "One more held night repairs it." : `${Spell(repairLeft)} more held nights repair it.`}` : ""}`}</p>
                {!sealed && (night
                  ? <div className="vic-row" style={{ marginTop: 12 }}><button type="button" className="vic-btn vic-ghost" onClick={() => setWatchOpen(true)}>Keep tonight’s watch <ArrowRight /></button></div>
                  : <p className="vic-hint">The watch opens at 6 pm.</p>)}
              </div>
            </div>
          </div>

          {charge.because && <div className="vic-because"><b>Why this charge:</b> <Rich text={charge.because} /></div>}
          {isNew && <div className="vic-because"><b>Your first week:</b> keep the watch every night, and do nothing else. Let the wall start. The rest will make sense once there are stones in it.</div>}

          {!isNew && (fast ? (
            <button type="button" className="vic-mini" onClick={() => setLayer("fast")}><span className="vic-ic"><Sandwich /></span>
              <div><strong>Fasting {list(fast.days)}</strong><small>{fast.kind} · against the {gateBy((fast.gate as GateKey) ?? g.key).name} gate</small></div><ChevronRight /></button>
          ) : (
            <button type="button" className="vic-mini" onClick={() => setLayer("fast")}><span className="vic-ic"><Sandwich /></span>
              <div><strong>Set a fast against the {g.name} gate</strong><small>“This kind goeth not out but by prayer and fasting.”</small></div><ChevronRight /></button>
          ))}
          {!isNew && (
            <Link className="vic-mini mos-wall-link" to="/victory/ride"><span className="vic-ic"><TrendingUp /></span>
              <div><strong>This week’s night ride is ready</strong><small>{ride.marks ? ride.where.head : "A survey of the wall, not a score"}</small></div><ChevronRight /></Link>
          )}
          <Link className="vic-mini mos-wall-link" to="/victory/assembly"><span className="vic-ic"><Users /></span>
            <div><strong>{assemblyClosed ? "This month’s assembly is closed" : "The assembly is open this month"}</strong><small>Once a month · ministry and submission</small></div><ChevronRight /></Link>
          <Link className="vic-mini mos-wall-link" to="/victory/walk"><span className="vic-ic"><Footprints /></span>
            <div><strong>My Walk</strong><small>Your five areas and the record you keep</small></div><ChevronRight /></Link>
          {night && <div className="vic-row"><button type="button" className="vic-link" onClick={() => setShowDay(false)}>Back to tonight’s watch <ArrowRight /></button></div>}
        </div>
      </section>
      {overlays}
    </>
  );
}

function PrayerStep({ logged, mins, spirit, when, busy, onLog }: {
  logged: boolean; mins: number | null; spirit: boolean; when: string | null; busy: boolean; onLog: (mins: number, spirit: boolean, brought: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [m, setM] = useState<number | null>(null);
  const [sp, setSp] = useState(false);
  const [brought, setBrought] = useState("");
  const part = when === "Morning" ? "this morning" : when === "Afternoon" ? "this afternoon" : when === "Evening" ? "this evening" : "tonight";
  return (
    <div className="vic-step" {...(logged ? { "data-done": "" } : {})}>
      <span className="vic-node"><Check /></span>
      <div>
        <p className="vic-when">Morning · before you leave</p>
        <h4>Pray before anything else.</h4>
        {logged ? <p className="vic-done-line">{mins} minutes{spirit ? " · in the Spirit" : ""} — logged {part}.</p> : (
          <>
            <p>Ten minutes. Bring Him what today holds.</p>
            {open ? (
              <div className="vic-tray">
                <span className="vic-f-label">How long</span>
                <div className="vic-chips">{[5, 10, 15, 20, 30].map((x) => <button key={x} type="button" className="vic-chip vic-sm" aria-pressed={m === x} onClick={() => setM(x)}>{x} min</button>)}</div>
                <div className="vic-toggle"><span>Prayed in the Spirit<small>Jude 1:20 · “building up yourselves”</small></span>
                  <button type="button" className="vic-sw" aria-pressed={sp} aria-label="Prayed in the Spirit" onClick={() => setSp(!sp)} /></div>
                <span className="vic-f-label">What you brought Him</span>
                <input className="vic-field" placeholder="The meeting. My brother." value={brought} onChange={(e) => setBrought(e.target.value)} aria-label="What you brought Him" />
                <div className="vic-row"><button type="button" className="vic-btn vic-wide" disabled={!m || busy} onClick={() => m && onLog(m, sp, brought.trim())}>Log prayer</button></div>
              </div>
            ) : <div className="vic-row" style={{ marginTop: 12 }}><button type="button" className="vic-btn" onClick={() => setOpen(true)}>I’ve prayed</button></div>}
          </>
        )}
      </div>
    </div>
  );
}

function WordSheet({ gate, answers, read, onClose, onRead }: {
  gate: GateKey; answers: Record<string, string>; read: boolean; onClose: () => void; onRead: (a: Record<string, string>) => void;
}) {
  const def = gateBy(gate);
  const [a, setA] = useState<Record<string, string>>(answers);
  return (
    <Sheet label={def.chapter} eyebrow={`The Word · for the ${def.name} gate`} title={def.chapter} onClose={onClose}>
      <p className="vic-scripture" style={{ marginTop: 14, fontSize: 17 }}>“{def.chapterVerse.text}”<cite>{def.chapterVerse.ref}</cite></p>
      <div className="vic-qs">
        {QS.map(([q, ph], i) => (
          <details className="vic-q" key={q} open={i === 3}>
            <summary><span>{i + 1}</span>{q}</summary>
            <textarea className="vic-field" rows={2} placeholder={ph} aria-label={q} value={a[i] ?? ""} onChange={(e) => setA({ ...a, [i]: e.target.value })} />
          </details>
        ))}
      </div>
      <div className="vic-row"><button type="button" className="vic-btn vic-wide" onClick={() => onRead(a)}>{read ? "Save my answers" : "I’ve read it"}</button></div>
    </Sheet>
  );
}

function FastSheet({ gate, current, hardDays, onClose, onSet, onEnd }: {
  gate: GateKey; current: { kind: string; days: string[]; gate: string | null } | null; hardDays: string[];
  onClose: () => void; onSet: (kind: string, days: string[]) => void; onEnd: () => void;
}) {
  const def = gateBy((current?.gate as GateKey) ?? gate);
  const [kind, setKind] = useState<string | null>(current?.kind ?? null);
  const [days, setDays] = useState<string[]>(current?.days ?? []);
  const full = (d: string) => ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][SHORT_DAYS.indexOf(d)];
  return (
    <Sheet label="Set a fast" eyebrow="Fasting · Matthew 17:21" title={`Set a fast against the ${def.name} gate.`} onClose={onClose}>
      <p className="vic-hint" style={{ marginTop: 10 }}>“Howbeit this kind goeth not out but by prayer and fasting.”</p>
      <span className="vic-f-label">What kind</span>
      <div className="vic-chips">{KINDS.map((k) => <button key={k} type="button" className="vic-chip" aria-pressed={kind === k} onClick={() => setKind(k)}>{k}</button>)}</div>
      <span className="vic-f-label">Which days</span>
      <div className="vic-chips">{DAYS.map((d) => <button key={d} type="button" className="vic-chip vic-sm" aria-pressed={days.includes(d)} onClick={() => setDays(days.includes(d) ? days.filter((x) => x !== d) : [...days, d])}>{d}</button>)}</div>
      {hardDays.length > 0 && <p className="vic-hint">Michael suggests <b style={{ color: "var(--mx-ink)" }}>{list(hardDays.map(full))}</b> — {hardDays.length === 1 ? "your hardest day" : `your ${spell(hardDays.length)} hardest days`} on the night ride.</p>}
      <div className="vic-row">
        <button type="button" className="vic-btn vic-wide" disabled={!kind || !days.length} onClick={() => kind && onSet(kind, DAYS.filter((d) => days.includes(d)))}>{current ? "Update the fast" : "Set the fast"}</button>
        {current && <button type="button" className="vic-btn vic-ghost vic-wide" onClick={onEnd}>End the fast</button>}
      </div>
    </Sheet>
  );
}
