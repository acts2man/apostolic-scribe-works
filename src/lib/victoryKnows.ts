import type { VictoryProfile } from "@/hooks/useVictoryProfile";
import { focusGate, weekRecap, type Walk } from "@/lib/victoryWalk";
import type { Watch } from "@/lib/victoryWall";

/**
 * What Michael knows (owner, 2026-12-20): a breakdown of the member, built only from
 * what victory-teach hands Michael before he answers: the profile the builder draws out
 * (victory_profiles) and their check-ins (victory_watches). Pure, so it can be tested.
 */

const shortDate = (day: string) =>
  new Date(day + "T12:00:00Z").toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" });

/** The profile's list columns are jsonb or text[], so they can be anything. */
function asList(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.map((v) => (typeof v === "string" ? v : v && typeof v === "object" ? String((v as Record<string, unknown>).pattern ?? (v as Record<string, unknown>).name ?? "") : String(v ?? "")))
    .map((v) => v.trim()).filter(Boolean);
}
/** Several lists as one, without repeats. */
function merged(...lists: unknown[]): string[] {
  const seen = new Set<string>(), out: string[] = [];
  for (const l of lists) for (const v of asList(l)) { const k = v.toLowerCase(); if (!seen.has(k)) { seen.add(k); out.push(v); } }
  return out;
}

export interface Area { key: string; title: string; empty: string; prose: { label: string; text: string }[]; chips: string[]; record: string[] }

function walkFacts(p: VictoryProfile | null): string[] {
  if (!p) return [];
  const out: string[] = [];
  if (p.baptized_in_jesus_name === true) out.push("Baptized in Jesus’ name");
  if (p.baptized_in_jesus_name === false) out.push("Not yet baptized in Jesus’ name");
  if (p.filled_with_holy_ghost === true) out.push("Filled with the Holy Ghost");
  if (p.filled_with_holy_ghost === false) out.push("Not yet filled with the Holy Ghost");
  if (p.church_connected === true) out.push(p.church_name?.trim() ? `At ${p.church_name.trim()}` : "Part of a church");
  if (p.church_connected === false) out.push("Not connected to a church right now");
  return out;
}

/** The six areas of the breakdown, in order. */
export function buildAreas(p: VictoryProfile | null, walk: Walk, watches: Watch[], today: string): Area[] {
  const tested = walk.gates.filter((g) => g.held14 + g.slip14 > 0);

  const foes = new Map<string, number>();
  walk.gates.forEach((g) => g.foes.forEach(([f, n]) => foes.set(f, (foes.get(f) ?? 0) + n)));
  const topFoes = [...foes.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4);

  const dealing: string[] = walk.gates.filter((g) => g.slip14 > 0).sort((a, b) => b.slip14 - a.slip14)
    .map((g) => `${g.name}: slipped ${g.slip14} of ${g.held14 + g.slip14} times it was tested in the last two weeks.`);
  if (topFoes.length) dealing.push(`What has come at you most lately: ${topFoes.map(([f, n]) => `${f} (${n})`).join(", ")}.`);

  const strong = walk.gates.filter((g) => g.held14 > 0 && g.slip14 === 0)
    .map((g) => `${g.name}: held every time it was tested in the last two weeks (${g.held14}).`);

  const now: string[] = [];
  if (walk.daysKept > 0) {
    if (walk.todayKept) now.push("You checked in today.");
    else if (walk.lastDay) {
      const gap = Math.round((Date.parse(today + "T00:00:00Z") - Date.parse(walk.lastDay + "T00:00:00Z")) / 86_400_000);
      now.push(`Your last check-in was ${shortDate(walk.lastDay)}${gap >= 3 ? `, ${gap} days ago` : ""}.`);
    }
    const r = weekRecap(watches, today);
    now.push(`This week: prayer on ${r.prayerDays} of 7 days${r.prayerMinutes ? ` (${r.prayerMinutes} minutes)` : ""}, the Word on ${r.wordDays} of 7, fasting on ${r.fastDays}.`);
    if (tested.length) {
      const f = focusGate(walk, today);
      now.push(f.state === "cracked" ? `The gate to guard: the ${f.name}. It is cracked and mending (${f.mend} of 3 held days).` : `The gate to guard: the ${f.name}.`);
    }
    const own = walk.gates.flatMap((g) => g.notes.filter((n) => n.improve?.trim()).map((n) => ({ date: n.date, text: `${g.name}: ${n.improve!.trim()}` })))
      .sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 3);
    own.forEach((o) => now.push(`Your own words for next time, ${shortDate(o.date)}: “${o.text}”`));
  }

  const prose = (label: string, text: string | null | undefined) => (text?.trim() ? [{ label, text: text.trim() }] : []);
  return [
    {
      key: "who", title: "Who you are",
      empty: "He doesn’t know your story yet. Tell him where you come from and how you came to God.",
      prose: [...prose("Your story", p?.background_summary), ...prose("Your walk with God", p?.spiritual_journey)],
      chips: walkFacts(p), record: [],
    },
    {
      key: "season", title: "The season you’re in",
      empty: "Tell him what this season of your life is like right now.",
      prose: prose("", p?.current_season), chips: [], record: [],
    },
    {
      key: "dealing", title: "What you’re dealing with",
      empty: "Nothing recorded yet. Tell him what you are up against, or check in on Today.",
      prose: [], chips: merged(p?.weakness_areas, p?.battle_areas, p?.pain_points, p?.trigger_patterns, p?.recurring_patterns), record: dealing,
    },
    {
      key: "strong", title: "Where you’re strong",
      empty: "Tell him what God has built in you, or keep checking in and it shows here.",
      prose: [], chips: merged(p?.strengths, p?.disciplines), record: strong,
    },
    {
      key: "themes", title: "What keeps coming up",
      empty: "As you talk with him, the themes of your life gather here.",
      prose: [], chips: merged(p?.life_themes, p?.growth_areas, p?.identity_themes, p?.prayer_focuses), record: [],
    },
    {
      key: "now", title: "Where you are right now",
      empty: "From your check-ins. Check in on Today and this fills in.",
      prose: [], chips: [], record: now,
    },
  ];
}

