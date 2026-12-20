import { useState } from "react";
import { ArrowRight, Check, Loader2, Zap } from "lucide-react";
import { toast } from "sonner";
import { PACKS, PLANS, PLAN_RANK, TRIAL, VICTORY_ADDON, fmtCredits, money, planPrice, type PlanId } from "@/data/plans";
import { invokeEdgeFunction, TIMEOUT } from "@/lib/invokeEdgeFunction";
import { messageFromFunctionError } from "@/lib/edgeFunctionError";
import { BEFORE_KEY } from "@/components/credits/TopUpDialog";
import { useCreditStatus } from "@/hooks/useCreditStatus";
import "@/styles/app/plan.css";

/**
 * The foot of My account (owner, 2026-12-20): a member on a lower plan always sees what the
 * next plan up adds (Free: Believer and Minister; Believer: Minister), Walk in Victory if it is
 * not on their plan, and "Need more credits?" with the packs. Names, prices and credits come
 * only from data/plans.ts. Owner and exempt accounts are never shown it.
 */
export function AccountPromo({
  plan, victory, showPlans, viewingAs, onChoose,
}: {
  plan: PlanId;
  victory: boolean;
  /** false on the Plan and billing tab, where the full plan cards already sit above. */
  showPlans: boolean;
  viewingAs: boolean;
  /** Opens Plan and billing with that plan picked. */
  onChoose: (plan: Exclude<PlanId, "free">, victory: boolean) => void;
}) {
  const s = useCreditStatus();
  const [busy, setBusy] = useState<string | null>(null);
  const higher = PLANS.filter((p) => p.id !== "free" && PLAN_RANK[p.id as PlanId] > PLAN_RANK[plan]);
  const addVictory = plan !== "free" && !victory;
  const packs = plan !== "free";
  if (!(showPlans && (higher.length || addVictory)) && !packs) return null;

  async function buy(key: string) {
    setBusy(key);
    try {
      try { sessionStorage.setItem(BEFORE_KEY, String(s.visible ? s.total : 0)); } catch { /* private mode */ }
      const { data, error } = await invokeEdgeFunction<any>("create-checkout", { topup: key }, TIMEOUT.INTERACTIVE);
      if (error) throw error;
      const url = (data as any)?.url;
      if (!url) throw new Error("No checkout URL returned.");
      window.location.href = url;
    } catch (e: any) {
      toast.error(await messageFromFunctionError(e, "Could not start checkout."));
      setBusy(null);
    }
  }

  return (
    <div className="mos-plan mos-promo">
      {showPlans && higher.length > 0 && (
        <div className="mx-stcard mos-promo-up">
          <p className="mx-eyebrow">{plan === "free" ? "Go further" : "Move up"}</p>
          <h3>{plan === "free" ? "Study deeper, or prepare what you preach" : "Prepare what you preach with Minister"}</h3>
          <div className="mos-promo-grid" data-n={higher.length}>
            {higher.map((p) => (
              <div key={p.id} className="mos-plan-card" data-chosen={p.highlight || undefined}>
                <h3>{p.name}</h3>
                <div className="mos-plan-amt"><strong>{money(planPrice(p, false))}</strong><span>/month</span></div>
                <p className="mx-hint">{p.description} · {fmtCredits(p.credits)} credits a month</p>
                <ul>{p.features.filter((f) => !/free trial|^Everything in/i.test(f)).map((f) => <li key={f}><Check />{f}</li>)}</ul>
                <button type="button" className="mx-btn mx-lamp mx-wide" onClick={() => onChoose(p.id as "believer" | "minister", plan === "free" ? true : victory)}>
                  {plan === "free" ? <>Start the {TRIAL.days}-day free trial <ArrowRight /></> : <>Move up to {p.name} <ArrowRight /></>}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {showPlans && addVictory && (
        <div className="mx-stcard mos-promo-row">
          <div>
            <p className="mx-eyebrow">Walk in Victory</p>
            <h3>Add prayer, fasting and the daily walk, with Michael</h3>
            <p className="mx-hint">${VICTORY_ADDON.price} a month, with {fmtCredits(VICTORY_ADDON.credits)} more credits each month.</p>
          </div>
          <button type="button" className="mx-btn mx-lamp" onClick={() => onChoose(plan as "believer" | "minister", true)}>Add Walk in Victory <ArrowRight /></button>
        </div>
      )}

      {packs && (
        <div className="mx-stcard" id="top-up">
          <p className="mx-eyebrow">Credit packs</p>
          <h3>Need more credits?</h3>
          {s.visible && s.level !== "ok" && <p className="mos-pages-acct-lead"><b>{s.level === "empty" ? "You are out of credits." : `Only ${fmtCredits(s.total)} credits left.`}</b> A pack restores spending right away.</p>}
          <p className="mx-hint">A one-off pack adds credits to your plan's own tools and lasts 12 months.{higher.length ? " Moving up a plan gives a bigger monthly allowance." : ""}</p>
          <div className="mos-promo-packs">
            {PACKS.map((p) => (
              <button key={p.key} type="button" className="mos-promo-pack" disabled={!!busy || viewingAs} onClick={() => buy(p.key)}>
                {busy === p.key ? <Loader2 className="mos-pages-spin" /> : <Zap />}
                <b>{fmtCredits(p.credits)} credits</b>
                <span>{money(p.price)}</span>
              </button>
            ))}
          </div>
          {viewingAs && <p className="mx-hint">Buying is closed while you view a member's account.</p>}
        </div>
      )}
    </div>
  );
}
