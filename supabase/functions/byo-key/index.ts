// The bring-your-own-key plan (invite-only: only accounts an admin has flagged in byo_plans).
//
//   save      { key }      check the Anthropic key with Anthropic, store it encrypted
//   remove                 delete the stored key
//   checkout  { victory }  Stripe Checkout for the platform fee (half the standard price)
//
// The key is never returned. The browser reads only my_byo() (last four characters, flags).
// Until the member subscribes (byo_plans.active) their account works as it did before;
// once it is active, AI calls use their key and cost them no credits (see meter.ts / spend_credits).

import { requireUser } from "../_shared/auth.ts";
import { withMeter } from "../_shared/meter.ts";
import { reportServerError } from "../_shared/report.ts";
import { encryptKey, forgetByoKey, looksLikeAnthropicKey } from "../_shared/byo.ts";
import { ACTIVE_STATES, admin, log, planPriceId, stripeClient, usableCustomerId, victoryPriceId } from "../_shared/stripe-sync.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
const refuse = (status: number, code: string, error: string) => json({ ok: false, code, error }, status);

Deno.serve(withMeter(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  let userId: string | null = null;
  try {
    const caller = await requireUser(req, corsHeaders);
    if (!caller.ok) return caller.response;
    userId = caller.userId as string;
    const body = await req.json().catch(() => ({}));
    const action = String(body?.action ?? "");

    const db = admin();
    const { data: row } = await db.from("byo_plans")
      .select("eligible, active, key_cipher").eq("user_id", userId).maybeSingle();
    if (!row?.eligible) return refuse(403, "not_invited", "This plan is by invitation only.");

    if (action === "save") {
      const key = String(body?.key ?? "").trim();
      if (!looksLikeAnthropicKey(key)) {
        return refuse(400, "bad_key", "That does not look like an Anthropic key. It starts with sk-ant- and is copied from console.anthropic.com.");
      }
      // Ask Anthropic whether the key works (a free call: it only lists models).
      const check = await fetch("https://api.anthropic.com/v1/models?limit=1", {
        headers: { "x-api-key": key, "anthropic-version": "2023-06-01" },
      });
      if (check.status === 401 || check.status === 403) {
        return refuse(400, "key_rejected", "Anthropic did not accept that key. Check it was copied whole, and that it is still active.");
      }
      if (!check.ok) return refuse(502, "key_unchecked", "Anthropic could not be reached to check the key. Please try again in a moment.");
      const { error } = await db.from("byo_plans").update({
        key_cipher: await encryptKey(key),
        key_last4: key.slice(-4),
        key_added_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      }).eq("user_id", userId);
      if (error) throw new Error(error.message);
      forgetByoKey(userId);
      log("byo key saved", { user: userId });
      return json({ ok: true, last4: key.slice(-4) });
    }

    if (action === "remove") {
      const { error } = await db.from("byo_plans").update({
        key_cipher: null, key_last4: null, key_added_at: null, updated_at: new Date().toISOString(),
      }).eq("user_id", userId);
      if (error) throw new Error(error.message);
      forgetByoKey(userId);
      log("byo key removed", { user: userId });
      return json({ ok: true });
    }

    if (action === "checkout") {
      if (row.active) return refuse(409, "already_active", "Your own-key plan is already active.");
      const withVictory = body?.victory !== false;

      const { data: sub } = await db.from("subscriptions")
        .select("plan, stripe_customer_id, stripe_subscription_id").eq("user_id", userId).maybeSingle();
      const stripe = stripeClient();
      if (sub?.stripe_subscription_id) {
        try {
          const existing = await stripe.subscriptions.retrieve(sub.stripe_subscription_id);
          if (ACTIVE_STATES.has(existing.status)) {
            return refuse(409, "already_subscribed", "You already have a paid plan. Contact support to move it to the own-key plan.");
          }
        } catch { /* the stored subscription is gone: carry on */ }
      }
      const plan = sub?.plan === "believer" ? "believer" : "minister";
      // The fee price is found by its lookup key (made by stripe-setup), so no extra secret is needed.
      let price = planPriceId(`byo_${plan}`);
      if (!price && Deno.env.get("STRIPE_SECRET_KEY")) {
        const lookup = `mos_byo_${plan}_monthly`;
        price = (await stripe.prices.list({ lookup_keys: [lookup], active: true, limit: 1 })).data[0]?.id;
        if (!price) {
          // Same product and amount stripe-setup makes (half the standard price), created the first time it is needed.
          const meta = { plan, byo: "1" };
          const product = await stripe.products.create({
            name: `MinistryOS ${plan === "believer" ? "Believer" : "Minister"}, own key`,
            description: `Platform fee for ${plan === "believer" ? "Believer" : "Minister"} when you bring your own Anthropic key.`,
            metadata: meta,
          });
          price = (await stripe.prices.create({
            product: product.id, currency: "usd", unit_amount: plan === "believer" ? 749 : 1749,
            lookup_key: lookup, metadata: meta, recurring: { interval: "month" },
          })).id;
        }
      }
      if (!Deno.env.get("STRIPE_SECRET_KEY") || !price) {
        return refuse(503, "payments_not_ready", "Payments for this plan are not switched on yet.");
      }
      const lineItems: { price: string; quantity: number }[] = [{ price, quantity: 1 }];
      if (withVictory) {
        const v = victoryPriceId();
        if (!v) return refuse(503, "victory_not_ready", "Walk in Victory can't be added yet. Untick it to continue.");
        lineItems.push({ price: v, quantity: 1 });
      }

      const { data: authUser } = await db.auth.admin.getUserById(userId);
      const email = authUser?.user?.email;
      if (!email) return refuse(400, "no_email", "Your account has no email address, so a receipt can't be sent. Please contact support.");
      let customerId: string | undefined = await usableCustomerId(stripe, sub?.stripe_customer_id);
      if (!customerId) customerId = (await stripe.customers.list({ email, limit: 1 })).data[0]?.id;

      const origin = req.headers.get("origin") || Deno.env.get("SITE_URL") || "https://getministryos.com";
      const session = await stripe.checkout.sessions.create({
        customer: customerId,
        customer_email: customerId ? undefined : email,
        line_items: lineItems,
        mode: "subscription",
        client_reference_id: userId,
        metadata: { user_id: userId, plan, byo: "1", victory: String(withVictory) },
        payment_method_collection: "always",
        subscription_data: { metadata: { user_id: userId, plan, byo: "1" } },
        custom_text: { submit: { message: "Your own-key plan starts today and renews monthly. Cancel any time from the Own key page." } },
        success_url: `${origin}/account?checkout=success&byo=1`,
        cancel_url: `${origin}/account?checkout=cancelled`,
      });
      log("byo checkout created", { user: userId, plan, session: session.id });
      return json({ ok: true, url: session.url });
    }

    return refuse(400, "bad_action", "That is not something this page can do.");
  } catch (error) {
    console.error("[byo-key] failed:", error instanceof Error ? error.message : String(error));
    await reportServerError("byo-key", error, {}, userId);
    return refuse(500, "failed", "That did not work. Nothing was changed. Please try again.");
  }
}));
