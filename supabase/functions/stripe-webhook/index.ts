// Stripe webhook: the one place a payment, renewal, cancellation or failed card
// reaches the `subscriptions` table.
//
// Before this existed nothing wrote Stripe's state to the database. Checkout
// took the money, check-subscription peeked at Stripe by email when a page
// loaded, and `subscriptions.plan` never changed, so a cancelled or unpaid
// subscriber kept their plan and a paying one depended on that page-load peek.
//
// Which app plan a Stripe price unlocks is NOT written here. Set it in Stripe
// metadata on the Price (or its Product):
//   plan    = believer | minister        (a plan's monthly or yearly price)
//   addon   = victory                    (the Walk in Victory add-on price)
//   credits = 500 | 1500 | 5000          (a one-time credit pack price; ×10 since 2026-12-19)
// The credits each plan grants live in the database (plan_catalog,
// credit_settings), so prices and allowances change without a deploy.
//
// Credits: a paid subscription invoice grants the month's allowance (the plan's
// credits, plus the add-on's). A yearly invoice grants the first month and the rest
// refill month by month in the database (refresh_plan_credits); a paid credit-pack checkout adds pack credits; a
// subscription that ends stops its plan credits at once.
//
// Setup (Stripe dashboard → Developers → Webhooks → Add endpoint):
//   URL:    https://<project-ref>.supabase.co/functions/v1/stripe-webhook
//   Events: checkout.session.completed, customer.subscription.created,
//           customer.subscription.updated, customer.subscription.deleted,
//           invoice.paid, invoice.payment_failed, charge.dispute.created, charge.refunded
//   Then store the endpoint's signing secret as the edge-function secret
//   STRIPE_WEBHOOK_SECRET. Every request without a valid signature is refused.
//
// verify_jwt is off for this function (Stripe sends no Supabase JWT); the Stripe
// signature is the authentication.

import Stripe from "https://esm.sh/stripe@18.5.0";
import { admin, endPlanForCharge, grantForInvoice, isOurSubscription, linkSkoolMember, priceMeta, syncSubscription } from "../_shared/stripe-sync.ts";
import { attachFromCheckout, reverseReferralForCharge } from "../_shared/referrals.ts";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

const log = (step: string, details?: unknown) =>
  console.log(`[stripe-webhook] ${step}${details ? ` ${JSON.stringify(details)}` : ""}`);

/** A paid one-time checkout: add the pack's credits. */
async function grantForPack(stripe: Stripe, db: ReturnType<typeof admin>, session: Stripe.Checkout.Session) {
  if (session.payment_status !== "paid") return;
  const userId = session.client_reference_id || session.metadata?.user_id;
  if (!userId) {
    log("PACK WITH NO USER — fix by hand", { session: session.id });
    return;
  }
  const items = await stripe.checkout.sessions.listLineItems(session.id, { limit: 10, expand: ["data.price.product"] });
  let credits = 0;
  for (const li of items.data) {
    const meta = await priceMeta(stripe, li.price);
    let n = parseInt(meta.credits ?? "", 10);
    // A pack price from before credits were multiplied by 10 (2026-12-19): its metadata still
    // says 50 / 150 / 500, so grant ten times that. stripe-setup archives those prices.
    if (["mos_pack_50", "mos_pack_150", "mos_pack_500"].includes(li.price?.lookup_key ?? "")) n *= 10;
    if (Number.isFinite(n) && n > 0) credits += n * (li.quantity ?? 1);
  }
  if (credits <= 0) {
    log("NO CREDITS METADATA on the pack price — set metadata.credits in Stripe", { session: session.id });
    return;
  }
  const { data, error } = await db.rpc("grant_pack_credits", { p_user_id: userId, p_credits: credits, p_ref: session.id });
  if (error) throw new Error(`grant_pack_credits failed: ${error.message}`);
  log("pack credits granted", { user: userId, credits, result: data });
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const secretKey = Deno.env.get("STRIPE_SECRET_KEY");
  const webhookSecret = Deno.env.get("STRIPE_WEBHOOK_SECRET");
  if (!secretKey || !webhookSecret) {
    console.error("[stripe-webhook] STRIPE_SECRET_KEY or STRIPE_WEBHOOK_SECRET is not set");
    return json({ error: "Not configured" }, 500);
  }

  const stripe = new Stripe(secretKey, { apiVersion: "2025-08-27.basil" });
  const signature = req.headers.get("stripe-signature");
  if (!signature) return json({ error: "Missing signature" }, 400);

  const body = await req.text();
  let event: Stripe.Event;
  try {
    event = await stripe.webhooks.constructEventAsync(
      body,
      signature,
      webhookSecret,
      undefined,
      Stripe.createSubtleCryptoProvider(),
    );
  } catch (err) {
    log("signature check failed", { message: err instanceof Error ? err.message : String(err) });
    return json({ error: "Invalid signature" }, 400);
  }

  const db = admin();
  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        if (session.mode === "payment") {
          await grantForPack(stripe, db, session);
        } else if (session.mode === "subscription" && session.subscription) {
          const subId = typeof session.subscription === "string" ? session.subscription : session.subscription.id;
          const sub = await stripe.subscriptions.retrieve(subId);
          // The Stripe account is shared with another business: leave its checkouts alone.
          if (!isOurSubscription(sub) && !session.metadata?.plan) { log("not a MinistryOS checkout, ignored", { session: session.id }); break; }
          // Carry the app user from the checkout onto the subscription so later events find it.
          const userId = session.client_reference_id || session.metadata?.user_id;
          if (userId && !sub.metadata?.user_id) {
            await stripe.subscriptions.update(sub.id, { metadata: { ...sub.metadata, user_id: userId } });
            sub.metadata = { ...sub.metadata, user_id: userId };
          }
          // Referral program: a code carried through checkout ties this customer to the referrer.
          await attachFromCheckout(stripe, db, session, sub);
          // The Skool list shows them from now, even if they never finish making the account.
          await linkSkoolMember(db, sub, userId ?? null);
          await syncSubscription(stripe, db, sub);
        }
        break;
      }
      case "customer.subscription.created":
      case "customer.subscription.updated":
      case "customer.subscription.deleted": {
        await syncSubscription(stripe, db, event.data.object as Stripe.Subscription);
        break;
      }
      case "invoice.paid": {
        await grantForInvoice(stripe, db, event.data.object as Stripe.Invoice);
        break;
      }
      case "invoice.payment_failed": {
        // Stripe also sends customer.subscription.updated as the status moves to
        // past_due / unpaid, which is what changes access. Logged for the record.
        const invoice = event.data.object as Stripe.Invoice;
        log("payment failed", { customer: invoice.customer, invoice: invoice.id });
        break;
      }
      case "charge.dispute.created": {
        // A chargeback undoes the referral reward for that payment and ends the plan it paid for.
        const dispute = event.data.object as Stripe.Dispute;
        const chargeId = typeof dispute.charge === "string" ? dispute.charge : dispute.charge?.id;
        if (chargeId) {
          const charge = await stripe.charges.retrieve(chargeId);
          await reverseReferralForCharge(stripe, db, charge, "chargeback");
          await endPlanForCharge(stripe, charge, "chargeback");
        }
        break;
      }
      case "charge.refunded": {
        // There are no refunds as a policy; if one is ever given in full, its referral reward is undone and the plan ends.
        const charge = event.data.object as Stripe.Charge;
        if (charge.refunded) {
          await reverseReferralForCharge(stripe, db, charge, "refund");
          await endPlanForCharge(stripe, charge, "refund");
        }
        break;
      }
      default:
        log("ignored event", { type: event.type });
    }
  } catch (err) {
    // 500 makes Stripe retry the event later, which is what we want for a database hiccup.
    console.error("[stripe-webhook] handling failed:", err instanceof Error ? err.message : err);
    return json({ error: "Handler failed" }, 500);
  }

  return json({ received: true });
});
