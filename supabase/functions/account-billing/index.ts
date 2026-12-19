// Billing history for the signed-in user's own account.
//
// Returns that user's Stripe invoices and whether one-time top-up packs are
// configured. Strictly self-scoped: the Stripe customer is resolved from the
// caller's own verified email, never from anything the client sends.

import { viewAsTarget } from "../_shared/viewas.ts";
import Stripe from "https://esm.sh/stripe@18.5.0";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-view-as",
};

// Optional one-time credit packs. Each is a Stripe PRICE id set as a secret.
// Absent secrets simply mean the pack is not offered — no code change needed.
const TOPUP_PACKS = [
  { id: "small", label: "500 credits · $9", env: "STRIPE_TOPUP_PRICE_SMALL" },
  { id: "medium", label: "1,500 credits · $24", env: "STRIPE_TOPUP_PRICE_MEDIUM" },
  { id: "large", label: "5,000 credits · $69", env: "STRIPE_TOPUP_PRICE_LARGE" },
];

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });

  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), {
      status,
      headers: { ...CORS, "content-type": "application/json" },
    });

  try {
    const token = (req.headers.get("authorization") ?? "").replace("Bearer ", "").trim();
    if (!token) return json({ error: "Missing authorization header" }, 401);

    const supa = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
    );
    const { data: userData, error: userErr } = await supa.auth.getUser(token);
    let user = userData?.user;
    if (userErr || !user?.email) return json({ error: "Invalid session" }, 401);
    // An admin viewing a member sees that member's billing history (read-only; this function never writes).
    const target = await viewAsTarget(req);
    if (target) {
      const { data: t } = await supa.auth.admin.getUserById(target);
      if (!t?.user?.email) return json({ error: "That member has no email address." }, 404);
      user = t.user;
    }

    const packs = TOPUP_PACKS.filter((p) => !!Deno.env.get(p.env)).map((p) => ({
      id: p.id,
      label: p.label,
    }));

    const stripeKey = Deno.env.get("STRIPE_SECRET_KEY");
    if (!stripeKey) {
      return json({
        billing_configured: false,
        invoices: [],
        packs,
        note: "Stripe is not configured, so there is no billing history to show.",
      });
    }

    const stripe = new Stripe(stripeKey, { apiVersion: "2025-08-27.basil" });
    // Resolve the customer from the caller's own verified email only.
    const customers = await stripe.customers.list({ email: user.email, limit: 1 });
    if (customers.data.length === 0) {
      return json({
        billing_configured: true,
        invoices: [],
        packs,
        note: "No Stripe customer yet — nothing has been billed to this account.",
      });
    }

    const list = await stripe.invoices.list({
      customer: customers.data[0].id,
      limit: 24,
    });

    // deno-lint-ignore no-explicit-any
    const invoices = list.data.map((inv: any) => ({
      id: inv.id,
      number: inv.number,
      created: inv.created,
      status: inv.status,
      amount_paid: inv.amount_paid,
      amount_due: inv.amount_due,
      currency: inv.currency,
      pdf: inv.invoice_pdf ?? null,
      url: inv.hosted_invoice_url ?? null,
      description:
        // Parenthesised: without them `??` bound first and every invoice read "Subscription" or nothing.
        inv.lines?.data?.[0]?.description ?? (inv.status_transitions?.paid_at ? "Subscription" : null),
    }));

    const total_paid = invoices
      .filter((i: { status: string | null }) => i.status === "paid")
      .reduce((a: number, i: { amount_paid: number | null }) => a + (i.amount_paid ?? 0), 0);

    return json({ billing_configured: true, invoices, total_paid, packs });
  } catch (e) {
    return json({ error: String(e).slice(0, 300) }, 500);
  }
});
