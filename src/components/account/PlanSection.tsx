import LoadFailed from "@/components/LoadFailed";
import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ArrowRight, Check, CreditCard, Loader2, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { PLANS, PLAN_RANK, TRIAL, VICTORY_ADDON, fmtCredits, money as dollars, normalizeBilling, perMonth, planPrice, yearlySaving, type Billing, type PlanId } from "@/data/plans";
import { normalizePlan, planLabel } from "@/data/plans";
import { usePlanActions, usePlanStatus, type PlanPreview } from "@/hooks/usePlanBilling";
import { useCredits } from "@/hooks/useCredits";
import { useFounder } from "@/hooks/useFounder";
import { afterPercentOff } from "@/lib/founder";
import { FounderOfferCard } from "@/components/account/FounderOfferCard";
import { clearPlanChoice, readPlanChoice } from "@/lib/planChoice";
import "@/styles/app/plan.css";

type Paid = "believer" | "minister";

/** What each plan adds to the menus, for the welcome after a change. */
const OPENS: Record<PlanId, string[]> = {
  free: ["The Bible Reader with Greek and Hebrew, search and cross-references", "Verse Reference", "Notes & Workspace"],
  believer: ["The Study Engine, every mode and style", "The Study Builder: your own Bible studies, with handouts", "The study assistant in the Bible Reader", "Verse Reference's written studies"],
  minister: ["The Message Builder", "My sermons and the manuscript editor", "Your Knowledge Base and voice profile", "Topics & Ideas and Illustrations"],
};

const money = (cents: number, ccy = "usd") =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: ccy.toUpperCase() }).format(cents / 100);
const day = (s: string | null | undefined) =>
  s ? new Date(s).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }) : "";
/** A plan's price for one billing period (a month, or a year: two months free). */
const listPrice = (plan: PlanId, victory: boolean, billing: Billing) => planPrice(PLANS.find((x) => x.id === plan), victory, billing);
const per = (b: Billing) => (b === "year" ? "year" : "month");

function VictorySwitch({ on, onChange, disabled, billing }: { on: boolean; onChange: (v: boolean) => void; disabled?: boolean; billing: Billing }) {
  const add = billing === "year" ? VICTORY_ADDON.yearly : VICTORY_ADDON.price;
  return (
    <label className="mos-plan-vs" data-disabled={disabled || undefined}>
      <input type="checkbox" role="switch" checked={on} aria-checked={on} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
      <span className="track" aria-hidden="true"><i /></span>
      <span className="txt"><b>Walk in Victory</b><small>{on ? `Included · +$${add}/${per(billing)}, +${fmtCredits(VICTORY_ADDON.credits)} credits a month` : `Add for $${add}/${per(billing)}`}</small></span>
    </label>
  );
}

function BillingSwitch({ billing, onChange, disabled }: { billing: Billing; onChange: (b: Billing) => void; disabled?: boolean }) {
  return (
    <div className="mos-plan-billing" role="radiogroup" aria-label="Billing">
      <button type="button" role="radio" aria-checked={billing === "month"} data-on={billing === "month" || undefined} disabled={disabled} onClick={() => onChange("month")}>Monthly</button>
      <button type="button" role="radio" aria-checked={billing === "year"} data-on={billing === "year" || undefined} disabled={disabled} onClick={() => onChange("year")}>Yearly <span>2 months free</span></button>
    </div>
  );
}

/**
 * Plan and billing, inside My account (2026-12-20, owner: one place instead of a separate
 * "Your plan" page). Reads ?plan= / ?victory= / ?billing= / ?checkout= from the address, which
 * the old /account/plan links and Stripe's return addresses still carry (they redirect here).
 */
export function PlanSection() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const { data: status, isLoading, error: planError, refetch } = usePlanStatus();
  const { data: credits } = useCredits();
  const { data: founder, error: founderError, isLoading: founderLoading, refetch: refetchFounder } = useFounder();
  const act = usePlanActions();

  const owner = !!credits?.exempt;
  // Exempt account (2026-12-20): an admin set the plan; nothing is billed, so there is nothing to change here.
  const comp = !owner && !!credits?.unlimited;
  const current: PlanId = normalizePlan(status?.plan);
  const currentVictory = !!status?.victory;
  const ready = !!status?.payments_ready;
  const paying = current !== "free";
  // A founding tester who has not subscribed sees their own offer in place of the plan cards. One
  // whose free month ended without a video can still buy a plan the ordinary way, so gets both.
  const founding = !owner && !comp && founder && !founder.subscribed ? founder : null;
  const founderOnly = !!founding && (founding.free || founding.video);
  /** What this member pays: the list price, less a founding tester's half. */
  const priceOf = (plan: PlanId, victory: boolean, b: Billing) => afterPercentOff(listPrice(plan, victory, b), status?.percent_off);
  const pastDue = status?.status === "past_due";
  const currentBilling: Billing = normalizeBilling(status?.billing);
  // The Skool member price is for monthly plans, so yearly is not offered while it is on.
  const skool = !!status?.skool;
  const yearlyOpen = !skool && (!ready || !!status?.yearly_ready);

  // Each paid card's own Walk in Victory switch: the member's current setting on
  // their own plan, otherwise on (the default), or whatever they chose before.
  const saved = useMemo(() => readPlanChoice(), []);
  const asked = (params.get("plan") === "believer" || params.get("plan") === "minister") ? params.get("plan") as Paid : saved?.plan ?? null;
  const askedVictory = params.get("victory") != null ? params.get("victory") === "1" : saved?.victory ?? true;
  const askedBilling: Billing | null = params.get("billing") ? normalizeBilling(params.get("billing")) : saved?.billing ?? null;
  const [pickedBilling, setBilling] = useState<Billing>(askedBilling ?? "month");
  const billing: Billing = skool ? "month" : pickedBilling;
  // A yearly member sees yearly prices; otherwise what they picked on a public page, else monthly.
  useEffect(() => { if (status && !askedBilling) setBilling(currentBilling); }, [!!status, currentBilling]); // eslint-disable-line react-hooks/exhaustive-deps
  const [victoryFor, setVictoryFor] = useState<Record<Paid, boolean>>({ believer: true, minister: true });
  useEffect(() => {
    if (!status) return;
    setVictoryFor({
      believer: asked === "believer" ? askedVictory : current === "believer" ? currentVictory : true,
      minister: asked === "minister" ? askedVictory : current === "minister" ? currentVictory : true,
    });
  }, [status, current, currentVictory, asked, askedVictory]);

  // The confirm step for a change to a paid subscription, with what it costs.
  const [pending, setPending] = useState<{ plan: Paid; victory: boolean; billing: Billing; preview: PlanPreview | null; loading: boolean } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [welcome, setWelcome] = useState<{ plan: PlanId; victory: boolean; added: string[] } | null>(null);
  const chosenRef = useRef<HTMLDivElement | null>(null);
  const confirmRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => { if (pending) confirmRef.current?.scrollIntoView({ behavior: "smooth", block: "center" }); }, [!!pending]); // eslint-disable-line react-hooks/exhaustive-deps

  // Back from Stripe Checkout: wait for the plan to land, then show what it opened.
  const checkout = params.get("checkout");
  const waitingFor = checkout === "success" ? (params.get("plan") as Paid | null) : null;
  const [setupTries, setSetupTries] = useState(0);
  useEffect(() => {
    if (checkout === "cancelled") { toast.info("Checkout cancelled. Nothing was charged."); params.delete("checkout"); setParams(params, { replace: true }); }
  }, [checkout]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (checkout !== "success" || !status) return;
    // A founding tester already had this plan, so wait for the subscription itself to land.
    if (waitingFor && current === waitingFor && !founding) {
      clearPlanChoice();
      setWelcome({ plan: current, victory: currentVictory, added: [...OPENS[current], ...(currentVictory ? ["Walk in Victory"] : [])] });
      void act.refreshAll();
      setParams({ tab: "plan" }, { replace: true });
      return;
    }
    if (setupTries >= 15) return; // ~30s: the webhook is late; say so below
    const t = setTimeout(() => { setSetupTries((n) => n + 1); void refetch(); if (founding) void refetchFounder(); }, 2000);
    return () => clearTimeout(t);
  }, [checkout, status, current, waitingFor, setupTries, !!founding]); // eslint-disable-line react-hooks/exhaustive-deps

  // A plan picked on a public page: bring that card into view.
  useEffect(() => {
    if (asked && status && chosenRef.current) chosenRef.current.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [asked, !!status]); // eslint-disable-line react-hooks/exhaustive-deps

  const fail = (r: { code?: string; message?: string; invoiceUrl?: string | null }, fallback: string) => {
    if (r.code === "payments_not_ready") { toast.info("Payments are not switched on yet. Your choice is saved here for when they are."); return; }
    if (r.code === "already_subscribed") { void refetch(); }
    toast.error(r.message || fallback, r.invoiceUrl ? { action: { label: "Pay invoice", onClick: () => { window.location.href = r.invoiceUrl as string; } } } : undefined);
  };

  async function startCheckout(plan: Paid, victory = victoryFor[plan], b: Billing = billing) {
    setBusy(`checkout-${plan}`);
    const r = await act.checkout(plan, victory, b);
    if (!r.ok) { fail(r, "Checkout could not be started."); setBusy(null); }
  }

  async function askChange(plan: Paid, victory: boolean) {
    const b = billing;
    setPending({ plan, victory, billing: b, preview: null, loading: true });
    const r = await act.preview(plan, victory, b);
    if (!r.ok) { fail(r, "We couldn't work out the price of that change."); setPending(null); return; }
    setPending({ plan, victory, billing: b, preview: r.data ?? null, loading: false });
  }

  async function confirmChange() {
    if (!pending) return;
    setBusy("change");
    const from = current;
    const r = await act.change(pending.plan, pending.victory, pending.billing);
    setBusy(null);
    if (!r.ok) { fail(r, "Your plan was not changed."); return; }
    const added = [
      ...(PLAN_RANK[pending.plan] > PLAN_RANK[from] ? OPENS[pending.plan] : []),
      ...(pending.victory && !currentVictory ? ["Walk in Victory"] : []),
    ];
    setWelcome({ plan: pending.plan, victory: pending.victory, added });
    setPending(null);
    clearPlanChoice();
    await refetch();
  }

  async function setCancel(cancel: boolean) {
    setBusy(cancel ? "cancel" : "resume");
    const r = await act.setCancelled(cancel);
    setBusy(null);
    if (!r.ok) { fail(r, cancel ? "Your plan was not cancelled." : "Your plan could not be resumed."); return; }
    toast.success(cancel ? `Cancelled. You keep ${planLabel(current)} until ${day(status?.period_end)}.` : "Your plan will carry on as before.");
    await refetch();
  }

  async function openBilling() {
    setBusy("billing");
    const r = await act.openBilling();
    if (!r.ok) { fail(r, "The billing page could not be opened."); setBusy(null); }
  }

  if (planError && !status) return <LoadFailed what="your plan" error={planError} onRetry={() => void refetch()} />;
  // Never show a founding tester the full-price cards because their offer could not be read.
  if (founderError && !founder) return <LoadFailed what="your plan" error={founderError} onRetry={() => void refetchFounder()} />;
  if (isLoading || founderLoading || !status) {
    return <div className="mx-stcard"><p className="mos-pages-acct-text mos-pages-busy" role="status"><Loader2 className="mos-pages-spin" /> Loading your plan…</p></div>;
  }

  const statusLine = owner ? "Owner account: everything is included and nothing is billed."
    : comp ? "Exempt account: your plan has no credit limit and nothing is billed."
    : founding?.free ? `Founding tester: free until ${day(founding.free_until)}. Nothing is billed.`
    : !paying ? "Free for good. Reading, looking up and notes never use credits."
    : pastDue ? "Your last payment did not go through. Update your card to keep your plan."
    : status.cancel_at_period_end ? `Cancelled. You keep everything until ${day(status.period_end)}, then move to Free.`
    : status.status === "trialing" && status.trial_end ? `Free trial until ${day(status.trial_end)}. Your card is charged after that unless you cancel.`
    : status.period_end ? `${currentBilling === "year" ? "Billed yearly. " : ""}Renews ${day(status.period_end)}.${currentBilling === "year" && credits?.plan_period_end ? ` Next month's credits arrive ${day(credits.plan_period_end)}.` : ""}` : "";

  return (
    <div className="mos-plan">
        <div>

          {!ready && !owner && !comp && (
            <div className="mos-plan-note" role="status">
              <Sparkles />
              <div><b>Payments are being connected.</b> Choosing and changing plans opens here very soon. Pick the plan you want below and it is kept for you.</div>
            </div>
          )}

          {checkout === "success" && !welcome && (
            <div className="mos-plan-note" role="status">
              <Loader2 className="mos-pages-spin" />
              <div>{setupTries < 15 ? <><b>Thank you.</b> Setting up your plan…</> : <><b>Payment received.</b> Your plan is still being set up. It usually takes a minute; refresh this page shortly.</>}</div>
            </div>
          )}

          {welcome && (
            <div className="mx-stcard mos-plan-welcome">
              <p className="mx-eyebrow">Welcome to {planLabel(welcome.plan)}{welcome.victory ? " with Walk in Victory" : ""}</p>
              <h3>{welcome.added.length ? "Here is what is now in your menu" : "Your plan is updated"}</h3>
              {welcome.added.length > 0 && <ul>{welcome.added.map((a) => <li key={a}><Check />{a}</li>)}</ul>}
              <div className="mx-row"><button type="button" className="mx-btn mx-lamp" onClick={() => navigate("/dashboard")}>Go to your Overview <ArrowRight /></button></div>
            </div>
          )}

          <div className="mx-stcard mos-plan-now">
            <div>
              <p className="mx-eyebrow">Your plan now</p>
              <h3>{owner ? "Owner" : planLabel(current)}{!owner && paying && currentVictory ? " + Walk in Victory" : ""}</h3>
              <p className="mx-hint">{statusLine}</p>
              {skool && !owner && !comp && (
                <p className="mx-hint">{status.skool_full_price_on
                  ? `Your Skool member price is ending. From ${day(status.skool_full_price_on)} your plan is ${dollars(listPrice(current, currentVictory, "month"))} a month.`
                  : `Skool member price: ${status.percent_off}% off ${dollars(listPrice(current, currentVictory, "month"))} while you are a paid member of the community.`}</p>
              )}
            </div>
            {!owner && !comp && paying && !founding && <strong className="mos-plan-price">{dollars(priceOf(current, currentVictory, currentBilling))}<small>/{per(currentBilling)}</small></strong>}
          </div>
        </div>

        {/* Not while a finished checkout is landing: a second press would start a second one. */}
        {founding && checkout !== "success" && <FounderOfferCard founder={founding} ready={ready} busy={!!busy} onStart={(p, v) => startCheckout(p, v, "month")} />}

        {!owner && !comp && !founderOnly && (
          <div>
            {yearlyOpen && <BillingSwitch billing={billing} onChange={setBilling} disabled={!!busy} />}
            <div className="mos-plan-grid">
              {PLANS.map((p) => {
                const id = p.id as PlanId;
                const isPaid = id !== "free";
                const v = isPaid ? victoryFor[id as Paid] : false;
                const here = id === current;
                const chosen = asked === id && !here;
                const changedVictory = here && isPaid && v !== currentVictory;
                const toYearly = paying && currentBilling === "month" && billing === "year";
                // A yearly plan runs its year: payments are final, so it can't step down to monthly mid-year.
                const yearLocked = paying && currentBilling === "year" && billing === "month";
                let button: React.ReactNode = null;
                if (!isPaid) {
                  button = here
                    ? <button className="mx-btn mx-ghost mx-wide" disabled>Your plan</button>
                    : status.cancel_at_period_end
                      ? <button className="mx-btn mx-ghost mx-wide" disabled>Moving here {day(status.period_end)}</button>
                      : <button className="mx-btn mx-ghost mx-wide" disabled={!ready || !!busy} onClick={() => setCancel(true)}>{busy === "cancel" ? <Loader2 className="mos-pages-spin" /> : "Cancel and go back to Free"}</button>;
                } else if (yearLocked) {
                  button = <button className="mx-btn mx-ghost mx-wide" disabled>{here ? "Your plan is yearly" : "Choose Yearly above"}</button>;
                } else if (here) {
                  button = toYearly
                    ? <button className="mx-btn mx-lamp mx-wide" disabled={!ready || !!busy || pastDue} onClick={() => askChange(id as Paid, v)}>Switch to yearly, 2 months free</button>
                    : changedVictory
                    ? <button className="mx-btn mx-lamp mx-wide" disabled={!ready || !!busy || pastDue} onClick={() => askChange(id as Paid, v)}>{v ? "Add Walk in Victory" : "Remove Walk in Victory"}</button>
                    : <button className="mx-btn mx-ghost mx-wide" disabled>Your plan</button>;
                } else if (!paying) {
                  button = <button className="mx-btn mx-lamp mx-wide" disabled={!ready || !!busy} onClick={() => startCheckout(id as Paid)}>
                    {!ready ? "Coming soon" : busy === `checkout-${id}` ? <Loader2 className="mos-pages-spin" /> : <>Start the {TRIAL.days}-day free trial <ArrowRight /></>}
                  </button>;
                } else {
                  const up = PLAN_RANK[id] > PLAN_RANK[current] || toYearly;
                  button = <button className={`mx-btn ${up ? "mx-lamp" : "mx-ghost"} mx-wide`} disabled={!ready || !!busy || pastDue} onClick={() => askChange(id as Paid, v)}>
                    {!ready ? "Coming soon" : <>{PLAN_RANK[id] > PLAN_RANK[current] ? `Move up to ${p.name}` : `Move to ${p.name}`}{toYearly ? " yearly" : ""} <ArrowRight /></>}
                  </button>;
                }
                return (
                  <div key={id} ref={chosen ? chosenRef : undefined} className="mos-plan-card" data-here={here || undefined} data-chosen={chosen || undefined}>
                    {here && <span className="mos-plan-tag">Your plan</span>}
                    {chosen && <span className="mos-plan-tag mos-plan-tag-pick">You picked this</span>}
                    <h3>{p.name}</h3>
                    <div className="mos-plan-amt"><strong>{isPaid ? dollars(priceOf(id, v, billing)) : "$0"}</strong><span>{isPaid ? `/${per(billing)}` : "forever"}</span></div>
                    {isPaid && billing === "year" && <p className="mos-plan-yr">{dollars(perMonth(priceOf(id, v, "year")))} a month, billed yearly · save {dollars(afterPercentOff(yearlySaving(p, v), status.percent_off))}</p>}
                    <p className="mx-hint">{p.description}{isPaid ? ` · ${fmtCredits(p.credits + (v ? VICTORY_ADDON.credits : 0))} credits a month` : ""}</p>
                    {isPaid && <VictorySwitch on={v} onChange={(on) => setVictoryFor((m) => ({ ...m, [id]: on }))} disabled={!!busy} billing={billing} />}
                    <ul>{p.features.filter((f) => !/free trial/i.test(f)).map((f) => <li key={f}><Check />{f}</li>)}</ul>
                    {button}
                  </div>
                );
              })}
            </div>

            {pending && (
              <div ref={confirmRef} className="mx-stcard mos-plan-confirm" role="dialog" aria-label="Confirm your plan change">
                <h3>{planLabel(current)}{currentBilling === "year" ? " yearly" : ""}{currentVictory ? " + Walk in Victory" : ""} → {planLabel(pending.plan)}{pending.billing === "year" ? " yearly" : ""}{pending.victory ? " + Walk in Victory" : ""}</h3>
                {pending.loading || !pending.preview ? (
                  <p className="mx-hint"><Loader2 className="mos-pages-spin" /> Working out the price…</p>
                ) : (
                  <p className="mos-plan-sum">
                    {(() => {
                      const pv = pending.preview;
                      const unit = pv.billing === "year" ? "a year" : "a month";
                      const then = money(pv.monthly, pv.currency);
                      const yearNow = pv.billing === "year" && currentBilling === "month";
                      return pv.trialing
                        ? <>You are in your free trial, so nothing is charged today. From {day(status.trial_end)} it is {then} {unit}.</>
                        : yearNow
                          ? <><b>{money(pv.due_now, pv.currency)} today</b> for the year ahead, less what is left of this month, then {then} a year. Your credits keep coming month by month. Yearly payments are not refundable.</>
                          : pv.move_up
                            ? <><b>{money(pv.due_now, pv.currency)} today</b> for the rest of this {pv.billing === "year" ? "year" : "month"}, then {then} {unit}. The change and the extra credits start straight away.</>
                            : <>Nothing is charged today. The change starts now, the unused part comes off your next bill, and then it is {then} {unit}. Credits you already have stay until your month ends.</>;
                    })()}
                  </p>
                )}
                {PLAN_RANK[pending.plan] < PLAN_RANK[current] && <p className="mx-hint">The Message Builder, your sermons and the Knowledge Base leave your menu. Nothing you wrote is deleted; it is all there again if you move back.</p>}
                {!pending.victory && currentVictory && <p className="mx-hint">Walk in Victory leaves your menu. Your wall and your watches are kept.</p>}
                <div className="mx-row">
                  <button type="button" className="mx-btn mx-lamp" disabled={pending.loading || busy === "change"} onClick={confirmChange}>{busy === "change" ? <Loader2 className="mos-pages-spin" /> : "Confirm the change"}</button>
                  <button type="button" className="mx-btn mx-ghost" disabled={busy === "change"} onClick={() => setPending(null)}>Keep my plan</button>
                </div>
              </div>
            )}

            <div className="mx-stcard">
              <h3>Billing</h3>
              <p className="mx-hint">Your card, receipts and invoices are kept by Stripe. MinistryOS never sees your card number.</p>
              <div className="mx-row">
                <button type="button" className="mx-btn mx-ghost" disabled={!ready || !status.has_billing_account || !!busy} onClick={openBilling}>
                  {busy === "billing" ? <Loader2 className="mos-pages-spin" /> : <CreditCard />} Card and invoices
                </button>
                {paying && status.cancel_at_period_end && (
                  <button type="button" className="mx-btn mx-lamp" disabled={!ready || !!busy} onClick={() => setCancel(false)}>{busy === "resume" ? <Loader2 className="mos-pages-spin" /> : `Keep my ${planLabel(current)} plan`}</button>
                )}
              </div>
            </div>
          </div>
        )}
    </div>
  );
}
