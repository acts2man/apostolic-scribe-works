// Sending through Resend. Templates live in _shared/email-templates.ts; this file only
// talks to the provider. The key is the edge secret RESEND_API_KEY and never leaves the server.
//
// An accepted response (200) means Resend took the message, not that it reached an inbox.

export interface ResendPayload {
  from: string;
  to: string[];
  subject: string;
  html: string;
  text: string;
  reply_to?: string | string[];
}

export interface ResendResult {
  ok: boolean;
  status: number;
  /** Resend's message id when accepted. */
  id: string | null;
  /** A short error description when not accepted. */
  error: string | null;
}

/**
 * Sends one email. idempotencyKey makes a retry within 24 hours return the first send
 * instead of sending again (Resend's Idempotency-Key header).
 */
export async function sendViaResend(payload: ResendPayload, idempotencyKey?: string): Promise<ResendResult> {
  const key = Deno.env.get("RESEND_API_KEY");
  if (!key) return { ok: false, status: 0, id: null, error: "RESEND_API_KEY is not configured" };
  const headers: Record<string, string> = { Authorization: `Bearer ${key}`, "Content-Type": "application/json" };
  if (idempotencyKey) headers["Idempotency-Key"] = idempotencyKey.slice(0, 256);
  try {
    const res = await fetch("https://api.resend.com/emails", { method: "POST", headers, body: JSON.stringify(payload) });
    const body = await res.text();
    let id: string | null = null;
    try { id = JSON.parse(body)?.id ?? null; } catch { /* not JSON */ }
    return res.ok
      ? { ok: true, status: res.status, id, error: null }
      : { ok: false, status: res.status, id: null, error: body.slice(0, 300) };
  } catch (e) {
    return { ok: false, status: 0, id: null, error: e instanceof Error ? e.message : String(e) };
  }
}
