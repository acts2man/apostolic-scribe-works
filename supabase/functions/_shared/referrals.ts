// Referral program, server side (owner, 2026-12-16). Called from stripe-sync / stripe-webhook.
//
//  attachFromCheckout    a checkout carried referral_code: tie the Stripe customer + subscription
//                        to the referrer (the account may not exist yet: checkout comes first)
//  linkReferralUser      once the account exists, fill referred_user_id (from syncSubscription)
//  referralStatusSync    trialing / ended as the subscription moves
//  recordReferralInvoice a paid invoice: the referrer's commission (cash held 30 days, or credits
//                        at once) and, the first time, the invited member's gift credits
//  reverseReferralForCharge  a chargeback (or full refund): undo that invoice's reward
//
// Every function here is best-effort: it logs and reports its own failures and never throws, so
// a referral problem can never block a plan, a credit grant or a Stripe retry.
import Stripe from "https://esm.sh/stripe@18.5.0";
import type { SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";
import { reportServerError } from "./report.ts";
import { normalizeReferralCode, normalizeReferralChannel, referralBaseCents, referralCashCents, referralCredits } from "./referral-math.ts";

type Db = SupabaseClient;
const log = (step: string, details?: unknown) =>
  console.log(`[referral] ${step}${details ? ` ${JSON.stringify(details)}` : ""}`);

async function safely<T>(what: string, ctx: Record<string, unknown>, fn: () => Promise<T>): Promise<T | null> {
  try {
    return await fn();
  } catch (err) {
    console.error(`[referral] ${what} failed:`, err instanceof Error ? err.message : err);
    await reportServerError(`referral:${what}`, err, ctx);
    return null;
  }
}

type Settings = {
  enabled: boolean; cashRate: number; creditRate: number; holdDays: number; giftCredits: number; paysOnSkool: boolean;
};
async function settings(db: Db): Promise<Settings> {
  const { data } = await db.from("credit_settings").select("key, value").like("key", "referral\\_%");
  const v = (k: string, d: number) => {
    const row = (data ?? []).find((r: { key: string }) => r.key === k) as { value: number } | undefined;
    return row ? Number(row.value) : d;
  };
  return {
    enabled: v("referral_enabled", 0) === 1,
    cashRate: v("referral_cash_rate_pct", 15),
    creditRate: v("referral_credit_rate_pct", 30),
    holdDays: v("referral_hold_days", 30),
    giftCredits: v("referral_gift_credits", 500),
    paysOnSkool: v("referral_pays_on_skool", 1) === 1,
  };
}

async function isStaff(db: Db, userId: string): Promise<boolean> {
  const { data } = await db.rpc("credit_is_exempt", { p_user_id: userId });
  return data === true;
}

const idOf = (x: string | { id: string } | null | undefined) => (typeof x === "string" ? x : x?.id) ?? null;

/** A completed subscription checkout that carried a referral code. */
export async function attachFromCheckout(stripe: Stripe, db: Db, session: Stripe.Checkout.Session, sub: Stripe.Subscription) {
  const code = normalizeReferralCode(session.metadata?.referral_code);
  if (!code) return;
  await safely("attach", { session: session.id }, async () => {
    const s = await settings(db);
    if (!s.enabled) return;
    const { data: aff } = await db.from("referral_affiliates").select("user_id, status").eq("code", code).maybeSingle();
    if (!aff || aff.status !== "active") return log("checkout code not live", { code });
    const referrer = aff.user_id as string;
    const memberId = session.client_reference_id || session.metadata?.user_id || null;
    const customerId = idOf(session.customer as string | Stripe.Customer | null) ?? idOf(sub.customer as string | Stripe.Customer);
    const email = (session.customer_details?.email ?? "").trim().toLowerCase() || null;

    // Self-referral: same account, same email, or the referrer's own Stripe customer.
    const { data: refUser } = await db.auth.admin.getUserById(referrer);
    const { data: refSub } = await db.from("subscriptions").select("stripe_customer_id").eq("user_id", referrer).maybeSingle();
    if (memberId === referrer || (email && email === (refUser?.user?.email ?? "").toLowerCase()) ||
        (customerId && customerId === refSub?.stripe_customer_id)) {
      return log("self-referral refused", { code, session: session.id });
    }
    if (memberId && await isStaff(db, memberId)) return;

    // Already referred (by link at sign-up, or an earlier checkout)? The first referrer stays.
    let existing: { id: string; user_id: string } | null = null;
    if (memberId) {
      const { data } = await db.from("referrals").select("id, user_id").eq("referred_user_id", memberId).maybeSingle();
      existing = data;
    }
    if (!existing && customerId) {
      const { data } = await db.from("referrals").select("id, user_id").eq("stripe_customer_id", customerId).maybeSingle();
      existing = data;
    }
    const status = sub.status === "trialing" ? "trialing" : "signed_up";
    if (existing) {
      if (existing.user_id !== referrer) return log("member already has a referrer; kept", { referral: existing.id });
      await db.from("referrals").update({
        stripe_customer_id: customerId, stripe_subscription_id: sub.id, status, updated_at: new Date().toISOString(),
      }).eq("id", existing.id).in("status", ["signed_up", "trialing", "ended"]);
      return log("referral updated from checkout", { referral: existing.id });
    }
    const { error } = await db.from("referrals").insert({
      user_id: referrer, code, referred_user_id: memberId, referred_email: email,
      stripe_customer_id: customerId, stripe_subscription_id: sub.id,
      source: session.metadata?.referral_source === "code" ? "code" : "link", status,
      channel: normalizeReferralChannel(session.metadata?.referral_channel) || null,
    });
    if (error && !/duplicate/i.test(error.message)) throw new Error(`referrals insert: ${error.message}`);
    log("referral attached at checkout", { code, session: session.id });
  });
}

/** The referral row for a subscription: by subscription, then customer, then the member. */
async function findReferral(db: Db, subId: string | null, customerId: string | null, userId: string | null) {
  const cols = "id, user_id, referred_user_id, stripe_customer_id, stripe_subscription_id, status, gift_granted_at, first_paid_at";
  if (subId) {
    const { data } = await db.from("referrals").select(cols).eq("stripe_subscription_id", subId).limit(1);
    if (data?.[0]) return data[0];
  }
  if (customerId) {
    const { data } = await db.from("referrals").select(cols).eq("stripe_customer_id", customerId).limit(1);
    if (data?.[0]) return data[0];
  }
  if (userId) {
    const { data } = await db.from("referrals").select(cols).eq("referred_user_id", userId).limit(1);
    if (data?.[0]) return data[0];
  }
  return null;
}

/** Once the subscription has an account: fill the referral's member and Stripe ids. */
export async function linkReferralUser(db: Db, sub: Stripe.Subscription, userId: string) {
  await safely("link", { subscription: sub.id, user: userId }, async () => {
    const customerId = idOf(sub.customer as string | Stripe.Customer);
    const r = await findReferral(db, sub.id, customerId, userId);
    if (!r) return;
    const patch: Record<string, unknown> = {};
    if (!r.referred_user_id && r.user_id !== userId) patch.referred_user_id = userId;
    if (!r.stripe_subscription_id) patch.stripe_subscription_id = sub.id;
    if (!r.stripe_customer_id && customerId) patch.stripe_customer_id = customerId;
    if (Object.keys(patch).length === 0) return;
    patch.updated_at = new Date().toISOString();
    const { error } = await db.from("referrals").update(patch).eq("id", r.id);
    if (error && !/duplicate/i.test(error.message)) throw new Error(`referrals link: ${error.message}`);
  });
}

/** Trial started, or the subscription ended: keep the referral's status in step. */
export async function referralStatusSync(db: Db, sub: Stripe.Subscription, active: boolean) {
  await safely("status", { subscription: sub.id }, async () => {
    const now = new Date().toISOString();
    if (!active) {
      await db.from("referrals").update({ status: "ended", updated_at: now })
        .eq("stripe_subscription_id", sub.id).in("status", ["signed_up", "trialing", "active"]);
    } else if (sub.status === "trialing") {
      await db.from("referrals").update({ status: "trialing", updated_at: now })
        .eq("stripe_subscription_id", sub.id).eq("status", "signed_up");
    }
  });
}

/** Card fingerprints on the referrer's own Stripe customer. */
async function referrerFingerprints(stripe: Stripe, db: Db, referrer: string): Promise<Set<string>> {
  const out = new Set<string>();
  const { data } = await db.from("subscriptions").select("stripe_customer_id").eq("user_id", referrer).maybeSingle();
  if (!data?.stripe_customer_id) return out;
  try {
    const pms = await stripe.paymentMethods.list({ customer: data.stripe_customer_id, type: "card", limit: 20 });
    for (const pm of pms.data) if (pm.card?.fingerprint) out.add(pm.card.fingerprint);
  } catch (e) {
    // A customer saved while Stripe was in test mode does not exist in live mode. Without this the
    // whole commission was lost (the error ended the invoice handling); now the card check is skipped.
    if ((e as { code?: string })?.code !== "resource_missing" && !/No such customer/i.test(String((e as Error)?.message ?? e))) throw e;
    log("referrer's stored customer not found; card check skipped", { referrer });
  }
  return out;
}

async function memberFingerprint(stripe: Stripe, sub: Stripe.Subscription): Promise<string | null> {
  const pmId = idOf(sub.default_payment_method as string | Stripe.PaymentMethod | null);
  if (!pmId) return null;
  const pm = await stripe.paymentMethods.retrieve(pmId);
  return pm.card?.fingerprint ?? null;
}

/** A paid subscription invoice of (possibly) a referred member. */
export async function recordReferralInvoice(
  stripe: Stripe, db: Db, invoice: Stripe.Invoice, sub: Stripe.Subscription, userId: string | null,
) {
  await safely("invoice", { invoice: invoice.id, subscription: sub.id }, async () => {
    const s = await settings(db);
    if (!s.enabled) return;
    const customerId = idOf(sub.customer as string | Stripe.Customer);
    const r = await findReferral(db, sub.id, customerId, userId);
    if (!r || r.status === "rejected") return;
    // Joined at the Skool price: no reward and no gift, once the affiliate agreement says so
    // (referral_pays_on_skool = 0). Someone already paying before they joined Skool still counts.
    if (sub.metadata?.skool === "1" && !r.first_paid_at && !s.paysOnSkool) return;
    const referrer = r.user_id as string;
    const now = new Date();

    // Fill ids the referral did not have yet.
    const patch: Record<string, unknown> = {};
    if (r.stripe_subscription_id !== sub.id) patch.stripe_subscription_id = sub.id; // a returning member's new subscription
    if (!r.stripe_customer_id && customerId) patch.stripe_customer_id = customerId;
    if (!r.referred_user_id && userId && userId !== referrer) { patch.referred_user_id = userId; r.referred_user_id = userId; }

    const base = referralBaseCents(invoice as unknown as { amount_paid: number; tax?: number; total_taxes?: { amount: number }[] });
    let status = r.status as string;
    if (base > 0) {
      if (!r.first_paid_at) {
        patch.first_paid_at = now.toISOString();
        // A card the referrer also uses: a person reviews it (a pastor and spouse often share one).
        const [mine, theirs] = await Promise.all([memberFingerprint(stripe, sub), referrerFingerprints(stripe, db, referrer)]);
        status = mine && theirs.has(mine) ? "review" : "active";
        if (status === "review") patch.reject_reason = "same card as the referrer";
      } else if (status !== "review") {
        status = "active";
      }
    }
    if (status !== r.status) patch.status = status;
    if (Object.keys(patch).length) {
      patch.updated_at = now.toISOString();
      const { error } = await db.from("referrals").update(patch).eq("id", r.id);
      if (error) throw new Error(`referrals update: ${error.message}`);
    }
    if (base <= 0) return;

    const { data: aff } = await db.from("referral_affiliates")
      .select("user_id, reward, status, custom_cash_rate_pct, custom_credit_rate_pct").eq("user_id", referrer).maybeSingle();
    const earns = !!aff && aff.status === "active" && !(await isStaff(db, referrer));

    if (earns) {
      const reward = aff!.reward === "cash" ? "cash" : "credits";
      const rate = reward === "cash" ? (aff!.custom_cash_rate_pct ?? s.cashRate) : (aff!.custom_credit_rate_pct ?? s.creditRate);
      const row = {
        user_id: referrer, referral_id: r.id, stripe_invoice_id: invoice.id, base_cents: base, rate_pct: rate, reward,
        cash_cents: reward === "cash" ? referralCashCents(base, rate) : 0,
        credits: reward === "credits" ? referralCredits(base, rate) : 0,
        status: "held",
        available_at: reward === "cash" ? new Date(now.getTime() + s.holdDays * 86400000).toISOString() : null,
      };
      const { error } = await db.from("referral_commissions").insert(row);
      if (error && !/duplicate/i.test(error.message)) throw new Error(`commission insert: ${error.message}`);
      if (!error) log("commission recorded", { invoice: invoice.id, reward, cash: row.cash_cents, credits: row.credits });
    }

    if (status === "review") return; // nothing goes out until a person approves it

    // Credit rewards waiting on this referral (this invoice's, or ones held for review): grant them.
    const { data: waiting } = await db.from("referral_commissions")
      .select("id, user_id, credits, stripe_invoice_id").eq("referral_id", r.id).eq("reward", "credits").eq("status", "held");
    for (const c of waiting ?? []) {
      const { data: lid, error } = await db.rpc("grant_referral_credits", {
        p_user_id: c.user_id, p_credits: c.credits, p_ref: `ref:${c.stripe_invoice_id}`,
      });
      if (error) throw new Error(`grant_referral_credits: ${error.message}`);
      await db.from("referral_commissions").update({ status: "credited", credit_ledger_id: lid }).eq("id", c.id);
    }

    // The invited member's gift, once, on their first paid month.
    if (!r.gift_granted_at && r.referred_user_id && s.giftCredits > 0) {
      const { error } = await db.rpc("grant_referral_credits", {
        p_user_id: r.referred_user_id, p_credits: s.giftCredits, p_ref: `gift:${r.id}`,
      });
      if (error) throw new Error(`gift credits: ${error.message}`);
      await db.from("referrals").update({ gift_granted_at: now.toISOString() }).eq("id", r.id);
      log("gift credits granted", { referral: r.id, credits: s.giftCredits });
    }
  });
}

/** The invoice a charge paid, in the 2025 API (charges no longer carry it directly). */
export async function invoiceForCharge(stripe: Stripe, charge: Stripe.Charge): Promise<string | null> {
  const direct = (charge as unknown as { invoice?: string | { id: string } | null }).invoice;
  if (direct) return idOf(direct);
  const pi = idOf(charge.payment_intent as string | Stripe.PaymentIntent | null);
  if (!pi) return null;
  // deno-lint-ignore no-explicit-any
  const list = await (stripe as any).invoicePayments.list({ payment: { type: "payment_intent", payment_intent: pi }, limit: 1 });
  return idOf(list?.data?.[0]?.invoice ?? null);
}

/** A chargeback or a full refund: the reward for that invoice is undone. */
export async function reverseReferralForCharge(stripe: Stripe, db: Db, charge: Stripe.Charge, reason: string) {
  await safely("reverse", { charge: charge.id, reason }, async () => {
    const invoiceId = await invoiceForCharge(stripe, charge);
    if (!invoiceId) return;
    const { data: c } = await db.from("referral_commissions")
      .select("id, user_id, reward, credits, status").eq("stripe_invoice_id", invoiceId).maybeSingle();
    if (!c || c.status === "reversed" || c.status === "void") return;
    if (c.status === "credited" && c.credits > 0) {
      const { error } = await db.rpc("take_back_referral_credits", {
        p_user_id: c.user_id, p_credits: c.credits, p_ref: `rev:${invoiceId}`,
      });
      if (error) throw new Error(`take_back_referral_credits: ${error.message}`);
    }
    // Cash already paid out is taken off the next payout (phase 2 reads reversed + payout_id).
    await db.from("referral_commissions")
      .update({ status: "reversed", reversed_at: new Date().toISOString(), reverse_reason: reason }).eq("id", c.id);
    log("commission reversed", { invoice: invoiceId, reason });
  });
}
