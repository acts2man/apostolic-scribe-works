// Victory Walk engine — pure progress math for the five area archetypes.
// No React, no DB: takes a progress object + the action, returns the next
// progress + a restorative outcome the UI turns into grace-oriented copy.
//
// GRACE is non-negotiable here: ladder rungs never demote; streaks get a
// one-period grace before any reset; longest_streak is always preserved.

import {
  differenceInCalendarDays,
  parseISO,
  startOfISOWeek,
  format,
} from "date-fns";

export type Archetype = "ladder" | "daily-vigilance" | "commitment" | "reflection";
export type Cadence = "daily" | "weekly";

export interface LadderProgress {
  current_level: number;
  consistency: number;
  last_practiced_on: string | null;
  total_practices: number;
}
export interface VigilanceProgress {
  current_streak: number;
  longest_streak: number;
  last_practiced_on: string | null;
  total_practices: number;
}
export interface CommitmentMilestone { text: string; at: string }
export interface CommitmentProgress {
  committed: boolean;
  commitment_text: string;
  committed_at: string | null;
  milestones: CommitmentMilestone[];
}
export interface ReflectionProgress {
  cycles_completed: number;
  last_reflected_on: string | null;
}
export type AnyProgress = Record<string, unknown>;

/** "logged" outcomes the UI maps to restorative copy. */
export type Outcome = "first" | "continued" | "grace" | "reset" | "already" | "leveled_up" | "recorded";

export function defaultProgress(archetype: string): AnyProgress {
  switch (archetype) {
    case "ladder":
      return { current_level: 0, consistency: 0, last_practiced_on: null, total_practices: 0 };
    case "daily-vigilance":
      return { current_streak: 0, longest_streak: 0, last_practiced_on: null, total_practices: 0 };
    case "commitment":
      return { committed: false, commitment_text: "", committed_at: null, milestones: [] };
    case "reflection":
      return { cycles_completed: 0, last_reflected_on: null };
    default:
      return {};
  }
}

const dateKey = (d: Date) => format(d, "yyyy-MM-dd");

/** Periods elapsed since `lastISO` for the cadence (0 = same period). */
function periodGap(cadence: Cadence, now: Date, lastISO: string): number {
  const last = parseISO(lastISO);
  if (cadence === "weekly") {
    return Math.round(differenceInCalendarDays(startOfISOWeek(now), startOfISOWeek(last)) / 7);
  }
  return differenceInCalendarDays(now, last);
}

/** True when the last action falls inside the current cadence period (done today / this week). */
export function isSamePeriod(lastISO: string | null | undefined, cadence: Cadence, now: Date = new Date()): boolean {
  if (!lastISO) return false;
  return periodGap(cadence, now, lastISO) <= 0;
}

// ── Ladder ───────────────────────────────────────────────────────────────────
// gap 1 = consecutive → consistency++ ; gap 2 = one period missed → GRACE (hold);
// gap >=3 = more than one missed → reset to 1. Level never changes here.
export function advanceLadderPractice(
  p: LadderProgress,
  cadence: Cadence,
  now: Date = new Date(),
): { progress: LadderProgress; outcome: Outcome } {
  if (!p.last_practiced_on) {
    return {
      progress: { ...p, consistency: 1, total_practices: p.total_practices + 1, last_practiced_on: dateKey(now) },
      outcome: "first",
    };
  }
  const gap = periodGap(cadence, now, p.last_practiced_on);
  if (gap <= 0) return { progress: p, outcome: "already" };

  let consistency = p.consistency;
  let outcome: Outcome;
  if (gap === 1) { consistency = p.consistency + 1; outcome = "continued"; }
  else if (gap === 2) { consistency = p.consistency; outcome = "grace"; }     // hold
  else { consistency = 1; outcome = "reset"; }

  return {
    progress: { ...p, consistency, total_practices: p.total_practices + 1, last_practiced_on: dateKey(now) },
    outcome,
  };
}

/** Step-up is an invitation only — never automatic. */
export function ladderStepUpAvailable(p: LadderProgress, rungCount: number, escalating: boolean): boolean {
  return escalating && p.consistency >= 7 && p.current_level < Math.max(0, rungCount - 1);
}

export function applyLadderStepUp(p: LadderProgress): LadderProgress {
  return { ...p, current_level: p.current_level + 1, consistency: 0 };
}

// ── Daily-vigilance ──────────────────────────────────────────────────────────
// gap 1 = yesterday → continue (++) ; gap 2 = one day missed → GRACE, streak
// holds AND continues (++) ; gap >=3 = 2+ missed → reset to 1. longest preserved.
export function advanceVigilance(
  p: VigilanceProgress,
  now: Date = new Date(),
): { progress: VigilanceProgress; outcome: Outcome } {
  if (!p.last_practiced_on) {
    return {
      progress: { ...p, current_streak: 1, longest_streak: Math.max(p.longest_streak, 1), total_practices: p.total_practices + 1, last_practiced_on: dateKey(now) },
      outcome: "first",
    };
  }
  const gap = differenceInCalendarDays(now, parseISO(p.last_practiced_on));
  if (gap <= 0) return { progress: p, outcome: "already" };

  let streak: number;
  let outcome: Outcome;
  if (gap === 1) { streak = p.current_streak + 1; outcome = "continued"; }
  else if (gap === 2) { streak = p.current_streak + 1; outcome = "grace"; }   // hold + continue
  else { streak = 1; outcome = "reset"; }

  return {
    progress: { ...p, current_streak: streak, longest_streak: Math.max(p.longest_streak, streak), total_practices: p.total_practices + 1, last_practiced_on: dateKey(now) },
    outcome,
  };
}

// ── Reflection (weekly) ──────────────────────────────────────────────────────
export function advanceReflection(
  p: ReflectionProgress,
  now: Date = new Date(),
): { progress: ReflectionProgress; outcome: Outcome } {
  if (p.last_reflected_on) {
    const gap = periodGap("weekly", now, p.last_reflected_on);
    if (gap <= 0) return { progress: p, outcome: "already" };
  }
  return {
    progress: { ...p, cycles_completed: p.cycles_completed + 1, last_reflected_on: dateKey(now) },
    outcome: p.last_reflected_on ? "continued" : "first",
  };
}

/** Weeks since the last reflection (for a gentle, never-shaming nudge). */
export function weeksSinceReflection(p: ReflectionProgress, now: Date = new Date()): number | null {
  if (!p.last_reflected_on) return null;
  return periodGap("weekly", now, p.last_reflected_on);
}

// ── Commitment ───────────────────────────────────────────────────────────────
export function applyCommitment(p: CommitmentProgress, text: string, now: Date = new Date()): CommitmentProgress {
  return { ...p, committed: true, commitment_text: text, committed_at: now.toISOString() };
}
export function applyMilestone(p: CommitmentProgress, text: string, now: Date = new Date()): CommitmentProgress {
  return { ...p, milestones: [...(p.milestones || []), { text, at: now.toISOString() }] };
}

// ── Restorative copy ─────────────────────────────────────────────────────────
// Never "broke / failed / lost". Welcome back, set the guard again.
export function outcomeMessage(outcome: Outcome): string {
  switch (outcome) {
    case "first": return "First step taken. This is the beginning.";
    case "continued": return "Logged. Keep walking — He's with you.";
    case "grace": return "Welcome back — we kept your place. Pick up right where you left off.";
    case "reset": return "Welcome back. Let's set the guard again — a fresh start, no shame.";
    case "already": return "Already done for this season — beautifully consistent.";
    case "leveled_up": return "You've stepped up. Steady as you go.";
    case "recorded": return "Recorded. He honors what's set before Him.";
    default: return "Logged.";
  }
}
