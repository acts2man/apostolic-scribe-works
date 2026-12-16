import { ArrowRight } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { savePlanChoice } from "@/lib/planChoice";
import type { Plan } from "@/data/plans";
import { SIGN_UP } from "./kit";

/** Where a paid plan's button goes, with the card's Walk in Victory switch. */
export function planPageUrl(plan: string, victory: boolean) {
  return `/account/plan?plan=${plan}&victory=${victory ? 1 : 0}`;
}

/**
 * The button on a paid plan card. Signed in: on to "Your plan" with the choice
 * filled in. Signed out: the choice is kept in this browser and they sign up
 * first; "Your plan" offers it again once they are in.
 */
export function ChoosePlan({ plan, victory, className, children }: { plan: Plan; victory: boolean; className: string; children?: React.ReactNode }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const paid = plan.id as "believer" | "minister";
  return (
    <button type="button" className={className} onClick={() => {
      savePlanChoice(paid, victory);
      navigate(user ? planPageUrl(paid, victory) : SIGN_UP, user ? undefined : { state: { plan: paid } });
    }}>
      {children ?? <>{plan.cta} <ArrowRight /></>}
    </button>
  );
}
