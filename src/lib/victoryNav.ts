/**
 * Where "back" goes inside Walk in Victory (owner, 2026-12-20). Every Back in the
 * section goes up within it, and never further than its start (Today). Only a
 * button that says Leave takes the member out.
 *
 * A gate's page goes up to My Wall; every other page goes up to Today; Today has
 * nowhere further up, so from there the only way out is Leave.
 */
export const VICTORY_START = "/victory";

export const inVictory = (path: string) => path === VICTORY_START || path.startsWith(`${VICTORY_START}/`);

export function victoryUp(path: string): { to: string; label: string } | null {
  const p = path.replace(/\/+$/, "") || "/";
  if (!inVictory(p) || p === VICTORY_START) return null;
  if (p.startsWith("/victory/wall/")) return { to: "/victory/wall", label: "My Wall" };
  return { to: VICTORY_START, label: "Today" };
}

/** Where Leave goes: Home, where the rest of MinistryOS starts. */
export const LEAVE_TO = "/dashboard";
