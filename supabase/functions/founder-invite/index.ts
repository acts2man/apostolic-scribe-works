// Founding tester invites (owner, 2026-12-27): /founder/<code>, a private single-use link that
// opens one plan free for 30 days with no card and no checkout.
//
//   lookup {code}                          what the link gives, or why it can't be used
//   redeem {code}            signed in     put the free month on the caller's own account
//   redeem {code, name, email, password}   create the account, then the same
//
// The code is the proof of invitation. An email that already has an account is never taken
// over: that person signs in and opens the link again. The account's email is marked
// confirmed, as finish-signup does, because the link went to a person the owner chose.

import { requireUser } from "../_shared/auth.ts";
import { reportServerError } from "../_shared/report.ts";
import { admin, findUserIdByEmail, log } from "../_shared/stripe-sync.ts";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
const refuse = (status: number, code: string, error: string) => json({ ok: false, code, error }, status);

const sha256 = async (s: string) =>
  Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))).map((b) => b.toString(16).padStart(2, "0")).join("");
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const REASONS: Record<string, [number, string]> = {
  bad_invite: [404, "This invitation link isn't valid. Please check it with the person who sent it."],
  used: [409, "This invitation has already been used. If that was you, sign in and your plan is there."],
  already_founder: [409, "Your account has already used a founding tester invitation."],
  has_plan: [409, "Your account already has a plan, so the free month can't be added to it."],
};
const because = (reason: string) => {
  const [status, message] = REASONS[reason] ?? [500, "That did not work. Please try again."];
  return refuse(status, reason, message);
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  if (req.method !== "POST") return refuse(405, "method", "Not allowed.");
  let action = "";
  try {
    const body = await req.json().catch(() => ({}));
    action = String(body?.action ?? "lookup");
    const code = String(body?.code ?? "").trim().toLowerCase();
    if (!/^[0-9a-f]{16}$/.test(code)) return because("bad_invite");

    const db = admin();
    const ip = req.headers.get("cf-connecting-ip") || (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "unknown";
    const { data: allowed, error: limitErr } = await db.rpc("rate_limit_hit", { p_key: `founder:ip:${await sha256(ip)}`, p_max: 60, p_window_seconds: 3600 });
    if (!limitErr && allowed === false) return refuse(429, "rate_limited", "Too many tries just now. Please wait a little and try again.");

    const { data: invite, error: readErr } = await db.from("founder_invites")
      .select("name, plan, victory, free_days, redeemed_at, closed_at").eq("code", code).maybeSingle();
    if (readErr) throw new Error(`founder_invites read failed: ${readErr.message}`);
    if (!invite || invite.closed_at) return because("bad_invite");
    if (invite.redeemed_at) return because("used");

    if (action === "lookup") {
      return json({ ok: true, name: invite.name, plan: invite.plan, victory: invite.victory, free_days: invite.free_days });
    }
    if (action !== "redeem") return refuse(400, "bad_action", "Unknown action.");

    const redeem = async (userId: string) => {
      const { data, error } = await db.rpc("redeem_founder_invite", { p_code: code, p_user: userId });
      if (error) throw new Error(`redeem_founder_invite failed: ${error.message}`);
      return data as { ok: boolean; reason?: string; plan?: string; victory?: boolean; free_until?: string };
    };

    // No email in the request: the caller is signed in and wants it on their own account.
    if (!body?.email) {
      const caller = await requireUser(req, cors);
      if (!caller.ok) return caller.response;
      const r = await redeem(caller.userId as string);
      if (!r.ok) return because(r.reason ?? "");
      log("founder invite used", { user: caller.userId, plan: r.plan });
      return json(r);
    }

    const email = String(body.email).trim().toLowerCase().slice(0, 254);
    const name = String(body?.name ?? "").trim().slice(0, 120);
    const password = String(body?.password ?? "");
    if (!name) return refuse(400, "bad_name", "Please enter your name.");
    if (!EMAIL.test(email)) return refuse(400, "bad_email", "Please enter a valid email address.");
    if (password.length < 8) return refuse(400, "weak_password", "Choose a password of at least 8 characters.");
    const exists = () => refuse(409, "account_exists", "There is already an account with this email. Sign in, then open your invitation link again.");
    if (await findUserIdByEmail(db, email)) return exists();

    const { data: created, error } = await db.auth.admin.createUser({
      email, password, email_confirm: true,
      user_metadata: { display_name: name, signup_via: "founder_invite" },
    });
    if (error || !created?.user) {
      if (/already/i.test(error?.message ?? "")) return exists();
      if ((error as { code?: string } | null)?.code === "weak_password" || /weak and easy to guess|pwned/i.test(error?.message ?? "")) {
        return refuse(400, "weak_password", "That password has appeared in a known data leak, so it isn't safe to use. Please choose a different one.");
      }
      throw new Error(`createUser failed: ${error?.message}`);
    }
    const userId = created.user.id;
    let r: Awaited<ReturnType<typeof redeem>>;
    try {
      r = await redeem(userId);
    } catch (e) {
      await db.auth.admin.deleteUser(userId); // so the same email can try again
      throw e;
    }
    if (!r.ok) {
      await db.auth.admin.deleteUser(userId);
      return because(r.reason ?? "");
    }
    log("founder account created", { user: userId, plan: r.plan });
    return json(r);
  } catch (err) {
    console.error("[founder-invite] failed:", action, err instanceof Error ? err.message : err);
    await reportServerError("founder-invite", err, { action });
    return refuse(500, "failed", "Something went wrong setting up your account. Please try again.");
  }
});
