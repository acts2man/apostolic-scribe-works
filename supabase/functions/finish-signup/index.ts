// The second half of checkout-first: after Stripe Checkout, the buyer sets a
// password and this creates their account and ties the subscription to it.
//
//   lookup {session_id}                    who paid, for what, and whether an account exists
//   create {session_id, password, name?}   create the account (email already confirmed:
//                                          it is the address they paid with), attach the
//                                          subscription, grant the trial credits
//
// The Checkout session id is the proof of purchase: only completed sessions from
// the checkout-first flow are accepted, and an email that already has an account
// is never taken over (they sign in instead; their subscription is claimed by email).

import Stripe from "https://esm.sh/stripe@18.5.0";
import { reportServerError } from "../_shared/report.ts";
import { admin, findUserIdByEmail, grantLatestPaid, log, paymentsReady, stripeClient, syncSubscription, toIso } from "../_shared/stripe-sync.ts";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
const refuse = (status: number, code: string, error: string) => json({ ok: false, code, error }, status);

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  let action = "";
  try {
    const body = await req.json().catch(() => ({}));
    action = String(body?.action ?? "lookup");
    const sessionId = String(body?.session_id ?? "");
    if (!paymentsReady()) return refuse(503, "payments_not_ready", "Payments are not switched on yet.");
    if (!/^cs_(test|live)_[A-Za-z0-9]+$/.test(sessionId)) return refuse(400, "bad_session", "This link is not a valid checkout. Please start again from the plans.");

    const stripe = stripeClient();
    let session: Stripe.Checkout.Session;
    try {
      session = await stripe.checkout.sessions.retrieve(sessionId, { expand: ["subscription", "customer"] });
    } catch {
      return refuse(404, "bad_session", "We couldn't find that checkout. Please start again from the plans.");
    }
    if (session.metadata?.flow !== "checkout_first" || session.mode !== "subscription") {
      return refuse(400, "bad_session", "This checkout can't be used to create an account.");
    }
    if (session.status !== "complete") return refuse(409, "not_complete", "This checkout was not finished. Please start again from the plans.");

    const sub = session.subscription as Stripe.Subscription | null;
    const customer = session.customer as Stripe.Customer | null;
    const email = (session.customer_details?.email ?? customer?.email ?? "").trim().toLowerCase();
    if (!sub || !email) return refuse(409, "not_ready", "Your payment is still being confirmed. Wait a moment and refresh this page.");

    const db = admin();
    const existing = await findUserIdByEmail(db, email);
    const name = String(body?.name ?? session.metadata?.name ?? session.customer_details?.name ?? "").trim().slice(0, 120);
    const info = {
      email, name,
      plan: session.metadata?.plan ?? sub.metadata?.plan ?? null,
      victory: session.metadata?.victory === "true",
      status: sub.status,
      trial_end: sub.status === "trialing" ? toIso(sub.trial_end) : null,
      account_exists: !!existing,
    };

    if (action === "lookup") return json({ ok: true, ...info });
    if (action !== "create") return refuse(400, "bad_action", "Unknown action.");

    if (existing) return refuse(409, "account_exists", "There is already an account with this email. Sign in and your plan will be there.");
    const password = String(body?.password ?? "");
    if (password.length < 8) return refuse(400, "weak_password", "Choose a password of at least 8 characters.");

    const { data: created, error } = await db.auth.admin.createUser({
      email, password, email_confirm: true,
      user_metadata: { display_name: name || undefined, signup_via: "checkout" },
    });
    if (error || !created?.user) {
      if (/already/i.test(error?.message ?? "")) return refuse(409, "account_exists", "There is already an account with this email. Sign in and your plan will be there.");
      // Auth's password policy (8+ characters, no leaked passwords) also applies here.
      if ((error as { code?: string } | null)?.code === "weak_password" || /weak and easy to guess|pwned/i.test(error?.message ?? "")) {
        return refuse(400, "weak_password", "That password has appeared in a known data leak, so it isn't safe to use. Please choose a different one.");
      }
      throw new Error(`createUser failed: ${error?.message}`);
    }
    const userId = created.user.id;

    await stripe.subscriptions.update(sub.id, { metadata: { ...sub.metadata, user_id: userId } });
    sub.metadata = { ...sub.metadata, user_id: userId };
    if (customer && !customer.metadata?.user_id) await stripe.customers.update(customer.id, { metadata: { ...customer.metadata, user_id: userId } });
    await syncSubscription(stripe, db, sub);
    await grantLatestPaid(stripe, db, sub);

    log("account created after checkout", { user: userId, subscription: sub.id, plan: info.plan });
    return json({ ok: true, ...info, account_exists: true });
  } catch (err) {
    console.error("[finish-signup] failed:", action, err instanceof Error ? err.message : err);
    await reportServerError("finish-signup", err, { action });
    return refuse(500, "failed", "Something went wrong creating your account. Your payment is safe. Please try again.");
  }
});
