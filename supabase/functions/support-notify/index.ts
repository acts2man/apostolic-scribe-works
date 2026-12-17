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
import { badge, BRAND, button, emailLayout, heading, messageBlock, NOT_MONITORED_NOTE, paragraph, SENDER, textFooter } from "../_shared/email-templates.ts";
import { sendViaResend } from "../_shared/resend.ts";

const OWNER_EMAIL = Deno.env.get("CONTACT_EMAIL") ?? "revtjohnson83@gmail.com";
const SITE = BRAND.site;

const json = (b: unknown, status = 200) =>
  new Response(JSON.stringify(b), { status, headers: { "Content-Type": "application/json" } });

const isTestAddress = (e: string | null | undefined) =>
  !e || /@(example\.(com|org|net)|[^@]+\.(test|invalid|example|localhost))$/i.test(e.trim());

type Audience = "owner" | "member";

/** One help-desk email in the shared MinistryOS layout. */
function page(audience: Audience, label: string, title: string, intro: string, quote: string, cta: string, href: string): string {
  return emailLayout({
    preview: `${title}: ${quote.replace(/\s+/g, " ").slice(0, 100)}`,
    footerNote: audience === "member"
      ? `The quickest way to answer is in the conversation itself. ${NOT_MONITORED_NOTE}`
      : "Answer in the ticket so the member sees it in MinistryOS.",
    bodyHtml: [badge(label), heading(title), paragraph(intro, { muted: true }), messageBlock(quote), button(href, cta)].join(""),
  });
}

async function send(audience: Audience, to: string, subject: string, html: string, text: string, idem: string): Promise<string> {
  if (isTestAddress(to)) return "test address, not sent";
  const r = await sendViaResend({
    from: SENDER.from,
    to: [to],
    subject,
    html,
    text: text + textFooter(audience === "member" ? NOT_MONITORED_NOTE : ""),
    ...(audience === "member" ? { reply_to: SENDER.replyTo } : {}),
  }, idem);
  return r.ok ? "sent" : `resend ${r.status}: ${(r.error ?? "").slice(0, 200)}`;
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
      "owner",
      OWNER_EMAIL,
      `New help request ${t.ticket_number}: ${t.subject}`,
      page("owner", "New help request", `${t.reporter_name ?? "A member"} asked for help`, `${t.ticket_number} · ${t.category} · ${t.subject}`, clip(t.description), "Open the ticket", href),
      `${t.reporter_name ?? "A member"} asked for help (${t.ticket_number}).\n\n${t.subject}\n\n${clip(t.description)}\n\n${href}`,
      `support-ticket/${t.id}`,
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
      "owner",
      OWNER_EMAIL,
      `Reply on ${t.ticket_number}: ${t.subject}`,
      page("owner", "Member reply", `${t.reporter_name ?? "The member"} replied`, `${t.ticket_number} · ${t.subject}`, clip(m.body), "Open the ticket", href),
      `${t.reporter_name ?? "The member"} replied on ${t.ticket_number}.\n\n${clip(m.body)}\n\n${href}`,
      `support-message/${m.id}`,
    );
    return json({ status });
  }

  if (!emailMembers) return json({ skipped: "member emails off" });
  const href = `${SITE}/help/${t.id}`;
  const title = m.kind === "resolution" ? "Your request has been resolved" : "You have a reply from MinistryOS Support";
  const status = await send(
    "member",
    t.reporter_email ?? "",
    `${m.kind === "resolution" ? "Resolved" : "Reply"}: ${t.subject} (${t.ticket_number})`,
    page("member", m.kind === "resolution" ? "Resolved" : "Support reply", title, `About “${t.subject}” (${t.ticket_number})`, clip(m.body), "Open the conversation", href),
    `${title}\n\nAbout "${t.subject}" (${t.ticket_number})\n\n${clip(m.body)}\n\nOpen the conversation: ${href}`,
    `support-message/${m.id}`,
  );
  return json({ status });
});
