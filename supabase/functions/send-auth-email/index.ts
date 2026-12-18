// Supabase Auth "Send Email" hook: every account email (password reset, sign-up
// confirmation, invitation, magic link, email change, reauthentication code) is
// rendered here in the MinistryOS look and sent through Resend.
//
// Why: with no custom SMTP, Supabase's built-in mailer only delivers to the project's
// team addresses (2 an hour), so real members never received a reset or confirmation
// email. This hook replaces it.
//
// Called by Supabase Auth, never by the browser: verify_jwt is off (config.toml) and
// every request must carry a valid Standard Webhooks signature made with
// SEND_EMAIL_HOOK_SECRET (the same "v1,whsec_…" value set on the hook in Auth → Hooks).
//
// The action link is Supabase's own verify endpoint, the same address the dashboard
// template's {{ .ConfirmationURL }} produces. Never replace it with an app URL: the
// auth server checks the token there and then redirects to redirect_to, which it has
// already matched against the allowed Redirect URLs.
import { Webhook } from "https://esm.sh/standardwebhooks@1.0.0";

const FROM_ADDRESS = "MinistryOS <noreply@mailappsender.com>";
const REPLY_TO = "revtjohnson83@gmail.com";
const SITE = "https://getministryos.com";

const BRAND = {
  navy: "#1a2332",
  navyDark: "#121a26",
  gold: "#c9952b",
  text: "#1a2332",
  muted: "#6b7280",
  border: "#e5e7eb",
  pageBg: "#f5f1e8",
};

type EmailData = {
  token: string;
  token_hash: string;
  redirect_to: string;
  email_action_type: string;
  site_url: string;
  token_new: string;
  token_hash_new: string;
};
type HookUser = { email: string; new_email?: string; user_metadata?: Record<string, unknown> };

export function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** Supabase's verify endpoint: what {{ .ConfirmationURL }} expands to in a dashboard template. */
export function confirmationUrl(supabaseUrl: string, tokenHash: string, type: string, redirectTo: string): string {
  const u = new URL(`${supabaseUrl.replace(/\/$/, "")}/auth/v1/verify`);
  u.searchParams.set("token", tokenHash);
  u.searchParams.set("type", type);
  if (redirectTo) u.searchParams.set("redirect_to", redirectTo);
  return u.toString();
}

function layout(preview: string, body: string): string {
  return `<!DOCTYPE html>
<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>MinistryOS</title></head>
<body style="margin:0;padding:0;background:${BRAND.pageBg};font-family:Arial,Helvetica,sans-serif;">
<div style="display:none;max-height:0;overflow:hidden;">${escapeHtml(preview)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${BRAND.pageBg};">
<tr><td align="center" style="padding:24px 12px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border-radius:12px;overflow:hidden;">
<tr><td style="background:${BRAND.navy};border-bottom:3px solid ${BRAND.gold};padding:28px 40px;text-align:center;">
<span style="color:#ffffff;font-size:26px;letter-spacing:1px;font-family:Georgia,'Times New Roman',serif;">Ministry<b style="color:${BRAND.gold};">OS</b></span>
</td></tr>
<tr><td style="padding:36px 40px;color:${BRAND.text};font-size:15px;line-height:1.65;">${body}</td></tr>
<tr><td style="background:${BRAND.navy};padding:22px 40px;text-align:center;">
<div style="color:rgba(255,255,255,0.65);font-size:12px;line-height:1.6;">MinistryOS · <a href="${SITE}" style="color:${BRAND.gold};text-decoration:none;">getministryos.com</a><br>You received this because someone used this address on MinistryOS.</div>
</td></tr>
</table>
</td></tr>
</table>
</body></html>`;
}

function button(href: string, label: string): string {
  return `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:28px 0;"><tr><td style="background:${BRAND.gold};border-radius:8px;">
<a href="${escapeHtml(href)}" style="display:inline-block;padding:14px 32px;color:${BRAND.navy};font-size:15px;font-weight:bold;text-decoration:none;">${escapeHtml(label)}</a>
</td></tr></table>`;
}

function fallbackLink(href: string): string {
  return `<p style="color:${BRAND.muted};font-size:12px;line-height:1.6;margin:0 0 16px;">If the button does not work, copy this address into your browser:<br><a href="${escapeHtml(href)}" style="color:${BRAND.muted};word-break:break-all;">${escapeHtml(href)}</a></p>`;
}

function heading(text: string): string {
  return `<h1 style="margin:0 0 16px;font-size:24px;font-weight:normal;font-family:Georgia,'Times New Roman',serif;color:${BRAND.text};">${escapeHtml(text)}</h1>`;
}

function p(text: string): string {
  return `<p style="margin:0 0 14px;">${text}</p>`;
}

function note(text: string): string {
  return `<p style="margin:16px 0 0;color:${BRAND.muted};font-size:13px;">${text}</p>`;
}

function codeBlock(code: string): string {
  return `<div style="margin:24px 0;font-size:30px;letter-spacing:6px;font-weight:bold;font-family:'Courier New',monospace;color:${BRAND.navy};">${escapeHtml(code)}</div>`;
}

export type Rendered = { subject: string; html: string; text: string };

/** One email. `link` is the verify URL (absent only for reauthentication, which is a code). */
export function render(action: string, link: string, code: string, opts: { newEmail?: string; toCurrent?: boolean } = {}): Rendered {
  switch (action) {
    case "recovery":
      return {
        subject: "Reset your MinistryOS password",
        html: layout("Set a new password for your MinistryOS account.", [
          heading("Reset your password"),
          p("We received a request to reset the password on your MinistryOS account. Choose a new one with the button below."),
          button(link, "Reset password"),
          fallbackLink(link),
          note("The link works once, for one hour. If you did not ask to reset your password, you can ignore this email; your password will not change."),
        ].join("")),
        text: `Reset your MinistryOS password\n\nWe received a request to reset the password on your MinistryOS account. Open this link to choose a new one:\n\n${link}\n\nThe link works once, for one hour. If you did not ask to reset your password, you can ignore this email; your password will not change.\n\nMinistryOS · getministryos.com`,
      };
    case "signup":
      return {
        subject: "Confirm your MinistryOS account",
        html: layout("Confirm your email to finish setting up MinistryOS.", [
          heading("Confirm your email"),
          p("Welcome to MinistryOS. Confirm this address to finish setting up your account."),
          button(link, "Confirm my email"),
          fallbackLink(link),
          note("If you did not create a MinistryOS account, you can ignore this email."),
        ].join("")),
        text: `Confirm your MinistryOS account\n\nWelcome to MinistryOS. Confirm this address to finish setting up your account:\n\n${link}\n\nIf you did not create a MinistryOS account, you can ignore this email.\n\nMinistryOS · getministryos.com`,
      };
    case "invite":
      return {
        subject: "You're invited to MinistryOS",
        html: layout("Accept your invitation to MinistryOS.", [
          heading("You're invited"),
          p("You have been invited to join MinistryOS. Accept the invitation to set up your account."),
          button(link, "Accept invitation"),
          fallbackLink(link),
          note("If you were not expecting this, you can ignore this email."),
        ].join("")),
        text: `You're invited to MinistryOS\n\nAccept the invitation to set up your account:\n\n${link}\n\nIf you were not expecting this, you can ignore this email.\n\nMinistryOS · getministryos.com`,
      };
    case "magiclink":
      return {
        subject: "Your MinistryOS sign-in link",
        html: layout("Sign in to MinistryOS.", [
          heading("Sign in to MinistryOS"),
          p("Use the button below to sign in. You can also enter this code:"),
          codeBlock(code),
          button(link, "Sign in"),
          fallbackLink(link),
          note("The link works once, for one hour. If you did not ask to sign in, you can ignore this email."),
        ].join("")),
        text: `Sign in to MinistryOS\n\nOpen this link to sign in:\n\n${link}\n\nOr enter this code: ${code}\n\nIf you did not ask to sign in, you can ignore this email.\n\nMinistryOS · getministryos.com`,
      };
    case "email_change": {
      const target = opts.newEmail ? escapeHtml(opts.newEmail) : "a new address";
      const intro = opts.toCurrent
        ? `Someone asked to change the email on your MinistryOS account to <strong>${target}</strong>. Confirm it from this address too.`
        : `Confirm <strong>${target}</strong> as the new email for your MinistryOS account.`;
      return {
        subject: "Confirm your new MinistryOS email",
        html: layout("Confirm the change of email on your MinistryOS account.", [
          heading("Confirm your email change"),
          p(intro),
          button(link, "Confirm email change"),
          fallbackLink(link),
          note("If you did not ask for this change, do not open the link, and reply to this email so we can help."),
        ].join("")),
        text: `Confirm your new MinistryOS email\n\n${intro.replace(/<[^>]+>/g, "")}\n\n${link}\n\nIf you did not ask for this change, do not open the link, and reply to this email so we can help.\n\nMinistryOS · getministryos.com`,
      };
    }
    case "reauthentication":
      return {
        subject: "Your MinistryOS confirmation code",
        html: layout("Your MinistryOS confirmation code.", [
          heading("Confirm it's you"),
          p("Enter this code to confirm the change on your account:"),
          codeBlock(code),
          note("If you did not ask for this, you can ignore this email."),
        ].join("")),
        text: `Your MinistryOS confirmation code: ${code}\n\nIf you did not ask for this, you can ignore this email.\n\nMinistryOS · getministryos.com`,
      };
    default:
      return {
        subject: "Your MinistryOS account",
        html: layout("A message about your MinistryOS account.", [
          heading("Confirm with MinistryOS"),
          link ? button(link, "Continue") + fallbackLink(link) : codeBlock(code),
          note("If you did not ask for this, you can ignore this email."),
        ].join("")),
        text: `${link || code}\n\nIf you did not ask for this, you can ignore this email.\n\nMinistryOS · getministryos.com`,
      };
  }
}

async function send(apiKey: string, to: string, email: Rendered): Promise<void> {
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({ from: FROM_ADDRESS, to: [to], reply_to: REPLY_TO, ...email }),
  });
  if (!res.ok) throw new Error(`resend ${res.status}: ${(await res.text()).slice(0, 200)}`);
}

function hookError(status: number, message: string) {
  return new Response(JSON.stringify({ error: { http_code: status, message } }), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return hookError(405, "method not allowed");

  const secret = Deno.env.get("SEND_EMAIL_HOOK_SECRET");
  const apiKey = Deno.env.get("RESEND_API_KEY");
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  if (!secret || !apiKey || !supabaseUrl) return hookError(500, "email sending is not configured");

  const payload = await req.text();
  let user: HookUser;
  let data: EmailData;
  try {
    const wh = new Webhook(secret.replace(/^v1,whsec_/, ""));
    ({ user, email_data: data } = wh.verify(payload, Object.fromEntries(req.headers)) as {
      user: HookUser;
      email_data: EmailData;
    });
  } catch {
    return hookError(401, "invalid signature");
  }

  const action = data.email_action_type;
  try {
    if (action === "email_change") {
      // Field names are reversed for backward compatibility (Supabase docs, Send Email Hook):
      // token_hash_new goes with the CURRENT address and `token`; token_hash with the NEW address and token_new.
      const sends: Promise<void>[] = [];
      if (data.token_hash_new && user.email) {
        const link = confirmationUrl(supabaseUrl, data.token_hash_new, action, data.redirect_to);
        sends.push(send(apiKey, user.email, render(action, link, data.token, { newEmail: user.new_email, toCurrent: true })));
      }
      if (data.token_hash && user.new_email) {
        const link = confirmationUrl(supabaseUrl, data.token_hash, action, data.redirect_to);
        sends.push(send(apiKey, user.new_email, render(action, link, data.token_new || data.token, { newEmail: user.new_email })));
      }
      if (!sends.length) return hookError(400, "email change without a token");
      await Promise.all(sends);
    } else {
      const link = action === "reauthentication" ? "" : confirmationUrl(supabaseUrl, data.token_hash, action, data.redirect_to);
      await send(apiKey, user.email, render(action, link, data.token));
    }
  } catch (err) {
    console.error("send-auth-email", action, err instanceof Error ? err.message : String(err));
    return hookError(500, "could not send the email");
  }

  console.log("send-auth-email sent", action);
  return new Response(JSON.stringify({}), { status: 200, headers: { "Content-Type": "application/json" } });
});
