// Affiliate payouts through Stripe Connect Express (owner, 2026-12-19).
//
// Stripe Connect Express holds each affiliate's bank account and tax details (W-9), so we never
// see or store a tax ID or a bank number, and Stripe can file the 1099-NEC forms.
//
//   status     (member)  is this member's Stripe account ready to receive money? Refreshes
//                        payouts_ready / payouts_status from Stripe.
//   onboard    (member)  creates their Express account if needed and returns Stripe's own
//                        onboarding link (bank + tax details). US affiliates who signed the
//                        current agreement only.
//   dashboard  (member)  a one-time link to their Stripe Express dashboard (payouts, tax forms).
//   run        (admin)   pays every affiliate whose ready-to-pay cash reaches the minimum, one
//                        Stripe transfer each. Refused until credit_settings
//                        referral_payouts_enabled = 1. Safe to run twice: each payout row has its
//                        own idempotency key, and commissions are tied to the payout before the
//                        transfer is sent.
//
// Until Connect is switched on in the Stripe account, onboarding answers 503 connect_not_ready.
// This function never calls a model, so it is not metered.

import Stripe from "https://esm.sh/stripe@18.5.0";
import { requireAdminOrService, requireUser } from "../_shared/auth.ts";
import { viewAsTarget } from "../_shared/viewas.ts";
import { reportServerError } from "../_shared/report.ts";
import { admin, log, stripeClient } from "../_shared/stripe-sync.ts";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-view-as, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
const refuse = (status: number, code: string, error: string) => json({ ok: false, code, error }, status);

type Db = ReturnType<typeof admin>;
const SITE = Deno.env.get("SITE_URL") || "https://getministryos.com";

async function setting(db: Db, key: string, fallback: number): Promise<number> {
  const { data } = await db.from("credit_settings").select("value").eq("key", key).maybeSingle();
  return data?.value ?? fallback;
}

function accountState(acct: Stripe.Account): { ready: boolean; status: string } {
  if (acct.payouts_enabled && acct.capabilities?.transfers === "active") return { ready: true, status: "ready" };
  if (!acct.details_submitted) return { ready: false, status: "onboarding" };
  if ((acct.requirements?.currently_due?.length ?? 0) > 0 || acct.requirements?.disabled_reason) return { ready: false, status: "needs_info" };
  return { ready: false, status: "pending" };
}

async function refresh(stripe: Stripe, db: Db, userId: string, accountId: string) {
  const acct = await stripe.accounts.retrieve(accountId);
  const st = accountState(acct);
  await db.from("referral_affiliates").update({
    payouts_ready: st.ready, payouts_status: st.status, payouts_checked_at: new Date().toISOString(), updated_at: new Date().toISOString(),
  }).eq("user_id", userId);
  return st;
}

function connectNotReady(e: unknown): boolean {
  const m = e instanceof Error ? e.message : String(e);
  return /signed up for Connect|Connect platform|connect.*not enabled|review the responsibilities/i.test(m);
}

/** Pays every affiliate who is owed at least the minimum. Returns what happened, row by row. */
async function runPayouts(stripe: Stripe, db: Db) {
  await db.rpc("referral_release_held");
  const [minCents, version] = await Promise.all([
    setting(db, "referral_min_payout_cents", 5000), setting(db, "referral_agreement_version", 1),
  ]);
  const period = new Date().toISOString().slice(0, 7);
  const { data: owed, error } = await db.from("referral_commissions")
    .select("id, user_id, cash_cents").eq("status", "payable").is("payout_id", null).gt("cash_cents", 0);
  if (error) throw new Error(`commissions: ${error.message}`);
  const byUser = new Map<string, { ids: number[]; cents: number }>();
  for (const c of owed ?? []) {
    const e = byUser.get(c.user_id) ?? { ids: [], cents: 0 };
    e.ids.push(c.id); e.cents += c.cash_cents; byUser.set(c.user_id, e);
  }
  const results: Record<string, unknown>[] = [];
  // Transfers come out of the platform's available Stripe balance. With automatic payouts on,
  // Stripe sweeps that balance to the bank every day, so a run can find nothing left to send.
  // Check first and say so plainly (fix: Stripe → Settings → Payouts → minimum balance).
  const balance = await stripe.balance.retrieve();
  let available = balance.available.find((b: Stripe.Balance.Available) => b.currency === "usd")?.amount ?? 0;
  for (const [userId, due] of byUser) {
    const { data: a } = await db.from("referral_affiliates")
      .select("user_id, status, country, stripe_account_id, payouts_ready, agreement_version").eq("user_id", userId).maybeSingle();
    const skip = (why: string) => results.push({ user_id: userId, cents: due.cents, skipped: why });
    if (!a) { skip("not an affiliate"); continue; }
    if (a.status !== "active") { skip(`affiliate ${a.status}`); continue; }
    if (a.agreement_version !== version) { skip("has not signed the current agreement"); continue; }
    if (a.country !== "US") { skip("cash is US-only"); continue; }
    if (!a.stripe_account_id) { skip("no payout account yet"); continue; }
    if (due.cents < minCents) { skip("below the minimum; carries over"); continue; }
    const st = await refresh(stripe, db, userId, a.stripe_account_id);
    if (!st.ready) { skip(`payout account ${st.status}`); continue; }
    if (due.cents > available) {
      skip(`Stripe balance too low: $${(available / 100).toFixed(2)} available. Keep a minimum balance in Stripe → Settings → Payouts.`);
      continue;
    }

    const { data: payout, error: pe } = await db.from("referral_payouts")
      .insert({ user_id: userId, amount_cents: due.cents, status: "pending", period }).select("id").single();
    if (pe || !payout) { skip(`could not record payout: ${pe?.message}`); continue; }
    // Tie the commissions to this payout first, so a second run cannot pay them again.
    const { data: tied } = await db.from("referral_commissions").update({ payout_id: payout.id })
      .in("id", due.ids).eq("status", "payable").is("payout_id", null).select("id, cash_cents");
    const cents = (tied ?? []).reduce((s, c) => s + c.cash_cents, 0);
    if (cents < minCents) {
      await db.from("referral_commissions").update({ payout_id: null }).eq("payout_id", payout.id);
      await db.from("referral_payouts").delete().eq("id", payout.id);
      skip("changed while paying; try again");
      continue;
    }
    if (cents !== due.cents) await db.from("referral_payouts").update({ amount_cents: cents }).eq("id", payout.id);
    try {
      const transfer = await stripe.transfers.create({
        amount: cents, currency: "usd", destination: a.stripe_account_id,
        description: `MinistryOS affiliate payout ${period}`,
        metadata: { app: "ministry-os", kind: "affiliate_payout", payout_id: String(payout.id), user_id: userId, period },
      }, { idempotencyKey: `mos-affiliate-payout-${payout.id}` });
      await db.from("referral_payouts").update({ status: "paid", stripe_transfer_id: transfer.id }).eq("id", payout.id);
      await db.from("referral_commissions").update({ status: "paid" }).eq("payout_id", payout.id);
      available -= cents;
      results.push({ user_id: userId, cents, paid: true, transfer: transfer.id });
      log("affiliate payout sent", { user: userId, cents, transfer: transfer.id });
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      // Only a clear refusal from Stripe (a 4xx answer) frees the commissions for the next run.
      // A timeout or network error may have sent the money anyway, so the payout stays pending
      // and tied: check the transfer in Stripe before paying it again (launch audit, 2026-12-20).
      const status = (e as { statusCode?: number })?.statusCode ?? 0;
      if (status >= 400 && status < 500) {
        await db.from("referral_payouts").update({ status: "failed" }).eq("id", payout.id);
        await db.from("referral_commissions").update({ payout_id: null }).eq("payout_id", payout.id);
        results.push({ user_id: userId, cents, paid: false, error: msg });
      } else {
        results.push({ user_id: userId, cents, paid: false, unknown: true, payout_id: payout.id,
          error: `${msg} — not confirmed either way; check Stripe → Transfers (metadata payout_id ${payout.id}) before paying again` });
      }
      log("affiliate payout failed", { user: userId, cents, error: msg });
    }
  }
  return results;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  try {
    const body = await req.json().catch(() => ({}));
    const action = String(body?.action || "status");
    if (!Deno.env.get("STRIPE_SECRET_KEY")) return refuse(503, "payments_not_ready", "Payouts are not switched on yet.");
    const stripe = stripeClient();
    const db = admin();

    if (action === "run") {
      const caller = await requireAdminOrService(req, cors);
      if (!caller.ok) return caller.response;
      if (await viewAsTarget(req)) return refuse(403, "view_only", "Not while viewing as a member.");
      if (await setting(db, "referral_payouts_enabled", 0) !== 1) {
        return refuse(409, "payouts_off", "Affiliate payouts are switched off. Turn them on in Admin → Referrals first.");
      }
      return json({ ok: true, results: await runPayouts(stripe, db) });
    }

    const caller = await requireUser(req, cors);
    if (!caller.ok) return caller.response;
    const viewed = await viewAsTarget(req);
    const userId = viewed ?? caller.userId!;
    const { data: a } = await db.from("referral_affiliates")
      .select("user_id, status, country, stripe_account_id, agreement_version").eq("user_id", userId).maybeSingle();
    if (!a) return refuse(404, "not_affiliate", "Join the affiliate program first.");

    if (action === "status") {
      if (!a.stripe_account_id) return json({ ok: true, ready: false, status: null });
      const st = await refresh(stripe, db, userId, a.stripe_account_id);
      return json({ ok: true, ...st });
    }
    if (viewed) return refuse(403, "view_only", "Payout details belong to the member. They set them up themselves.");

    if (action === "onboard") {
      if (a.status !== "active") return refuse(403, "not_active", "Your affiliate link is paused. Please contact us through Help.");
      if (a.country !== "US") return refuse(403, "us_only", "Cash payouts are for US bank accounts only for now. Your rewards come as credits.");
      if (a.agreement_version !== await setting(db, "referral_agreement_version", 1)) {
        return refuse(409, "sign_agreement", "Please sign the current affiliate agreement first.");
      }
      let accountId = a.stripe_account_id as string | null;
      try {
        if (!accountId) {
          const { data: u } = await db.auth.admin.getUserById(userId);
          const acct = await stripe.accounts.create({
            type: "express", country: "US", email: u?.user?.email ?? undefined,
            capabilities: { transfers: { requested: true } },
            business_type: "individual",
            business_profile: { product_description: "Refers members to MinistryOS (affiliate)", mcc: "7399" },
            metadata: { app: "ministry-os", user_id: userId },
          }, { idempotencyKey: `mos-affiliate-account-${userId}` });
          accountId = acct.id;
          await db.from("referral_affiliates").update({ stripe_account_id: accountId, payouts_status: "onboarding", updated_at: new Date().toISOString() }).eq("user_id", userId);
        }
        const link = await stripe.accountLinks.create({
          account: accountId, type: "account_onboarding",
          refresh_url: `${SITE}/account/referrals?payouts=retry`,
          return_url: `${SITE}/account/referrals?payouts=done`,
        });
        return json({ ok: true, url: link.url });
      } catch (e) {
        if (connectNotReady(e)) return refuse(503, "connect_not_ready", "Bank payouts are being switched on. Your earnings are recorded and kept for you.");
        throw e;
      }
    }

    if (action === "dashboard") {
      if (!a.stripe_account_id) return refuse(404, "no_account", "Set up payouts first.");
      const link = await stripe.accounts.createLoginLink(a.stripe_account_id);
      return json({ ok: true, url: link.url });
    }

    return refuse(400, "bad_action", "Unknown action.");
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    log("affiliate-payouts error", { error: msg });
    await reportServerError("affiliate-payouts", e, {}).catch(() => {});
    return refuse(500, "error", "Something went wrong. Please try again.");
  }
});
