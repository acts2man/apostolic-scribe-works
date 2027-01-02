// Stripe state -> the app's database, shared by stripe-webhook (events from Stripe)
// and manage-plan (changes a member makes in the app), so both write the
// subscriptions row and grant credits the same way. Credit grants are idempotent
// per Stripe invoice id, so a change applied here and again by the webhook is
// counted once.

import Stripe from "https://esm.sh/stripe@18.5.0";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";
import { SKOOL_PERCENT } from "./discount.ts";
import { invoiceForCharge, linkReferralUser, recordReferralInvoice, referralStatusSync } from "./referrals.ts";

export const log = (step: string, details?: unknown) =>
  console.log(`[stripe] ${step}${details ? ` ${JSON.stringify(details)}` : ""}`);

export const STRIPE_API_VERSION = "2025-08-27.basil" as const;

/** How often a plan is billed. Yearly is two months free; its credits still come month by month. */
export type Billing = "month" | "year";
export const normalizeBilling = (b: unknown): Billing => (b === "year" || b === "yearly" ? "year" : "month");

/**
 * Each plan's Stripe price id: STRIPE_PRICE_<PLAN> for monthly, STRIPE_PRICE_<PLAN>_YEARLY for
 * yearly (owner, 2026-12-19). stripe-setup creates them and returns the ids.
 */
export function planPriceId(plan: string, billing: Billing = "month"): string | undefined {
  if (!/^[a-z][a-z0-9_]{0,39}$/.test(plan)) return undefined;
  return Deno.env.get(`STRIPE_PRICE_${plan.toUpperCase()}${billing === "year" ? "_YEARLY" : ""}`) || undefined;
}
export const victoryPriceId = (billing: Billing = "month") =>
  Deno.env.get(billing === "year" ? "STRIPE_PRICE_VICTORY_YEARLY" : "STRIPE_PRICE_VICTORY") || undefined;

/** Whether yearly billing can be offered: both yearly plan prices are set. */
export const yearlyReady = () => !!planPriceId("believer", "year") && !!planPriceId("minister", "year");

/**
 * Whether payments are switched on: the secret key and both plan prices are set.
 * Until then every billing screen says "coming soon" instead of failing.
 */
export function paymentsReady(): boolean {
  return !!Deno.env.get("STRIPE_SECRET_KEY") && !!planPriceId("believer") && !!planPriceId("minister");
}

export function stripeClient(): Stripe {
  return new Stripe(Deno.env.get("STRIPE_SECRET_KEY") || "", { apiVersion: STRIPE_API_VERSION });
}

// Subscription states that keep the paid plan. `past_due` keeps access while
// Stripe retries the card; `unpaid`, `canceled` and `incomplete_expired` end it.
export const ACTIVE_STATES = new Set(["active", "trialing", "past_due"]);

export function admin() {
  return createClient(
    Deno.env.get("SUPABASE_URL") ?? "",
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
}

export function toIso(seconds: number | null | undefined): string | null {
  return typeof seconds === "number" && seconds > 0 ? new Date(seconds * 1000).toISOString() : null;
}

export type Meta = Record<string, string>;

/** Metadata of a price and its product, merged (the price wins). */
export async function priceMeta(stripe: Stripe, price: Stripe.Price | null | undefined): Promise<Meta> {
  if (!price) return {};
  let productMeta: Meta = {};
  const product = price.product;
  if (product && typeof product === "object" && "metadata" in product) {
    productMeta = ((product as Stripe.Product).metadata ?? {}) as Meta;
  } else if (typeof product === "string") {
    productMeta = ((await stripe.products.retrieve(product)).metadata ?? {}) as Meta;
  }
  return { ...productMeta, ...((price.metadata ?? {}) as Meta) };
}

/** The app plan and add-ons a subscription carries, read from Stripe metadata. */
export async function entitlementsFor(stripe: Stripe, sub: Stripe.Subscription): Promise<{ plan: string | null; victory: boolean; byo: boolean; billing: Billing }> {
  let plan: string | null = null;
  let victory = false;
  let byo = false;
  let billing: Billing = "month";
  for (const item of sub.items?.data ?? []) {
    const meta = await priceMeta(stripe, item.price);
    if (meta.plan && !plan) {
      plan = meta.plan;
      billing = item.price?.recurring?.interval === "year" ? "year" : "month";
    }
    if (meta.addon === "victory") victory = true;
    if (meta.byo === "1") byo = true;
  }
  return { plan: plan || sub.metadata?.plan || null, victory, byo, billing };
}

/** Find the app user for a subscription: metadata first, then the stored customer id, then email. */
export async function userFor(
  stripe: Stripe,
  db: ReturnType<typeof admin>,
  sub: Stripe.Subscription,
): Promise<string | null> {
  if (sub.metadata?.user_id) return sub.metadata.user_id;

  const customerId = typeof sub.customer === "string" ? sub.customer : sub.customer?.id;
  if (customerId) {
    const { data } = await db
      .from("subscriptions")
      .select("user_id")
      .eq("stripe_customer_id", customerId)
      .limit(1);
    if (data && data.length > 0) return data[0].user_id as string;

    // Last resort: the customer's email, matched to an auth user.
    const customer = await stripe.customers.retrieve(customerId);
    const email = !("deleted" in customer && customer.deleted) ? (customer as Stripe.Customer).email : null;
    if (email) {
      const id = await findUserIdByEmail(db, email);
      if (id) return id;
    }
  }
  return null;
}

/**
 * Whether a Stripe subscription is one of ours. The live Stripe account is shared with the
 * owner's other business (Reputation Guardians), and the webhook receives its events too.
 * Before 2026-12-20 a cancelled subscription of the other business whose customer email
 * matched a member reset that member to Free, and a refund there cancelled the other
 * business's subscription. Ours carry our metadata (every checkout sets it) or a price whose
 * lookup key starts with "mos_" or whose metadata names a plan, the add-on or own-key.
 */
export function isOurSubscription(sub: Stripe.Subscription): boolean {
  const m = sub.metadata ?? {};
  if (m.user_id || m.plan || m.flow === "checkout_first" || m.app === "ministry-os") return true;
  return (sub.items?.data ?? []).some((it: Stripe.SubscriptionItem) => {
    const pm = (it.price?.metadata ?? {}) as Meta;
    return (it.price?.lookup_key ?? "").startsWith("mos_") || !!pm.plan || pm.addon === "victory" || pm.byo === "1";
  });
}

export async function syncSubscription(stripe: Stripe, db: ReturnType<typeof admin>, sub: Stripe.Subscription) {
  if (!isOurSubscription(sub)) {
    log("not a MinistryOS subscription, ignored", { subscription: sub.id });
    return { matched: false as const };
  }
  const userId = await userFor(stripe, db, sub);
  if (!userId) {
    // Not an error Stripe should retry forever: log loudly for a person to match by hand.
    log("NO MATCHING USER — fix by hand", { subscription: sub.id, customer: sub.customer });
    return { matched: false as const };
  }
  // A deleted account: Stripe still sends the cancellation (delete-account cancels the
  // subscription) after the user is gone. Writing then left an orphan subscriptions row
  // with no owner (found 2026-12-18), so skip it.
  const { data: still, error: lookupErr } = await db.auth.admin.getUserById(userId);
  const gone = !still?.user && (!lookupErr || (lookupErr as { status?: number }).status === 404 || /not found/i.test(lookupErr.message));
  if (gone) {
    log("subscription event for a deleted account, ignored", { subscription: sub.id, user: userId });
    return { matched: false as const };
  }

  const active = ACTIVE_STATES.has(sub.status);
  const ent = active ? await entitlementsFor(stripe, sub) : { plan: "free", victory: false, byo: false, billing: "month" as Billing };
  if (active && !ent.plan) {
    log("NO PLAN METADATA on the price/product — set metadata.plan in Stripe", { subscription: sub.id });
    return { matched: true as const, userId, updated: false };
  }

  // In API 2025-08-27.basil the billing period lives on the subscription item.
  const item = sub.items?.data?.[0] as (Stripe.SubscriptionItem & { current_period_start?: number; current_period_end?: number }) | undefined;
  const anySub = sub as Stripe.Subscription & { current_period_start?: number; current_period_end?: number };
  const periodStart = toIso(item?.current_period_start ?? anySub.current_period_start);
  const periodEnd = toIso(item?.current_period_end ?? anySub.current_period_end);
  const customerId = typeof sub.customer === "string" ? sub.customer : sub.customer?.id ?? null;

  const row = {
    user_id: userId,
    plan: ent.plan,
    victory_addon: ent.victory,
    billing_interval: ent.billing,
    stripe_customer_id: customerId,
    stripe_subscription_id: active ? sub.id : null,
    current_period_start: active ? periodStart : null,
    current_period_end: active ? periodEnd : null,
    updated_at: new Date().toISOString(),
  };

  const { error } = await db.from("subscriptions").upsert(row, { onConflict: "user_id" });
  if (error) throw new Error(`subscriptions upsert failed: ${error.message}`);

  // Referral program: tie a referral made at checkout to this account, and follow trial / end.
  // Best-effort (never throws).
  await linkReferralUser(db, sub, userId);
  await linkSkoolMember(db, sub, userId);
  await referralStatusSync(db, sub, active);

  // Bring-your-own-key plan: live while its platform-fee subscription is. (Only a member an admin has
  // flagged gets the flag; the row is never created here for anyone else.)
  {
    const { data: byoRow } = await db.from("byo_plans").select("user_id, eligible").eq("user_id", userId).maybeSingle();
    if (byoRow?.eligible) {
      const { error: byoErr } = await db.from("byo_plans")
        .update({ active: active && ent.byo, stripe_subscription_id: active && ent.byo ? sub.id : null, updated_at: new Date().toISOString() })
        .eq("user_id", userId);
      if (byoErr) throw new Error(`byo_plans update failed: ${byoErr.message}`);
    }
  }

  if (!active) {
    const { error: endErr } = await db.rpc("end_plan_credits", { p_user_id: userId });
    if (endErr) throw new Error(`end_plan_credits failed: ${endErr.message}`);
  }

  // Believer and Minister start with a 7-day free trial (create-checkout sets it).
  // While Stripe says "trialing", the trial allowance (credit_settings.trial_credits)
  // runs until the trial ends. Idempotent per subscription id.
  // A founding tester who subscribes inside their free month already holds that month's full
  // credits, so their Stripe trial (the days left) adds none.
  if (sub.status === "trialing" && sub.trial_end && sub.metadata?.founder !== "1") {
    const { data: tr, error: trErr } = await db.rpc("grant_trial_credits", {
      p_user_id: userId,
      p_ends_at: toIso(sub.trial_end),
      p_ref: sub.id,
    });
    if (trErr) throw new Error(`grant_trial_credits failed: ${trErr.message}`);
    log("trial credits", { user: userId, result: tr });
  }
  log("subscription synced", { user: userId, plan: ent.plan, victory: ent.victory, billing: ent.billing, status: sub.status });
  return { matched: true as const, userId, updated: true, plan: ent.plan, victory: ent.victory, byo: ent.byo, billing: ent.billing, periodStart, periodEnd };
}

/**
 * The founding testers' half price (owner, 2026-12-27): 50% off, forever, on the MinistryOS
 * plan and Walk in Victory products only. The Stripe account is shared with another business,
 * so the coupon names our products. Created on first use; it has no promotion code, so nobody
 * can type it in.
 */
export const FOUNDER_COUPON = "mos_founder_half_v1";
export const founderCoupon = (stripe: Stripe) => lastingCoupon(stripe, FOUNDER_COUPON, "Founding tester: half price", 50);

/** The Skool members' 30% (owner, 2027-01-02). Monthly plans only; lasts until an admin ends it. */
export const SKOOL_COUPON = "mos_skool_30_v1";
export const skoolCoupon = (stripe: Stripe) => lastingCoupon(stripe, SKOOL_COUPON, `Skool member: ${SKOOL_PERCENT}% off`, SKOOL_PERCENT);

async function lastingCoupon(stripe: Stripe, couponId: string, name: string, percent: number): Promise<string> {
  try {
    return (await stripe.coupons.retrieve(couponId)).id;
  } catch (e) {
    if ((e as { code?: string })?.code !== "resource_missing") throw e;
  }
  const ids = (["month", "year"] as Billing[]).flatMap((b) => [planPriceId("believer", b), planPriceId("minister", b), victoryPriceId(b)])
    .filter((id): id is string => !!id);
  const products = new Set<string>();
  for (const id of ids) {
    const p = (await stripe.prices.retrieve(id)).product;
    products.add(typeof p === "string" ? p : p.id);
  }
  return (await stripe.coupons.create({
    id: couponId, name, percent_off: percent, duration: "forever",
    applies_to: { products: [...products] }, metadata: { app: "ministry-os" },
  })).id;
}

/** Whether a subscription carries the Skool discount. Needs `discounts` expanded. */
export const hasSkoolDiscount = (sub: Stripe.Subscription) =>
  (sub.discounts ?? []).some((d: string | Stripe.Discount) => typeof d === "object" && d.coupon?.id === SKOOL_COUPON);

/** Put a person's subscription on their row in the Skool list (and, once it exists, their account). */
export async function linkSkoolMember(db: ReturnType<typeof admin>, sub: Stripe.Subscription, userId: string | null) {
  const id = sub.metadata?.skool_member;
  if (!id || !ACTIVE_STATES.has(sub.status)) return;
  const { error } = await db.from("skool_members")
    .update({ stripe_subscription_id: sub.id, ...(userId ? { user_id: userId } : {}) }).eq("id", id);
  if (error) throw new Error(`skool_members link failed: ${error.message}`);
  const { error: startErr } = await db.from("skool_members")
    .update({ status: "active", started_at: new Date().toISOString() }).eq("id", id).eq("status", "pending");
  if (startErr) throw new Error(`skool_members start failed: ${startErr.message}`);
}

/** What someone typed on the Skool page, checked. Null when the request isn't from that page. */
export interface SkoolClaim { code: string; name: string; email: string }
export function readSkoolClaim(raw: unknown): SkoolClaim | null | "bad" {
  if (!raw) return null;
  const r = raw as Record<string, unknown>;
  const code = String(r.code ?? "").trim().toLowerCase();
  const name = String(r.name ?? "").replace(/\s+/g, " ").trim().slice(0, 120);
  const email = String(r.email ?? "").trim().toLowerCase().slice(0, 254);
  return name && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) ? { code, name, email } : "bad";
}
export const SKOOL_BAD = "Please enter the name and email you use on Skool.";
export const SKOOL_REASONS: Record<string, string> = {
  bad_link: "This member link isn't active any more. Look for the current one inside the Skool community.",
  founder: "You are a founding tester, and your half price for life is the better deal. It can't be combined with this one, so nothing has changed.",
  own_key: "Your own-key plan already has its own lower price, so the Skool discount can't be added to it.",
  not_billed: "Your account isn't billed, so there is nothing to take the discount off.",
  ended: "Your Skool discount was ended. If you are a member of the community, write to us through Help and we will put it back.",
  skool_used: "That Skool email already has the discount on another account. If that isn't you, write to us through Help.",
};
export async function claimSkool(db: ReturnType<typeof admin>, c: SkoolClaim, userId: string | null, email: string): Promise<{ ok: true; id: string } | { ok: false; reason: string; message: string }> {
  const { data, error } = await db.rpc("skool_claim", {
    p_code: c.code, p_user: userId, p_email: email, p_skool_name: c.name, p_skool_email: c.email,
  });
  if (error) throw new Error(`skool_claim failed: ${error.message}`);
  const r = data as { ok: boolean; id?: string; reason?: string };
  if (r.ok && r.id) return { ok: true, id: r.id };
  return { ok: false, reason: r.reason ?? "", message: SKOOL_REASONS[r.reason ?? ""] ?? "The discount could not be added. Please try again." };
}
/** Said on Stripe's page before they pay. */
export const SKOOL_NOTE = ` Skool member price: ${SKOOL_PERCENT}% off for as long as you are a paid member of the community. If you leave, your plan continues at the normal price, and we email you at least 7 days before.`;

/** The lasting percentage off a subscription (0 for almost everyone). Needs `discounts` expanded. */
export function lastingPercentOff(sub: Stripe.Subscription): number {
  for (const d of sub.discounts ?? []) {
    if (typeof d === "object" && d.coupon?.duration === "forever" && d.coupon.percent_off) return d.coupon.percent_off;
  }
  return 0;
}

/** The monthly allowance for a plan (+ the Victory add-on), from the database. */
export async function allowanceFor(db: ReturnType<typeof admin>, plan: string, victory: boolean): Promise<number> {
  const { data: cat } = await db.from("plan_catalog").select("monthly_credits").eq("plan", plan).maybeSingle();
  let n = (cat?.monthly_credits as number | undefined) ?? 0;
  if (victory) {
    const { data: s } = await db.from("credit_settings").select("value").eq("key", "victory_addon_credits").maybeSingle();
    n += (s?.value as number | undefined) ?? 0;
  }
  return n;
}

/** A paid subscription invoice: grant (or top up) the period's credits. */
export async function grantForInvoice(stripe: Stripe, db: ReturnType<typeof admin>, invoice: Stripe.Invoice) {
  const subRef = (invoice as Stripe.Invoice & { subscription?: string | Stripe.Subscription | null }).subscription
    ?? (invoice as any).parent?.subscription_details?.subscription
    ?? null;
  const subId = typeof subRef === "string" ? subRef : subRef?.id;
  if (!subId) return; // a one-time invoice, not a plan
  const sub = await stripe.subscriptions.retrieve(subId);
  const synced = await syncSubscription(stripe, db, sub);
  if (!synced.matched || !("plan" in synced) || !synced.plan || synced.plan === "free" || !synced.periodEnd) return;
  // The $0 invoice that opens a free trial grants nothing here: the trial credits
  // come from syncSubscription. The first paid invoice after the trial grants the plan.
  if (sub.status === "trialing") return;

  // The bring-your-own-key plan gets a small allowance (for the features that stay on our keys).
  let allowance: number;
  if ("byo" in synced && synced.byo) {
    const { data: s } = await db.from("credit_settings").select("value").eq("key", "byo_credits").maybeSingle();
    allowance = Number(s?.value ?? 250) || 0;
  } else {
    allowance = await allowanceFor(db, synced.plan, !!synced.victory);
  }
  const mode = invoice.billing_reason === "subscription_update" ? "topup" : "reset";
  // A yearly plan is paid for twelve months but its credits come a month at a time: with the
  // period's start as the anchor, grant_plan_credits gives this month's allowance and the
  // following months refill themselves (refresh_plan_credits) until the paid year ends.
  const { data, error } = await db.rpc("grant_plan_credits", {
    p_user_id: synced.userId,
    p_allowance: allowance,
    p_period_end: synced.periodEnd,
    p_mode: mode,
    p_ref: invoice.id,
    p_anchor: "periodStart" in synced ? synced.periodStart : null,
  });
  if (error) throw new Error(`grant_plan_credits failed: ${error.message}`);
  log("plan credits granted", { user: synced.userId, allowance, mode, result: data });

  // Referral program: the referrer's reward for this invoice, and the invited member's gift.
  // Best-effort (never throws); idempotent per invoice.
  await recordReferralInvoice(stripe, db, invoice, sub, synced.userId);
}


/** The auth user with this email, if any. One indexed lookup; a failure throws, because "no account"
 *  is the wrong answer to give a checkout when the question was never asked. */
export async function findUserIdByEmail(db: ReturnType<typeof admin>, email: string): Promise<string | null> {
  const { data, error } = await db.rpc("find_user_id_by_email", { p_email: email });
  if (error) throw new Error(`find_user_id_by_email: ${error.message}`);
  return (data as string | null) ?? null;
}

/** The 7-day trial is once per person: no trial if this email ever had a subscription in Stripe. */
export async function emailHadSubscription(stripe: Stripe, email: string): Promise<boolean> {
  const customers = await stripe.customers.list({ email: email.trim().toLowerCase(), limit: 10 });
  for (const c of customers.data) {
    const subs = await stripe.subscriptions.list({ customer: c.id, status: "all", limit: 1 });
    if (subs.data.length > 0) return true;
  }
  return false;
}

/** Trial length in days from credit_settings (7 unless changed there). */
export async function trialDays(db: ReturnType<typeof admin>): Promise<number> {
  const { data } = await db.from("credit_settings").select("value").eq("key", "trial_days").maybeSingle();
  return Number(data?.value ?? 7) || 0;
}

/**
 * Checkout comes before the account (owner, 2026-12-16). If someone paid and then
 * signed up the ordinary way, or left before setting a password, their
 * subscription has no user yet. This finds a live one under their email that
 * belongs to nobody else and ties it to them. Returns true when it attached one.
 */
export async function claimByEmail(stripe: Stripe, db: ReturnType<typeof admin>, userId: string, email: string): Promise<boolean> {
  const customers = await stripe.customers.list({ email: email.trim().toLowerCase(), limit: 10 });
  for (const c of customers.data) {
    const subs = await stripe.subscriptions.list({ customer: c.id, status: "all", limit: 10 });
    for (const sub of subs.data) {
      if (!ACTIVE_STATES.has(sub.status)) continue;
      const owner = sub.metadata?.user_id;
      if (owner && owner !== userId) continue;
      if (!owner) {
        await stripe.subscriptions.update(sub.id, { metadata: { ...sub.metadata, user_id: userId } });
        sub.metadata = { ...sub.metadata, user_id: userId };
      }
      if (!c.metadata?.user_id) await stripe.customers.update(c.id, { metadata: { ...c.metadata, user_id: userId } });
      await syncSubscription(stripe, db, sub);
      await grantLatestPaid(stripe, db, sub);
      log("claimed subscription by email", { user: userId, subscription: sub.id });
      return true;
    }
  }
  return false;
}

/** Shared Checkout settings for a plan: a card is always taken, even for the free trial. */
export function trialCheckoutSettings(days: number, billing: Billing = "month") {
  const ends = new Date(Date.now() + days * 86400000).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
  // Payments are final (owner's no-refunds rule). A year is paid up front, so say it plainly here.
  const yearly = billing === "year"
    ? " Yearly payments are not refundable; your credits arrive month by month across the year."
    : "";
  return {
    payment_method_collection: "always" as const,
    subscription: days > 0
      ? { trial_period_days: days, trial_settings: { end_behavior: { missing_payment_method: "cancel" as const } } }
      : {},
    submitMessage: days > 0
      ? `Your ${days}-day free trial starts today. You won't be charged until ${ends}. Cancel any time before then from Your plan and you pay nothing.${yearly}`
      : `Your plan starts today and renews ${billing === "year" ? "yearly" : "monthly"}. Cancel any time from Your plan.${yearly}`,
  };
}

// A subscription paid before its account existed: the webhook's invoice.paid found no owner and
// granted nothing. Grant that invoice now (idempotent per invoice, so a repeat does nothing).
export async function grantLatestPaid(stripe: Stripe, db: ReturnType<typeof admin>, sub: Stripe.Subscription) {
  if (sub.status === "trialing") return; // trial credits come from syncSubscription
  const ref = sub.latest_invoice;
  const id = typeof ref === "string" ? ref : ref?.id;
  if (!id) return;
  const inv = await stripe.invoices.retrieve(id);
  if (inv.status === "paid") await grantForInvoice(stripe, db, inv);
}

/**
 * Payments are final (owner, 2026-12-18: there are no refunds; the free trial is the time to decide). If a plan
 * payment is nonetheless reversed (a bank chargeback, or a full refund given by hand in Stripe), the plan ends at
 * once: the subscription is cancelled, and Stripe's customer.subscription.deleted moves the member to Free. A credit
 * pack charge has no subscription and is left alone. Never throws: the webhook must still answer 200.
 */
export async function endPlanForCharge(stripe: Stripe, charge: Stripe.Charge, reason: string) {
  try {
    const invoiceId = await invoiceForCharge(stripe, charge);
    if (!invoiceId) return;
    const invoice = await stripe.invoices.retrieve(invoiceId);
    const subRef = (invoice as Stripe.Invoice & { subscription?: string | Stripe.Subscription | null }).subscription
      // deno-lint-ignore no-explicit-any
      ?? (invoice as any).parent?.subscription_details?.subscription
      ?? null;
    const subId = typeof subRef === "string" ? subRef : subRef?.id;
    if (!subId) return;
    const sub = await stripe.subscriptions.retrieve(subId);
    if (!isOurSubscription(sub)) return; // the other business's subscription: never touch it
    if (sub.status === "canceled" || sub.status === "incomplete_expired") return;
    await stripe.subscriptions.cancel(subId, { cancellation_details: { comment: `payment reversed: ${reason} (${charge.id})` } });
    log("plan ended after reversed payment", { subscription: subId, charge: charge.id, reason });
  } catch (err) {
    log("could not end plan after reversed payment", { charge: charge.id, reason, error: String((err as Error)?.message ?? err) });
  }
}


/**
 * A stored Stripe customer id, if it still exists in the Stripe mode the app is in now.
 * Ids saved while Stripe ran in test mode (before 2026-12-19) do not exist in live mode, and
 * passing one to Checkout or the billing portal fails the whole request. Answers undefined
 * for a missing or deleted customer so callers fall back to a lookup by email or a new one.
 */
export async function usableCustomerId(stripe: Stripe, id: string | null | undefined): Promise<string | undefined> {
  if (!id) return undefined;
  try {
    const c = await stripe.customers.retrieve(id);
    return (c as { deleted?: boolean }).deleted ? undefined : id;
  } catch (e) {
    if ((e as { code?: string })?.code === "resource_missing" || /No such customer/i.test(String((e as Error)?.message ?? e))) {
      log("stored customer not found in this Stripe mode; ignoring it", { customer: id });
      return undefined;
    }
    throw e;
  }
}
