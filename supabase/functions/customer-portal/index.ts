// Opens Stripe's billing page for the signed-in member: card, invoices, cancel.
// Plan changes are made in the app (manage-plan). Until Stripe is connected this
// answers 503 payments_not_ready.

import { requireUser } from "../_shared/auth.ts";
import { reportServerError } from "../_shared/report.ts";
import { admin, paymentsReady, stripeClient, usableCustomerId } from "../_shared/stripe-sync.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  let userId: string | null = null;
  try {
    const caller = await requireUser(req, corsHeaders);
    if (!caller.ok) return caller.response;
    userId = caller.userId as string;

    if (!paymentsReady()) {
      return json({ ok: false, code: "payments_not_ready", error: "Payments are not switched on yet, so there is no billing page to open." }, 503);
    }

    const db = admin();
    const { data: row } = await db.from("subscriptions").select("stripe_customer_id").eq("user_id", userId).maybeSingle();
    const stripe = stripeClient();
    let customerId: string | undefined = await usableCustomerId(stripe, row?.stripe_customer_id);
    if (!customerId) {
      const { data: u } = await db.auth.admin.getUserById(userId);
      const email = u?.user?.email;
      if (email) customerId = (await stripe.customers.list({ email, limit: 1 })).data[0]?.id;
    }
    if (!customerId) {
      return json({ ok: false, code: "no_billing_account", error: "There is no billing account yet. Choose a plan first." }, 404);
    }

    const origin = req.headers.get("origin") || Deno.env.get("SITE_URL") || "https://getministryos.com";
    const configuration = Deno.env.get("STRIPE_PORTAL_CONFIGURATION") || undefined;
    const portal = await stripe.billingPortal.sessions.create({
      customer: customerId,
      return_url: `${origin}/account/plan`,
      ...(configuration ? { configuration } : {}),
    });
    return json({ ok: true, url: portal.url });
  } catch (error) {
    console.error("[customer-portal] failed:", error instanceof Error ? error.message : error);
    await reportServerError("customer-portal", error, {}, userId);
    return json({ ok: false, code: "failed", error: "The billing page could not be opened. Please try again." }, 500);
  }
});
