import { useCredits } from "@/hooks/useCredits";
import { useAuth } from "@/contexts/AuthContext";
import { normalizePlan, TRIAL } from "@/data/plans";

export type CreditLevel = "ok" | "low" | "empty";

/**
 * What the credit pill and the low-balance prompts need: the balance, how full it is,
 * and whether to speak up. Free has no AI, the owner is never charged, and an exempt account
 * has no cap, so none of them sees it.
 */
export function useCreditStatus() {
  const { user } = useAuth();
  const { data: c, isLoading } = useCredits();
  if (!user || isLoading || !c || c.exempt || c.unlimited || normalizePlan(c.plan) === "free") {
    return { visible: false as const, level: "ok" as CreditLevel, total: 0, base: 0, credits: null };
  }
  const total = Math.max(0, Math.floor(Number(c.total) || 0));
  // How big a "full" balance is for this member: the trial grant while trialing, else the plan's month.
  const base = c.trial > 0 ? TRIAL.credits : Math.max(1, Number(c.plan_allowance) || 0);
  const lowAt = Math.max(50, Math.ceil(base * 0.2));
  const level: CreditLevel = total <= 0 ? "empty" : total <= lowAt ? "low" : "ok";
  return { visible: true as const, level, total, base, lowAt, credits: c };
}
