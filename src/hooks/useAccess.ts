import { useCredits } from "@/hooks/useCredits";
import { normalizePlan, type PlanId } from "@/data/plans";

/**
 * What the signed-in member's plan opens, for menus, buttons and page guards.
 * The server (spend_credits) is what actually enforces it; this mirrors the same
 * rule so nobody is shown a tool they cannot use.
 *
 *   Free      the Bible Reader (looked up, not generated), notes, Verse Reference
 *   Believer  + the Study Engine, the Study Builder and every study assistant   (no preaching)
 *   Minister  + the Message Builder, sermons, Knowledge Base, voice, topics, illustrations
 *   Walk in Victory: the add-on, on Believer or Minister
 *
 * Owner and admins are exempt on the server and see everything here too.
 * Credit packs only add credits; they never open a tool the plan does not include
 * (owner's decision, 2026-12-15). PACKS_OPEN_EVERY_TOOL must stay in step with
 * spend_credits.
 */
export const PACKS_OPEN_EVERY_TOOL = false;

export type Area = "study" | "preach" | "victory";

export interface Access {
  /** True until the member's plan is known. Hide, don't guess, while loading. */
  loading: boolean;
  plan: PlanId | null;
  study: boolean;
  preach: boolean;
  victory: boolean;
}

export function useAccess(): Access {
  const { data, isLoading, isError } = useCredits();
  if (isLoading) return { loading: true, plan: null, study: false, preach: false, victory: false };
  if (isError || !data) {
    // A failed read should not lock a paying member out of the screens; the
    // server still refuses what their plan does not include.
    return { loading: false, plan: null, study: true, preach: true, victory: true };
  }
  if (data.exempt) return { loading: false, plan: "minister", study: true, preach: true, victory: true };

  const plan = normalizePlan(data.plan);
  const packLive = PACKS_OPEN_EVERY_TOOL && (data.pack ?? 0) > 0
    && (!data.pack_expires_at || new Date(data.pack_expires_at) > new Date());
  const paid = plan === "believer" || plan === "minister";
  return {
    loading: false,
    plan,
    study: paid || packLive,
    preach: plan === "minister" || packLive,
    victory: (paid && !!data.victory_addon) || packLive,
  };
}

/** Which area a route belongs to (for the menus and the guards). null = open to every plan. */
export function areaOf(path: string): Area | null {
  const p = path.split("?")[0];
  if (p === "/study-engine" || /^\/study-builder(\/|$)/.test(p)) return "study";
  if (/^\/(sermons|message-builder|sermon-builder|messages|knowledge|voice-profile|topics|illustrations|manuscript)(\/|$)/.test(p)) return "preach";
  if (/^\/victory(\/|$)/.test(p)) return "victory";
  return null;
}
