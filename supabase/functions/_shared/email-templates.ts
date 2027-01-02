// MinistryOS transactional email templates.
//
// Pure functions only: no network calls, no secrets, no imports, so the same file runs in
// Deno (edge functions) and in vitest (src/test/emailTemplates.test.ts). Sending lives in
// _shared/resend.ts.
//
// Every value that came from a person (names, messages, subjects, addresses) is escaped
// before it reaches HTML, and mailto:/tel: links are only built from addresses and numbers
// that pass their own validation. Styles are inline HEX: email clients ignore CSS variables
// and stylesheets.

// ── Brand tokens (the app's navy + gold, the site's parchment page) ────────────────────────
export const BRAND = {
  name: "MinistryOS",
  tagline: "Study deeper. Preach clearer. Walk stronger.",
  site: "https://getministryos.com",
  siteLabel: "getministryos.com",
  logoUrl: "https://getministryos.com/icon-192.png",
  primary: "#1a2332", // navy
  primaryDark: "#121a26",
  accent: "#c9952b", // gold
  accentSoft: "#f6ecd6",
  text: "#1a2332",
  muted: "#5b6576",
  border: "#e6dcc6",
  pageBg: "#f5f1e8",
  panelBg: "#faf7f0",
  white: "#ffffff",
} as const;

export const SENDER = {
  from: `${BRAND.name} <noreply@mailappsender.com>`,
  /** Where people are told to write, and the Reply-To on everything sent to them. */
  replyTo: "revtjohnson83@gmail.com",
} as const;

export const NOT_MONITORED_NOTE =
  `This sending address is not monitored. To reach us, hit reply or email ${SENDER.replyTo}.`;

const SERIF = "Georgia,'Times New Roman',serif";
const SANS = "Arial,Helvetica,sans-serif";

// ── Safety helpers ─────────────────────────────────────────────────────────────────────────
export function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** Escaped text with line breaks kept (as <br>), for message bodies. */
export function escapeMultiline(value: unknown): string {
  return escapeHtml(String(value ?? "").replace(/\r\n?/g, "\n")).replace(/\n/g, "<br>");
}

const EMAIL_RE = /^[^\s@<>()"',;:\\[\]]+@[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?)+$/;

export function isValidEmail(value: unknown): value is string {
  return typeof value === "string" && value.length <= 254 && EMAIL_RE.test(value.trim());
}

/** A dialable number for a tel: link (7–15 digits, optional leading +), else null. */
export function telHref(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!/^[+()\d\s.-]{7,25}$/.test(trimmed)) return null;
  const digits = trimmed.replace(/[^\d]/g, "");
  if (digits.length < 7 || digits.length > 15) return null;
  return `tel:${trimmed.startsWith("+") ? "+" : ""}${digits}`;
}

export function firstName(name: string): string {
  return (name.trim().split(/\s+/)[0] || name.trim() || "friend").slice(0, 40);
}

// ── Building blocks ────────────────────────────────────────────────────────────────────────
export function badge(label: string): string {
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 16px;"><tr>
<td style="background:${BRAND.accentSoft};border:1px solid ${BRAND.accent};border-radius:999px;padding:5px 14px;font-family:${SANS};font-size:11px;font-weight:bold;letter-spacing:1.5px;text-transform:uppercase;color:#8a6414;">${escapeHtml(label)}</td>
</tr></table>`;
}

export function heading(text: string): string {
  return `<h1 style="margin:0 0 12px;font-family:${SERIF};font-size:26px;line-height:1.25;font-weight:normal;color:${BRAND.text};">${escapeHtml(text)}</h1>`;
}

export function paragraph(text: string, opts: { muted?: boolean } = {}): string {
  return `<p style="margin:0 0 18px;font-family:${SANS};font-size:15px;line-height:1.65;color:${opts.muted ? BRAND.muted : BRAND.text};">${escapeHtml(text)}</p>`;
}

/** Two-column label/value rows. Values are given as already-safe HTML. */
export function detailsTable(rows: [label: string, valueHtml: string][]): string {
  const body = rows
    .map(([label, value]) => `<tr>
<td valign="top" style="width:110px;padding:11px 12px 11px 0;border-bottom:1px solid ${BRAND.border};font-family:${SANS};font-size:11px;letter-spacing:1px;text-transform:uppercase;color:${BRAND.muted};">${escapeHtml(label)}</td>
<td valign="top" style="padding:11px 0;border-bottom:1px solid ${BRAND.border};font-family:${SANS};font-size:14px;line-height:1.5;color:${BRAND.text};word-break:break-word;">${value}</td>
</tr>`)
    .join("");
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;margin:8px 0 22px;border-top:1px solid ${BRAND.border};">${body}</table>`;
}

/** A quoted message: light panel, gold rule on the left, line breaks kept. */
export function messageBlock(text: string): string {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 22px;"><tr>
<td style="background:${BRAND.panelBg};border-left:4px solid ${BRAND.accent};padding:16px 20px;font-family:${SANS};font-size:14px;line-height:1.65;color:${BRAND.text};word-break:break-word;">${escapeMultiline(text)}</td>
</tr></table>`;
}

/** A button. href must already be validated by the caller (mailto:, tel: or https:). */
export function button(href: string, label: string, color: string = BRAND.primary, textColor: string = BRAND.white): string {
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="display:inline-table;margin:0 10px 10px 0;"><tr>
<td style="background:${color};border-radius:8px;"><a href="${escapeHtml(href)}" style="display:inline-block;padding:13px 26px;font-family:${SANS};font-size:14px;font-weight:bold;color:${textColor};text-decoration:none;border-radius:8px;">${escapeHtml(label)}</a></td>
</tr></table>`;
}

export function numberedSteps(title: string, steps: string[]): string {
  const rows = steps
    .map((s, i) => `<tr>
<td valign="top" style="width:40px;padding:0 0 14px;"><div style="width:28px;height:28px;line-height:28px;border-radius:50%;background:${BRAND.primary};color:${BRAND.accent};text-align:center;font-family:${SERIF};font-size:15px;">${i + 1}</div></td>
<td valign="top" style="padding:4px 0 14px;font-family:${SANS};font-size:14px;line-height:1.6;color:${BRAND.text};">${escapeHtml(s)}</td>
</tr>`)
    .join("");
  return `<p style="margin:6px 0 12px;font-family:${SERIF};font-size:18px;color:${BRAND.text};">${escapeHtml(title)}</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 10px;">${rows}</table>`;
}

/** The navy card with gold lettering that closes a confirmation. */
export function commitmentCard(title: string, lines: string[]): string {
  const items = lines
    .map((l) => `<p style="margin:0 0 8px;font-family:${SANS};font-size:14px;line-height:1.6;color:#e7e2d6;">${escapeHtml(l)}</p>`)
    .join("");
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:10px 0 6px;"><tr>
<td style="background:${BRAND.primary};border-radius:10px;border-top:3px solid ${BRAND.accent};padding:20px 22px;">
<p style="margin:0 0 10px;font-family:${SERIF};font-size:18px;color:${BRAND.accent};">${escapeHtml(title)}</p>${items}
</td></tr></table>`;
}

// ── The page ───────────────────────────────────────────────────────────────────────────────
export interface LayoutOptions {
  /** Inbox preview line (hidden in the body). */
  preview: string;
  /** Already-built, already-escaped body HTML. */
  bodyHtml: string;
  /** Footer note under the brand; defaults to the not-monitored note. Pass "" for none. */
  footerNote?: string;
}

export function emailLayout({ preview, bodyHtml, footerNote = NOT_MONITORED_NOTE }: LayoutOptions): string {
  const note = footerNote
    ? `<p style="margin:12px 0 0;font-family:${SANS};font-size:12px;line-height:1.6;color:#b9c0cc;">${escapeHtml(footerNote)}</p>`
    : "";
  return `<!DOCTYPE html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light"><meta name="supported-color-schemes" content="light">
<title>${escapeHtml(BRAND.name)}</title>
<style>@media only screen and (max-width:620px){.mos-card{width:100%!important}.mos-pad{padding-left:22px!important;padding-right:22px!important}}</style>
</head>
<body style="margin:0;padding:0;background:${BRAND.pageBg};">
<div style="display:none;max-height:0;max-width:0;overflow:hidden;opacity:0;mso-hide:all;font-size:1px;line-height:1px;color:${BRAND.pageBg};">${escapeHtml(preview)}&#8203;&nbsp;&#8203;&nbsp;&#8203;&nbsp;&#8203;&nbsp;</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${BRAND.pageBg};"><tr><td align="center" style="padding:28px 12px;">
<table role="presentation" class="mos-card" width="600" cellpadding="0" cellspacing="0" border="0" style="width:600px;max-width:600px;background:${BRAND.white};border-radius:12px;overflow:hidden;border:1px solid ${BRAND.border};box-shadow:0 6px 24px rgba(26,35,50,0.10);">
<tr><td class="mos-pad" align="center" bgcolor="${BRAND.primary}" style="background:${BRAND.primary};background-image:linear-gradient(135deg,${BRAND.primary} 0%,${BRAND.primaryDark} 100%);border-bottom:3px solid ${BRAND.accent};padding:28px 40px 24px;">
<img src="${BRAND.logoUrl}" width="44" height="44" alt="${escapeHtml(BRAND.name)} flame logo" style="display:block;border:0;border-radius:10px;margin:0 auto 10px;">
<div style="font-family:${SERIF};font-size:28px;line-height:1.1;color:${BRAND.white};letter-spacing:0.5px;">Ministry<b style="color:${BRAND.accent};">OS</b></div>
<div style="margin-top:8px;font-family:${SANS};font-size:11px;letter-spacing:2.5px;text-transform:uppercase;color:#c8cdd6;">${escapeHtml(BRAND.tagline)}</div>
</td></tr>
<tr><td class="mos-pad" style="padding:34px 40px 26px;">${bodyHtml}</td></tr>
<tr><td class="mos-pad" align="center" bgcolor="${BRAND.primary}" style="background:${BRAND.primary};padding:22px 40px;">
<p style="margin:0;font-family:${SERIF};font-size:16px;color:${BRAND.accent};">${escapeHtml(BRAND.name)}</p>
<p style="margin:4px 0 0;font-family:${SANS};font-size:12px;color:#c8cdd6;"><a href="${BRAND.site}" style="color:#c8cdd6;text-decoration:underline;">${escapeHtml(BRAND.siteLabel)}</a> &middot; <a href="mailto:${SENDER.replyTo}" style="color:#c8cdd6;text-decoration:underline;">${escapeHtml(SENDER.replyTo)}</a></p>
${note}
</td></tr>
</table>
</td></tr></table>
</body></html>`;
}

/** Plain-text footer that matches the HTML one. */
export function textFooter(note: string = NOT_MONITORED_NOTE): string {
  return `\n--\n${BRAND.name} · ${BRAND.siteLabel} · ${SENDER.replyTo}${note ? `\n${note}` : ""}\n`;
}

// ── Contact form ───────────────────────────────────────────────────────────────────────────
export interface ContactSubmission {
  name: string;
  email: string;
  message: string;
  phone?: string | null;
  subject?: string | null;
  /** Approved label of the form it came from, e.g. "Contact page". */
  source: string;
  /** Short reference shown to both sides, e.g. the first 8 characters of the row id. */
  reference?: string | null;
}

export interface RenderedEmail {
  subject: string;
  html: string;
  text: string;
}

const oneLine = (s: string, n: number) => {
  const flat = s.replace(/\s+/g, " ").trim();
  return flat.length > n ? `${flat.slice(0, n - 1).trimEnd()}…` : flat;
};

/** The owner's notification of a new contact-form submission. */
export function renderAdminEmail(s: ContactSubmission): RenderedEmail {
  const name = s.name.trim();
  const first = firstName(name);
  const emailOk = isValidEmail(s.email);
  const tel = telHref(s.phone ?? null);
  const subjectLine = s.subject?.trim() ? oneLine(s.subject, 80) : null;

  const rows: [string, string][] = [["Name", escapeHtml(name)]];
  rows.push([
    "Email",
    emailOk
      ? `<a href="mailto:${escapeHtml(s.email.trim())}" style="color:${BRAND.primary};text-decoration:underline;">${escapeHtml(s.email.trim())}</a>`
      : escapeHtml(s.email),
  ]);
  if (s.phone?.trim()) rows.push(["Phone", tel ? `<a href="${escapeHtml(tel)}" style="color:${BRAND.primary};text-decoration:underline;">${escapeHtml(s.phone.trim())}</a>` : escapeHtml(s.phone.trim())]);
  if (subjectLine) rows.push(["Subject", escapeHtml(subjectLine)]);
  rows.push(["Form", escapeHtml(s.source)]);
  if (s.reference) rows.push(["Reference", escapeHtml(s.reference)]);

  const buttons = [
    emailOk ? button(`mailto:${s.email.trim()}?subject=${encodeURIComponent(`Re: ${subjectLine ?? `your message to ${BRAND.name}`}`)}`, `Reply to ${first}`, BRAND.primary) : "",
    tel ? button(tel, "Call now", BRAND.accent, BRAND.primary) : "",
  ].join("");

  const html = emailLayout({
    preview: `${name}: ${oneLine(s.message, 110)}`,
    footerNote: `Sent from the ${s.source.toLowerCase()} form on ${BRAND.siteLabel}. Hitting reply writes to ${first}.`,
    bodyHtml: [
      badge("New message"),
      heading(`${name} wrote to ${BRAND.name}`),
      paragraph(`A new message came in through the ${s.source.toLowerCase()} form. It is saved, and a confirmation was offered to ${first}.`, { muted: true }),
      detailsTable(rows),
      `<p style="margin:0 0 8px;font-family:${SANS};font-size:11px;letter-spacing:1px;text-transform:uppercase;color:${BRAND.muted};">Message</p>`,
      messageBlock(s.message),
      buttons ? `<div style="margin:4px 0 0;">${buttons}</div>` : "",
    ].join(""),
  });

  const text = [
    `New message to ${BRAND.name} (${s.source})`,
    "",
    `Name: ${name}`,
    `Email: ${s.email.trim()}`,
    s.phone?.trim() ? `Phone: ${s.phone.trim()}` : "",
    subjectLine ? `Subject: ${subjectLine}` : "",
    s.reference ? `Reference: ${s.reference}` : "",
    "",
    "Message:",
    s.message.replace(/\r\n?/g, "\n"),
    "",
    emailOk ? `Reply to ${first}: just hit reply, or write to ${s.email.trim()}.` : "",
  ].filter((l, i, a) => l !== "" || a[i - 1] !== "").join("\n") + textFooter("");

  return {
    subject: `New message from ${oneLine(name, 60)}${subjectLine ? `: ${subjectLine}` : ""}`,
    html,
    text,
  };
}

/** What happens after someone writes in. Kept true to how messages are handled today. */
export const CONTACT_NEXT_STEPS = [
  "Your message is saved and has gone to the MinistryOS team.",
  "A person on the team reads it. It is not answered by an automated system.",
  `We write back by email to the address you gave. If you think of anything to add, reply to this email or write to ${SENDER.replyTo}.`,
];

/** The submitter's confirmation. */
export function renderConfirmationEmail(s: ContactSubmission): RenderedEmail {
  const first = firstName(s.name);
  const excerpt = oneLine(s.message, 400);
  const html = emailLayout({
    preview: `Thank you, ${first}. We have your message.`,
    bodyHtml: [
      badge("Message received"),
      heading(`Thank you, ${first}.`),
      paragraph(`We received your message to ${BRAND.name}. Here is what you sent, for your records.`),
      messageBlock(excerpt),
      s.reference ? paragraph(`Reference: ${s.reference}`, { muted: true }) : "",
      numberedSteps("What happens next", CONTACT_NEXT_STEPS),
      commitmentCard(BRAND.tagline, [
        "MinistryOS opens the Word for ministers and believers: read it, follow every cross-reference, look into the Greek and Hebrew, prepare what you teach, and walk it out.",
      ]),
      `<p style="margin:22px 0 0;font-family:${SANS};font-size:14px;line-height:1.6;color:${BRAND.muted};">Grace and peace,<br><span style="font-family:${SERIF};font-size:16px;color:${BRAND.text};">The ${BRAND.name} team</span></p>`,
    ].join(""),
  });

  const text = [
    `Thank you, ${first}.`,
    "",
    `We received your message to ${BRAND.name}. Here is what you sent:`,
    "",
    excerpt,
    "",
    s.reference ? `Reference: ${s.reference}\n` : "",
    "What happens next",
    ...CONTACT_NEXT_STEPS.map((step, i) => `${i + 1}. ${step}`),
    "",
    "Grace and peace,",
    `The ${BRAND.name} team`,
  ].join("\n") + textFooter();

  return { subject: `We received your message, ${first}`, html, text };
}

// ── The Skool members' discount ending ─────────────────────────────────────────────────────
export interface SkoolEndingEmail {
  name: string;
  /** "Believer" or "Minister with Walk in Victory". */
  plan: string;
  /** Prices as shown to people, e.g. "$10.49". */
  now: string;
  then: string;
  /** The first bill at the normal price, e.g. "February 14, 2027". */
  date: string;
  reminder: boolean;
}

/** Tells a member their plan goes back to the normal price, when, and how to cancel. */
export function renderSkoolEndingEmail(e: SkoolEndingEmail): RenderedEmail {
  const first = firstName(e.name);
  const title = e.reminder ? "Your plan price changes soon" : "Your Skool member price is ending";
  const why = "Your MinistryOS plan had 30% off because you were a paid member of our Skool community. Our records show that membership has ended, so the discount is ending too.";
  const keep = "You don't need to do anything to keep your plan. Your work, your tools and your credits stay as they are.";
  const cancel = "If you would rather not continue, sign in, open My account, then Plan and billing, and choose Cancel and go back to Free before that date. You won't be charged the new price.";
  const wrong = "Still a member of the community? Reply to this email and we will put your discount back.";
  const url = `${BRAND.site}/account?tab=plan`;
  return {
    subject: `${title}: ${e.then} a month from ${e.date}`,
    html: emailLayout({
      preview: `${e.plan} will be ${e.then} a month from ${e.date}.`,
      bodyHtml: [
        badge("Your plan"), heading(title), paragraph(`Hello ${first},`), paragraph(why),
        detailsTable([["Plan", escapeHtml(e.plan)], ["Price now", `${escapeHtml(e.now)} a month`], ["New price", `<b>${escapeHtml(e.then)} a month</b>`], ["Starts", `<b>${escapeHtml(e.date)}</b>`]]),
        paragraph(keep), paragraph(cancel), paragraph(wrong), button(url, "Open Plan and billing"),
      ].join(""),
    }),
    text: [`Hello ${first},`, "", why, "", `Plan: ${e.plan}`, `Price now: ${e.now} a month`, `New price: ${e.then} a month`, `Starts: ${e.date}`, "", keep, "", cancel, "", wrong, "", url].join("\n") + textFooter(),
  };
}
