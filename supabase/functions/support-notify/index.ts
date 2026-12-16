// Help desk emails.
//
// Called by the database (pg_net) after a ticket is filed or a public message is
// posted, never by the browser. Authenticated with the Vault token
// ai_dev_scheduler_token (checked by the SQL function ai_dev_scheduler_token_ok).
//
//   new ticket            -> the owner (CONTACT_EMAIL), if ai_dev_config.email_owner
//   member replies        -> the owner, if email_owner
//   support / AI replies  -> the member, if email_members
//
// Addresses on reserved test domains (example.com, .test, .invalid) are never
// emailed, so throwaway test accounts never bounce mail off our domain.
// Calls no model; nothing to meter.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const FROM_ADDRESS = "Ministry OS <admin@getministryos.com>";
const OWNER_EMAIL = Deno.env.get("CONTACT_EMAIL") ?? "revtjohnson83@gmail.com";
const SITE = "https://getministryos.com";

const json = (b: unknown, status = 200) =>
  new Response(JSON.stringify(b), { status, headers: { "Content-Type": "application/json" } });

const isTestAddress = (e: string | null | undefined) =>
  !e || /@(example\.(com|org|net)|[^@]+\.(test|invalid|example|localhost))$/i.test(e.trim());

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function page(heading: string, intro: string, quote: string, cta: string, href: string): string {
  return `<!doctype html><html><body style="margin:0;background:#f5f1e8;font-family:Georgia,serif;">
<table width="100%" cellpadding="0" cellspacing="0" style="padding:32px 12px;"><tr><td align="center">
<table width="560" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:12px;overflow:hidden;border:1px solid #e6dcc6;">
<tr><td style="background:#1a2332;padding:22px 28px;color:#c9952b;font-size:20px;">Ministry OS</td></tr>
<tr><td style="padding:28px;color:#1a2332;font-size:15px;line-height:1.6;">
<p style="font-size:19px;margin:0 0 12px;">${esc(heading)}</p>
<p style="margin:0 0 18px;color:#3d4a5c;">${esc(intro)}</p>
<div style="border-left:3px solid #c9952b;padding:4px 0 4px 14px;color:#3d4a5c;white-space:pre-wrap;">${esc(quote)}</div>
<p style="margin:26px 0 0;"><a href="${href}" style="display:inline-block;background:#1a2332;color:#ffffff;text-decoration:none;padding:12px 26px;border-radius:8px;font-family:Arial,sans-serif;font-size:13px;font-weight:bold;letter-spacing:.5px;">${esc(cta)}</a></p>
</td></tr></table></td></tr></table></body></html>`;
}

async function send(to: string, subject: string, html: string, text: string): Promise<string> {
  const key = Deno.env.get("RESEND_API_KEY");
  if (!key) return "no RESEND_API_KEY";
  if (isTestAddress(to)) return "test address, not sent";
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: FROM_ADDRESS, to: [to], subject, html, text }),
  });
  return res.ok ? "sent" : `resend ${res.status}: ${(await res.text()).slice(0, 200)}`;
}

const clip = (s: string, n = 900) => (s.length > n ? s.slice(0, n).trimEnd() + " …" : s);

Deno.serve(async (req) => {
  if (req.method !== "POST") return json({ error: "POST only" }, 405);
  let body: { token?: string; ticket_id?: string; message_id?: string };
  try {
    body = await req.json();
  } catch {
    return json({ error: "bad json" }, 400);
  }

  const db = createClient(Deno.env.get("SUPABASE_URL") ?? "", Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "", {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: ok } = await db.rpc("ai_dev_scheduler_token_ok", { p_token: String(body.token ?? "") });
  if (ok !== true) return json({ error: "Not authorized." }, 401);

  const { data: cfg } = await db.from("ai_dev_config").select("email_members, email_owner").eq("id", true).maybeSingle();
  const emailMembers = cfg?.email_members !== false;
  const emailOwner = cfg?.email_owner !== false;

  // A new ticket: tell the owner.
  if (body.ticket_id) {
    const { data: t } = await db.from("support_tickets")
      .select("id, ticket_number, subject, description, category, reporter_name, reporter_email")
      .eq("id", body.ticket_id).maybeSingle();
    if (!t) return json({ skipped: "no ticket" });
    if (!emailOwner || isTestAddress(t.reporter_email)) return json({ skipped: "owner emails off or test account" });
    const href = `${SITE}/admin/support/${t.id}`;
    const status = await send(
      OWNER_EMAIL,
      `New help request ${t.ticket_number}: ${t.subject}`,
      page(`${t.reporter_name ?? "A member"} asked for help`, `${t.ticket_number} · ${t.category}`, clip(t.description), "Open the ticket", href),
      `${t.reporter_name ?? "A member"} asked for help (${t.ticket_number}).\n\n${t.subject}\n\n${clip(t.description)}\n\n${href}`,
    );
    return json({ status });
  }

  if (!body.message_id) return json({ error: "ticket_id or message_id required" }, 400);
  const { data: m } = await db.from("support_messages")
    .select("id, ticket_id, author_kind, body, is_internal, kind")
    .eq("id", body.message_id).maybeSingle();
  if (!m || m.is_internal) return json({ skipped: "no public message" });
  const { data: t } = await db.from("support_tickets")
    .select("id, ticket_number, subject, reporter_name, reporter_email, user_id")
    .eq("id", m.ticket_id).maybeSingle();
  if (!t) return json({ skipped: "no ticket" });

  if (m.author_kind === "user") {
    if (!emailOwner || isTestAddress(t.reporter_email)) return json({ skipped: "owner emails off or test account" });
    const href = `${SITE}/admin/support/${t.id}`;
    const status = await send(
      OWNER_EMAIL,
      `Reply on ${t.ticket_number}: ${t.subject}`,
      page(`${t.reporter_name ?? "The member"} replied`, `${t.ticket_number} · ${t.subject}`, clip(m.body), "Open the ticket", href),
      `${t.reporter_name ?? "The member"} replied on ${t.ticket_number}.\n\n${clip(m.body)}\n\n${href}`,
    );
    return json({ status });
  }

  if (!emailMembers) return json({ skipped: "member emails off" });
  const href = `${SITE}/help/${t.id}`;
  const heading = m.kind === "resolution" ? "Your request has been resolved" : "You have a reply from Ministry OS Support";
  const status = await send(
    t.reporter_email ?? "",
    `${m.kind === "resolution" ? "Resolved" : "Reply"}: ${t.subject} (${t.ticket_number})`,
    page(heading, `About “${t.subject}” (${t.ticket_number})`, clip(m.body), "Open the conversation", href),
    `${heading}\n\nAbout "${t.subject}" (${t.ticket_number})\n\n${clip(m.body)}\n\nOpen the conversation: ${href}`,
  );
  return json({ status });
});
