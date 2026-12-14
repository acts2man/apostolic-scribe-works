// Stripe webhook: the one place a payment, renewal, cancellation or failed card
// reaches the `subscriptions` table.
//
// Before this existed nothing wrote Stripe's state to the database. Checkout
// took the money, check-subscription peeked at Stripe by email when a page
// loaded, and `subscriptions.plan` never changed, so a cancelled or unpaid
// subscriber kept their plan and a paying one depended on that page-load peek.
//
// Which app plan a Stripe price unlocks is NOT written here. Set it in Stripe:
// give the Price (or its Product) a metadata key `plan` whose value is the app's
// plan id (for example `pro` or `minister_plus`). Prices and plans can then be
// added or renamed in Stripe without changing this function. A subscription
// whose price carries no `plan` metadata falls back to the `plan` the checkout
// stored in the subscription's own metadata.
//
// Setup (Stripe dashboard → Developers → Webhooks → Add endpoint):
//   URL:    https://<project-ref>.supabase.co/functions/v1/stripe-webhook
//   Events: checkout.session.completed, customer.subscription.created,
//           customer.subscription.updated, customer.subscription.deleted,
//           invoice.payment_failed
//   Then store the endpoint's signing secret as the edge-function secret
//   STRIPE_WEBHOOK_SECRET. Every request without a valid signature is refused.
//
// verify_jwt is off for this function (Stripe sends no Supabase JWT); the Stripe
// signature is the authentication.

import Stripe from "https://esm.sh/stripe@18.5.0";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

const log = (step: string, details?: unknown) =>
  console.log(`[stripe-webhook] ${step}${details ? ` ${JSON.stringify(details)}` : ""}`);

// Subscription states that keep the paid plan. `past_due` keeps access while
// Stripe retries the card; `unpaid`, `canceled` and `incomplete_expired` end it.
const ACTIVE_STATES = new Set(["active", "trialing", "past_due"]);

function admin() {
  return createClient(
    Deno.env.get("SUPABASE_URL") ?? "",
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
}

function toIso(seconds: number | null | undefined): string | null {
  return typeof seconds === "number" && seconds > 0 ? new Date(seconds * 1000).toISOString() : null;
}

/** The app plan a subscription unlocks, read from Stripe metadata. */
async function planFor(stripe: Stripe, sub: Stripe.Subscription): Promise<string | null> {
  const item = sub.items?.data?.[0];
  const price = item?.price;
  if (price?.metadata?.plan) return price.metadata.plan;

  const product = price?.product;
  if (product && typeof product === "object" && "metadata" in product && (product as Stripe.Product).metadata?.plan) {
    return (product as Stripe.Product).metadata.plan;
  }
  if (typeof product === "string") {
    const p = await stripe.products.retrieve(product);
    if (p.metadata?.plan) return p.metadata.plan;
  }
  return sub.metadata?.plan || null;
}

/** Find the app user for a subscription: metadata first, then the stored customer id, then email. */
async function userFor(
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
      const wanted = email.toLowerCase();
      for (let page = 1; page <= 20; page++) {
        const { data: list, error } = await db.auth.admin.listUsers({ page, perPage: 1000 });
        if (error || !list) break;
        const hit = list.users.find((u) => (u.email ?? "").toLowerCase() === wanted);
        if (hit) return hit.id;
        if (list.users.length < 1000) break;
      }
    }
  }
  return null;
}

async function syncSubscription(stripe: Stripe, db: ReturnType<typeof admin>, sub: Stripe.Subscription) {
  const userId = await userFor(stripe, db, sub);
  if (!userId) {
    // Not an error Stripe should retry forever: log loudly for a person to match by hand.
    log("NO MATCHING USER — fix by hand", { subscription: sub.id, customer: sub.customer });
    return { matched: false };
  }

  const active = ACTIVE_STATES.has(sub.status);
  const plan = active ? await planFor(stripe, sub) : "free";
  if (active && !plan) {
    log("NO PLAN METADATA on the price/product — set metadata.plan in Stripe", { subscription: sub.id });
    return { matched: true, updated: false };
  }

  // In API 2025-08-27.basil the billing period lives on the subscription item.
  const item = sub.items?.data?.[0] as (Stripe.SubscriptionItem & { current_period_start?: number; current_period_end?: number }) | undefined;
  const anySub = sub as Stripe.Subscription & { current_period_start?: number; current_period_end?: number };
  const periodStart = toIso(item?.current_period_start ?? anySub.current_period_start);
  const periodEnd = toIso(item?.current_period_end ?? anySub.current_period_end);
  const customerId = typeof sub.customer === "string" ? sub.customer : sub.customer?.id ?? null;

  const row = {
    user_id: userId,
    plan,
    stripe_customer_id: customerId,
    stripe_subscription_id: active ? sub.id : null,
    current_period_start: active ? periodStart : null,
    current_period_end: active ? periodEnd : null,
    updated_at: new Date().toISOString(),
  };

  const { error } = await db.from("subscriptions").upsert(row, { onConflict: "user_id" });
  if (error) throw new Error(`subscriptions upsert failed: ${error.message}`);
  log("subscription synced", { user: userId, plan, status: sub.status });
  return { matched: true, updated: true };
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
        if (session.mode === "subscription" && session.subscription) {
          const subId = typeof session.subscription === "string" ? session.subscription : session.subscription.id;
          const sub = await stripe.subscriptions.retrieve(subId);
          // Carry the app user from the checkout onto the subscription so later events find it.
          const userId = session.client_reference_id || session.metadata?.user_id;
          if (userId && !sub.metadata?.user_id) {
            await stripe.subscriptions.update(sub.id, { metadata: { ...sub.metadata, user_id: userId } });
            sub.metadata = { ...sub.metadata, user_id: userId };
          }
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
      case "invoice.payment_failed": {
        // Stripe also sends customer.subscription.updated as the status moves to
        // past_due / unpaid, which is what changes access. Logged for the record.
        const invoice = event.data.object as Stripe.Invoice;
        log("payment failed", { customer: invoice.customer, invoice: invoice.id });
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
