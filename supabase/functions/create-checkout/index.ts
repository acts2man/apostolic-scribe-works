import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import Stripe from "https://esm.sh/stripe@18.5.0";
import { createClient } from "npm:@supabase/supabase-js@2.57.2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

// Each plan's Stripe PRICE id comes from an edge-function secret named
// STRIPE_PRICE_<PLAN> (STRIPE_PRICE_BELIEVER, STRIPE_PRICE_MINISTER); the Walk
// in Victory add-on is STRIPE_PRICE_VICTORY and is added unless the buyer
// turned it off (`victory: false`),
// so plans and prices can change in Stripe without a code change. A plan with
// no secret set cannot be bought. These used to be hard-coded here.
function priceForPlan(plan: unknown): string | undefined {
  if (typeof plan !== "string" || !/^[a-z][a-z0-9_]{0,39}$/.test(plan)) return undefined;
  return Deno.env.get(`STRIPE_PRICE_${plan.toUpperCase()}`) || undefined;
}

const logStep = (step: string, details?: any) => {
  console.log(`[CREATE-CHECKOUT] ${step}${details ? ` - ${JSON.stringify(details)}` : ''}`);
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  const supabaseClient = createClient(
    Deno.env.get("SUPABASE_URL") ?? "",
    Deno.env.get("SUPABASE_ANON_KEY") ?? ""
  );

  try {
    logStep("Function started");

    const authHeader = req.headers.get("Authorization")!;
    const token = authHeader.replace("Bearer ", "");
    const { data } = await supabaseClient.auth.getUser(token);
    const user = data.user;
    if (!user?.email) throw new Error("User not authenticated or email not available");
    logStep("User authenticated", { email: user.email });

    const { plan, topup, victory } = await req.json();
    const withVictory = victory !== false;

    // One-time credit packs. Each pack's Stripe PRICE id comes from a secret,
    // so packs can be added in Stripe without changing this function. A pack
    // with no secret set is simply not purchasable.
    const TOPUP_PRICES: Record<string, string | undefined> = {
      small: Deno.env.get("STRIPE_TOPUP_PRICE_SMALL"),
      medium: Deno.env.get("STRIPE_TOPUP_PRICE_MEDIUM"),
      large: Deno.env.get("STRIPE_TOPUP_PRICE_LARGE"),
    };

    const isTopup = typeof topup === "string" && topup.length > 0;
    if (isTopup && !TOPUP_PRICES[topup]) {
      throw new Error("That credit pack is not available yet.");
    }
    // Packs only add credits to a plan's own tools (owner's decision, 2026-12-15),
    // so a member on Free has nothing a pack could pay for: refuse before charging.
    if (isTopup) {
      const svc = createClient(Deno.env.get("SUPABASE_URL") ?? "", Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "");
      const { data: sub } = await svc.from("subscriptions").select("plan").eq("user_id", user.id).maybeSingle();
      const current = String(sub?.plan ?? "free");
      if (current === "free") {
        throw new Error("Credit packs add credits to a plan's tools. Choose Believer or Minister first; each starts with a 7-day free trial.");
      }
    }
    const planPrice = isTopup ? undefined : priceForPlan(plan);
    if (!isTopup && !planPrice) throw new Error("That plan is not available yet.");

    const priceId = isTopup ? (TOPUP_PRICES[topup] as string) : (planPrice as string);
    const victoryPrice = Deno.env.get("STRIPE_PRICE_VICTORY") || undefined;
    if (!isTopup && withVictory && !victoryPrice) throw new Error("Walk in Victory is not available to add yet.");
    const lineItems = [{ price: priceId, quantity: 1 }];
    if (!isTopup && withVictory) lineItems.push({ price: victoryPrice as string, quantity: 1 });
    const mode: "payment" | "subscription" = isTopup ? "payment" : "subscription";

    const stripe = new Stripe(Deno.env.get("STRIPE_SECRET_KEY") || "", { apiVersion: "2025-08-27.basil" });

    const customers = await stripe.customers.list({ email: user.email, limit: 1 });
    let customerId;
    if (customers.data.length > 0) {
      customerId = customers.data[0].id;
    }

    // Believer and Minister start with a 7-day free trial, once per person
    // (credit_settings.trial_days; had_plan_trial counts earlier trials and paid plans).
    let trialDays = 0;
    if (!isTopup) {
      const svc = createClient(Deno.env.get("SUPABASE_URL") ?? "", Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "");
      const [{ data: had, error: hadErr }, { data: setting }] = await Promise.all([
        svc.rpc("had_plan_trial", { p_user_id: user.id }),
        svc.from("credit_settings").select("value").eq("key", "trial_days").maybeSingle(),
      ]);
      if (hadErr) logStep("had_plan_trial failed; no trial offered", { message: hadErr.message });
      if (!hadErr && had === false) trialDays = Number(setting?.value ?? 7) || 0;
    }

    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      customer_email: customerId ? undefined : user.email,
      line_items: lineItems,
      mode,
      // Lets the stripe-webhook function tie the payment to this account.
      client_reference_id: user.id,
      metadata: { user_id: user.id, ...(isTopup ? { topup } : { plan, victory: String(withVictory) }) },
      ...(isTopup ? {} : {
        subscription_data: {
          metadata: { user_id: user.id, plan },
          ...(trialDays > 0 ? { trial_period_days: trialDays } : {}),
        },
      }),
      success_url: `${req.headers.get("origin")}${isTopup ? "/account?checkout=success" : "/pricing?checkout=success"}`,
      cancel_url: `${req.headers.get("origin")}${isTopup ? "/account?checkout=cancelled" : "/pricing?checkout=cancelled"}`,
    });

    logStep("Checkout session created", { sessionId: session.id });

    return new Response(JSON.stringify({ url: session.url }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 200,
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    logStep("ERROR", { message: errorMessage });
    return new Response(JSON.stringify({ error: errorMessage }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 500,
    });
  }
});
