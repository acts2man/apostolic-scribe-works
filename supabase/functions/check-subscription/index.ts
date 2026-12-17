import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import Stripe from "https://esm.sh/stripe@18.5.0";
import { createClient } from "npm:@supabase/supabase-js@2.57.2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const TIERS: Record<string, string> = {
  "prod_UIo1QJr9wzUwcD": "pro",
  "prod_UIo1gpgsA3IGQm": "minister_plus",
};

const logStep = (step: string, details?: any) => {
  const detailsStr = details ? ` - ${JSON.stringify(details)}` : '';
  console.log(`[CHECK-SUBSCRIPTION] ${step}${detailsStr}`);
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  const supabaseClient = createClient(
    Deno.env.get("SUPABASE_URL") ?? "",
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
    { auth: { persistSession: false } }
  );

  try {
    logStep("Function started");

    // NOTE: the STRIPE_SECRET_KEY check used to live here, before anything else,
    // so a project without Stripe configured failed this function outright — even
    // for the owner and for comped accounts that never touch Stripe. It now sits
    // immediately before the only block that needs it.
    const stripeKey = Deno.env.get("STRIPE_SECRET_KEY");

    const authHeader = req.headers.get("Authorization");
    if (!authHeader) throw new Error("No authorization header provided");

    const token = authHeader.replace("Bearer ", "");
    const { data: userData, error: userError } = await supabaseClient.auth.getUser(token);
    const user = userData?.user;
    if (userError || !user?.email) {
      // A visitor (anon key) or an expired session: say so, rather than a 500 that
      // lands on the admin Errors page as if the server had failed.
      return new Response(JSON.stringify({ error: "Please sign in to use this." }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 401,
      });
    }
    logStep("User authenticated", { userId: user.id, email: user.email });

    // The owner is entitled without billing. This is a ROLE in the database, not
    // a hardcoded email: an email comparison cannot be granted, revoked or
    // transferred, and breaks silently if the owner changes their address.
    const { data: ownerRow, error: ownerErr } = await supabaseClient
      .from("user_roles")
      .select("role")
      .eq("user_id", user.id)
      .eq("role", "owner")
      .maybeSingle();
    // Fail loudly rather than silently downgrading the owner to free.
    if (ownerErr) throw new Error(`Role lookup failed: ${ownerErr.message}`);

    if (ownerRow) {
      logStep("Owner role detected, granting minister_plus");
      return new Response(JSON.stringify({
        subscribed: true,
        plan: "minister_plus",
        subscription_end: null,
        is_owner: true,
      }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      });
    }

    // Check DB subscription first (covers comped accounts with no Stripe record)
    const { data: dbSub } = await supabaseClient
      .from("subscriptions")
      .select("plan, current_period_end")
      .eq("user_id", user.id)
      .maybeSingle();

    if (dbSub && (dbSub.plan === "pro" || dbSub.plan === "minister_plus")) {
      logStep("DB subscription found", { plan: dbSub.plan });
      return new Response(JSON.stringify({
        subscribed: true,
        plan: dbSub.plan,
        subscription_end: dbSub.current_period_end,
      }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      });
    }

    // Only now is Stripe actually needed. Without it, a user with no DB plan is
    // simply on the free tier — which is correct, and far better than a 500 that
    // the UI renders as "Free plan" anyway after a failed round trip.
    if (!stripeKey) {
      logStep("No STRIPE_SECRET_KEY configured; treating as free tier");
      return new Response(JSON.stringify({ subscribed: false, plan: "free" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      });
    }

    const stripe = new Stripe(stripeKey, { apiVersion: "2025-08-27.basil" });
    const customers = await stripe.customers.list({ email: user.email, limit: 1 });

    if (customers.data.length === 0) {
      logStep("No Stripe customer found");
      return new Response(JSON.stringify({ subscribed: false, plan: "free" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      });
    }

    const customerId = customers.data[0].id;
    logStep("Found Stripe customer", { customerId });

    const subscriptions = await stripe.subscriptions.list({
      customer: customerId,
      status: "active",
      limit: 1,
    });

    const hasActiveSub = subscriptions.data.length > 0;
    let plan = "free";
    let subscriptionEnd = null;

    if (hasActiveSub) {
      const subscription = subscriptions.data[0];
      subscriptionEnd = new Date(subscription.current_period_end * 1000).toISOString();
      const productId = subscription.items.data[0].price.product as string;
      plan = TIERS[productId] || "pro";
      logStep("Active subscription found", { plan, subscriptionEnd });
    } else {
      logStep("No active subscription");
    }

    return new Response(JSON.stringify({
      subscribed: hasActiveSub,
      plan,
      subscription_end: subscriptionEnd,
    }), {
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
