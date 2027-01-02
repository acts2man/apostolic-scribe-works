// Discount arithmetic and dates, shared by the app, the edge functions and the tests. No imports.

/** Off the plan for a member of the owner's Skool community (owner, 2027-01-02). */
export const SKOOL_PERCENT = 30;

/**
 * Cents left after a percentage off. Stripe rounds the discount to the nearest cent, so this does
 * too; an exact half cent goes to the higher price, so a screen never names less than the charge.
 */
export const centsAfterOff = (cents: number, percent: number | undefined) =>
  percent ? cents - Math.ceil((cents * percent - 50) / 100) : cents;

const DAY = 86400000;
/** Notice before a member pays more: California asks for at least 7 days and no more than 30. */
export const NOTICE_DAYS = 7;
/** The reminder goes out this many days before, so it also falls inside those 30. */
export const REMIND_DAYS = 10;
/** The coupon comes off this long before the full-price bill, leaving time to retry. */
export const REMOVE_DAYS = 3;

/** The same day of the next month, or that month's last day. */
export function nextMonth(ms: number): number {
  const d = new Date(ms), day = d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + 1);
  const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
  d.setUTCDate(Math.min(day, last));
  return d.getTime();
}

/** The first bill at full price: the next one that leaves the member their notice. */
export function firstFullPriceBill(nextBill: number, now = Date.now()): number {
  let at = nextBill;
  while (at - now < NOTICE_DAYS * DAY) at = nextMonth(at);
  return at;
}

/** What the hourly sweep should do for a member whose discount is ending. */
export function sweepStep(m: { ending_at: string; full_price_on: string; reminded_at: string | null }, now = Date.now()): "remove" | "remind" | null {
  const left = new Date(m.full_price_on).getTime() - now;
  if (left <= REMOVE_DAYS * DAY) return "remove";
  // Not straight after the first email, and never with less than the notice left.
  if (!m.reminded_at && left <= REMIND_DAYS * DAY && left >= NOTICE_DAYS * DAY && now - new Date(m.ending_at).getTime() > 3 * DAY) return "remind";
  return null;
}
