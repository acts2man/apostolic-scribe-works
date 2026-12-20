/**
 * The plan someone picked on a public page before they had an account. Signing up
 * goes through an emailed link, so the choice is kept in this browser and offered
 * again on My account → Plan and billing once they are in. Cleared when they check out or dismiss it.
 */
export interface PlanChoice { plan: "believer" | "minister"; victory: boolean; billing: "month" | "year"; at: number }

const KEY = "mos-plan-choice";
const WEEK = 7 * 24 * 60 * 60 * 1000;

export function savePlanChoice(plan: "believer" | "minister", victory: boolean, billing: "month" | "year" = "month") {
  try { localStorage.setItem(KEY, JSON.stringify({ plan, victory, billing, at: Date.now() })); } catch { /* private mode */ }
}

export function readPlanChoice(): PlanChoice | null {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || "null");
    if (!v || (v.plan !== "believer" && v.plan !== "minister") || Date.now() - Number(v.at) > WEEK) return null;
    return { plan: v.plan, victory: v.victory !== false, billing: v.billing === "year" ? "year" : "month", at: Number(v.at) };
  } catch { return null; }
}

export function clearPlanChoice() {
  try { localStorage.removeItem(KEY); } catch { /* nothing to clear */ }
}
