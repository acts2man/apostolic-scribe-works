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
//   plan    = believer | minister        (a plan's monthly price)
//   addon   = victory                    (the Walk in Victory add-on price)
//   credits = 50 | 150 | 500             (a one-time credit pack price)
// The credits each plan grants live in the database (plan_catalog,
// credit_settings), so prices and allowances change without a deploy.
//
// Credits: a paid subscription invoice grants the month's allowance (the plan's
// credits, plus the add-on's); a paid credit-pack checkout adds pack credits; a
// subscription that ends stops its plan credits at once.
//
// Setup (Stripe dashboard → Developers → Webhooks → Add endpoint):
//   URL:    https://<project-ref>.supabase.co/functions/v1/stripe-webhook
//   Events: checkout.session.completed, customer.subscription.created,
//           customer.subscription.updated, customer.subscription.deleted,
//           invoice.paid, invoice.payment_failed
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

type Meta = Record<string, string>;

/** Metadata of a price and its product, merged (the price wins). */
async function priceMeta(stripe: Stripe, price: Stripe.Price | null | undefined): Promise<Meta> {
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
async function entitlementsFor(stripe: Stripe, sub: Stripe.Subscription): Promise<{ plan: string | null; victory: boolean }> {
  let plan: string | null = null;
  let victory = false;
  for (const item of sub.items?.data ?? []) {
    const meta = await priceMeta(stripe, item.price);
    if (meta.plan && !plan) plan = meta.plan;
    if (meta.addon === "victory") victory = true;
  }
  return { plan: plan || sub.metadata?.plan || null, victory };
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
    return { matched: false as const };
  }

  const active = ACTIVE_STATES.has(sub.status);
  const ent = active ? await entitlementsFor(stripe, sub) : { plan: "free", victory: false };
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
    stripe_customer_id: customerId,
    stripe_subscription_id: active ? sub.id : null,
    current_period_start: active ? periodStart : null,
    current_period_end: active ? periodEnd : null,
    updated_at: new Date().toISOString(),
  };

  const { error } = await db.from("subscriptions").upsert(row, { onConflict: "user_id" });
  if (error) throw new Error(`subscriptions upsert failed: ${error.message}`);

  if (!active) {
    const { error: endErr } = await db.rpc("end_plan_credits", { p_user_id: userId });
    if (endErr) throw new Error(`end_plan_credits failed: ${endErr.message}`);
  }

  // Believer and Minister start with a 7-day free trial (create-checkout sets it).
  // While Stripe says "trialing", the trial allowance (credit_settings.trial_credits)
  // runs until the trial ends. Idempotent per subscription id.
  if (sub.status === "trialing" && sub.trial_end) {
    const { data: tr, error: trErr } = await db.rpc("grant_trial_credits", {
      p_user_id: userId,
      p_ends_at: toIso(sub.trial_end),
      p_ref: sub.id,
    });
    if (trErr) throw new Error(`grant_trial_credits failed: ${trErr.message}`);
    log("trial credits", { user: userId, result: tr });
  }
  log("subscription synced", { user: userId, plan: ent.plan, victory: ent.victory, status: sub.status });
  return { matched: true as const, userId, updated: true, plan: ent.plan, victory: ent.victory, periodEnd };
}

/** The monthly allowance for a plan (+ the Victory add-on), from the database. */
async function allowanceFor(db: ReturnType<typeof admin>, plan: string, victory: boolean): Promise<number> {
  const { data: cat } = await db.from("plan_catalog").select("monthly_credits").eq("plan", plan).maybeSingle();
  let n = (cat?.monthly_credits as number | undefined) ?? 0;
  if (victory) {
    const { data: s } = await db.from("credit_settings").select("value").eq("key", "victory_addon_credits").maybeSingle();
    n += (s?.value as number | undefined) ?? 0;
  }
  return n;
}

/** A paid subscription invoice: grant (or top up) the period's credits. */
async function grantForInvoice(stripe: Stripe, db: ReturnType<typeof admin>, invoice: Stripe.Invoice) {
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

  const allowance = await allowanceFor(db, synced.plan, !!synced.victory);
  const mode = invoice.billing_reason === "subscription_update" ? "topup" : "reset";
  const { data, error } = await db.rpc("grant_plan_credits", {
    p_user_id: synced.userId,
    p_allowance: allowance,
    p_period_end: synced.periodEnd,
    p_mode: mode,
    p_ref: invoice.id,
  });
  if (error) throw new Error(`grant_plan_credits failed: ${error.message}`);
  log("plan credits granted", { user: synced.userId, allowance, mode, result: data });
}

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
    const n = parseInt(meta.credits ?? "", 10);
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
