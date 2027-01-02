// A member's plan, changed from inside the app.
//
// New subscriptions start in Stripe Checkout (create-checkout). Once a member pays,
// every later change happens here, on the subscription they already have, so Stripe
// prorates it and nobody ends up with two subscriptions:
//
//   ready    (anyone)  are payments switched on yet? Until the Stripe key and plan
//                      prices are set, every billing screen shows "coming soon".
//   status            plan, Walk in Victory, trial, renewal, cancellation.
//   preview  {plan, victory, billing}  what the change costs today and each period after.
//   change   {plan, victory, billing}  Believer <-> Minister, Walk in Victory on or off,
//                      monthly -> yearly (two months free; owner, 2026-12-19).
//                      Moving up is charged now for the rest of the period (prorated)
//                      and the extra credits are added at once; moving down takes
//                      effect now and the unused part comes off the next bill.
//                      Yearly -> monthly is refused: payments are final, so a yearly
//                      plan runs its year (cancel renewal, then choose monthly).
//   cancel / resume    stop at the end of the paid month, or undo that.
//
// The subscriptions row and credits are written by the same code the webhook
// uses (_shared/stripe-sync.ts); grants are idempotent per invoice, so the webhook
// arriving afterwards changes nothing.

import Stripe from "https://esm.sh/stripe@18.5.0";
import { viewAsTarget } from "../_shared/viewas.ts";
import { requireUser } from "../_shared/auth.ts";
import { centsAfterOff } from "../_shared/discount.ts";
import { reportServerError } from "../_shared/report.ts";
import {
  ACTIVE_STATES, admin, type Billing, claimByEmail, grantForInvoice, hasSkoolDiscount, lastingPercentOff, log, normalizeBilling, paymentsReady, planPriceId,
  priceMeta, stripeClient, syncSubscription, toIso, victoryPriceId, yearlyReady,
} from "../_shared/stripe-sync.ts";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-view-as, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
const refuse = (status: number, code: string, error: string, extra: Record<string, unknown> = {}) =>
  json({ ok: false, code, error, ...extra }, status);

const NOT_READY = "Payments are not switched on yet. Your plan stays as it is, and you can change it here as soon as they are.";
const RANK: Record<string, number> = { free: 0, believer: 1, minister: 2 };
type PaidPlan = "believer" | "minister";

/** The plan item and the Walk in Victory item on a subscription, and how it is billed. */
async function itemsOf(stripe: Stripe, sub: Stripe.Subscription) {
  let planItem: Stripe.SubscriptionItem | null = null;
  let planName: string | null = null;
  let victoryItem: Stripe.SubscriptionItem | null = null;
  for (const it of sub.items?.data ?? []) {
    const id = it.price?.id;
    if (id && (id === victoryPriceId("month") || id === victoryPriceId("year"))) { victoryItem = it; continue; }
    const known = (["believer", "minister"] as const).find((p) => id && (id === planPriceId(p, "month") || id === planPriceId(p, "year")));
    if (known) { planItem = it; planName = known; continue; }
    const meta = await priceMeta(stripe, it.price);
    if (meta.addon === "victory") victoryItem = it;
    else if (meta.plan && !planItem) { planItem = it; planName = meta.plan; }
  }
  const billing: Billing = planItem?.price?.recurring?.interval === "year" ? "year" : "month";
  return { planItem, planName, victoryItem, billing };
}

async function unitAmount(stripe: Stripe, priceId: string | undefined): Promise<number> {
  if (!priceId) return 0;
  const p = await stripe.prices.retrieve(priceId);
  return p.unit_amount ?? 0;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  let userId: string | null = null;
  let action = "";
  try {
    const body = await req.json().catch(() => ({}));
    action = String(body?.action ?? "status");

    if (action === "ready") {
      return json({
        ok: true,
        payments_ready: paymentsReady(),
        victory_ready: paymentsReady() && !!victoryPriceId(),
        yearly_ready: paymentsReady() && yearlyReady(),
      });
    }

    const caller = await requireUser(req, cors);
    if (!caller.ok) return caller.response;
    userId = caller.userId as string;

    // An admin viewing a member may read that member's plan status, and nothing else.
    const viewed = await viewAsTarget(req);
    if (viewed) {
      if (action !== "status") return refuse(403, "view_only", "You are viewing this member's account, so changing the plan is closed. Exit View As to do it from your own.");
      userId = viewed;
    }

    const db = admin();
    const readRow = async () => (await db.from("subscriptions")
      .select("plan, victory_addon, billing_interval, stripe_customer_id, stripe_subscription_id, current_period_end")
      .eq("user_id", userId).maybeSingle()).data;
    let row = await readRow();
    let dbPlan = String(row?.plan ?? "free");

    if (!paymentsReady()) {
      if (action === "status") {
        return json({
          ok: true, payments_ready: false, plan: dbPlan, victory: !!row?.victory_addon,
          billing: normalizeBilling(row?.billing_interval), yearly_ready: false,
          status: dbPlan === "free" ? "free" : "active", period_end: row?.current_period_end ?? null,
          trial_end: null, cancel_at_period_end: false, has_billing_account: !!row?.stripe_customer_id,
        });
      }
      return refuse(503, "payments_not_ready", NOT_READY);
    }

    const stripe = stripeClient();
    // Someone who paid at /checkout and then signed up the ordinary way (instead of finishing
    // at /checkout/complete) has a subscription under their email that no account owns yet.
    // Attach it, but only to an account whose email is confirmed.
    if (!viewed && !row?.stripe_subscription_id && action === "status") {
      try {
        const { data: who } = await db.auth.admin.getUserById(userId);
        const email = who?.user?.email;
        if (email && who?.user?.email_confirmed_at && await claimByEmail(stripe, db, userId, email)) {
          row = await readRow();
          dbPlan = String(row?.plan ?? "free");
        }
      } catch (e) {
        log("claim by email failed", { user: userId, message: e instanceof Error ? e.message : String(e) });
      }
    }
    let sub: Stripe.Subscription | null = null;
    if (row?.stripe_subscription_id) {
      try {
        sub = await stripe.subscriptions.retrieve(row.stripe_subscription_id, { expand: ["discounts"] });
        if (!ACTIVE_STATES.has(sub.status)) sub = null;
      } catch (e) {
        log("subscription lookup failed", { user: userId, message: e instanceof Error ? e.message : String(e) });
        sub = null;
      }
    }

    if (action === "status") {
      const item = sub?.items?.data?.[0] as (Stripe.SubscriptionItem & { current_period_end?: number }) | undefined;
      const billing: Billing = sub ? (await itemsOf(stripe, sub)).billing : normalizeBilling(row?.billing_interval);
      return json({
        ok: true, payments_ready: true, victory_ready: !!victoryPriceId(), yearly_ready: yearlyReady(),
        plan: dbPlan, victory: !!row?.victory_addon, billing,
        status: sub ? sub.status : "free",
        trial_end: sub?.status === "trialing" ? toIso(sub.trial_end) : null,
        period_end: toIso(item?.current_period_end) ?? row?.current_period_end ?? null,
        cancel_at_period_end: !!sub?.cancel_at_period_end,
        has_billing_account: !!row?.stripe_customer_id,
        // A founding tester's half price, so the page shows what they really pay.
        percent_off: sub ? lastingPercentOff(sub) : 0,
        // The Skool members' 30%: monthly only, and the date it stops once an admin has ended it.
        skool: !!sub && hasSkoolDiscount(sub),
        skool_full_price_on: sub && hasSkoolDiscount(sub)
          ? (await db.from("skool_members").select("full_price_on").eq("user_id", userId).eq("status", "ending").maybeSingle()).data?.full_price_on ?? null
          : null,
      });
    }

    if (!sub) {
      return refuse(409, "no_subscription", "You don't have a paid plan yet. Choose Believer or Minister to start your 7-day free trial.");
    }

    if (action === "cancel" || action === "resume") {
      const updated = await stripe.subscriptions.update(sub.id, { cancel_at_period_end: action === "cancel" });
      await syncSubscription(stripe, db, updated);
      return json({ ok: true, cancel_at_period_end: updated.cancel_at_period_end });
    }

    if (action !== "preview" && action !== "change") return refuse(400, "bad_action", "That is not something this page can do.");

    {
      const { data: byo } = await db.from("byo_plans").select("active").eq("user_id", userId).maybeSingle();
      if (byo?.active) return refuse(409, "byo_plan", "Your own-key plan is changed by contacting support, so the price stays right.");
    }

    if (sub.status === "past_due") {
      return refuse(409, "past_due", "Your last payment did not go through. Update your card under Billing first, then change your plan.");
    }

    const wantPlan = String(body?.plan ?? "") as PaidPlan;
    if (wantPlan !== "believer" && wantPlan !== "minister") return refuse(400, "bad_plan", "Choose Believer or Minister.");
    const wantVictory = body?.victory === true;

    const { planItem, planName, victoryItem, billing: haveBilling } = await itemsOf(stripe, sub);
    if (!planItem) return refuse(409, "no_plan_item", "We couldn't read your current plan. Please contact support.");

    // How the plan is billed after the change: as now, unless the member chose otherwise.
    const wantBilling: Billing = body?.billing == null ? haveBilling : normalizeBilling(body.billing);
    if (haveBilling === "year" && wantBilling === "month") {
      return refuse(409, "yearly_to_monthly",
        "A yearly plan runs for the year it was paid for, because payments are final. To go monthly, cancel renewal here, and choose a monthly plan when your year ends.");
    }
    if (wantBilling === "year" && hasSkoolDiscount(sub)) {
      return refuse(409, "skool_monthly",
        "Your Skool member price is for monthly plans, and twelve months of it already cost less than the yearly plan. Nothing has changed.");
    }
    const newPlanPrice = planPriceId(wantPlan, wantBilling);
    const vPrice = victoryPriceId(wantBilling);
    if (!newPlanPrice) return refuse(503, "yearly_not_ready", "Yearly billing isn't open yet.");
    if (wantVictory && !vPrice) return refuse(503, "victory_not_ready", "Walk in Victory can't be added yet.");
    const billingChange = wantBilling !== haveBilling;

    // Stripe needs every item on a subscription to share one billing interval, so a move to
    // yearly swaps the Walk in Victory item to its yearly price in the same update.
    const items: Stripe.SubscriptionUpdateParams.Item[] = [];
    if (planName !== wantPlan || billingChange) items.push({ id: planItem.id, price: newPlanPrice });
    if (wantVictory && !victoryItem) items.push({ price: vPrice });
    if (wantVictory && victoryItem && billingChange) items.push({ id: victoryItem.id, price: vPrice });
    if (!wantVictory && victoryItem) items.push({ id: victoryItem.id, deleted: true });
    if (items.length === 0) return json({ ok: true, unchanged: true });

    // Totals per billing period before and after, from the prices themselves. Monthly -> yearly
    // is always a move up (a year costs more than a month), which bills the year now, less the
    // unused part of the month.
    const oldMonthly = (planItem.price?.unit_amount ?? 0) + (victoryItem?.price?.unit_amount ?? 0);
    const newMonthly = (await unitAmount(stripe, newPlanPrice)) + (wantVictory ? await unitAmount(stripe, vPrice) : 0);
    const trialing = sub.status === "trialing";
    const moveUp = billingChange || newMonthly > oldMonthly;
    // Up: bill the rest of this month now. Down: credit the unused part on the next bill.
    // In a trial nothing is charged until the trial ends.
    const proration: Stripe.SubscriptionUpdateParams.ProrationBehavior =
      trialing ? "none" : moveUp ? "always_invoice" : "create_prorations";

    if (action === "preview") {
      let dueNow = 0;
      if (!trialing && moveUp) {
        const customer = typeof sub.customer === "string" ? sub.customer : sub.customer.id;
        const inv = await stripe.invoices.createPreview({
          customer,
          subscription: sub.id,
          subscription_details: { items, proration_behavior: "always_invoice" },
        });
        dueNow = inv.amount_due ?? 0;
      }
      return json({
        // `monthly` is the amount each billing period (a month, or a year when billing is "year").
        ok: true, trialing, move_up: moveUp, due_now: dueNow, monthly: centsAfterOff(newMonthly, lastingPercentOff(sub)), billing: wantBilling,
        currency: planItem.price?.currency ?? "usd",
        from_plan: planName, to_plan: wantPlan, victory: wantVictory,
        rank_change: (RANK[wantPlan] ?? 0) - (RANK[planName ?? "free"] ?? 0),
      });
    }

    // change
    const updated = await stripe.subscriptions.update(sub.id, {
      items,
      proration_behavior: proration,
      // pending_if_incomplete: a declined card leaves the plan as it was. Stripe allows
      // only a few fields with it (not metadata), so metadata is set separately below.
      ...(proration === "always_invoice" ? { payment_behavior: "pending_if_incomplete" as const } : {}),
      expand: ["latest_invoice"],
    });

    // A card that was declined leaves the change pending: nothing moves until it is paid.
    if (updated.pending_update) {
      const inv = updated.latest_invoice as Stripe.Invoice | null;
      return refuse(402, "payment_needed",
        "Your card was declined, so your plan has not changed. Update your card under Billing and try again.",
        { invoice_url: inv && typeof inv === "object" ? inv.hosted_invoice_url ?? null : null });
    }

    if (updated.metadata?.user_id !== userId || updated.metadata?.plan !== wantPlan || updated.metadata?.billing !== wantBilling) {
      await stripe.subscriptions.update(updated.id, { metadata: { ...updated.metadata, user_id: userId, plan: wantPlan, billing: wantBilling } });
      updated.metadata = { ...updated.metadata, user_id: userId, plan: wantPlan, billing: wantBilling };
    }
    await syncSubscription(stripe, db, updated);
    // Credits for a move up: the prorated invoice is paid now, so top up now rather
    // than waiting for the webhook (same invoice id, so it is granted once).
    const inv = updated.latest_invoice as Stripe.Invoice | null;
    if (inv && typeof inv === "object" && inv.status === "paid" && inv.billing_reason === "subscription_update") {
      await grantForInvoice(stripe, db, inv);
    }
    log("plan changed", { user: userId, from: planName, to: wantPlan, victory: wantVictory, billing: wantBilling, proration });
    return json({ ok: true, plan: wantPlan, victory: wantVictory, billing: wantBilling, trialing });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error("[manage-plan] failed:", action, message);
    await reportServerError("manage-plan", err, { action }, userId);
    // Stripe's card errors are written for people; anything else gets a plain line.
    const anyErr = err as { type?: string };
    if (anyErr?.type === "StripeCardError") return refuse(402, "card_error", message);
    return refuse(500, "failed", "Something went wrong changing your plan. Nothing was charged. Please try again.");
  }
});
