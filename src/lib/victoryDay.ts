/**
 * Walk in Victory: what one day's check-in holds (2026-12-18). No imports, so
 * victoryWall (which reads rows) and victoryWalk (which derives from them) can
 * both use it without importing each other at load time.
 */
export type GateKeyLite = "eyes" | "ears" | "mouth" | "mind" | "company";
export const GATE_KEYS: GateKeyLite[] = ["eyes", "ears", "mouth", "mind", "company"];
export const isGateKey = (s: string | undefined): s is GateKeyLite => !!s && (GATE_KEYS as string[]).includes(s);

export type GateVerdict = "held" | "slip" | "none";
export type Hardness = "easy" | "hard" | "very";
export const HARDNESS: [Hardness, string][] = [["easy", "Easy"], ["hard", "Hard"], ["very", "Very hard"]];

/** One gate on one day, with the notes the person chose to write. */
export interface GateEntry {
  v: GateVerdict;
  foes?: string[];
  /** What came at it, in their words. */
  came?: string;
  hard?: Hardness;
  /** How they held, or what failed. */
  how?: string;
  /** How to make it better next time. */
  improve?: string;
}
export type DayGates = Partial<Record<GateKeyLite, GateEntry>>;

export type PrayerQuality = "hard" | "steady" | "strong";
export const PRAYER_QUALITY: [PrayerQuality, string][] = [["hard", "Hard to press in"], ["steady", "Steady"], ["strong", "Strong"]];
export interface PrayerDetail { quality?: PrayerQuality; impact?: string; heard?: string }
export interface WordDetail { impact?: string; heard?: string }
export interface FastDetail { kind?: string; note?: string }
export const FAST_KINDS = ["Skip a meal", "Sunrise to sunset", "Full day", "Daniel fast"];

const str = (v: unknown, n = 2000) => (typeof v === "string" ? v.slice(0, n) : undefined);
const obj = (v: unknown): Record<string, unknown> => (v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {});

/** Reads the stored `gates` jsonb, dropping anything malformed. */
export function readGates(raw: unknown): DayGates {
  const o = obj(raw), out: DayGates = {};
  for (const k of GATE_KEYS) {
    const e = obj(o[k]);
    const v = e.v === "held" || e.v === "slip" || e.v === "none" ? e.v : null;
    if (!v) continue;
    const hard = e.hard === "easy" || e.hard === "hard" || e.hard === "very" ? e.hard : undefined;
    out[k] = {
      v,
      foes: Array.isArray(e.foes) ? e.foes.filter((f): f is string => typeof f === "string").slice(0, 8) : undefined,
      came: str(e.came), hard, how: str(e.how), improve: str(e.improve),
    };
  }
  return out;
}
export function readPrayer(raw: unknown): PrayerDetail {
  const o = obj(raw);
  const q = o.quality === "hard" || o.quality === "steady" || o.quality === "strong" ? o.quality : undefined;
  return { quality: q, impact: str(o.impact), heard: str(o.heard) };
}
export const readWord = (raw: unknown): WordDetail => { const o = obj(raw); return { impact: str(o.impact), heard: str(o.heard) }; };
export const readFast = (raw: unknown): FastDetail => { const o = obj(raw); return { kind: str(o.kind, 60), note: str(o.note) }; };

