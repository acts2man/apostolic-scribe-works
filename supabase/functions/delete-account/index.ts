// Delete my account: removes everything the signed-in user owns, then the
// account itself. Only ever acts on the caller's own account.
//
// Steps, in order (a failure stops before the account is removed, so the user
// can try again and nothing is left half-signed-in):
//   1. Check the caller (a real signed-in user) and the typed confirmation.
//   2. Refuse owner/admin accounts, so the platform's owner cannot lose the
//      account that runs it by mistake.
//   3. Cancel any Stripe subscription at once, so the card is not charged again.
//   4. Remove the user's files from storage (each bucket keeps them in a folder
//      named after the user id).
//   5. Delete every row they own (SQL function public.delete_user_data).
//   6. Delete the auth user.

import Stripe from "https://esm.sh/stripe@18.5.0";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";
import { requireUser } from "../_shared/auth.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const BUCKETS = ["avatars", "sermon-audio", "support-attachments"];

const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  if (req.method !== "POST") return reply({ error: "Method not allowed" }, 405);

  const caller = await requireUser(req, corsHeaders);
  if (!caller.ok) return caller.response;
  const userId = caller.userId as string;

  let confirm = "";
  try {
    confirm = String((await req.json())?.confirm ?? "");
  } catch { /* empty body */ }
  if (confirm !== "DELETE") return reply({ error: "Type DELETE to confirm." }, 400);

  const db = createClient(
    Deno.env.get("SUPABASE_URL") ?? "",
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
    { auth: { persistSession: false, autoRefreshToken: false } },
  );

  try {
    const { data: roles } = await db.from("user_roles").select("role").eq("user_id", userId);
    if ((roles ?? []).some((r: { role: string }) => r.role === "owner" || r.role === "admin")) {
      return reply({ error: "An owner or admin account can't be deleted from here. Remove the role first." }, 403);
    }

    // 3. Stripe
    const { data: sub } = await db
      .from("subscriptions")
      .select("stripe_subscription_id")
      .eq("user_id", userId)
      .maybeSingle();
    const stripeKey = Deno.env.get("STRIPE_SECRET_KEY");
    if (sub?.stripe_subscription_id && stripeKey) {
      const stripe = new Stripe(stripeKey, { apiVersion: "2025-08-27.basil" });
      try {
        await stripe.subscriptions.cancel(sub.stripe_subscription_id);
      } catch (e) {
        const code = (e as { code?: string })?.code;
        if (code !== "resource_missing") throw e; // already gone in Stripe is fine
      }
    }

    // 4. Storage
    for (const bucket of BUCKETS) {
      for (;;) {
        const { data: files, error } = await db.storage.from(bucket).list(userId, { limit: 100 });
        if (error) throw new Error(`listing ${bucket}: ${error.message}`);
        if (!files || files.length === 0) break;
        const paths = files.map((f) => `${userId}/${f.name}`);
        const { error: rmErr } = await db.storage.from(bucket).remove(paths);
        if (rmErr) throw new Error(`removing from ${bucket}: ${rmErr.message}`);
        if (files.length < 100) break;
      }
    }

    // 5. Rows
    const { data: removed, error: rowsErr } = await db.rpc("delete_user_data", { p_user_id: userId });
    if (rowsErr) throw new Error(`deleting data: ${rowsErr.message}`);

    // 6. The account
    const { error: authErr } = await db.auth.admin.deleteUser(userId);
    if (authErr) throw new Error(`deleting account: ${authErr.message}`);

    console.log("[delete-account] deleted", JSON.stringify({ user: userId, removed }));
    return reply({ deleted: true });
  } catch (err) {
    console.error("[delete-account] failed:", err instanceof Error ? err.message : err);
    return reply({ error: "We couldn't finish deleting your account. Please try again, or contact us." }, 500);
  }
});
