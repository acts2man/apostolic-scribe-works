import { serve } from "https://deno.land/std@0.224.0/http/server.ts";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

// Limits on the public contact form (it needs no account, and it emails a copy to
// the address typed in, so without limits it is a free way to send our mail to anyone).
const PER_IP_PER_HOUR = 3;
const PER_ADDRESS_PER_DAY = 2;
const ALL_PER_DAY = 100;

async function sha256(text: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** Records this send, or returns a message saying why it is refused. Fails open if the table is unreachable. */
async function checkLimits(req: Request, email: string): Promise<string | null> {
  const url = Deno.env.get("SUPABASE_URL") ?? "";
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  if (!url || !key) return null;
  const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || req.headers.get("cf-connecting-ip") || "unknown";
  const ipHash = await sha256(`contact:${ip}`);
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

// Where contact-form submissions are delivered. This one is a config value, not
// an entitlement check, so it stays an address — but it is now overridable via
// the CONTACT_EMAIL secret rather than being compiled in.
const ADMIN_EMAIL = Deno.env.get("CONTACT_EMAIL") ?? "revtjohnson83@gmail.com";
const FROM_ADDRESS = "MinistryOS <admin@getministryos.com>";
const BRAND = {
  navy: "#1a2332",
  navyDark: "#121a26",
  gold: "#c9952b",
  goldLight: "#e8c876",
  text: "#1a2332",
  muted: "#6b7280",
  border: "#e5e7eb",
  pageBg: "#f4f4f5",
};

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function headerHtml(): string {
  return `
    <div style="background:linear-gradient(135deg, ${BRAND.navy} 0%, ${BRAND.navyDark} 100%);border-bottom:3px solid ${BRAND.gold};padding:32px 40px;text-align:center;">
      <div style="color:${BRAND.gold};font-size:26px;font-weight:bold;letter-spacing:2px;font-family:Georgia,serif;">MinistryOS</div>
    </div>`;
}

function footerHtml(): string {
  return `
    <div style="background:${BRAND.navy};padding:24px 40px;text-align:center;">
      <div style="color:${BRAND.gold};font-size:11px;letter-spacing:2px;text-transform:uppercase;margin-bottom:8px;">Equipping ministers and believers worldwide</div>
      <div style="color:rgba(255,255,255,0.5);font-size:12px;">MinistryOS · getministryos.com</div>
    </div>`;
}

function wrapHtml(previewText: string, bodyInner: string): string {
  return `<!DOCTYPE html>
<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:${BRAND.pageBg};font-family:Arial,Helvetica,sans-serif;">
  <div style="display:none;max-height:0;overflow:hidden;">${escapeHtml(previewText)}</div>
  <div style="max-width:600px;margin:24px auto;background:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 4px 16px rgba(0,0,0,0.08);">
    ${headerHtml()}
    <div style="padding:36px 40px;">${bodyInner}</div>
    ${footerHtml()}
  </div>
</body></html>`;
}

function renderAdminEmail(name: string, email: string, message: string) {
  const safeName = escapeHtml(name);
  const safeEmail = escapeHtml(email);
  const safeMessage = escapeHtml(message);
  const firstName = escapeHtml(name.split(" ")[0] || name);
  const html = wrapHtml(`New contact form message from ${safeName}`, `
    <div style="display:inline-block;background:${BRAND.gold};color:${BRAND.navy};font-size:11px;font-weight:bold;letter-spacing:2px;text-transform:uppercase;padding:6px 14px;border-radius:999px;margin-bottom:16px;">New Contact Message</div>
    <h1 style="color:${BRAND.text};font-size:24px;margin:0 0 24px;font-family:Georgia,serif;">Someone reached out</h1>
    <table style="width:100%;border-collapse:collapse;">
      <tr>
        <td style="color:${BRAND.muted};font-size:11px;text-transform:uppercase;letter-spacing:1px;padding:10px 0;border-bottom:1px solid ${BRAND.border};width:90px;vertical-align:top;">Name</td>
        <td style="color:${BRAND.text};font-size:14px;padding:10px 0;border-bottom:1px solid ${BRAND.border};">${safeName}</td>
      </tr>
      <tr>
        <td style="color:${BRAND.muted};font-size:11px;text-transform:uppercase;letter-spacing:1px;padding:10px 0;border-bottom:1px solid ${BRAND.border};vertical-align:top;">Email</td>
        <td style="color:${BRAND.text};font-size:14px;padding:10px 0;border-bottom:1px solid ${BRAND.border};"><a href="mailto:${safeEmail}" style="color:${BRAND.gold};">${safeEmail}</a></td>
      </tr>
    </table>
    <div style="margin-top:24px;background:#f9fafb;border-left:4px solid ${BRAND.gold};padding:16px 20px;color:${BRAND.text};font-size:14px;line-height:1.6;white-space:pre-wrap;">${safeMessage}</div>
    <div style="margin-top:28px;text-align:center;">
      <a href="mailto:${safeEmail}" style="display:inline-block;background:${BRAND.navy};color:#ffffff;font-size:13px;font-weight:bold;letter-spacing:1px;text-decoration:none;padding:14px 32px;border-radius:8px;">Reply to ${firstName}</a>
    </div>`);
  const text = `New contact form message\n\nName: ${name}\nEmail: ${email}\n\nMessage:\n${message}\n`;
  return { subject: `New contact message from ${name}`, html, text };
}

function renderConfirmationEmail(name: string, message: string) {
  const firstName = escapeHtml(name.split(" ")[0] || name);
  const safeMessage = escapeHtml(message);
  const html = wrapHtml("We received your message", `
    <div style="display:inline-block;background:${BRAND.gold};color:${BRAND.navy};font-size:11px;font-weight:bold;letter-spacing:2px;text-transform:uppercase;padding:6px 14px;border-radius:999px;margin-bottom:16px;">Message Received</div>
    <h1 style="color:${BRAND.text};font-size:24px;margin:0 0 16px;font-family:Georgia,serif;">Thank you, ${firstName}</h1>
    <p style="color:${BRAND.text};font-size:14px;line-height:1.7;margin:0 0 20px;">We've received your message and will get back to you as soon as possible. Here's a copy of what you sent:</p>
    <div style="background:#f9fafb;border-left:4px solid ${BRAND.gold};padding:16px 20px;color:${BRAND.text};font-size:14px;line-height:1.6;white-space:pre-wrap;">${safeMessage}</div>
    <p style="color:${BRAND.muted};font-size:13px;line-height:1.6;margin:24px 0 0;">Grace and peace,<br><strong style="color:${BRAND.text};">The MinistryOS Team</strong></p>`);
  const text = `Thank you, ${name.split(" ")[0] || name}\n\nWe've received your message and will get back to you as soon as possible.\n\nYour message:\n${message}\n\nGrace and peace,\nThe MinistryOS Team\n`;
  return { subject: "We received your message — MinistryOS", html, text };
}

async function sendEmail(
  apiKey: string,
  payload: { from: string; to: string[]; subject: string; html: string; text: string; reply_to?: string },
): Promise<{ ok: boolean; status: number; body: string }> {
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify(payload),
  });
  const body = await res.text();
  return { ok: res.ok, status: res.status, body };
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");
    if (!RESEND_API_KEY) {
      throw new Error("RESEND_API_KEY is not configured");
    }

    const body = await req.json().catch(() => ({}));
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const email = typeof body.email === "string" ? body.email.trim() : "";
    const message = typeof body.message === "string" ? body.message.trim() : "";

    const fieldErrors: Record<string, string> = {};
    if (!name || name.length > 120) fieldErrors.name = "Name is required (max 120 characters).";
    if (!email || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      fieldErrors.email = "A valid email address is required.";
    }
    if (!message || message.length > 5000) fieldErrors.message = "Message is required (max 5000 characters).";
    if (Object.keys(fieldErrors).length > 0) {
      return new Response(JSON.stringify({ error: fieldErrors }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const limited = await checkLimits(req, email);
    if (limited) {
      return new Response(JSON.stringify({ error: limited, code: "rate_limited" }), {
        status: 429,
        headers: { ...corsHeaders, "Content-Type": "application/json", "Retry-After": "3600" },
      });
    }

    // Admin notification — required; failure is an error
    const admin = renderAdminEmail(name, email, message);
    const adminResult = await sendEmail(RESEND_API_KEY, {
      from: FROM_ADDRESS,
      to: [ADMIN_EMAIL],
      reply_to: email,
      subject: admin.subject,
      html: admin.html,
      text: admin.text,
    });
    if (!adminResult.ok) {
      console.error(`Resend admin email failed [${adminResult.status}]: ${adminResult.body}`);
      return new Response(
        JSON.stringify({ error: "Provider request failed", status: adminResult.status, details: adminResult.body }),
        { status: adminResult.status, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    // Confirmation email — best-effort, never blocks
    try {
      const confirmation = renderConfirmationEmail(name, message);
      const confirmResult = await sendEmail(RESEND_API_KEY, {
        from: FROM_ADDRESS,
        to: [email],
        subject: confirmation.subject,
        html: confirmation.html,
        text: confirmation.text,
      });
      if (!confirmResult.ok) {
        console.error(`Resend confirmation email failed [${confirmResult.status}]: ${confirmResult.body}`);
      }
    } catch (e) {
      console.error("Confirmation email error:", e);
    }

    return new Response(JSON.stringify({ ok: true }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("send-contact-email error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unexpected error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
