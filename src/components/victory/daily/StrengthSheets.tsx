import { useState } from "react";
import { BookOpen } from "lucide-react";
import { Sheet } from "@/components/victory/wall/Sheet";
import { VictoryReader } from "@/components/victory/VictoryReader";
import { FAST_KINDS, PRAYER_QUALITY, type FastDetail, type PrayerDetail, type PrayerQuality, type WordDetail } from "@/lib/victoryWalk";
import { gateBy, whenOfClock, type GateKey, type Watch, type When } from "@/lib/victoryWall";

/**
 * Prayer, the Word and fasting: each tile on Today opens one of these. A box
 * to say you did it, and room for notes if you want them: none are required.
 * They save to the day's record (victory_watches) and can be opened again.
 */

const MINUTES = [5, 10, 15, 20, 30, 45, 60];

export interface PrayerSave {
  prayer_minutes: number | null; prayer_when: When | null; prayed_in_spirit: boolean; prayer_note: string | null; prayer_detail: PrayerDetail;
}

export function PrayerSheet({ row, busy, onClose, onSave }: {
  row: Watch | null; busy: boolean; onClose: () => void; onSave: (p: PrayerSave) => void;
}) {
  const d = row?.prayer_detail ?? {};
  const [mins, setMins] = useState<number | null>(row?.prayer_minutes ?? null);
  const [spirit, setSpirit] = useState(!!row?.prayed_in_spirit);
  const [quality, setQuality] = useState<PrayerQuality | undefined>(d.quality);
  const [brought, setBrought] = useState(row?.prayer_note ?? "");
  const [impact, setImpact] = useState(d.impact ?? "");
  const [heard, setHeard] = useState(d.heard ?? "");
  const had = (row?.prayer_minutes ?? 0) > 0;
  const save = (m: number | null) => onSave({
    prayer_minutes: m, prayer_when: m ? (row?.prayer_when ?? whenOfClock(new Date())) : null, prayed_in_spirit: m ? spirit : false,
    prayer_note: brought.trim() || null,
    prayer_detail: { quality, impact: impact.trim() || undefined, heard: heard.trim() || undefined },
  });
  return (
    <Sheet label="Prayer" eyebrow="Your strength · prayer" title="I prayed today." onClose={onClose}>
      <div className="wv wv-sheet-body">
        <p className="wv-scripture" style={{ fontSize: 16 }}>“Watch and pray, that ye enter not into temptation.” <span className="wv-ref">MATTHEW 26:41</span></p>
        <div className="wv-field">
          <span>How many minutes?</span>
          <div className="wv-mins">
            {MINUTES.map((m) => <button key={m} type="button" className="wv-chip" aria-pressed={mins === m} onClick={() => setMins(m)}>{m}</button>)}
            <input type="number" min={1} max={600} inputMode="numeric" aria-label="Minutes" placeholder="Other"
              value={mins && !MINUTES.includes(mins) ? mins : ""} onChange={(e) => setMins(e.target.value ? Math.max(1, Math.min(600, Number(e.target.value))) : null)} />
          </div>
        </div>
        <label className="wv-check"><input type="checkbox" checked={spirit} onChange={(e) => setSpirit(e.target.checked)} />I prayed in the Spirit <span className="wv-small">· Jude 1:20</span></label>
        <div className="wv-field">
          <span>How was it? <em>Optional</em></span>
          <div className="wv-seg">
            {PRAYER_QUALITY.map(([k, label]) => <button key={k} type="button" aria-pressed={quality === k} onClick={() => setQuality(quality === k ? undefined : k)}>{label}</button>)}
          </div>
        </div>
        <label className="wv-field"><span>What I brought to Him <em>Optional</em></span>
          <textarea rows={2} value={brought} onChange={(e) => setBrought(e.target.value)} placeholder="My temper at work. My brother." /></label>
        <label className="wv-field"><span>How it impacted me <em>Optional</em></span>
          <textarea rows={2} value={impact} onChange={(e) => setImpact(e.target.value)} placeholder="I went into the day steady." /></label>
        <label className="wv-field"><span>What I heard from God <em>Optional</em></span>
          <textarea rows={2} value={heard} onChange={(e) => setHeard(e.target.value)} placeholder="Be still. Let Me fight this one." /></label>
        <div className="wv-sheet-foot">
          <button type="button" className="wv-btn" disabled={!mins || busy} onClick={() => save(mins)}>{had ? "Save prayer" : "I prayed"}</button>
          {had && <button type="button" className="wv-link" style={{ alignSelf: "center" }} disabled={busy} onClick={() => save(null)}>I didn’t pray today after all</button>}
        </div>
      </div>
    </Sheet>
  );
}

export interface WordSave { word_read: string | null; word_detail: WordDetail }

export function WordSheet({ row, gate, busy, onClose, onSave }: {
  row: Watch | null; gate: GateKey; busy: boolean; onClose: () => void; onSave: (p: WordSave) => void;
}) {
  const def = gateBy(gate);
  const d = row?.word_detail ?? {};
  const [read, setRead] = useState(row?.word_read ?? "");
  const [impact, setImpact] = useState(d.impact ?? "");
  const [heard, setHeard] = useState(d.heard ?? "");
  const [reading, setReading] = useState(false);
  const had = !!row?.word_read?.trim();
  return (
    <Sheet label="The Word" eyebrow="Your strength · the Word" title="I read the Word today." onClose={onClose}>
      <div className="wv wv-sheet-body">
        <div className="wv-card soft" style={{ gap: 8 }}>
          <p className="wv-label">Suggested · for your {def.name.toLowerCase()} gate</p>
          <div className="wv-between" style={{ alignItems: "center" }}>
            <span style={{ fontSize: 15, fontWeight: 700 }}>{def.chapter} <span className="wv-small">· {def.chapterNote}</span></span>
            <button type="button" className="wv-link" onClick={() => setReading(true)}><BookOpen size={14} style={{ verticalAlign: -2 }} /> Open it</button>
          </div>
          {!read && <button type="button" className="wv-link" style={{ alignSelf: "flex-start" }} onClick={() => setRead(def.chapter)}>I read {def.chapter}</button>}
        </div>
        <label className="wv-field"><span>What I read</span>
          <input type="text" value={read} onChange={(e) => setRead(e.target.value)} placeholder="James 3, Psalm 91…" /></label>
        <label className="wv-field"><span>How it impacted me <em>Optional</em></span>
          <textarea rows={2} value={impact} onChange={(e) => setImpact(e.target.value)} placeholder="It showed me how much my words steer my day." /></label>
        <label className="wv-field"><span>What I heard from God <em>Optional</em></span>
          <textarea rows={2} value={heard} onChange={(e) => setHeard(e.target.value)} placeholder="Bridle your tongue before the meeting, not after." /></label>
        <div className="wv-sheet-foot">
          <button type="button" className="wv-btn" disabled={!read.trim() || busy}
            onClick={() => onSave({ word_read: read.trim().slice(0, 200), word_detail: { impact: impact.trim() || undefined, heard: heard.trim() || undefined } })}>
            {had ? "Save" : "I read the Word"}
          </button>
          {had && <button type="button" className="wv-link" style={{ alignSelf: "center" }} disabled={busy} onClick={() => onSave({ word_read: null, word_detail: {} })}>I didn’t read today after all</button>}
        </div>
      </div>
      {/* Read here, inside Victory: the Reader would leave the section and ask for the PIN again. */}
      {reading && <VictoryReader label={def.chapter} onClose={() => setReading(false)} onRead={(ch) => setRead(ch)} />}
    </Sheet>
  );
}

export interface FastSave { fasted: boolean; fast_detail: FastDetail }

const WEEK = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export function FastSheet({ row, gate, plan, busy, onClose, onSave, onPlan, onEndPlan }: {
  row: Watch | null; gate: GateKey; busy: boolean;
  plan: { kind: string; days: string[]; gate: string | null } | null;
  onClose: () => void; onSave: (p: FastSave) => void;
  onPlan: (kind: string, days: string[]) => void; onEndPlan: () => void;
}) {
  const d = row?.fast_detail ?? {};
  const [kind, setKind] = useState<string | undefined>(d.kind ?? plan?.kind);
  const [note, setNote] = useState(d.note ?? "");
  const [planning, setPlanning] = useState(false);
  const [pKind, setPKind] = useState<string | null>(plan?.kind ?? null);
  const [pDays, setPDays] = useState<string[]>(plan?.days ?? []);
  const had = !!row?.fasted;
  const def = gateBy((plan?.gate as GateKey) ?? gate);
  return (
    <Sheet label="Fasting" eyebrow="Your strength · fasting" title={had ? "I’m fasting today." : "Fasting"} onClose={onClose}>
      <div className="wv wv-sheet-body">
        <p className="wv-scripture" style={{ fontSize: 16 }}>“Howbeit this kind goeth not out but by prayer and fasting.” <span className="wv-ref">MATTHEW 17:21</span></p>
        <div className="wv-field">
          <span>What kind <em>Optional</em></span>
          <div className="wv-chips">{FAST_KINDS.map((k) => <button key={k} type="button" className="wv-chip" aria-pressed={kind === k} onClick={() => setKind(kind === k ? undefined : k)}>{k}</button>)}</div>
        </div>
        <label className="wv-field"><span>Notes on the fast <em>Optional</em></span>
          <textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder="What I’m fasting for, how the hunger went, what God showed me." /></label>
        <div className="wv-sheet-foot">
          <button type="button" className="wv-btn" disabled={busy} onClick={() => onSave({ fasted: true, fast_detail: { kind, note: note.trim() || undefined } })}>{had ? "Save" : "I’m fasting today"}</button>
          {had && <button type="button" className="wv-link" style={{ alignSelf: "center" }} disabled={busy} onClick={() => onSave({ fasted: false, fast_detail: {} })}>Not fasting today after all</button>}
        </div>

        <div className="wv-card soft" style={{ marginTop: 6 }}>
          <div className="wv-between">
            <span style={{ fontSize: 14, fontWeight: 700 }}>{plan ? `Your fast: ${plan.kind}, ${plan.days.join(", ")}` : "Plan a fast for the week"}</span>
            {!planning && <button type="button" className="wv-link" onClick={() => setPlanning(true)}>{plan ? "Change" : "Plan one"}</button>}
          </div>
          {planning && (
            <div className="wv-form">
              <p className="wv-small" style={{ margin: 0 }}>Set against your {def.name.toLowerCase()} gate. Today will show it on the days you choose.</p>
              <div className="wv-chips">{FAST_KINDS.map((k) => <button key={k} type="button" className="wv-chip" aria-pressed={pKind === k} onClick={() => setPKind(k)}>{k}</button>)}</div>
              <div className="wv-chips">{WEEK.map((x) => <button key={x} type="button" className="wv-chip" aria-pressed={pDays.includes(x)} onClick={() => setPDays(pDays.includes(x) ? pDays.filter((y) => y !== x) : [...pDays, x])}>{x}</button>)}</div>
              <div className="wv-row">
                <button type="button" className="wv-btn sm" disabled={!pKind || !pDays.length || busy} onClick={() => pKind && onPlan(pKind, WEEK.filter((x) => pDays.includes(x)))}>{plan ? "Update the plan" : "Set the plan"}</button>
                {plan && <button type="button" className="wv-btn sm ghost" disabled={busy} onClick={onEndPlan}>End it</button>}
              </div>
            </div>
          )}
        </div>
      </div>
    </Sheet>
  );
}
