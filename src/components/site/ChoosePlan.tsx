import { ArrowRight } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { savePlanChoice } from "@/lib/planChoice";
import type { Plan } from "@/data/plans";

/** Where a paid plan's button goes, with the card's Walk in Victory switch. */
export function planPageUrl(plan: string, victory: boolean) {
  return `/account/plan?plan=${plan}&victory=${victory ? 1 : 0}`;
}

/** The public checkout page for a plan, where someone without an account starts. */
export function checkoutUrl(plan: string, victory: boolean) {
  return `/checkout/${plan}?victory=${victory ? 1 : 0}`;
}

/**
 * The button on a paid plan card. Signed in: on to "Your plan" with the choice
 * filled in. Signed out: to the plan's checkout page; the account is created after
 * checkout (owner's decision, 2026-12-16).
 */
export function ChoosePlan({ plan, victory, className, children }: { plan: Plan; victory: boolean; className: string; children?: React.ReactNode }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const paid = plan.id as "believer" | "minister";
  return (
    <button type="button" className={className} onClick={() => {
      savePlanChoice(paid, victory);
      navigate(user ? planPageUrl(paid, victory) : checkoutUrl(paid, victory));
    }}>
      {children ?? <>{plan.cta} <ArrowRight /></>}
    </button>
  );
}
