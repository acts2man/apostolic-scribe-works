// One-off admin tool: create (or find) the Stripe products, prices and webhook
// endpoint for the approved plans, so nobody has to click them together by hand.
//
// Safe to run again: every price is found by its lookup_key before anything is
// created, and an existing webhook endpoint for this project is reused.
// Returns the ids to store as edge-function secrets:
//   STRIPE_PRICE_BELIEVER, STRIPE_PRICE_MINISTER, STRIPE_PRICE_VICTORY,
//   STRIPE_TOPUP_PRICE_SMALL / _MEDIUM / _LARGE, and STRIPE_WEBHOOK_SECRET
//   (only returned when this call created the endpoint; Stripe shows it once).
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
  metadata: Record<string, string>;
};

const ITEMS: Item[] = [
  { secret: "STRIPE_PRICE_BELIEVER", lookup_key: "mos_believer_monthly", product: "Ministry OS Believer",
    description: "Study Engine, study assistant and Reader tools. 150 credits a month.",
    amount: 1499, recurring: true, metadata: { plan: "believer" } },
  { secret: "STRIPE_PRICE_MINISTER", lookup_key: "mos_minister_monthly", product: "Ministry OS Minister",
    description: "Everything in Believer, plus the Message Builder and voice profile. 350 credits a month.",
    amount: 3499, recurring: true, metadata: { plan: "minister" } },
  // Bring-your-own-key plans (invite-only): the platform fee alone, half the standard price.
  { secret: "STRIPE_PRICE_BYO_BELIEVER", lookup_key: "mos_byo_believer_monthly", product: "Ministry OS Believer, own key",
    description: "Platform fee for Believer when you bring your own Anthropic key.",
    amount: 749, recurring: true, metadata: { plan: "believer", byo: "1" } },
  { secret: "STRIPE_PRICE_BYO_MINISTER", lookup_key: "mos_byo_minister_monthly", product: "Ministry OS Minister, own key",
    description: "Platform fee for Minister when you bring your own Anthropic key.",
    amount: 1749, recurring: true, metadata: { plan: "minister", byo: "1" } },
  { secret: "STRIPE_PRICE_VICTORY", lookup_key: "mos_victory_monthly", product: "Walk in Victory add-on",
    description: "Walk in Victory and Michael. Adds 50 credits a month.",
    amount: 500, recurring: true, metadata: { addon: "victory" } },
  { secret: "STRIPE_TOPUP_PRICE_SMALL", lookup_key: "mos_pack_50", product: "Ministry OS credits: 50",
    description: "50 credits for the tools in your plan, valid 12 months.", amount: 900, recurring: false, metadata: { credits: "50" } },
  { secret: "STRIPE_TOPUP_PRICE_MEDIUM", lookup_key: "mos_pack_150", product: "Ministry OS credits: 150",
    description: "150 credits for the tools in your plan, valid 12 months.", amount: 2400, recurring: false, metadata: { credits: "150" } },
  { secret: "STRIPE_TOPUP_PRICE_LARGE", lookup_key: "mos_pack_500", product: "Ministry OS credits: 500",
    description: "500 credits for the tools in your plan, valid 12 months.", amount: 6900, recurring: false, metadata: { credits: "500" } },
];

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
  const stripe = new Stripe(key, { apiVersion: "2025-08-27.basil" });

  try {
    const secrets: Record<string, string> = {};
    const created: string[] = [];

    for (const it of ITEMS) {
      const found = await stripe.prices.list({ lookup_keys: [it.lookup_key], active: true, limit: 1 });
      if (found.data[0]) {
        secrets[it.secret] = found.data[0].id;
        continue;
      }
      const product = await stripe.products.create({ name: it.product, description: it.description, metadata: it.metadata });
      const price = await stripe.prices.create({
        product: product.id,
        currency: "usd",
        unit_amount: it.amount,
        lookup_key: it.lookup_key,
        metadata: it.metadata,
        ...(it.recurring ? { recurring: { interval: "month" as const } } : {}),
      });
      secrets[it.secret] = price.id;
      created.push(it.lookup_key);
    }

    const url = `${Deno.env.get("SUPABASE_URL")}/functions/v1/stripe-webhook`;
    const endpoints = await stripe.webhookEndpoints.list({ limit: 100 });
    const existing = endpoints.data.find((e: Stripe.WebhookEndpoint) => e.url === url);
    let webhook: Record<string, unknown>;
    if (existing) {
      // Make sure it listens for every event the webhook handles.
      await stripe.webhookEndpoints.update(existing.id, { enabled_events: EVENTS });
      webhook = { id: existing.id, reused: true, note: "Signing secret is only shown when created; copy it from the Stripe dashboard if it is not stored yet." };
    } else {
      const ep = await stripe.webhookEndpoints.create({ url, enabled_events: EVENTS, description: "Ministry OS" });
      secrets["STRIPE_WEBHOOK_SECRET"] = ep.secret ?? "";
      webhook = { id: ep.id, created: true };
    }

    // The billing page Stripe hosts (card, invoices, cancel). Plan changes happen in
    // the app (manage-plan), so switching plans there is left off. Reused if present.
    let portal: Record<string, unknown>;
    const portals = await stripe.billingPortal.configurations.list({ limit: 100 });
    const ours = portals.data.find((c: Stripe.BillingPortal.Configuration) => c.metadata?.app === "ministry-os");
    const portalSettings = {
      business_profile: { headline: "Ministry OS billing" },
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

    return json({ portal, livemode: key.startsWith("sk_live") || key.startsWith("rk_live"), created, secrets, webhook });
  } catch (err) {
    console.error("[stripe-setup] failed:", err instanceof Error ? err.message : err);
    return json({ error: err instanceof Error ? err.message : String(err) }, 500);
  }
});
