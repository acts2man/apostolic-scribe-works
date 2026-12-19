// Pure referral arithmetic, shared by the webhook (Deno) and the tests (vitest). No imports.

/** What the member actually paid on an invoice, before tax, in cents (never below zero). */
export function referralBaseCents(invoice: {
  amount_paid?: number | null;
  tax?: number | null;
  total_taxes?: { amount?: number | null }[] | null;
}): number {
  const paid = Math.max(0, Number(invoice.amount_paid ?? 0) || 0);
  const taxes = Array.isArray(invoice.total_taxes)
    ? invoice.total_taxes.reduce((s, t) => s + (Number(t?.amount ?? 0) || 0), 0)
    : Number(invoice.tax ?? 0) || 0;
  return Math.max(0, paid - Math.max(0, taxes));
}

/** Cash reward in cents: rate% of the base, rounded to the cent. */
export function referralCashCents(baseCents: number, ratePct: number): number {
  return Math.max(0, Math.round((baseCents * ratePct) / 100));
}

/**
 * Credit reward: rate% of the payment, valued at 1 cent a credit, so 30% is 30 credits per dollar
 * ($14.99 -> 450, $34.99 -> 1,050). Before credits were multiplied by 10 (2026-12-19) a credit was
 * valued at 10 cents here.
 */
export function referralCredits(baseCents: number, ratePct: number): number {
  return Math.max(0, Math.round((baseCents * ratePct) / 100));
}

/** A code as members type it: letters and digits only, upper case. */
export function normalizeReferralCode(code: unknown): string {
  return String(code ?? "").replace(/[^A-Za-z0-9]/g, "").toUpperCase().slice(0, 16);
}

/** A link's channel (?via=facebook): lower-case letters, digits, - and _, at most 24. Same rule as SQL referral_channel(). */
export function normalizeReferralChannel(channel: unknown): string {
  return String(channel ?? "").toLowerCase().replace(/[^a-z0-9_-]/g, "").slice(0, 24);
}
