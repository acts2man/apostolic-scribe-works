// The Skool members' discount (owner, 2027-01-02): 30% off a monthly plan while someone is a paid
// member of the owner's Skool community. New plans at this price are bought through
// start-checkout / create-checkout; this function does everything else:
//
//   lookup {code}          (anyone)        is the member link live?
//   apply  {code, skool}   (signed in)     put the discount on the monthly plan they already pay for
//   end    {id}            (owner/admin)   they left Skool: email them, full price from a later bill
//   restore {id}           (owner/admin)   they are back, or it was a mistake
//   sweep  {token}         (pg_cron)       the reminder, and the coupon off when the date comes
//
// A member always hears first: `end` changes nothing unless the email was accepted for sending, and
// the new price starts at the first bill at least 7 days away (_shared/discount.ts).

import Stripe from "https://esm.sh/stripe@18.5.0";
import { requireAdminOrService, requireUser } from "../_shared/auth.ts";
import { centsAfterOff, firstFullPriceBill, SKOOL_PERCENT, sweepStep } from "../_shared/discount.ts";
import { renderSkoolEndingEmail, SENDER } from "../_shared/email-templates.ts";
import { reportServerError } from "../_shared/report.ts";
import { sendViaResend } from "../_shared/resend.ts";
import {
  ACTIVE_STATES, admin, claimSkool, entitlementsFor, hasSkoolDiscount, linkSkoolMember, log, paymentsReady,
  readSkoolClaim, SKOOL_BAD, SKOOL_COUPON, SKOOL_REASONS, skoolCoupon, stripeClient, toIso,
} from "../_shared/stripe-sync.ts";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-view-as, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
const refuse = (status: number, code: string, error: string) => json({ ok: false, code, error }, status);

const sha256 = async (s: string) =>
  Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))).map((b) => b.toString(16).padStart(2, "0")).join("");

type Db = ReturnType<typeof admin>;
interface Member {
  id: string; user_id: string | null; email: string; skool_name: string; status: string;
  stripe_subscription_id: string | null; ending_at: string | null; full_price_on: string | null; reminded_at: string | null;
}

const usd = (cents: number) => `$${(cents / 100).toFixed(2)}`;
const longDate = (ms: number) => new Date(ms).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
/** Addresses on reserved test domains are never emailed. */
const isTestAddress = (e: string) => /@(example\.(com|org|net)|[^@]+\.(test|invalid|example|localhost))$/i.test(e);

/** The member's live subscription, or null if they no longer have one. */
async function liveSub(stripe: Stripe, id: string | null): Promise<Stripe.Subscription | null> {
  if (!id) return null;
  try {
    const sub = await stripe.subscriptions.retrieve(id, { expand: ["discounts"] });
    return ACTIVE_STATES.has(sub.status) ? sub : null;
  } catch (e) {
    if ((e as { code?: string })?.code === "resource_missing") return null;
    throw e;
  }
}
/** When the subscription is billed next (the trial's end, during a trial). */
const nextBill = (sub: Stripe.Subscription) => {
  const item = sub.items.data[0] as Stripe.SubscriptionItem & { current_period_end?: number };
  return (sub.status === "trialing" && sub.trial_end ? sub.trial_end : item?.current_period_end ?? 0) * 1000;
};
/** Take only the Skool coupon off; anything else on the subscription stays. */
async function takeOff(stripe: Stripe, sub: Stripe.Subscription) {
  const keep = (sub.discounts ?? []).flatMap((d: string | Stripe.Discount) => (typeof d === "object" && d.coupon?.id !== SKOOL_COUPON ? [{ discount: d.id }] : []));
  await stripe.subscriptions.update(sub.id, { discounts: keep.length ? keep : "", metadata: { ...sub.metadata, skool: "" } });
}

async function emailEnding(stripe: Stripe, db: Db, m: Member, sub: Stripe.Subscription, fullPriceOn: number, reminder: boolean): Promise<string | null> {
  const { data: u } = m.user_id ? await db.auth.admin.getUserById(m.user_id) : { data: null };
  const to = u?.user?.email ?? m.email;
  const { data: profile } = m.user_id ? await db.from("profiles").select("display_name").eq("user_id", m.user_id).maybeSingle() : { data: null };
  const full = sub.items.data.reduce((n: number, it: Stripe.SubscriptionItem) => n + (it.price.unit_amount ?? 0) * (it.quantity ?? 1), 0);
  const ent = await entitlementsFor(stripe, sub);
  const mail = renderSkoolEndingEmail({
    name: profile?.display_name || m.skool_name,
    plan: `${ent.plan === "minister" ? "Minister" : "Believer"}${ent.victory ? " with Walk in Victory" : ""}`,
    now: usd(centsAfterOff(full, SKOOL_PERCENT)), then: usd(full), date: longDate(fullPriceOn), reminder,
  });
  if (isTestAddress(to)) return null;
  const r = await sendViaResend({ from: SENDER.from, to: [to], reply_to: SENDER.replyTo, ...mail },
    `skool-${reminder ? "reminder" : "ending"}-${m.id}-${new Date(fullPriceOn).toISOString().slice(0, 10)}`);
  return r.ok ? null : r.error ?? "not accepted";
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  if (req.method !== "POST") return refuse(405, "method", "Not allowed.");
  let action = "";
  try {
    const body = await req.json().catch(() => ({}));
    action = String(body?.action ?? "lookup");
    const db = admin();

    if (action === "lookup") {
      const ip = req.headers.get("cf-connecting-ip") || (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "unknown";
      const { data: allowed, error: limitErr } = await db.rpc("rate_limit_hit", { p_key: `skool:ip:${await sha256(ip)}`, p_max: 60, p_window_seconds: 3600 });
      if (!limitErr && allowed === false) return refuse(429, "rate_limited", "Too many tries just now. Please wait a little and try again.");
      const { data: link, error } = await db.from("skool_links").select("id")
        .eq("code", String(body?.code ?? "").trim().toLowerCase()).is("closed_at", null).maybeSingle();
      if (error) throw new Error(`skool_links read failed: ${error.message}`);
      return link ? json({ ok: true, percent: SKOOL_PERCENT }) : refuse(404, "skool_bad_link", SKOOL_REASONS.bad_link);
    }

    if (action === "sweep") {
      const { data: ok } = await db.rpc("ai_dev_scheduler_token_ok", { p_token: String(body?.token ?? "") });
      if (ok !== true) return refuse(401, "not_authorized", "Not authorized.");
      if (!paymentsReady()) return json({ ok: true, skipped: "payments" });
      const stripe = stripeClient();
      const { data: rows, error } = await db.from("skool_members").select("*").eq("status", "ending");
      if (error) throw new Error(`skool_members read failed: ${error.message}`);
      const done = { reminded: 0, removed: 0, failed: 0 };
      for (const m of (rows ?? []) as Member[]) {
        // One member's trouble never holds up the others; the next hour tries again.
        try {
          const sub = await liveSub(stripe, m.stripe_subscription_id);
          const step = sub ? sweepStep(m as Member & { ending_at: string; full_price_on: string }) : "remove";
          if (step === "remove") {
            if (sub) await takeOff(stripe, sub);
            const { error: e } = await db.from("skool_members").update({ status: "ended", ended_at: new Date().toISOString() }).eq("id", m.id).eq("status", "ending");
            if (e) throw new Error(e.message);
            done.removed++;
          } else if (step === "remind" && !sub!.cancel_at_period_end) {
            const problem = await emailEnding(stripe, db, m, sub!, new Date(m.full_price_on!).getTime(), true);
            if (problem) throw new Error(`reminder not sent: ${problem}`);
            const { error: e } = await db.from("skool_members").update({ reminded_at: new Date().toISOString() }).eq("id", m.id);
            if (e) throw new Error(e.message);
            done.reminded++;
          }
        } catch (e) {
          done.failed++;
          await reportServerError("skool-discount", e, { action, member: m.id });
        }
      }
      log("skool sweep", done);
      return json({ ok: true, ...done });
    }

    if (action === "apply") {
      const caller = await requireUser(req, cors);
      if (!caller.ok) return caller.response;
      if (req.headers.get("x-view-as")) return refuse(403, "view_only", "You are viewing this member's account, so this is closed.");
      const userId = caller.userId as string;
      const claim = readSkoolClaim(body?.skool);
      if (!claim || claim === "bad") return refuse(400, "bad_skool", SKOOL_BAD);
      if (!paymentsReady()) return refuse(503, "payments_not_ready", "Payments are not switched on yet.");
      const stripe = stripeClient();
      const { data: row } = await db.from("subscriptions").select("stripe_subscription_id").eq("user_id", userId).maybeSingle();
      const sub = await liveSub(stripe, row?.stripe_subscription_id ?? null);
      if (!sub) return refuse(409, "no_subscription", "You don't have a paid plan yet. Choose Believer or Minister here to start one at the member price.");
      if (hasSkoolDiscount(sub)) return refuse(409, "skool_already", "Your plan already has the Skool member price.");
      const ent = await entitlementsFor(stripe, sub);
      if (ent.billing === "year") {
        return refuse(409, "skool_yearly", `Your plan is paid for the year, until ${longDate(nextBill(sub))}, and the member price is for monthly plans. To use it then, cancel renewal in Plan and billing and open this link again when your year ends.`);
      }
      if ((sub.discounts ?? []).length) return refuse(409, "skool_has_discount", "Your plan already has another discount, and only one can be used at a time. Nothing has changed.");
      const { data: u } = await db.auth.admin.getUserById(userId);
      const got = await claimSkool(db, claim, userId, u?.user?.email ?? claim.email);
      if (!got.ok) return refuse(409, `skool_${got.reason}`, got.message);
      const updated = await stripe.subscriptions.update(sub.id, {
        discounts: [{ coupon: await skoolCoupon(stripe) }], metadata: { ...sub.metadata, skool: "1", skool_member: got.id },
      });
      await linkSkoolMember(db, updated, userId);
      log("skool discount added to a plan", { user: userId, subscription: sub.id });
      return json({ ok: true, next_bill: toIso(nextBill(updated) / 1000) });
    }

    if (action !== "end" && action !== "restore") return refuse(400, "bad_action", "Unknown action.");
    const caller = await requireAdminOrService(req, cors);
    if (!caller.ok) return caller.response;
    if (!paymentsReady()) return refuse(503, "payments_not_ready", "Payments are not switched on yet.");
    const { data: found, error: readErr } = await db.from("skool_members").select("*").eq("id", String(body?.id ?? "")).maybeSingle();
    if (readErr) throw new Error(`skool_members read failed: ${readErr.message}`);
    const m = found as Member | null;
    if (!m) return refuse(404, "not_found", "That member isn't on the list any more.");
    const stripe = stripeClient();
    const sub = await liveSub(stripe, m.stripe_subscription_id);
    const save = async (patch: Record<string, unknown>) => {
      const { error } = await db.from("skool_members").update(patch).eq("id", m.id);
      if (error) throw new Error(`skool_members update failed: ${error.message}`);
    };
    const now = new Date().toISOString();

    if (action === "end") {
      if (m.status !== "active") return refuse(409, "not_active", "This discount is already ending or ended.");
      // No plan, or one that stops before another bill: there is no new price to tell them about.
      if (!sub || !hasSkoolDiscount(sub) || sub.cancel_at_period_end) {
        if (sub && hasSkoolDiscount(sub)) await takeOff(stripe, sub);
        await save({ status: "ended", ending_at: now, ended_at: now, full_price_on: null });
        return json({ ok: true, status: "ended", emailed: false });
      }
      const fullPriceOn = firstFullPriceBill(nextBill(sub));
      const problem = await emailEnding(stripe, db, m, sub, fullPriceOn, false);
      if (problem) {
        await reportServerError("skool-discount", new Error(`ending email not sent: ${problem}`), { action, member: m.id });
        return refuse(502, "email_failed", "Their email could not be sent, so the discount has not been ended. Please try again in a few minutes.");
      }
      await save({ status: "ending", ending_at: now, full_price_on: new Date(fullPriceOn).toISOString(), reminded_at: null, ended_at: null });
      log("skool discount ending", { member: m.id, fullPriceOn });
      return json({ ok: true, status: "ending", emailed: true, full_price_on: new Date(fullPriceOn).toISOString() });
    }

    // restore
    if (m.status !== "ending" && m.status !== "ended") return refuse(409, "already_active", "This discount is already on.");
    if (sub && !hasSkoolDiscount(sub)) {
      const ent = await entitlementsFor(stripe, sub);
      if (ent.billing === "year") return refuse(409, "skool_yearly", "They are on a yearly plan now, and the member price is for monthly plans.");
      if ((sub.discounts ?? []).length) return refuse(409, "skool_has_discount", "Their plan has another discount now, and only one can be used at a time.");
      await stripe.subscriptions.update(sub.id, { discounts: [{ coupon: await skoolCoupon(stripe) }], metadata: { ...sub.metadata, skool: "1", skool_member: m.id } });
    }
    await save({ status: "active", ending_at: null, full_price_on: null, reminded_at: null, ended_at: null });
    return json({ ok: true, status: "active" });
  } catch (err) {
    console.error("[skool-discount] failed:", action, err instanceof Error ? err.message : err);
    await reportServerError("skool-discount", err, { action });
    return refuse(500, "failed", "Something went wrong, and nothing was charged. Please try again.");
  }
});
