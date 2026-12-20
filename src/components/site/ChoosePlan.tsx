import { ArrowRight } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { savePlanChoice } from "@/lib/planChoice";
import type { Billing, Plan } from "@/data/plans";

const yearParam = (billing: Billing) => (billing === "year" ? "&billing=year" : "");

/** Where a paid plan's button goes, with the card's Walk in Victory switch and billing choice. */
export function planPageUrl(plan: string, victory: boolean, billing: Billing = "month") {
  return `/account?tab=plan&plan=${plan}&victory=${victory ? 1 : 0}${yearParam(billing)}`;
}

/** The public checkout page for a plan, where someone without an account starts. */
export function checkoutUrl(plan: string, victory: boolean, billing: Billing = "month") {
  return `/checkout/${plan}?victory=${victory ? 1 : 0}${yearParam(billing)}`;
}

/**
 * The button on a paid plan card. Signed in: on to My account → Plan and billing with the choice
 * filled in. Signed out: to the plan's checkout page; the account is created after
 * checkout (owner's decision, 2026-12-16).
 */
export function ChoosePlan({ plan, victory, billing = "month", className, children }: { plan: Plan; victory: boolean; billing?: Billing; className: string; children?: React.ReactNode }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const paid = plan.id as "believer" | "minister";
  return (
    <button type="button" className={className} onClick={() => {
      savePlanChoice(paid, victory, billing);
      navigate(user ? planPageUrl(paid, victory, billing) : checkoutUrl(paid, victory, billing));
    }}>
      {children ?? <>{plan.cta} <ArrowRight /></>}
    </button>
  );
}
