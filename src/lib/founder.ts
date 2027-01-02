import { centsAfterOff } from "../../supabase/functions/_shared/discount";

/**
 * Founding testers (owner, 2026-12-27): 30 days of a plan free with no card, a short video in
 * return, then half price for life. The server decides all of it (founder_invites,
 * create-checkout); this holds the words and the arithmetic the screens share.
 */

/** public.my_founder() */
export interface FounderOffer {
  plan: "believer" | "minister";
  victory: boolean;
  free_until: string;
  /** The free month is still running. */
  free: boolean;
  /** An admin has marked the video as received, which opens the half price. */
  video: boolean;
  /** Has a paid (or about to be paid) subscription. */
  subscribed: boolean;
}

/** What we ask of a founding tester. */
export const VIDEO_QUESTIONS = ["What did you use it for?", "What surprised you?", "Who would you tell about it?"];

/** Half of a price, rounded up to the cent, so the page never names less than Stripe charges. */
export const halfPrice = (price: number) => Math.ceil(Math.round(price * 100) / 2) / 100;

/** A price after a lasting percentage off, to the cent Stripe charges. */
export const afterPercentOff = (price: number, percent: number | undefined) => centsAfterOff(Math.round(price * 100), percent) / 100;

/** Whole days left, counting today's part day as one. */
export const daysLeft = (until: string, now = Date.now()) => Math.max(0, Math.ceil((new Date(until).getTime() - now) / 86400000));

/** When the first half-price payment would be taken. Stripe can only wait if at least 48 hours are left (see create-checkout). */
export const paysLater = (f: Pick<FounderOffer, "free_until">, now = Date.now()) => new Date(f.free_until).getTime() - now > 49 * 3600_000;
