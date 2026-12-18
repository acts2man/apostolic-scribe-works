/**
 * Walk in Victory — "Rebuild the Wall" (Proverbs 25:28).
 *
 * Everything the Wall screens show is computed here, from the user's own sealed
 * watches. Nothing is stored that could drift from them, and nothing here reads
 * the network: every function is pure, so it can be checked with plain node.
 *
 * The rules, as the approved design's logic has them (`seal()` in the preview),
 * with the two places it was silent made explicit:
 *
 *  - The watchtower: one stone for every watch kept (one per local date). Fifty-two
 *    finishes phase I. A missed night lays nothing and takes nothing.
 *  - A gate's wall: one stone for every enemy held at that gate. Stones are never
 *    taken away.
 *  - Damage: each thing that gets through moves its gate one step down —
 *    standing → cracked → breached (as the design does, one step per thing).
 *  - Repair (the design only coded it for a breach; the guide says "when something
 *    gets through, that gate cracks — three held nights repair it", so here it
 *    applies to a crack too): a damaged gate is repaired by three held nights at
 *    that gate — nights when something came there and every one was held. A night
 *    when something gets through there again starts the count over. On the third,
 *    the gate stands.
 *  - A night is the "watch day": before 4 am still counts as the night before, so a
 *    watch kept at 1 am is that night's watch.
 */

import { readFast, readGates, readPrayer, readWord, type DayGates, type FastDetail, type PrayerDetail, type WordDetail } from "./victoryDay";

export type GateKey = "eyes" | "ears" | "mouth" | "mind" | "company";
export type When = "Morning" | "Afternoon" | "Evening" | "Night";
export type Where = "Home" | "Work" | "Church" | "Out" | "Online";
export type Verdict = "held" | "through";
export type Condition = "standing" | "cracked" | "breached";

export const OF = 52;
export const WHENS: When[] = ["Morning", "Afternoon", "Evening", "Night"];
export const WHERES: Where[] = ["Home", "Work", "Church", "Out", "Online"];
const ORDER: Record<When, number> = { Morning: 0, Afternoon: 1, Evening: 2, Night: 3 };

export interface GateDef {
  key: GateKey;
  name: string;
  ref: string;
  text: string;
  /** The morning charge when this is the weakest gate. */
  charge: string;
  /** The chapter set for the day's reading when this gate is charged. */
  chapter: string;
  chapterNote: string;
  /** A verse from that chapter, shown when the reading opens. */
  chapterVerse: { ref: string; text: string };
  enemies: string[];
}

/** The five gates, their verses and the fixed list of sixteen enemies (KJV). */
export const GATES: GateDef[] = [
  { key: "eyes", name: "Eyes", ref: "Job 31:1", text: "I made a covenant with mine eyes; why then should I think upon a maid?",
    charge: "Make a covenant with your eyes.", chapter: "Job 31", chapterNote: "the covenant with the eyes.",
    chapterVerse: { ref: "Job 31:1", text: "I made a covenant with mine eyes; why then should I think upon a maid?" },
    enemies: ["Lust", "Comparison", "Worldliness"] },
  { key: "ears", name: "Ears", ref: "Mark 4:24", text: "Take heed what ye hear.",
    charge: "Take heed what you hear.", chapter: "Mark 4", chapterNote: "the sower, and how ye hear.",
    chapterVerse: { ref: "Mark 4:24", text: "And he said unto them, Take heed what ye hear: with what measure ye mete, it shall be measured to you: and unto you that hear shall more be given." },
    enemies: ["Fear", "Anxiety", "Confusion"] },
  { key: "mouth", name: "Mouth", ref: "Psalm 141:3", text: "Set a watch, O LORD, before my mouth; keep the door of my lips.",
    charge: "Set a watch before your mouth.", chapter: "James 3", chapterNote: "the bridle, the rudder, the fire.",
    chapterVerse: { ref: "James 3:3", text: "Behold, we put bits in the horses’ mouths, that they may obey us; and we turn about their whole body." },
    enemies: ["The tongue", "Anger", "Complaining"] },
  { key: "mind", name: "Mind", ref: "2 Corinthians 10:5",
    text: "Casting down imaginations, and every high thing that exalteth itself against the knowledge of God, and bringing into captivity every thought to the obedience of Christ;",
    charge: "Bring every thought into captivity.", chapter: "2 Corinthians 10", chapterNote: "the weapons of our warfare.",
    chapterVerse: { ref: "2 Corinthians 10:4", text: "(For the weapons of our warfare are not carnal, but mighty through God to the pulling down of strong holds;)" },
    enemies: ["Discouragement", "Offense", "Shame", "Pride"] },
  { key: "company", name: "Company", ref: "Proverbs 13:20", text: "He that walketh with wise men shall be wise: but a companion of fools shall be destroyed.",
    charge: "Walk with wise men.", chapter: "Proverbs 13", chapterNote: "the company you keep.",
    chapterVerse: { ref: "Proverbs 13:20", text: "He that walketh with wise men shall be wise: but a companion of fools shall be destroyed." },
    enemies: ["Temptation", "Idleness", "Compromise"] },
];
export const gateBy = (k: GateKey) => GATES.find((g) => g.key === k)!;
export const GATE_OF: Record<string, GateKey> = {};
GATES.forEach((g) => g.enemies.forEach((e) => (GATE_OF[e] = g.key)));
export const ENEMIES = GATES.flatMap((g) => g.enemies);

/* ───────────────────────── shapes ───────────────────────── */

export interface Mark { enemy: string; gate: GateKey; verdict: Verdict; when: When; where: Where; line?: string }
export interface Watch {
  watch_date: string;
  marks: Mark[];
  nothing_came: boolean;
  thanks?: string | null;
  prayer_minutes: number | null;
  prayer_when: When | null;
  prayed_in_spirit: boolean;
  prayer_note?: string | null;
  word_read?: string | null;
  word_said?: string | null;
  word_answers?: Record<string, string>;
  fasted: boolean;
  sealed_line?: string | null;
  sealed_at: string | null;
  /** The daily check-in (2026-12-18): each gate's verdict and notes, and the notes on prayer, the Word and fasting. */
  gates?: DayGates;
  prayer_detail?: PrayerDetail;
  word_detail?: WordDetail;
  fast_detail?: FastDetail;
  day_note?: string | null;
}
export interface Manual { enemy: string; gate: GateKey; is_written: boolean; lie: string | null; practice: string | null; verses: { ref: string; text: string }[] }
export interface Drill { enemy: string; verse_ref: string; times_said: number; last_said_at: string | null }

/** Reads a database row into a Watch, tolerating anything odd in the jsonb. */
export function toWatch(row: Record<string, unknown>): Watch {
  const raw = Array.isArray(row.marks) ? (row.marks as Record<string, unknown>[]) : [];
  const marks: Mark[] = raw
    .filter((m) => m && typeof m.enemy === "string" && (m.verdict === "held" || m.verdict === "through"))
    .map((m) => {
      const enemy = String(m.enemy);
      const gate = (GATE_OF[enemy] ?? (m.gate as GateKey)) as GateKey;
      return {
        enemy, gate, verdict: m.verdict as Verdict,
        when: (WHENS.includes(m.when as When) ? m.when : "Evening") as When,
        where: (WHERES.includes(m.where as Where) ? m.where : "Home") as Where,
        line: typeof m.line === "string" ? m.line : undefined,
      };
    })
    .filter((m) => GATES.some((g) => g.key === m.gate));
  const pw = row.prayer_when as When | null;
  return {
    watch_date: String(row.watch_date),
    marks,
    nothing_came: !!row.nothing_came,
    thanks: (row.thanks as string) ?? null,
    prayer_minutes: typeof row.prayer_minutes === "number" ? row.prayer_minutes : null,
    prayer_when: pw && WHENS.includes(pw) ? pw : null,
    prayed_in_spirit: !!row.prayed_in_spirit,
    prayer_note: (row.prayer_note as string) ?? null,
    word_read: (row.word_read as string) ?? null,
    word_said: (row.word_said as string) ?? null,
    word_answers: row.word_answers && typeof row.word_answers === "object" ? (row.word_answers as Record<string, string>) : {},
    fasted: !!row.fasted,
    sealed_line: (row.sealed_line as string) ?? null,
    sealed_at: (row.sealed_at as string) ?? null,
    gates: readGates(row.gates),
    prayer_detail: readPrayer(row.prayer_detail),
    word_detail: readWord(row.word_detail),
    fast_detail: readFast(row.fast_detail),
    day_note: (row.day_note as string) ?? null,
  };
}

export function toManual(row: Record<string, unknown>): Manual {
  const verses = Array.isArray(row.verses) ? (row.verses as Record<string, unknown>[]) : [];
  return {
    enemy: String(row.enemy), gate: row.gate as GateKey, is_written: !!row.is_written,
    lie: (row.lie as string) ?? null, practice: (row.practice as string) ?? null,
    verses: verses.filter((v) => v && v.ref && v.text).map((v) => ({ ref: String(v.ref), text: String(v.text) })),
  };
}

/* ───────────────────────── dates ───────────────────────── */

const pad = (n: number) => String(n).padStart(2, "0");
/** The watch day for a moment: the local date, except that before 4 am is still the night before. */
export function watchDay(now: Date): string {
  const d = new Date(now.getTime());
  if (d.getHours() < 4) d.setDate(d.getDate() - 1);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
const utc = (s: string) => { const [y, m, d] = s.split("-").map(Number); return Date.UTC(y, m - 1, d); };
export function addDays(s: string, n: number): string {
  const d = new Date(utc(s) + n * 86_400_000);
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}
export const daysBetween = (a: string, b: string) => Math.round((utc(b) - utc(a)) / 86_400_000);
const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
export const SHORT_DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
export const weekdayOf = (s: string) => new Date(utc(s)).getUTCDay();
export const dayName = (s: string) => DAY_NAMES[weekdayOf(s)];
/** Evening and night (6 pm to 4 am) is when the watch is kept. */
export const isNight = (now: Date) => now.getHours() >= 18 || now.getHours() < 4;
/** Which part of the day a clock time falls in — used when prayer is logged. */
export function whenOfClock(now: Date): When {
  const h = now.getHours();
  return h >= 4 && h < 12 ? "Morning" : h >= 12 && h < 17 ? "Afternoon" : h >= 17 && h < 21 ? "Evening" : "Night";
}
/** The first of the month for a watch day, as the assembly stores it. */
export const monthOf = (s: string) => `${s.slice(0, 7)}-01`;

/* ───────────────────────── words ───────────────────────── */

const WORDS = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];
export const spell = (n: number) => WORDS[n] ?? String(n);
export const Spell = (n: number) => { const w = spell(n); return w.charAt(0).toUpperCase() + w.slice(1); };
export const plural = (n: number, one: string, many = one + "s") => (n === 1 ? one : many);
export function list(items: string[]): string {
  if (items.length <= 1) return items[0] ?? "";
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}
const WHEN_IN: Record<When, string> = { Morning: "in the morning", Afternoon: "in the afternoon", Evening: "in the evening", Night: "at night" };
const WHENS_PL: Record<When, string> = { Morning: "Mornings", Afternoon: "Afternoons", Evening: "Evenings", Night: "Nights" };
export const placeOf = (p: Where) => (p === "Online" ? "online" : p === "Out" ? "out" : `at ${p.toLowerCase()}`);
export const whenIn = (w: When) => WHEN_IN[w];

/* ───────────────────────── reading the watches ───────────────────────── */

export const sealedOnly = (ws: Watch[]) => ws.filter((w) => !!w.sealed_at).sort((a, b) => (a.watch_date < b.watch_date ? -1 : 1));

/** Whether prayer was logged earlier in the day than the time this thing came. */
export function prayedBefore(w: Pick<Watch, "prayer_minutes" | "prayer_when">, m: Pick<Mark, "when">): boolean {
  return !!w.prayer_minutes && w.prayer_minutes > 0 && !!w.prayer_when && ORDER[w.prayer_when] < ORDER[m.when];
}

export interface FlatMark extends Mark { date: string; weekday: number; prayed: boolean; fasted: boolean }
export function flatMarks(ws: Watch[], from?: string, to?: string): FlatMark[] {
  return sealedOnly(ws)
    .filter((w) => (!from || w.watch_date >= from) && (!to || w.watch_date <= to))
    .flatMap((w) => w.marks.map((m) => ({ ...m, date: w.watch_date, weekday: weekdayOf(w.watch_date), prayed: prayedBefore(w, m), fasted: w.fasted })));
}

export interface GateState {
  key: GateKey; name: string; ref: string; text: string;
  laid: number; state: Condition; repair: number;
  /** Last fourteen nights ending today: h held here, t got through, . nothing came / no watch. */
  last14: string; held14: number; through14: number;
  /** What has come through this gate in the last eight weeks, most first. */
  enemies: [string, number][];
}
export interface Repair { gate: GateKey; date: string }
export interface WallState {
  nights: number; stones: number; gates: GateState[]; repairs: Repair[]; phase: 1 | 2;
  lastWatch: string | null; todaySealed: boolean;
}

/** Plays every sealed watch through the rules, in date order. */
export function buildWall(watches: Watch[], today: string): WallState {
  const ws = sealedOnly(watches);
  const st: Record<GateKey, { laid: number; state: Condition; repair: number }> = {} as never;
  GATES.forEach((g) => (st[g.key] = { laid: 0, state: "standing", repair: 0 }));
  const repairs: Repair[] = [];
  for (const w of ws) {
    for (const g of GATES) {
      const at = w.marks.filter((m) => m.gate === g.key);
      if (!at.length) continue;
      const held = at.filter((m) => m.verdict === "held").length, through = at.length - held, s = st[g.key];
      s.laid += held;
      if (through > 0) {
        for (let i = 0; i < through; i++) s.state = s.state === "standing" ? "cracked" : "breached";
        s.repair = 0;
      } else if (s.state !== "standing") {
        s.repair += 1;
        if (s.repair >= 3) { s.state = "standing"; s.repair = 0; repairs.push({ gate: g.key, date: w.watch_date }); }
      }
    }
  }
  const from14 = addDays(today, -13), from56 = addDays(today, -55);
  const byDate = new Map(ws.map((w) => [w.watch_date, w]));
  const gates: GateState[] = GATES.map((g) => {
    let last14 = "";
    for (let i = 0; i < 14; i++) {
      const w = byDate.get(addDays(from14, i));
      const at = w ? w.marks.filter((m) => m.gate === g.key) : [];
      last14 += at.some((m) => m.verdict === "through") ? "t" : at.length ? "h" : ".";
    }
    const recent = flatMarks(ws, from56, today).filter((m) => m.gate === g.key);
    const counts = new Map<string, number>();
    recent.forEach((m) => counts.set(m.enemy, (counts.get(m.enemy) ?? 0) + 1));
    const m14 = flatMarks(ws, from14, today).filter((m) => m.gate === g.key);
    return {
      key: g.key, name: g.name, ref: g.ref, text: g.text, ...st[g.key], last14,
      held14: m14.filter((m) => m.verdict === "held").length, through14: m14.filter((m) => m.verdict === "through").length,
      enemies: [...counts.entries()].sort((a, b) => b[1] - a[1] || ENEMIES.indexOf(a[0]) - ENEMIES.indexOf(b[0])),
    };
  });
  const last = ws.length ? ws[ws.length - 1].watch_date : null;
  return {
    nights: ws.length, stones: gates.reduce((n, g) => n + g.laid, 0), gates, repairs,
    phase: ws.length >= OF ? 2 : 1, lastWatch: last, todaySealed: last === today,
  };
}

const RANK: Record<Condition, number> = { standing: 0, cracked: 1, breached: 2 };
/** Where the wall is weakest: worst condition, then most through and most come in two weeks, then fewest stones.
 *  With nothing to tell them apart the charge goes round the gates, one a day. */
export function weakestGate(wall: WallState, today: string): GateState {
  const score = (g: GateState) => [RANK[g.state], g.through14, g.held14 + g.through14, -g.laid];
  const sorted = [...wall.gates].sort((a, b) => {
    const x = score(a), y = score(b);
    for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return y[i] - x[i];
    return 0;
  });
  const top = score(sorted[0]);
  const tied = sorted.filter((g) => score(g).every((v, i) => v === top[i]));
  if (tied.length === 1) return tied[0];
  const i = Math.floor(utc(today) / 86_400_000) % tied.length;
  return tied[i];
}

/* ───────────────────────── the enemies ───────────────────────── */

export interface FoeStat {
  enemy: string; gate: GateKey; count: number; total: number; through: number;
  streak: number; trend: "up" | "down" | "flat"; trendText: string; intel: string;
  recent: number; previous: number;
}
/** Everything faced, most first: counts over eight weeks, which way it is moving, and what the watches say about it. */
export function foeStats(watches: Watch[], today: string): FoeStat[] {
  const all = flatMarks(watches, undefined, today);
  const from56 = addDays(today, -55), from14 = addDays(today, -13), from28 = addDays(today, -27);
  const names = [...new Set(all.map((m) => m.enemy))];
  return names.map((enemy) => {
    const ms = all.filter((m) => m.enemy === enemy);
    const in8 = ms.filter((m) => m.date >= from56);
    const recent = ms.filter((m) => m.date >= from14).length, previous = ms.filter((m) => m.date >= from28 && m.date < from14).length;
    let streak = 0;
    for (let i = ms.length - 1; i >= 0 && ms[i].verdict === "held"; i--) streak++;
    const through = ms.filter((m) => m.verdict === "through").length;
    const trend: FoeStat["trend"] = streak >= 3 ? "down" : recent > previous && recent >= 2 ? "up" : "flat";
    const trendText = trend === "down" ? (streak === ms.length ? `held all ${streak}` : `held the last ${streak}`)
      : trend === "up" ? `+${recent - previous} these two weeks`
      : ms.length <= 2 ? `${ms.length} ${plural(ms.length, "time")}` : "steady";
    return { enemy, gate: GATE_OF[enemy], count: in8.length, total: ms.length, through, streak, trend, trendText, intel: intelFor(ms, streak), recent, previous };
  }).sort((a, b) => b.total - a.total || b.through - a.through || ENEMIES.indexOf(a.enemy) - ENEMIES.indexOf(b.enemy));
}

function mode<T>(xs: T[]): [T, number] | null {
  const c = new Map<T, number>(); xs.forEach((x) => c.set(x, (c.get(x) ?? 0) + 1));
  let best: [T, number] | null = null;
  c.forEach((n, k) => { if (!best || n > best[1]) best = [k, n]; });
  return best;
}

/** One or two sentences from what the watches recorded about one enemy — nothing guessed. */
function intelFor(ms: FlatMark[], streak: number): string {
  const n = ms.length;
  const pair = mode(ms.map((m) => `${m.when}|${m.where}`))!;
  const [w, p] = pair[0].split("|") as [When, Where];
  const k = pair[1];
  const first = n === 1 ? `You marked it once, ${placeOf(p)}, ${whenIn(w)}.`
    : k === n ? `You marked all ${spell(n)} ${placeOf(p)}, ${whenIn(w)}.`
    : `You marked ${spell(k)} of the ${spell(n)} ${placeOf(p)}, ${whenIn(w)}.`;
  const th = ms.filter((m) => m.verdict === "through");
  let second = "";
  if (!th.length) second = n > 1 ? " You’ve held every time." : " You held.";
  else {
    const noPrayer = th.filter((m) => !m.prayed).length;
    if (th.length === 1) second = noPrayer ? " The one that got through came on a day you hadn’t prayed before it." : " The one that got through came even though you’d prayed before it.";
    else second = noPrayer === th.length ? ` All ${spell(th.length)} that got through came on days you hadn’t prayed before it.`
      : noPrayer ? ` ${Spell(noPrayer)} of the ${spell(th.length)} that got through came on days you hadn’t prayed before it.`
      : ` The ${spell(th.length)} that got through came even on days you’d prayed first.`;
    if (streak >= 3) second += ` You’ve held ${spell(streak)} in a row since.`;
  }
  return first + second;
}

/* ───────────────────────── the morning charge ───────────────────────── */

export interface Charge {
  gate: GateState; def: GateDef;
  /** The enemy most likely to come at that gate today, from the watches (or the first on the list). */
  enemy: string;
  because: string | null;
}
export function morningCharge(wall: WallState, watches: Watch[], today: string): Charge {
  const gate = weakestGate(wall, today), def = gateBy(gate.key);
  const enemy = gate.enemies[0]?.[0] ?? mode(flatMarks(watches).filter((m) => m.gate === gate.key).map((m) => m.enemy))?.[0] ?? def.enemies[0];
  return { gate, def, enemy, because: becauseLine(gate, watches, today, wall.nights) };
}

/** "Why this charge", in plain words from what was marked on the watches. */
function becauseLine(gate: GateState, watches: Watch[], today: string, nights: number): string | null {
  if (!nights) return null;
  const from14 = addDays(today, -13);
  const th = flatMarks(watches, from14, today).filter((m) => m.gate === gate.key && m.verdict === "through");
  if (th.length) {
    const names = [...new Set(th.map((m) => m.enemy.toLowerCase()))];
    const days = [...new Set(th.map((m) => dayName(m.date)))];
    const subj = names.length === 1 ? names[0] : list(names);
    const lead = `on your watch, ${subj} got through ${th.length === 1 ? "on " : ""}${list(days)}.`;
    const allW = th.every((m) => m.when === th[0].when), allP = th.every((m) => m.where === th[0].where);
    const noPrayer = th.filter((m) => !m.prayed).length;
    const parts: string[] = [];
    if (allP) parts.push(`**${placeOf(th[0].where)}**`);
    if (allW) parts.push(`**${whenIn(th[0].when)}**`);
    const who = th.length === 1 ? "it" : th.length === 2 ? "both" : `all ${spell(th.length)}`;
    let tail = "";
    if (noPrayer === th.length) tail = `${th.length === 1 ? "on a day you" : `${th.length === 2 ? "both" : "all"} on days you`} **hadn’t prayed before it came**`;
    else if (noPrayer) tail = `${spell(noPrayer)} of them on days you **hadn’t prayed before it came**`;
    const marked = parts.length ? `You marked ${who} ${parts.join(", ")}` : "";
    const sentence = marked && tail ? `${marked}, and ${tail}.` : marked ? `${marked}.` : tail ? `${tail.charAt(0).toUpperCase() + tail.slice(1)}.` : "";
    return `${lead}${sentence ? " " + sentence : ""}`;
  }
  if (gate.state !== "standing")
    return `the ${gate.name} gate is still ${gate.state === "breached" ? "open" : "cracked"} — **${gate.repair} of 3** held nights toward repairing it.`;
  const came = gate.held14;
  if (came) return `every gate is standing. The ${gate.name} is where the most has come at you in two weeks — ${spell(came)} ${plural(came, "time")}, and you held.`;
  return "every gate is standing and nothing has come at you lately. The charge goes round the gates until one needs it.";
}

/** The verse to have ready when it comes: the one drilled most, else the first that isn't the gate's own verse. */
export function standVerse(manual: Manual | undefined, drills: Drill[], gate: GateDef): { ref: string; text: string } {
  if (!manual || !manual.is_written || !manual.verses.length) return { ref: gate.ref, text: gate.text };
  const said = (r: string) => drills.find((d) => d.enemy === manual.enemy && d.verse_ref === r)?.times_said ?? 0;
  const best = [...manual.verses].sort((a, b) => said(b.ref) - said(a.ref))[0];
  if (said(best.ref) > 0) return best;
  return manual.verses.find((v) => v.ref !== gate.ref) ?? manual.verses[0];
}

/** Days away: how many nights have passed without a watch since the last one. Null when not returning. */
export function nightsAway(wall: WallState, today: string, threshold = 3): number | null {
  if (!wall.lastWatch || wall.todaySealed) return null;
  const missed = daysBetween(wall.lastWatch, today) - 1;
  return missed >= threshold ? missed : null;
}

/* ───────────────────────── sealing tonight ───────────────────────── */

export interface SealOutcome {
  night: number; held: Mark[]; through: Mark[]; fresh: Partial<Record<GateKey, number>>;
  repairing: { gate: GateState; step: number }[]; repaired: GateState[];
  word: string; charge: string; after: WallState;
}
/** What tonight's watch did to the wall, and what Michael says about it — only from what tonight recorded. */
export function sealOutcome(before: Watch[], tonight: Watch, today: string): SealOutcome {
  const prior = before.filter((w) => w.watch_date !== tonight.watch_date);
  const a = buildWall(prior, today), b = buildWall([...prior, { ...tonight, sealed_at: tonight.sealed_at ?? new Date().toISOString() }], today);
  const held = tonight.marks.filter((m) => m.verdict === "held"), through = tonight.marks.filter((m) => m.verdict === "through");
  const fresh: Partial<Record<GateKey, number>> = {};
  held.forEach((m) => (fresh[m.gate] = (fresh[m.gate] ?? 0) + 1));
  const repaired = b.gates.filter((g, i) => a.gates[i].state !== "standing" && g.state === "standing" && !through.some((m) => m.gate === g.key));
  const repairing = b.gates.filter((g, i) => g.state !== "standing" && g.repair > a.gates[i].repair).map((g) => ({ gate: g, step: g.repair }));
  const first = (through.length ? through : held)[0];
  let word: string;
  if (!first) word = "A quiet night. Thank God for it — and don’t build on it. Tomorrow starts with prayer either way.";
  else if (through.length) word = prayedBefore(tonight, first)
    ? `It got through ${whenIn(first.when)}, ${placeOf(first.where)} — and you had prayed before it. That one doesn’t fit the pattern, so I want to look at it with you tomorrow.`
    : `It got through ${whenIn(first.when)}, ${placeOf(first.where)}, and you hadn’t prayed before it came. You already know what I’m going to say about the morning.`;
  else word = prayedBefore(tonight, first)
    ? "You held — and you’d prayed before it came. That’s the pattern, and it’s working."
    : "You held without praying first. Thank God for that, but don’t build on it.";
  const charge = through.length
    ? `Pray before anything else. ${gateBy(through[0].gate).ref} before you ${through[0].where === "Work" ? "walk into work" : "go out"}.`
    : "Same as today: prayer before anything else. Keep the gate you held tonight.";
  return { night: b.nights, held, through, fresh, repairing, repaired, word, charge, after: b };
}

/* ───────────────────────── the night ride ───────────────────────── */

export interface Ride {
  marks: number; nights: number; early: boolean;
  pray: { withN: number; withHeld: number; withoutN: number; withoutHeld: number; head: string };
  where: { head: string; when: [When, number] | null; place: [Where, number] | null; days: { label: string; count: number } | null };
  heat: { weeks: string[]; rows: { gate: GateState; cells: [number, number][] }[]; head: string };
  moves: { up: FoeStat[]; down: FoeStat[]; head: string };
  fast: { fastedNights: number; ready: boolean; withN: number; withHeld: number; withoutN: number; withoutHeld: number };
  read: { lines: string[]; orders: { label: string; strong?: string; text: string }[] } | null;
  /** Short day names ("Mon") on which things got through at the weakest gate, most first, Monday-first. */
  hardDays: string[];
}
const pct = (a: number, b: number) => (b ? a / b : 0);

/** The weekly survey — over the last eight weeks, from what was marked. "Early read" under thirty entries. */
export function nightRide(watches: Watch[], wall: WallState, today: string): Ride {
  const from = addDays(today, -55);
  const ms = flatMarks(watches, from, today);
  const nights = sealedOnly(watches).filter((w) => w.watch_date >= from && w.watch_date <= today);
  const held = (xs: FlatMark[]) => xs.filter((m) => m.verdict === "held").length;

  const pw = ms.filter((m) => m.prayed), pn = ms.filter((m) => !m.prayed);
  const rw = pct(held(pw), pw.length), rn = pct(held(pn), pn.length);
  const prayHead = !ms.length ? "Nothing has come at you on a watch yet."
    : !pw.length ? "You haven’t yet logged prayer before something came."
    : !pn.length ? "So far you’ve prayed before it came every time."
    : rw > rn + 0.1 ? "So far, the days you prayed before it came are the days you held."
    : rn > rw + 0.1 ? "So far, the days you held aren’t the days you prayed first. Look closer."
    : "So far, it’s close either way.";

  const when = mode(ms.map((m) => m.when)), place = mode(ms.map((m) => m.where));
  const byDay = new Map<number, number>(); ms.forEach((m) => byDay.set(m.weekday, (byDay.get(m.weekday) ?? 0) + 1));
  const daysSorted = [...byDay.entries()].sort((a, b) => b[1] - a[1] || a[0] - b[0]);
  const topDays = (daysSorted.length > 1 && daysSorted[1][1] > 1 && daysSorted[1][1] >= daysSorted[0][1] / 2 ? daysSorted.slice(0, 2) : daysSorted.slice(0, 1))
    .sort((a, b) => ((a[0] + 6) % 7) - ((b[0] + 6) % 7)); // read Monday-first
  const days = topDays.length ? { label: topDays.map(([d]) => SHORT_DAYS[d]).join(" · "), count: topDays.reduce((n, [, c]) => n + c, 0) } : null;
  const whereHead = !ms.length ? "Nothing marked yet."
    : `${when ? WHENS_PL[when[0]] : ""}, ${place ? placeOf(place[0]) : ""}${topDays.length ? `, ${list(topDays.map(([d]) => DAY_NAMES[d] + "s"))}` : ""}.`;

  const weeks = [7, 6, 5, 4, 3, 2, 1, 0].map((w) => (w === 0 ? "now" : `−${w}`));
  const rows = wall.gates.map((g) => ({
    gate: g,
    cells: [7, 6, 5, 4, 3, 2, 1, 0].map((w) => {
      const end = addDays(today, -7 * w), start = addDays(end, -6);
      const at = ms.filter((m) => m.gate === g.key && m.date >= start && m.date <= end);
      return [held(at), at.length - held(at)] as [number, number];
    }),
  }));
  const withThrough = rows.map((r) => ({ r, weeks: r.cells.filter(([, t]) => t > 0).length, active: r.cells.filter(([h, t]) => h + t > 0).length }))
    .sort((a, b) => b.weeks - a.weeks);
  const worst = withThrough[0];
  const heatHead = !ms.length ? "Nothing to read yet."
    : !worst.weeks ? "Every gate has held, week by week."
    : worst.weeks === worst.active && worst.active >= 2 ? `The ${worst.r.gate.name} hasn’t had a clean week yet.`
    : `The ${worst.r.gate.name} has given way most often.`;

  const foes = foeStats(watches, today);
  const up = foes.filter((f) => f.trend === "up").slice(0, 2), down = foes.filter((f) => f.trend === "down").slice(0, 2);
  const movesHead = !up.length && !down.length ? "Nothing is moving much yet."
    : `${Spell(up.length)} rising, ${spell(down.length)} falling.`;

  const fw = ms.filter((m) => m.fasted), fn = ms.filter((m) => !m.fasted);
  const fastedNights = nights.filter((w) => w.fasted).length;

  // The days it got through at the open gate — the "hardest days", not the days anything came.
  const weak = weakestGate(wall, today);
  const th = ms.filter((m) => m.gate === weak.key && m.verdict === "through");
  const thDays = [...th.reduce((c, m) => c.set(m.weekday, (c.get(m.weekday) ?? 0) + 1), new Map<number, number>()).entries()]
    .sort((a, b) => b[1] - a[1] || a[0] - b[0]).slice(0, 2).sort((a, b) => ((a[0] + 6) % 7) - ((b[0] + 6) % 7));

  let read: Ride["read"] = null;
  if (ms.length) {
    const lines: string[] = [];
    const strong = wall.gates.filter((g) => g.key !== weak.key && g.through14 === 0 && g.held14 > 0).sort((a, b) => b.held14 - a.held14)[0];
    if (strong) lines.push(`The ${strong.name} gate is holding — nothing has got through there in two weeks, and ${spell(strong.held14)} ${plural(strong.held14, "time")} you stood. That is the Lord’s doing.`);
    if (th.length) {
      const w = mode(th.map((m) => m.when))!, p = mode(th.map((m) => m.where))!;
      const np = th.filter((m) => !m.prayed).length;
      lines.push(`The ${weak.name} is your open gate: you’ve marked it ${placeOf(p[0])}, ${whenIn(w[0])}${np === th.length ? ", on days without prayer" : ""}.${np === th.length ? " You don’t need more willpower. You need prayer before you leave the house." : ""}`);
    } else if (!strong) lines.push("Nothing has got through in these weeks. Keep the watch the way you have been.");
    const orders: { label: string; strong?: string; text: string }[] = [];
    if (thDays.length) orders.push({ label: "This week", strong: `${list(thDays.map(([d]) => DAY_NAMES[d] + "s"))}, prayer before anything else.`, text: ` I’ll ask about ${thDays.length === 1 ? "that night" : "those nights"} by name.` });
    else orders.push({ label: "This week", strong: "Prayer before anything else, every morning.", text: "" });
    orders.push({ label: "Drill", strong: weak.ref, text: " until you can say it without looking." });
    read = { lines, orders };
  }

  return {
    marks: ms.length, nights: nights.length, early: ms.length < 30,
    pray: { withN: pw.length, withHeld: held(pw), withoutN: pn.length, withoutHeld: held(pn), head: prayHead },
    where: { head: whereHead, when, place, days },
    heat: { weeks, rows, head: heatHead },
    moves: { up, down, head: movesHead },
    fast: { fastedNights, ready: fw.length >= 4, withN: fw.length, withHeld: held(fw), withoutN: fn.length, withoutHeld: held(fn) },
    read,
    hardDays: thDays.map(([d]) => SHORT_DAYS[d]),
  };
}

/* ───────────────────────── the assembly ───────────────────────── */

export interface Ledger { nights: number; stones: number; repaired: number; verses: number }
export function ledger(wall: WallState, drills: Drill[]): Ledger {
  return { nights: wall.nights, stones: wall.stones, repaired: wall.repairs.length, verses: new Set(drills.filter((d) => d.times_said > 0).map((d) => d.verse_ref)).size };
}
/** Next month's charge, from the weakest gate and the days things come. */
export function monthCharge(wall: WallState, watches: Watch[], today: string): string {
  if (!wall.nights) return "Keep the watch every night, and do nothing else. Let the wall start.";
  const g = weakestGate(wall, today), r = nightRide(watches, wall, today);
  const days = r.where.days && r.marks ? r.where.days.label.split(" · ").map((d) => DAY_NAMES[SHORT_DAYS.indexOf(d)] + "s") : [];
  return `The ${g.name} gate${g.state !== "standing" ? ", until it stands four weeks running" : ""}. ${g.ref} every morning, the watch every night${days.length ? ` — ${list(days)} above all` : ""}.`;
}
