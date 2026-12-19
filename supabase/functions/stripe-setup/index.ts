// One-off admin tool: create (or find) the Stripe products, prices and webhook
// endpoint for the approved plans, so nobody has to click them together by hand.
//
// Safe to run again: every price is found by its lookup_key before anything is
// created, and an existing webhook endpoint for this project is reused.
// Returns the ids to store as edge-function secrets:
//   STRIPE_PRICE_BELIEVER, STRIPE_PRICE_MINISTER, STRIPE_PRICE_VICTORY,
//   their yearly twins STRIPE_PRICE_BELIEVER_YEARLY / _MINISTER_YEARLY / _VICTORY_YEARLY
//   (two months free, on the same products; owner, 2026-12-19),
//   STRIPE_TOPUP_PRICE_SMALL / _MEDIUM / _LARGE, and STRIPE_WEBHOOK_SECRET
//   (only returned when this call created the endpoint; Stripe shows it once).
//
// Credits were multiplied by 10 on 2026-12-19. The packs got new prices (new lookup keys,
// metadata.credits 500 / 1,500 / 5,000) and the old ones (50 / 150 / 500) are archived here,
// so an old price can never be bought and grant a tenth of what it should. Product
// descriptions that name a credit amount are brought up to date on every run.
//
// Caller: the service-role key, or a signed-in owner/admin.
// Plans approved by the owner 2026-12-14. Metadata is what stripe-webhook reads.

import Stripe from "https://esm.sh/stripe@18.5.0";
import { requireAdminOrService } from "../_shared/auth.ts";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
const json = (b: unknown, status = 200) =>
  new Response(JSON.stringify(b, null, 2), { status, headers: { ...cors, "Content-Type": "application/json" } });

type Item = {
  secret: string;
  lookup_key: string;
  product: string;
  description: string;
  amount: number; // cents
  recurring: boolean;
  interval?: "month" | "year";
  /** Put this price on the product of the price with this lookup key (a yearly twin). */
  same_product_as?: string;
  metadata: Record<string, string>;
};

/** Pack prices from before credits were multiplied by 10. Archived on every run. */
const RETIRED_LOOKUP_KEYS = ["mos_pack_50", "mos_pack_150", "mos_pack_500"];

const ITEMS: Item[] = [
  { secret: "STRIPE_PRICE_BELIEVER", lookup_key: "mos_believer_monthly", product: "MinistryOS Believer",
    description: "Study Engine, study assistant and Reader tools. 1,500 credits a month.",
    amount: 1499, recurring: true, metadata: { plan: "believer" } },
  { secret: "STRIPE_PRICE_MINISTER", lookup_key: "mos_minister_monthly", product: "MinistryOS Minister",
    description: "Everything in Believer, plus the Message Builder and voice profile. 3,500 credits a month.",
    amount: 3499, recurring: true, metadata: { plan: "minister" } },
  // Yearly: two months free (owner, 2026-12-19). Credits still arrive month by month.
  { secret: "STRIPE_PRICE_BELIEVER_YEARLY", lookup_key: "mos_believer_yearly", product: "MinistryOS Believer",
    description: "", same_product_as: "mos_believer_monthly",
    amount: 14900, recurring: true, interval: "year", metadata: { plan: "believer", billing: "year" } },
  { secret: "STRIPE_PRICE_MINISTER_YEARLY", lookup_key: "mos_minister_yearly", product: "MinistryOS Minister",
    description: "", same_product_as: "mos_minister_monthly",
    amount: 34900, recurring: true, interval: "year", metadata: { plan: "minister", billing: "year" } },
  // Bring-your-own-key plans (invite-only): the platform fee alone, half the standard price.
  { secret: "STRIPE_PRICE_BYO_BELIEVER", lookup_key: "mos_byo_believer_monthly", product: "MinistryOS Believer, own key",
    description: "Platform fee for Believer when you bring your own Anthropic key.",
    amount: 749, recurring: true, metadata: { plan: "believer", byo: "1" } },
  { secret: "STRIPE_PRICE_BYO_MINISTER", lookup_key: "mos_byo_minister_monthly", product: "MinistryOS Minister, own key",
    description: "Platform fee for Minister when you bring your own Anthropic key.",
    amount: 1749, recurring: true, metadata: { plan: "minister", byo: "1" } },
  { secret: "STRIPE_PRICE_VICTORY", lookup_key: "mos_victory_monthly", product: "Walk in Victory add-on",
    description: "Walk in Victory and Michael. Adds 500 credits a month.",
    amount: 500, recurring: true, metadata: { addon: "victory" } },
  { secret: "STRIPE_PRICE_VICTORY_YEARLY", lookup_key: "mos_victory_yearly", product: "Walk in Victory add-on",
    description: "", same_product_as: "mos_victory_monthly",
    amount: 5000, recurring: true, interval: "year", metadata: { addon: "victory", billing: "year" } },
  { secret: "STRIPE_TOPUP_PRICE_SMALL", lookup_key: "mos_pack_v2_500", product: "MinistryOS credits: 500",
    description: "500 credits for the tools in your plan, valid 12 months.", amount: 900, recurring: false, metadata: { credits: "500" } },
  { secret: "STRIPE_TOPUP_PRICE_MEDIUM", lookup_key: "mos_pack_v2_1500", product: "MinistryOS credits: 1,500",
    description: "1,500 credits for the tools in your plan, valid 12 months.", amount: 2400, recurring: false, metadata: { credits: "1500" } },
  { secret: "STRIPE_TOPUP_PRICE_LARGE", lookup_key: "mos_pack_v2_5000", product: "MinistryOS credits: 5,000",
    description: "5,000 credits for the tools in your plan, valid 12 months.", amount: 6900, recurring: false, metadata: { credits: "5000" } },
];

const STRIPE_API_VERSION = "2025-08-27.basil";

// Affiliate payouts (affiliate-payouts) need no Connect webhook: each affiliate's account is
// read from Stripe when they open their page and again just before every payout, and a
// transfer's result comes back in the same call. Stripe emails an affiliate itself when their
// bank refuses a payout.
const EVENTS: Stripe.WebhookEndpointCreateParams.EnabledEvent[] = [
  "checkout.session.completed",
  "customer.subscription.created",
  "customer.subscription.updated",
  "customer.subscription.deleted",
  "invoice.paid",
  "invoice.payment_failed",
  // Referral program: a chargeback (or a full refund) undoes that payment's referral reward.
  "charge.dispute.created",
  "charge.refunded",
];

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  const caller = await requireAdminOrService(req, cors);
  if (!caller.ok) return caller.response;

  const key = Deno.env.get("STRIPE_SECRET_KEY");
  if (!key) return json({ error: "STRIPE_SECRET_KEY is not set" }, 400);
  const stripe = new Stripe(key, { apiVersion: STRIPE_API_VERSION });

  try {
    const secrets: Record<string, string> = {};
    const created: string[] = [];
    const updated: string[] = [];
    const retired: string[] = [];
    const productByKey: Record<string, string> = {};

    for (const it of ITEMS) {
      const found = await stripe.prices.list({ lookup_keys: [it.lookup_key], active: true, limit: 1 });
      if (found.data[0]) {
        const price = found.data[0];
        secrets[it.secret] = price.id;
        const productId = typeof price.product === "string" ? price.product : price.product.id;
        productByKey[it.lookup_key] = productId;
        // Keep the wording on Stripe's pages in step (credit amounts changed on 2026-12-19).
        if (it.description && !it.same_product_as) {
          const product = await stripe.products.retrieve(productId);
          if (product.description !== it.description) {
            await stripe.products.update(productId, { description: it.description });
            updated.push(it.lookup_key);
          }
        }
        continue;
      }
      const productId = (it.same_product_as && productByKey[it.same_product_as])
        || (await stripe.products.create({ name: it.product, description: it.description || undefined, metadata: it.metadata })).id;
      productByKey[it.lookup_key] = productId;
      const price = await stripe.prices.create({
        product: productId,
        currency: "usd",
        unit_amount: it.amount,
        lookup_key: it.lookup_key,
        metadata: it.metadata,
        ...(it.recurring ? { recurring: { interval: it.interval ?? "month" } } : {}),
      });
      secrets[it.secret] = price.id;
      created.push(it.lookup_key);
    }

    // Pack prices from before the ×10 change: never sell them again.
    const old = await stripe.prices.list({ lookup_keys: RETIRED_LOOKUP_KEYS, active: true, limit: 10 });
    for (const price of old.data) {
      await stripe.prices.update(price.id, { active: false });
      const productId = typeof price.product === "string" ? price.product : price.product.id;
      await stripe.products.update(productId, { active: false }).catch(() => undefined);
      retired.push(price.lookup_key ?? price.id);
    }

    const url = `${Deno.env.get("SUPABASE_URL")}/functions/v1/stripe-webhook`;
    const endpoints = await stripe.webhookEndpoints.list({ limit: 100 });
    const existing = endpoints.data.find((e: Stripe.WebhookEndpoint) => e.url === url);
    let webhook: Record<string, unknown>;
    if (existing) {
      // Make sure it listens for every event the webhook handles.
      await stripe.webhookEndpoints.update(existing.id, { enabled_events: EVENTS });
      webhook = { id: existing.id, reused: true, api_version: existing.api_version ?? "account default", note: "Signing secret is only shown when created; copy it from the Stripe dashboard if it is not stored yet." };
    } else {
      // Pin the event shape to the API version the code is written for (2025-08-27.basil:
      // billing periods on subscription items, invoice.parent). Without this an endpoint takes
      // the account's default version, and a different one would change the payloads
      // stripe-webhook reads. An endpoint's version can only be set when it is created.
      const ep = await stripe.webhookEndpoints.create({
        url, enabled_events: EVENTS, description: "MinistryOS", api_version: STRIPE_API_VERSION,
      });
      secrets["STRIPE_WEBHOOK_SECRET"] = ep.secret ?? "";
      webhook = { id: ep.id, created: true };
    }

    // The billing page Stripe hosts (card, invoices, cancel). Plan changes happen in
    // the app (manage-plan), so switching plans there is left off. Reused if present.
    let portal: Record<string, unknown>;
    const portals = await stripe.billingPortal.configurations.list({ limit: 100 });
    const ours = portals.data.find((c: Stripe.BillingPortal.Configuration) => c.metadata?.app === "ministry-os");
    const portalSettings = {
      business_profile: { headline: "MinistryOS billing" },
      features: {
        payment_method_update: { enabled: true },
        invoice_history: { enabled: true },
        customer_update: { enabled: true, allowed_updates: ["email", "address", "name"] as Stripe.BillingPortal.ConfigurationCreateParams.Features.CustomerUpdate.AllowedUpdate[] },
        subscription_cancel: { enabled: true, mode: "at_period_end" as const },
      },
      metadata: { app: "ministry-os" },
    };
    if (ours) {
      await stripe.billingPortal.configurations.update(ours.id, portalSettings);
      portal = { id: ours.id, reused: true };
    } else {
      const c = await stripe.billingPortal.configurations.create({ ...portalSettings, default_return_url: `${Deno.env.get("SITE_URL") ?? "https://getministryos.com"}/account/plan` });
      portal = { id: c.id, created: true };
    }
    secrets["STRIPE_PORTAL_CONFIGURATION"] = String(portal.id);

    return json({ portal, livemode: key.startsWith("sk_live") || key.startsWith("rk_live"), created, updated, retired, secrets, webhook });
  } catch (err) {
    console.error("[stripe-setup] failed:", err instanceof Error ? err.message : err);
    return json({ error: err instanceof Error ? err.message : String(err) }, 500);
  }
});
