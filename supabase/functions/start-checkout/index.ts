// Checkout first, account second (owner, 2026-12-16).
//
// Someone without an account picks Believer or Minister on the checkout page,
// gives their name and email, and goes straight to Stripe Checkout. A card is
// always taken, also for the 7-day trial, so billing carries on without a break
// when the trial ends (a trial that somehow ends with no card is cancelled, not
// left unpaid). After paying they come back to /checkout/complete and set a
// password (finish-signup), which creates the account and ties the subscription
// to it.
//
// Signed-in members use create-checkout instead. Called with the public key, so
// it trusts nothing from the body beyond the plan, the add-on and the contact
// details, and Stripe Checkout itself collects and checks the card.

import { siteOrigin } from "../_shared/site-origin.ts";
import { reportServerError } from "../_shared/report.ts";
import { normalizeReferralCode, normalizeReferralChannel } from "../_shared/referral-math.ts";
import {
  admin, claimSkool, emailHadSubscription, findUserIdByEmail, log, normalizeBilling, paymentsReady, planPriceId,
  readSkoolClaim, SKOOL_BAD, SKOOL_NOTE, skoolCoupon, stripeClient, trialCheckoutSettings, trialDays, victoryPriceId,
} from "../_shared/stripe-sync.ts";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
const refuse = (status: number, code: string, error: string) => json({ ok: false, code, error }, status);

const sha256 = async (s: string) =>
  Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))).map((b) => b.toString(16).padStart(2, "0")).join("");

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  if (req.method !== "POST") return refuse(405, "method", "Not allowed.");
  try {
    const body = await req.json().catch(() => ({}));
    const plan = String(body?.plan ?? "");
    const victory = body?.victory !== false;
    // The Skool members' page (/skool/<code>): 30% off, monthly plans only.
    const skool = readSkoolClaim(body?.skool);
    const billing = skool ? "month" : normalizeBilling(body?.billing);
    const email = String(body?.email ?? "").trim().toLowerCase().slice(0, 254);
    const name = String(body?.name ?? "").trim().slice(0, 120);
    // Referral program: the code from a referral link or the code box (checked by the webhook).
    const referral = normalizeReferralCode(body?.referral_code);
    const referralMeta: Record<string, string> = referral
      ? { referral_code: referral, referral_source: body?.referral_source === "code" ? "code" : "link",
          ...(normalizeReferralChannel(body?.referral_channel) ? { referral_channel: normalizeReferralChannel(body?.referral_channel) } : {}) } : {};

    if (!paymentsReady()) return refuse(503, "payments_not_ready", "Payments are not switched on yet. Please check back very soon.");
    if (plan !== "believer" && plan !== "minister") return refuse(400, "bad_plan", "Choose Believer or Minister.");
    if (!EMAIL.test(email)) return refuse(400, "bad_email", "Please enter a valid email address.");
    if (!name) return refuse(400, "bad_name", "Please enter your name.");

    if (skool === "bad") return refuse(400, "bad_skool", SKOOL_BAD);

    const db = admin();
    // Public endpoint that makes Stripe customers and says whether an email has an account: limited per
    // address and per email, with a ceiling for everyone together. If the check itself fails, carry on.
    const ip = req.headers.get("cf-connecting-ip") || (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "unknown";
    const hits = await Promise.all([
      db.rpc("rate_limit_hit", { p_key: `checkout:ip:${await sha256(ip)}`, p_max: 30, p_window_seconds: 3600 }),
      db.rpc("rate_limit_hit", { p_key: `checkout:email:${await sha256(email)}`, p_max: 10, p_window_seconds: 3600 }),
      db.rpc("rate_limit_hit", { p_key: "checkout:all", p_max: 500, p_window_seconds: 3600 }),
    ]);
    if (hits.some((h) => !h.error && h.data === false)) {
      return refuse(429, "rate_limited", "Too many tries just now. Please wait a little and try again.");
    }
    if (await findUserIdByEmail(db, email)) {
      return refuse(409, "account_exists", "There is already an account with this email. Sign in, and choose your plan from there.");
    }

    const stripe = stripeClient();
    const planPrice = planPriceId(plan, billing);
    if (!planPrice) return refuse(503, "yearly_not_ready", "Yearly billing isn't open yet. Choose monthly for now; you can switch to yearly later.");
    const lineItems = [{ price: planPrice, quantity: 1 }];
    if (victory) {
      const v = victoryPriceId(billing);
      if (!v) return refuse(503, "victory_not_ready", "Walk in Victory can't be added yet. Turn it off to continue.");
      lineItems.push({ price: v, quantity: 1 });
    }

    let skoolMeta: Record<string, string> = {};
    if (skool) {
      const claim = await claimSkool(db, skool, null, email);
      if (!claim.ok) return refuse(409, `skool_${claim.reason}`, claim.message);
      skoolMeta = { skool: "1", skool_member: claim.id };
    }

    // One Stripe customer per email; the trial is once per person.
    const found = await stripe.customers.list({ email, limit: 1 });
    const customer = found.data[0] ?? await stripe.customers.create({ email, name, metadata: { app: "ministry-os" } });
    const days = (await emailHadSubscription(stripe, email)) ? 0 : await trialDays(db);
    const t = trialCheckoutSettings(days, billing);

    const origin = siteOrigin(req);
    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      customer: customer.id,
      line_items: lineItems,
      payment_method_collection: t.payment_method_collection,
      // Stripe takes either a set discount or a promotion-code box, not both.
      ...(skool ? { discounts: [{ coupon: await skoolCoupon(stripe) }] } : { allow_promotion_codes: true }),
      billing_address_collection: "auto",
      metadata: { flow: "checkout_first", plan, billing, victory: String(victory), name, ...referralMeta },
      subscription_data: { metadata: { flow: "checkout_first", plan, billing, ...referralMeta, ...skoolMeta }, ...t.subscription },
      custom_text: { submit: { message: t.submitMessage + (skool ? SKOOL_NOTE : "") } },
      success_url: `${origin}/checkout/complete?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: skool ? `${origin}/skool/${skool.code}?cancelled=1` : `${origin}/checkout/${plan}?victory=${victory ? 1 : 0}&billing=${billing}&cancelled=1`,
    });

    log("checkout-first session", { session: session.id, plan, billing, victory, trialDays: days });
    return json({ ok: true, url: session.url });
  } catch (err) {
    console.error("[start-checkout] failed:", err instanceof Error ? err.message : err);
    await reportServerError("start-checkout", err, {});
    return refuse(500, "failed", "Checkout could not be started. Nothing was charged. Please try again.");
  }
});
