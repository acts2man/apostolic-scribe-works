// The public contact form.
//
//   1. validate the submission (server-side, with length limits)
//   2. save it in contact_submissions (once per request_id; a retry finds the same row)
//   3. notify the owner (required; Reply-To = the submitter)
//   4. send the submitter a branded confirmation (best effort; Reply-To = the owner)
//   5. answer honestly: saved? owner notified? confirmation accepted by the provider?
//
// Both sends carry a Resend Idempotency-Key tied to the row, and each row records what was
// sent, so retrying after a failure never sends a second copy of an email that already went.
// Templates: _shared/email-templates.ts. Provider: _shared/resend.ts. Calls no model.

import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { createClient, type SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";
import {
  isValidEmail,
  renderAdminEmail,
  renderConfirmationEmail,
  SENDER,
  type ContactSubmission,
} from "../_shared/email-templates.ts";
import { sendViaResend } from "../_shared/resend.ts";

// Where submissions are delivered. Overridable with the CONTACT_EMAIL secret.
const OWNER_EMAIL = Deno.env.get("CONTACT_EMAIL") ?? "revtjohnson83@gmail.com";

/** Forms allowed to use this function, and the label each one shows in the emails. */
const SOURCES: Record<string, string> = { contact: "Contact page" };

// Limits on the public form (it needs no account, and it emails a copy to the address typed
// in, so without limits it is a free way to send our mail to anyone). A retry of a saved
// submission is not a new send and is not counted.
const PER_IP_PER_HOUR = 3;
const PER_ADDRESS_PER_DAY = 2;
const ALL_PER_DAY = 100;

const LIMITS = { name: 120, email: 254, phone: 40, subject: 200, message: 5000 };

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const isTestAddress = (e: string) => /@(example\.(com|org|net)|[^@]+\.(test|invalid|example|localhost))$/i.test(e.trim());

const json = (body: unknown, status = 200, extra: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json", ...extra } });

async function sha256(text: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** Records this send, or returns a message saying why it is refused. Fails open if the table is unreachable. */
async function checkLimits(db: SupabaseClient, ipHash: string, email: string): Promise<string | null> {
  const hourAgo = new Date(Date.now() - 3600_000).toISOString();
  const dayAgo = new Date(Date.now() - 86400_000).toISOString();
  try {
    const [byIp, byEmail, all] = await Promise.all([
      db.from("contact_sends").select("id", { count: "exact", head: true }).eq("ip_hash", ipHash).gte("created_at", hourAgo),
      db.from("contact_sends").select("id", { count: "exact", head: true }).eq("email", email.toLowerCase()).gte("created_at", dayAgo),
      db.from("contact_sends").select("id", { count: "exact", head: true }).gte("created_at", dayAgo),
    ]);
    if (byIp.error || byEmail.error || all.error) {
      console.error("[send-contact-email] limit check failed:", byIp.error?.message ?? byEmail.error?.message ?? all.error?.message);
      return null;
    }
    if ((byIp.count ?? 0) >= PER_IP_PER_HOUR || (byEmail.count ?? 0) >= PER_ADDRESS_PER_DAY || (all.count ?? 0) >= ALL_PER_DAY) {
      return "We've received several messages from you already. Please wait a little and try again, or email us directly.";
    }
    const { error } = await db.from("contact_sends").insert({ ip_hash: ipHash, email: email.toLowerCase() });
    if (error) console.error("[send-contact-email] could not record send:", error.message);
  } catch (e) {
    console.error("[send-contact-email] limit check threw:", e);
  }
  return null;
}

const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");

type Row = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  subject: string | null;
  message: string;
  source: string;
  owner_status: string;
  confirm_status: string;
  attempts: number;
};

const ROW_COLUMNS = "id, name, email, phone, subject, message, source, owner_status, confirm_status, attempts";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "POST only" }, 405);

  const body = await req.json().catch(() => ({} as Record<string, unknown>));

  // A filled honeypot is a bot. Answer like a success and do nothing.
  if (str(body.website)) return json({ ok: true, saved: true, notified: true, confirmation: "skipped" });

  const name = str(body.name);
  const email = str(body.email);
  const message = typeof body.message === "string" ? body.message.replace(/\r\n?/g, "\n").trim() : "";
  const phone = str(body.phone) || null;
  const subject = str(body.subject) || null;
  const sourceKey = str(body.source) || "contact";
  const source = SOURCES[sourceKey];
  const requestId = UUID_RE.test(str(body.request_id)) ? str(body.request_id).toLowerCase() : crypto.randomUUID();

  const fieldErrors: Record<string, string> = {};
  if (!name || name.length > LIMITS.name) fieldErrors.name = `Please enter your name (up to ${LIMITS.name} characters).`;
  if (!isValidEmail(email)) fieldErrors.email = "Please enter a valid email address.";
  if (phone && phone.length > LIMITS.phone) fieldErrors.phone = "That phone number is too long.";
  if (subject && subject.length > LIMITS.subject) fieldErrors.subject = `Please keep the subject under ${LIMITS.subject} characters.`;
  if (!message || message.length > LIMITS.message) fieldErrors.message = `Please write a message (up to ${LIMITS.message} characters).`;
  if (!source) fieldErrors.source = "Unknown form.";
  if (Object.keys(fieldErrors).length > 0) return json({ error: Object.values(fieldErrors)[0], fields: fieldErrors, code: "invalid" }, 400);

  const url = Deno.env.get("SUPABASE_URL") ?? "";
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || req.headers.get("cf-connecting-ip") || "unknown";
  const ipHash = await sha256(`contact:${ip}`);

  // ── 1. Save (or find the earlier save of this same submission) ──────────────────────────
  let row: Row | null = null;
  let saveError: string | null = null;
  try {
    const existing = await db.from("contact_submissions").select(ROW_COLUMNS).eq("request_id", requestId).maybeSingle();
    if (existing.data) {
      row = existing.data as Row;
      await db.from("contact_submissions").update({ attempts: row.attempts + 1 }).eq("id", row.id);
    } else {
      const limited = await checkLimits(db, ipHash, email);
      if (limited) return json({ error: limited, code: "rate_limited" }, 429, { "Retry-After": "3600" });
      const inserted = await db.from("contact_submissions")
        .insert({ request_id: requestId, source, name, email, phone, subject, message, ip_hash: ipHash })
        .select(ROW_COLUMNS).single();
      if (inserted.data) row = inserted.data as Row;
      else {
        // A parallel retry may have saved it a moment ago.
        const again = await db.from("contact_submissions").select(ROW_COLUMNS).eq("request_id", requestId).maybeSingle();
        if (again.data) row = again.data as Row;
        else saveError = inserted.error?.message ?? "insert returned nothing";
      }
    }
  } catch (e) {
    saveError = e instanceof Error ? e.message : String(e);
  }
  if (saveError) console.error("[send-contact-email] could not save submission:", saveError);

  // If saving failed, the owner email is the only copy, so it is still sent.
  const submission: ContactSubmission = row
    ? { name: row.name, email: row.email, phone: row.phone, subject: row.subject, message: row.message, source: row.source, reference: row.id.slice(0, 8).toUpperCase() }
    : { name, email, phone, subject, message, source, reference: null };
  const idemBase = row ? row.id : requestId;
  const mark = async (patch: Record<string, unknown>) => {
    if (!row) return;
    const { error } = await db.from("contact_submissions").update(patch).eq("id", row.id);
    if (error) console.error("[send-contact-email] could not record delivery status:", error.message);
  };

  // ── 2. Owner notification (required) ────────────────────────────────────────────────────
  if (!row || row.owner_status !== "sent") {
    const admin = renderAdminEmail(submission);
    const sent = await sendViaResend(
      { from: SENDER.from, to: [OWNER_EMAIL], reply_to: submission.email, subject: admin.subject, html: admin.html, text: admin.text },
      `contact-owner/${idemBase}`,
    );
    if (!sent.ok) {
      console.error(`[send-contact-email] owner email failed [${sent.status}]: ${sent.error}`);
      await mark({ owner_status: "failed", owner_error: `${sent.status}: ${sent.error}`.slice(0, 500) });
      return json({
        ok: false,
        saved: !!row,
        notified: false,
        code: "notify_failed",
        error: row
          ? "Your message is saved, but we could not notify the team just now. Please try sending again in a moment; it will not be duplicated."
          : "We could not send your message just now. Please try again in a moment.",
      }, 502);
    }
    await mark({ owner_status: "sent", owner_email_id: sent.id, owner_error: null, owner_sent_at: new Date().toISOString() });
  }

  // ── 3. Confirmation to the submitter (best effort) ──────────────────────────────────────
  let confirmation: "sent" | "failed" | "skipped" = row?.confirm_status === "sent" ? "sent" : "skipped";
  if (row?.confirm_status !== "sent") {
    if (isTestAddress(submission.email)) {
      confirmation = "skipped";
      await mark({ confirm_status: "skipped" });
    } else {
      const conf = renderConfirmationEmail(submission);
      const sent = await sendViaResend(
        { from: SENDER.from, to: [submission.email], reply_to: SENDER.replyTo, subject: conf.subject, html: conf.html, text: conf.text },
        `contact-confirm/${idemBase}`,
      );
      if (sent.ok) {
        confirmation = "sent";
        await mark({ confirm_status: "sent", confirm_email_id: sent.id, confirm_error: null, confirm_sent_at: new Date().toISOString() });
      } else {
        confirmation = "failed";
        console.error(`[send-contact-email] confirmation failed [${sent.status}]: ${sent.error}`);
        await mark({ confirm_status: "failed", confirm_error: `${sent.status}: ${sent.error}`.slice(0, 500) });
      }
    }
  }

  return json({ ok: true, saved: !!row, notified: true, confirmation, reference: submission.reference });
});
