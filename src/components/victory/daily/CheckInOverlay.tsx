import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ChevronDown, ChevronUp, X } from "lucide-react";
import { Layer } from "@/components/victory/wall/Sheet";
import { askMichael } from "@/components/victory/wall/VicShell";
import { GATE_COPY, GATE_KEYS, HARDNESS, buildWalk, type DayGates, type GateEntry, type GateVerdict, type Hardness } from "@/lib/victoryWalk";
import { GATES, dayName, type GateKey, type Watch } from "@/lib/victoryWall";
import { Column, savedToast } from "./common";

type CheckInFn = (p: { watch_date: string; gates: DayGates; day_note: string | null; sealed_at?: string | null }, o: { onSuccess: () => void }) => void;

/**
 * The daily check-in: five gates, one tap each (held / slipped / not tested),
 * with optional notes under each. Any time of day; open it again to change it.
 * Then the bricks it laid.
 */
export default function CheckInOverlay({ today, watches, row, busy, checkIn, onClose }: {
  today: string; watches: Watch[]; row: Watch | null; busy: boolean; checkIn: CheckInFn; onClose: () => void;
}) {
  const navigate = useNavigate();
  const kept = !!row?.sealed_at;
  const [gates, setGates] = useState<DayGates>(() => (kept && row?.gates && Object.keys(row.gates).length ? row.gates : {}));
  const [open, setOpen] = useState<Partial<Record<GateKey, boolean>>>(() => {
    const o: Partial<Record<GateKey, boolean>> = {};
    GATE_KEYS.forEach((k) => { const e = row?.gates?.[k]; if (e && (e.came || e.how || e.improve || e.hard || e.foes?.length)) o[k] = true; });
    return o;
  });
  const [dayNote, setDayNote] = useState(row?.day_note ?? "");
  const [done, setDone] = useState<null | { before: Watch[]; after: Watch[] }>(null);

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", onKey);
    return () => { document.body.style.overflow = prev; document.removeEventListener("keydown", onKey); };
  }, [onClose]);

  const set = (k: GateKey, patch: Partial<GateEntry>) => setGates((g) => ({ ...g, [k]: { v: g[k]?.v ?? "none", ...g[k], ...patch } }));
  const pick = (k: GateKey, v: GateVerdict) => {
    set(k, { v });
    if (v === "slip") setOpen((o) => ({ ...o, [k]: true }));
  };
  const answered = GATE_KEYS.filter((k) => gates[k]?.v).length;
  const held = GATE_KEYS.filter((k) => gates[k]?.v === "held").length;

  const submit = () => {
    const clean: DayGates = {};
    GATE_KEYS.forEach((k) => {
      const e = gates[k] ?? { v: "none" as GateVerdict };
      clean[k] = {
        v: e.v, foes: e.foes?.length ? e.foes : undefined, hard: e.hard,
        came: e.came?.trim() || undefined, how: e.how?.trim() || undefined, improve: e.improve?.trim() || undefined,
      };
    });
    const note = dayNote.trim() || null;
    checkIn({ watch_date: today, gates: clean, day_note: note, sealed_at: row?.sealed_at ?? null }, {
      onSuccess: () => {
        const before = watches.filter((w) => w.watch_date !== today);
        const base: Watch = row ?? { watch_date: today, marks: [], nothing_came: false, prayer_minutes: null, prayer_when: null, prayed_in_spirit: false, fasted: false, sealed_at: null };
        const after = [...before, { ...base, gates: clean, day_note: note, sealed_at: row?.sealed_at ?? new Date().toISOString() }];
        setDone({ before, after });
        savedToast(navigate, kept ? "Check-in updated" : "Saved to My Wall", `${dayName(today)}’s gates and notes are on My Wall and in this week’s recap.`, "/victory/wall");
      },
    });
  };

  if (done) return <Laid today={today} before={done.before} after={done.after} onClose={onClose} />;

  return (
    <Layer>
      <div className="wv wv-over" role="dialog" aria-modal="true" aria-label="Check in for today">
        <div className="wv-over-head">
          <div className="wv-over-top">
            <button type="button" className="wv-round" onClick={onClose} aria-label="Close"><X /></button>
            <span className="wv-small" style={{ fontWeight: 600 }}>{dayName(today)} check-in</span>
            <span style={{ width: 40 }} />
          </div>
          <h1 className="wv-h1" style={{ fontSize: 32 }}>How did your gates hold today?</h1>
          <p className="wv-sub">Be honest. A slip you name gets mended. One you hide stays open. Notes are optional, and only you and Michael see them.</p>
        </div>
        <div className="wv-over-body">
          <div className="wv-over-body-in">
            {GATES.map((g) => {
              const k = g.key, e = gates[k], copy = GATE_COPY[k];
              const v = e?.v;
              return (
                <div key={k} className={`wv-gatecard${v === "held" ? " held" : v === "slip" ? " slip" : ""}`}>
                  <div className="wv-between"><h3>{copy.name}</h3><span className="wv-small">{copy.what}</span></div>
                  <div className="wv-seg" role="group" aria-label={copy.name}>
                    <button type="button" aria-pressed={v === "held"} onClick={() => pick(k, "held")}>Held</button>
                    <button type="button" className="slip" aria-pressed={v === "slip"} onClick={() => pick(k, "slip")}>Slipped</button>
                    <button type="button" className="none" aria-pressed={v === "none"} onClick={() => pick(k, "none")}>Not tested</button>
                  </div>
                  {v && v !== "none" && (
                    <button type="button" className="wv-more-notes" aria-expanded={!!open[k]} onClick={() => setOpen((o) => ({ ...o, [k]: !o[k] }))}>
                      {open[k] ? <ChevronUp /> : <ChevronDown />} {open[k] ? "Hide notes" : "Add notes"}
                    </button>
                  )}
                  {v && v !== "none" && open[k] && (
                    <div className="wv-form">
                      <div className="wv-field">
                        <span className="wv-q">{copy.came} <em>Optional</em></span>
                        <div className="wv-chips">
                          {g.enemies.map((f) => {
                            const on = !!e?.foes?.includes(f);
                            return <button key={f} type="button" className="wv-chip" aria-pressed={on}
                              onClick={() => set(k, { foes: on ? (e?.foes ?? []).filter((x) => x !== f) : [...(e?.foes ?? []), f] })}>{f}</button>;
                          })}
                        </div>
                        <textarea rows={2} aria-label={copy.came} value={e?.came ?? ""} onChange={(ev) => set(k, { came: ev.target.value })}
                          placeholder={v === "slip" ? "What happened, in your own words." : "What tried to get through."} />
                      </div>
                      <div className="wv-field">
                        <span className="wv-q">Was it hard? <em>Optional</em></span>
                        <div className="wv-seg">
                          {HARDNESS.map(([h, label]) => <button key={h} type="button" aria-pressed={e?.hard === h} onClick={() => set(k, { hard: e?.hard === h ? undefined : (h as Hardness) })}>{label}</button>)}
                        </div>
                      </div>
                      <label className="wv-field"><span>{v === "held" ? "How you held it" : "What failed, and why"} <em>Optional</em></span>
                        <textarea rows={2} value={e?.how ?? ""} onChange={(ev) => set(k, { how: ev.target.value })}
                          placeholder={v === "held" ? "I said the verse and walked away." : "I was tired and I didn’t pray first."} /></label>
                      <label className="wv-field"><span>How to be stronger next time <em>Optional</em></span>
                        <textarea rows={2} value={e?.improve ?? ""} onChange={(ev) => set(k, { improve: ev.target.value })}
                          placeholder="Pray before that meeting. Leave the phone in the other room." /></label>
                      {v === "slip" && <p className="wv-confess">“If we confess our sins, he is faithful and just to forgive us our sins, and to cleanse us from all unrighteousness.” 1 John 1:9</p>}
                    </div>
                  )}
                </div>
              );
            })}
            <label className="wv-field" style={{ marginTop: 6 }}><span>Anything else about today? <em>Optional</em></span>
              <textarea rows={3} value={dayNote} onChange={(e) => setDayNote(e.target.value)} placeholder="What God did, what you learned, what you’re thankful for." /></label>
          </div>
        </div>
        <div className="wv-over-foot">
          <div className="wv-over-foot-in">
            <button type="button" className="wv-btn" disabled={answered < 5 || busy} onClick={submit}>
              {busy ? "Saving…" : answered < 5 ? `Answer all five gates (${answered} of 5)` : kept ? "Save my check-in" : held ? `Lay ${held} ${held === 1 ? "brick" : "bricks"}` : "Check in"}
            </button>
            <p className="wv-small" style={{ margin: 0, textAlign: "center" }}>You can open it again today and change it.</p>
          </div>
        </div>
      </div>
    </Layer>
  );
}

/** After the check-in: the bricks it laid, and what to do with a slip. */
function Laid({ today, before, after, onClose }: { today: string; before: Watch[]; after: Watch[]; onClose: () => void }) {
  const walk = useMemo(() => buildWalk(after, today), [after, today]);
  const prev = useMemo(() => buildWalk(before, today), [before, today]);
  const day = after.find((w) => w.watch_date === today)!;
  const v = (k: GateKey) => day.gates?.[k]?.v ?? "none";
  const heldKeys = GATE_KEYS.filter((k) => v(k) === "held");
  const slipKeys = GATE_KEYS.filter((k) => v(k) === "slip");
  const mended = walk.gates.filter((g) => g.state === "standing" && prev.gates.find((p) => p.key === g.key)?.state === "cracked").map((g) => g.key);
  const max = Math.max(1, ...walk.gates.map((g) => g.bricks));
  const names = (ks: GateKey[]) => {
    const n = ks.map((k) => GATE_COPY[k].short);
    return n.length <= 1 ? n.join("") : `${n.slice(0, -1).join(", ")} and ${n[n.length - 1]}`;
  };
  const firstSlip = slipKeys[0];
  return (
    <Layer>
      <div className="wv wv-over" role="dialog" aria-modal="true" aria-label="Bricks laid">
        <div className="wv-over-body">
          <div className="wv-over-body-in" style={{ paddingTop: 36, gap: 16 }}>
            <p className="wv-label" style={{ textAlign: "center" }}>{dayName(today)} is kept</p>
            <h1 className="wv-h1" style={{ textAlign: "center", fontSize: 44 }}>
              {heldKeys.length ? `${heldKeys.length} ${heldKeys.length === 1 ? "brick" : "bricks"} laid.` : "Your day is kept."}
            </h1>
            <div className="wv-card deep" style={{ padding: "22px 14px 14px" }}>
              <div className="wv-laid-wall" aria-hidden="true">
                {walk.gates.map((g) => <div key={g.key} className="wv-col"><Column g={g} max={max} rows={8} newKeys={new Set(heldKeys)} /></div>)}
              </div>
              <div className="wv-ground" />
              <div className="wv-collabels">
                {walk.gates.map((g) => <span key={g.key} className={v(g.key) === "held" ? "on" : v(g.key) === "slip" ? "slip" : ""}>{g.short}</span>)}
              </div>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {heldKeys.length > 0 && <div className="wv-legendline"><i className="wv-brick new" /><p>Your {names(heldKeys)} {heldKeys.length === 1 ? "gate" : "gates"} held today.</p></div>}
              {mended.length > 0 && <div className="wv-legendline"><i className="wv-brick" /><p>Your {names(mended)} {mended.length === 1 ? "gate is" : "gates are"} mended. Three days held.</p></div>}
              {slipKeys.length > 0 && <div className="wv-legendline"><i className="wv-brick crack" /><p>The {names(slipKeys)} {slipKeys.length === 1 ? "gate" : "gates"} cracked. Hold {slipKeys.length === 1 ? "it" : "them"} three days and {slipKeys.length === 1 ? "it is" : "they are"} mended. Nothing comes off the wall.</p></div>}
              {!heldKeys.length && !slipKeys.length && <div className="wv-legendline"><i className="wv-brick empty" /><p>Nothing tested your gates today. Nothing was taken.</p></div>}
            </div>
            {firstSlip && (
              <button type="button" className="wv-nav-row" style={{ alignItems: "flex-start" }} onClick={() => { onClose(); askMichael(`My ${GATE_COPY[firstSlip].name.toLowerCase()} slipped today. Can we talk about it?`); }}>
                <span style={{ flex: "0 0 36px", height: 36, borderRadius: "50%", background: "#d5bb8922", border: "1px solid #d5bb8966", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "'Cormorant Garamond', serif", fontSize: 19, fontWeight: 600, color: "#d5bb89" }}>M</span>
                <span className="wv-grow"><b>Talk it through with Michael</b><small>He can see what you wrote today, and what came before.</small></span>
              </button>
            )}
          </div>
        </div>
        <div className="wv-over-foot">
          <div className="wv-over-foot-in">
            <button type="button" className="wv-btn ghost" onClick={onClose}>Done for today</button>
          </div>
        </div>
      </div>
    </Layer>
  );
}
