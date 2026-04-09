const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
import Stripe from "https://esm.sh/stripe@14.14.0?target=deno";

const stripe = new Stripe(Deno.env.get("STRIPE_SECRET_KEY")!, { apiVersion: "2023-10-16" });

const PLANS = {
  pro: {
    name: "Pro Plan",
    price: 1499, // $14.99/month
    sermonLimit: -1, // unlimited
  },
  minister_plus: {
    name: "Minister+ Plan",
    price: 2999, // $29.99/month
    sermonLimit: -1,
  },
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const { action, plan, userId, email } = await req.json();

    if (action === "create-checkout") {
      if (!plan || !PLANS[plan as keyof typeof PLANS]) {
        return new Response(JSON.stringify({ error: "Invalid plan" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const planDetails = PLANS[plan as keyof typeof PLANS];

      // Find or create Stripe customer
      const customers = await stripe.customers.list({ email, limit: 1 });
      let customer = customers.data[0];
      if (!customer) {
        customer = await stripe.customers.create({
          email,
          metadata: { user_id: userId },
        });
      }

      const session = await stripe.checkout.sessions.create({
        customer: customer.id,
        mode: "subscription",
        line_items: [
          {
            price_data: {
              currency: "usd",
              product_data: { name: planDetails.name },
              unit_amount: planDetails.price,
              recurring: { interval: "month" },
            },
            quantity: 1,
          },
        ],
        metadata: { user_id: userId, plan },
        success_url: `${req.headers.get("origin")}/settings?checkout=success`,
        cancel_url: `${req.headers.get("origin")}/settings?checkout=cancelled`,
      });

      return new Response(JSON.stringify({ url: session.url }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "create-portal") {
      const { data: sub } = await (await import("https://esm.sh/@supabase/supabase-js@2")).createClient(
        Deno.env.get("SUPABASE_URL")!,
        Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
      ).from("subscriptions").select("stripe_customer_id").eq("user_id", userId).single();

      if (!sub?.stripe_customer_id) {
        return new Response(JSON.stringify({ error: "No subscription found" }), {
          status: 404,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const session = await stripe.billingPortal.sessions.create({
        customer: sub.stripe_customer_id,
        return_url: `${req.headers.get("origin")}/settings`,
      });

      return new Response(JSON.stringify({ url: session.url }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ error: "Invalid action" }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err: any) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
