// Starts a Stripe Checkout: a new Believer or Minister subscription (with or
// without Walk in Victory), or a one-time credit pack.
//
// A member who already has a paid plan changes it with manage-plan instead, on the
// subscription they have, so they are never billed twice. Until Stripe is
// connected (no secret key or plan prices) this answers 503 payments_not_ready
// and the app shows "coming soon" rather than an error.
//
// Price ids come from edge-function secrets: STRIPE_PRICE_BELIEVER,
// STRIPE_PRICE_MINISTER, STRIPE_PRICE_VICTORY (each with a _YEARLY twin for yearly
// billing, two months free), STRIPE_TOPUP_PRICE_SMALL/MEDIUM/LARGE
// (stripe-setup creates them and returns the ids).

import { requireUser } from "../_shared/auth.ts";
import { siteOrigin } from "../_shared/site-origin.ts";
import { reportServerError } from "../_shared/report.ts";
import { normalizeReferralCode, normalizeReferralChannel } from "../_shared/referral-math.ts";
import { ACTIVE_STATES, admin, claimSkool, founderCoupon, log, normalizeBilling, paymentsReady, planPriceId, readSkoolClaim, SKOOL_BAD, SKOOL_NOTE, skoolCoupon, stripeClient, trialCheckoutSettings, usableCustomerId, victoryPriceId } from "../_shared/stripe-sync.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
const refuse = (status: number, code: string, error: string) => json({ ok: false, code, error }, status);

const TOPUP_PRICES: Record<string, string | undefined> = {
  small: Deno.env.get("STRIPE_TOPUP_PRICE_SMALL"),
  medium: Deno.env.get("STRIPE_TOPUP_PRICE_MEDIUM"),
  large: Deno.env.get("STRIPE_TOPUP_PRICE_LARGE"),
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  let userId: string | null = null;
  try {
    const caller = await requireUser(req, corsHeaders);
    if (!caller.ok) return caller.response;
    userId = caller.userId as string;

    const { plan, topup, victory, billing: billingRaw, referral_code, referral_source, referral_channel, skool: skoolRaw } = await req.json().catch(() => ({}));
    // The Skool members' page (/skool/<code>): 30% off, monthly plans only.
    const skool = topup ? null : readSkoolClaim(skoolRaw);
    if (skool === "bad") return refuse(400, "bad_skool", SKOOL_BAD);
    const billing = skool ? "month" : normalizeBilling(billingRaw);
    // Referral program: a code from a referral link or the code box (checked by the webhook).
    const referral = normalizeReferralCode(referral_code);
    const referralMeta: Record<string, string> = referral
      ? { referral_code: referral, referral_source: referral_source === "code" ? "code" : "link",
          ...(normalizeReferralChannel(referral_channel) ? { referral_channel: normalizeReferralChannel(referral_channel) } : {}) } : {};
    const isTopup = typeof topup === "string" && topup.length > 0;
    const withVictory = victory !== false;

    if (!paymentsReady()) {
      return refuse(503, "payments_not_ready", "Payments are not switched on yet. You can choose a plan here as soon as they are.");
    }

    const db = admin();
    const { data: authUser } = await db.auth.admin.getUserById(userId);
    const email = authUser?.user?.email;
    if (!email) return refuse(400, "no_email", "Your account has no email address, so a receipt can't be sent. Please contact support.");

    const { data: row } = await db.from("subscriptions")
      .select("plan, stripe_customer_id, stripe_subscription_id").eq("user_id", userId).maybeSingle();
    const currentPlan = String(row?.plan ?? "free");

    const stripe = stripeClient();

    // Reuse the member's Stripe customer: the stored one first, then by email.
    let customerId: string | undefined = await usableCustomerId(stripe, row?.stripe_customer_id);
    if (!customerId) {
      const found = await stripe.customers.list({ email, limit: 1 });
      customerId = found.data[0]?.id;
    }

    let lineItems: { price: string; quantity: number }[];
    let trialDays = 0;
    // A founding tester (owner, 2026-12-27) pays half price for life once their video is in, and
    // nothing before their free month ends. Decided here from the database, never by the browser.
    let founder: { coupon: string; startsAt: number | null } | null = null;
    if (isTopup) {
      const price = TOPUP_PRICES[topup];
      if (!price) return refuse(503, "pack_not_ready", "That credit pack is not available yet.");
      // Packs only add credits to a plan's own tools (owner's decision, 2026-12-15).
      if (currentPlan === "free") {
        return refuse(409, "needs_plan", "Credit packs add credits to a plan's tools. Choose Believer or Minister first; each starts with a 7-day free trial.");
      }
      lineItems = [{ price, quantity: 1 }];
    } else {
      if (plan !== "believer" && plan !== "minister") return refuse(400, "bad_plan", "Choose Believer or Minister.");
      // One subscription per member: someone already paying moves plans in the app.
      if (row?.stripe_subscription_id) {
        try {
          const existing = await stripe.subscriptions.retrieve(row.stripe_subscription_id);
          if (ACTIVE_STATES.has(existing.status)) {
            return refuse(409, "already_subscribed", "You already have a plan. Change it from Your plan instead, and the price is adjusted for the days left.");
          }
        } catch { /* the stored subscription is gone: carry on with a new one */ }
      }
      const planPrice = planPriceId(plan, billing);
      if (!planPrice) return refuse(503, "yearly_not_ready", "Yearly billing isn't open yet. Choose monthly for now; you can switch to yearly later.");
      lineItems = [{ price: planPrice, quantity: 1 }];
      if (withVictory) {
        const v = victoryPriceId(billing);
        if (!v) return refuse(503, "victory_not_ready", "Walk in Victory can't be added yet. Untick it to continue.");
        lineItems.push({ price: v, quantity: 1 });
      }
      // Believer and Minister start with a 7-day free trial, once per person.
      const [{ data: had, error: hadErr }, { data: setting }] = await Promise.all([
        db.rpc("had_plan_trial", { p_user_id: userId }),
        db.from("credit_settings").select("value").eq("key", "trial_days").maybeSingle(),
      ]);
      if (hadErr) log("had_plan_trial failed; no trial offered", { message: hadErr.message });
      if (!hadErr && had === false) trialDays = Number(setting?.value ?? 7) || 0;

      const { data: invite, error: inviteErr } = await db.from("founder_invites")
        .select("free_until, video_received_at").eq("redeemed_by", userId).maybeSingle();
      // Never fall through to full price because this could not be read.
      if (inviteErr) throw new Error(`founder_invites read failed: ${inviteErr.message}`);
      if (invite) {
        const freeUntil = new Date(invite.free_until).getTime();
        if (invite.video_received_at) {
          // Stripe needs a trial to end at least 48 hours out; closer than that, it starts today.
          const later = freeUntil - Date.now() > 49 * 3600_000;
          founder = { coupon: await founderCoupon(stripe), startsAt: later ? Math.floor(freeUntil / 1000) : null };
        } else if (freeUntil > Date.now()) {
          return refuse(409, "founder_video", "Your free month is still running. Your half price opens here once your video has been received.");
        }
      }
    }

    let skoolMember: string | null = null;
    if (skool) {
      const claim = await claimSkool(db, skool, userId, email);
      if (!claim.ok) return refuse(409, `skool_${claim.reason}`, claim.message);
      skoolMember = claim.id;
    }
    const coupon = skoolMember ? await skoolCoupon(stripe) : founder?.coupon;

    const origin = siteOrigin(req);
    const back = isTopup ? "/account" : "/account/plan";
    // A card is always taken, trial or not, so the plan carries on without a break when the
    // trial ends. If the card is somehow missing at that point, Stripe cancels instead of
    // leaving an unpaid subscription.
    const trial = founder ? trialCheckoutSettings(0, billing) : trialCheckoutSettings(trialDays, billing);
    const founderMeta: Record<string, string> = skoolMember ? { skool: "1", skool_member: skoolMember } : founder ? { founder: "1" } : {};
    const founderStart = founder?.startsAt
      ? { trial_end: founder.startsAt, trial_settings: { end_behavior: { missing_payment_method: "cancel" as const } } }
      : {};
    const submitMessage = founder
      ? `Founding tester: half price for as long as you keep your plan. ${founder.startsAt
        ? `You won't be charged until ${new Date(founder.startsAt * 1000).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}.`
        : "Your plan starts today."} Cancel any time from My account.${billing === "year" ? " Yearly payments are not refundable." : ""}`
      : trial.submitMessage + (skoolMember ? SKOOL_NOTE : "");
    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      customer_email: customerId ? undefined : email,
      line_items: lineItems,
      mode: isTopup ? "payment" : "subscription",
      // Stripe takes either a set discount or a promotion-code box, not both.
      ...(coupon ? { discounts: [{ coupon }] } : { allow_promotion_codes: !isTopup }),
      // Lets stripe-webhook tie the payment to this account.
      client_reference_id: userId,
      metadata: { user_id: userId, ...(isTopup ? { topup } : { plan, billing, victory: String(withVictory), ...referralMeta }) },
      ...(isTopup ? {} : {
        payment_method_collection: trial.payment_method_collection,
        subscription_data: { metadata: { user_id: userId, plan, billing, ...referralMeta, ...founderMeta }, ...trial.subscription, ...founderStart },
        custom_text: { submit: { message: submitMessage } },
      }),
      success_url: `${origin}${back}?checkout=success${isTopup ? "" : `&plan=${plan}&billing=${billing}`}`,
      cancel_url: skool ? `${origin}/skool/${skool.code}?cancelled=1` : `${origin}${back}?checkout=cancelled`,
    });

    log("checkout session created", { user: userId, session: session.id, topup: isTopup ? topup : undefined, plan, billing, trialDays });
    return json({ ok: true, url: session.url });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("[create-checkout] failed:", message);
    await reportServerError("create-checkout", error, {}, userId);
    return refuse(500, "failed", "Checkout could not be started. Nothing was charged. Please try again.");
  }
});
