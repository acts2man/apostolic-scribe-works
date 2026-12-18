/**
 * Walk in Victory — the daily walk (redesigned 2026-12-18, owner-approved).
 *
 * One idea: prayer, the Word and fasting give you strength; strength is how you
 * rule your gates; every gate you hold lays a brick on your wall.
 *
 * Every number the screens show is computed here from the user's own days
 * (victory_watches). Nothing derived is stored. Every function is pure.
 *
 * The rules of the wall, in the words the screens use:
 *  - A gate held today lays one brick on that gate's part of the wall.
 *  - A slip cracks that gate. Three days holding it mend the crack. A new slip
 *    while it is cracked starts the count again.
 *  - A missed day takes nothing away. Bricks are never removed.
 *  - A day counts once it is checked in (sealed_at). A day is the "watch day":
 *    before 4 am still counts as the day before.
 *
 * Days recorded before the redesign carry `marks` (one per enemy) instead of
 * `gates`; they are read as: anything through at a gate = slipped, else held.
 */
import { GATES, addDays, dayName, gateBy, weekdayOf, type GateKey, type Mark, type Watch } from "./victoryWall";
import {
  FAST_KINDS, GATE_KEYS, HARDNESS, PRAYER_QUALITY, isGateKey, readFast, readGates, readPrayer, readWord,
  type DayGates, type FastDetail, type GateEntry, type GateVerdict, type Hardness, type PrayerDetail, type PrayerQuality, type WordDetail,
} from "./victoryDay";

export { FAST_KINDS, HARDNESS, PRAYER_QUALITY, readFast, readGates, readPrayer, readWord };
export type { DayGates, FastDetail, GateEntry, GateVerdict, Hardness, PrayerDetail, PrayerQuality, WordDetail };

/* ───────────────────────── the goal ───────────────────────── */

/** The goal, shown on Today every time, and in short at the top of every page. */
export const GOAL = {
  short: "To escape the corruption that is in the world through lust, and rule over yourself.",
  shortRef: "2 Peter 1:4",
  title: "Complete rule over yourself.",
  verse: {
    text: "Whereby are given unto us exceeding great and precious promises: that by these ye might be partakers of the divine nature, having escaped the corruption that is in the world through lust.",
    ref: "2 Peter 1:4",
  },
  points: [
    {
      head: "What we are after",
      text: "To cleanse ourselves from all filthiness of the flesh and spirit, perfecting holiness in the fear of God (2 Corinthians 7:1), and to bring the body into subjection (1 Corinthians 9:27).",
    },
    {
      head: "Why the flesh",
      text: "The enemy only comes through the lust of the flesh, the lust of the eyes, and the pride of life (1 John 2:16). Conquer the flesh, and every enemy that works through it is conquered.",
    },
    {
      head: "How",
      text: "Prayer, the Word and fasting give you the power. Your gates are where you use it: get the upper hand over every impulse of the flesh, and keep it.",
    },
    {
      head: "Every day",
      text: "Marked progress. Gain the victory, sustain it, and build momentum in the Spirit.",
    },
  ],
} as const;

/* ───────────────────────── the gates, in plain words ───────────────────────── */

export const GATE_COPY: Record<GateKey, { name: string; short: string; what: string; came: string }> = {
  eyes: { name: "Eye gate", short: "Eye", what: "what I looked at", came: "What came at your eyes?" },
  ears: { name: "Ear gate", short: "Ear", what: "what I listened to", came: "What came through your ears?" },
  mouth: { name: "Mouth gate", short: "Mouth", what: "what I said", came: "What tried to come out of your mouth?" },
  mind: { name: "Mind gate", short: "Mind", what: "what I dwelt on", came: "What came at your mind?" },
  company: { name: "Company gate", short: "Company", what: "who I walked with", came: "Who or what pulled at you?" },
};
export { GATE_KEYS, isGateKey };

/* ───────────────────────── what a day holds ───────────────────────── */

/** How each gate went on a day: the check-in's own answer, else read from the old marks. */
export function dayVerdicts(w: Pick<Watch, "marks"> & { gates?: DayGates }): Record<GateKey, GateVerdict> {
  const out = {} as Record<GateKey, GateVerdict>;
  const has = w.gates && Object.keys(w.gates).length > 0;
  for (const k of GATE_KEYS) {
    if (has) { out[k] = w.gates![k]?.v ?? "none"; continue; }
    const at = (w.marks ?? []).filter((m: Mark) => m.gate === k);
    out[k] = at.some((m) => m.verdict === "through") ? "slip" : at.length ? "held" : "none";
  }
  return out;
}

/** What came at a gate on a day, by name: the chosen foes, else the old marks' enemies. */
function dayFoes(w: Watch, k: GateKey): string[] {
  const g = w.gates?.[k];
  if (g?.foes?.length) return g.foes;
  if (w.gates && Object.keys(w.gates).length) return [];
  return (w.marks ?? []).filter((m) => m.gate === k).map((m) => m.enemy);
}

export const prayed = (w: Watch) => (w.prayer_minutes ?? 0) > 0;
export const readWordToday = (w: Watch) => !!w.word_read?.trim();
export const strengthOf = (w: Watch | null | undefined) =>
  w ? (prayed(w) ? 1 : 0) + (readWordToday(w) ? 1 : 0) + (w.fasted ? 1 : 0) : 0;

const kept = (ws: Watch[]) => ws.filter((w) => !!w.sealed_at).sort((a, b) => (a.watch_date < b.watch_date ? -1 : 1));

/* ───────────────────────── the wall ───────────────────────── */

export interface GateNote { date: string; v: GateVerdict; came?: string; hard?: Hardness; how?: string; improve?: string; foes: string[] }
export interface WalkGate {
  key: GateKey; name: string; short: string; ref: string; text: string;
  bricks: number; state: "standing" | "cracked"; mend: number;
  /** Fourteen days ending today: h held, t slipped, . not tested or not checked in. */
  last14: string; held14: number; slip14: number;
  /** What has come at this gate in eight weeks, most first. */
  foes: [string, number][];
  /** Their own notes about this gate, newest first. */
  notes: GateNote[];
  lastSlip: string | null;
}
export interface Walk {
  bricks: number; daysKept: number; standing: number; gates: WalkGate[];
  firstDay: string | null; lastDay: string | null; todayKept: boolean;
  /** Strength (0–3: prayed, read, fasted) for the seven days ending today, oldest first. */
  week: { date: string; strength: number }[];
}

export function buildWalk(watches: Watch[], today: string): Walk {
  const days = kept(watches);
  const st = {} as Record<GateKey, { bricks: number; state: "standing" | "cracked"; mend: number; lastSlip: string | null }>;
  GATE_KEYS.forEach((k) => (st[k] = { bricks: 0, state: "standing", mend: 0, lastSlip: null }));
  for (const w of days) {
    const v = dayVerdicts(w);
    for (const k of GATE_KEYS) {
      const s = st[k];
      if (v[k] === "held") {
        s.bricks += 1;
        if (s.state === "cracked") { s.mend += 1; if (s.mend >= 3) { s.state = "standing"; s.mend = 0; } }
      } else if (v[k] === "slip") {
        s.state = "cracked"; s.mend = 0; s.lastSlip = w.watch_date;
      }
    }
  }
  const byDate = new Map(days.map((w) => [w.watch_date, w]));
  const all = new Map(watches.map((w) => [w.watch_date, w]));
  const from14 = addDays(today, -13), from56 = addDays(today, -55);
  const gates: WalkGate[] = GATES.map((g) => {
    let last14 = "";
    for (let i = 0; i < 14; i++) {
      const w = byDate.get(addDays(from14, i));
      const v = w ? dayVerdicts(w)[g.key] : "none";
      last14 += v === "held" ? "h" : v === "slip" ? "t" : ".";
    }
    const counts = new Map<string, number>();
    days.filter((w) => w.watch_date >= from56 && w.watch_date <= today)
      .forEach((w) => dayFoes(w, g.key).forEach((f) => counts.set(f, (counts.get(f) ?? 0) + 1)));
    const notes: GateNote[] = days.slice().reverse().flatMap((w) => {
      const e = w.gates?.[g.key];
      if (e && (e.came || e.how || e.improve || e.hard)) return [{ date: w.watch_date, v: e.v, came: e.came, hard: e.hard, how: e.how, improve: e.improve, foes: e.foes ?? [] }];
      const lines = (w.marks ?? []).filter((m) => m.gate === g.key && m.line);
      return lines.map((m) => ({ date: w.watch_date, v: (m.verdict === "held" ? "held" : "slip") as GateVerdict, how: m.line, foes: [m.enemy] }));
    });
    return {
      key: g.key, name: GATE_COPY[g.key].name, short: GATE_COPY[g.key].short, ref: g.ref, text: g.text,
      bricks: st[g.key].bricks, state: st[g.key].state, mend: st[g.key].mend, lastSlip: st[g.key].lastSlip,
      last14, held14: (last14.match(/h/g) || []).length, slip14: (last14.match(/t/g) || []).length,
      foes: [...counts.entries()].sort((a, b) => b[1] - a[1]), notes,
    };
  });
  const week = Array.from({ length: 7 }, (_, i) => {
    const date = addDays(today, i - 6);
    return { date, strength: strengthOf(all.get(date)) };
  });
  return {
    bricks: gates.reduce((n, g) => n + g.bricks, 0), daysKept: days.length,
    standing: gates.filter((g) => g.state === "standing").length, gates,
    firstDay: days[0]?.watch_date ?? null, lastDay: days[days.length - 1]?.watch_date ?? null,
    todayKept: byDate.has(today), week,
  };
}

/** The gate that needs care today: a cracked gate (the most recent slip first), else the
 *  one with the most slips, else the most tested in two weeks; ties go round one a day. */
export function focusGate(walk: Walk, today: string): WalkGate {
  const cracked = walk.gates.filter((g) => g.state === "cracked").sort((a, b) => ((b.lastSlip ?? "") < (a.lastSlip ?? "") ? -1 : 1));
  if (cracked.length) return cracked[0];
  const score = (g: WalkGate) => g.slip14 * 100 + g.held14;
  const best = Math.max(...walk.gates.map(score));
  const tied = walk.gates.filter((g) => score(g) === best);
  const n = Math.floor(Date.parse(today + "T00:00:00Z") / 86_400_000);
  return tied[((n % tied.length) + tied.length) % tied.length];
}

/** Days missed since the last check-in, when there are three or more. */
export function daysAway(walk: Walk, today: string, threshold = 3): number | null {
  if (!walk.lastDay || walk.todayKept) return null;
  const gap = Math.round((Date.parse(today + "T00:00:00Z") - Date.parse(walk.lastDay + "T00:00:00Z")) / 86_400_000) - 1;
  return gap >= threshold ? gap : null;
}

/* ───────────────────────── progress ───────────────────────── */

export interface Compare { withN: number; withHeld: number; withoutN: number; withoutHeld: number }
export type StrengthKind = "prayer" | "word" | "fast";
const has: Record<StrengthKind, (w: Watch) => boolean> = { prayer: prayed, word: readWordToday, fast: (w) => !!w.fasted };

/** How many tested gates held on days with that strength, against days without it. */
export function strengthWorks(watches: Watch[], from: string | null, to: string): Record<StrengthKind, Compare> {
  const days = kept(watches).filter((w) => (!from || w.watch_date >= from) && w.watch_date <= to);
  const out = {} as Record<StrengthKind, Compare>;
  (Object.keys(has) as StrengthKind[]).forEach((k) => {
    const c: Compare = { withN: 0, withHeld: 0, withoutN: 0, withoutHeld: 0 };
    for (const w of days) {
      const v = Object.values(dayVerdicts(w)).filter((x) => x !== "none");
      const held = v.filter((x) => x === "held").length;
      if (has[k](w)) { c.withN += v.length; c.withHeld += held; } else { c.withoutN += v.length; c.withoutHeld += held; }
    }
    out[k] = c;
  });
  return out;
}
export const pctOf = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0);

/** Gates held in each of the last `weeks` seven-day spans ending today, oldest first. */
export function weeklyHeld(watches: Watch[], today: string, weeks = 8): { end: string; held: number; slips: number }[] {
  const days = kept(watches);
  return Array.from({ length: weeks }, (_, i) => {
    const end = addDays(today, -7 * (weeks - 1 - i)), start = addDays(end, -6);
    let held = 0, slips = 0;
    days.filter((w) => w.watch_date >= start && w.watch_date <= end).forEach((w) => {
      Object.values(dayVerdicts(w)).forEach((v) => { if (v === "held") held++; else if (v === "slip") slips++; });
    });
    return { end, held, slips };
  });
}

/* ───────────────────────── the week's recap ───────────────────────── */

export interface JournalLine { kind: "prayer" | "word" | "fast" | "gate" | "day"; label: string; text: string }
export interface Recap {
  from: string; to: string;
  daysKept: number; bricks: number; slips: number;
  prayerDays: number; prayerMinutes: number; wordDays: number; fastDays: number;
  perGate: { key: GateKey; name: string; held: number; slips: number }[];
  strong: string[]; weak: string[]; next: string[];
  journal: { date: string; day: string; lines: JournalLine[] }[];
}

const clean = (s?: string | null) => (s ?? "").replace(/\s+/g, " ").trim();
const s = (n: number, one: string, many = one + "s") => `${n} ${n === 1 ? one : many}`;

/** The seven days ending `to`: what held, what slipped, what strengthened them, and their own notes. */
export function weekRecap(watches: Watch[], to: string): Recap {
  const from = addDays(to, -6);
  const inWeek = watches.filter((w) => w.watch_date >= from && w.watch_date <= to).sort((a, b) => (a.watch_date < b.watch_date ? -1 : 1));
  const days = inWeek.filter((w) => !!w.sealed_at);
  const perGate = GATES.map((g) => {
    let held = 0, slips = 0;
    days.forEach((w) => { const v = dayVerdicts(w)[g.key]; if (v === "held") held++; else if (v === "slip") slips++; });
    return { key: g.key, name: GATE_COPY[g.key].name, held, slips };
  });
  const bricks = perGate.reduce((n, g) => n + g.held, 0), slips = perGate.reduce((n, g) => n + g.slips, 0);
  const prayerDays = inWeek.filter(prayed).length;
  const prayerMinutes = inWeek.reduce((n, w) => n + (w.prayer_minutes ?? 0), 0);
  const wordDays = inWeek.filter(readWordToday).length, fastDays = inWeek.filter((w) => w.fasted).length;

  const strong: string[] = [], weak: string[] = [], next: string[] = [];
  const clean7 = perGate.filter((g) => g.held > 0 && g.slips === 0).sort((a, b) => b.held - a.held);
  if (clean7.length) strong.push(`${clean7.map((g) => g.name).join(", ")}: held every time ${clean7.length === 1 ? "it was" : "they were"} tested.`);
  if (prayerDays >= 5) strong.push(`You prayed on ${prayerDays} of 7 days (${prayerMinutes} minutes in all).`);
  if (wordDays >= 5) strong.push(`You were in the Word on ${wordDays} of 7 days.`);
  if (fastDays) strong.push(`You fasted ${s(fastDays, "day")}.`);
  if (days.length === 7) strong.push("You checked in every day this week.");

  const slipped = perGate.filter((g) => g.slips > 0).sort((a, b) => b.slips - a.slips);
  slipped.forEach((g) => {
    const when = days.filter((w) => dayVerdicts(w)[g.key] === "slip").map((w) => dayName(w.watch_date));
    weak.push(`${g.name}: slipped ${s(g.slips, "time")} (${[...new Set(when)].join(", ")}).`);
  });
  const slipDays = days.filter((w) => Object.values(dayVerdicts(w)).includes("slip"));
  const noPrayerSlips = slipDays.filter((w) => !prayed(w)).length;
  if (slipDays.length && noPrayerSlips === slipDays.length) weak.push(`Every day you slipped was a day without prayer.`);
  else if (noPrayerSlips) weak.push(`${noPrayerSlips} of ${slipDays.length} days you slipped were days without prayer.`);
  if (prayerDays < 4) weak.push(`Prayer on ${prayerDays} of 7 days.`);
  if (wordDays < 4) weak.push(`The Word on ${wordDays} of 7 days.`);
  if (days.length < 5) weak.push(`${days.length} of 7 days checked in.`);

  // Next week: their own words first, then what the record shows.
  days.slice().reverse().forEach((w) => GATE_KEYS.forEach((k) => {
    const imp = clean(w.gates?.[k]?.improve);
    if (imp && next.length < 3) next.push(`${GATE_COPY[k].name}: ${imp}`);
  }));
  if (slipped[0]) {
    const def = gateBy(slipped[0].key);
    next.push(`Guard the ${slipped[0].name} first. Read ${def.chapter}, and say ${def.ref} when it comes.`);
    const wd = slipDays.filter((w) => dayVerdicts(w)[slipped[0].key] === "slip").map((w) => weekdayOf(w.watch_date));
    const most = wd.sort((a, b) => wd.filter((x) => x === b).length - wd.filter((x) => x === a).length)[0];
    if (wd.length >= 2 && wd.filter((x) => x === most).length >= 2 && !fastDays) next.push(`Consider a fast on ${["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][most]}: that is when it has come.`);
  }
  if (noPrayerSlips) next.push("Pray before anything else, every morning.");
  else if (prayerDays < 5) next.push("Pray on more days than this week.");
  if (wordDays < 5) next.push("Read a chapter a day.");
  if (!next.length && days.length) next.push("Keep doing what you did this week. Stay vigilant.");

  const journal = inWeek.map((w) => {
    const lines: JournalLine[] = [];
    const p = w.prayer_detail ?? {}, wd = w.word_detail ?? {}, f = w.fast_detail ?? {};
    if (prayed(w)) {
      const t = [clean(w.prayer_note) && `Brought: ${clean(w.prayer_note)}`, clean(p.impact) && `Impact: ${clean(p.impact)}`, clean(p.heard) && `Heard from God: ${clean(p.heard)}`].filter(Boolean).join(" · ");
      lines.push({ kind: "prayer", label: `Prayer · ${w.prayer_minutes} min${p.quality ? ` · ${PRAYER_QUALITY.find(([k]) => k === p.quality)![1].toLowerCase()}` : ""}`, text: t });
    }
    if (readWordToday(w)) {
      const t = [clean(wd.impact) && `Impact: ${clean(wd.impact)}`, clean(wd.heard) && `Heard from God: ${clean(wd.heard)}`].filter(Boolean).join(" · ");
      lines.push({ kind: "word", label: `The Word · ${clean(w.word_read)}`, text: t });
    }
    if (w.fasted) lines.push({ kind: "fast", label: `Fasting${f.kind ? ` · ${f.kind}` : ""}`, text: clean(f.note) });
    GATE_KEYS.forEach((k) => {
      const e = w.gates?.[k];
      if (!e || e.v === "none") return;
      const t = [e.foes?.length ? e.foes.join(", ") : "", clean(e.came), clean(e.how), clean(e.improve) && `Next time: ${clean(e.improve)}`].filter(Boolean).join(" · ");
      if (t || e.v === "slip") lines.push({ kind: "gate", label: `${GATE_COPY[k].name} · ${e.v === "held" ? "held" : "slipped"}${e.hard ? ` · ${HARDNESS.find(([h]) => h === e.hard)![1].toLowerCase()}` : ""}`, text: t });
    });
    if (clean(w.day_note)) lines.push({ kind: "day", label: "The day", text: clean(w.day_note) });
    return { date: w.watch_date, day: dayName(w.watch_date), lines };
  }).filter((d) => d.lines.length).reverse();

  return { from, to, daysKept: days.length, bricks, slips, prayerDays, prayerMinutes, wordDays, fastDays, perGate, strong, weak, next, journal };
}
