/**
 * The plans as they are sold (approved by the owner 2026-12-14). One list, used
 * by the pricing page, the home page and the account page, so they can never
 * disagree. What each plan's credits are and which features it unlocks is
 * enforced on the server (plan_catalog / credit_prices in the database); keep
 * this list in step with those rows and with the Stripe prices.
 */
export type PlanId = "free" | "believer" | "minister";
export interface Plan {
  id: PlanId;
  name: string;
  /** Monthly price without the Walk in Victory add-on. */
  price: number;
  /** Yearly price without the add-on: two months free (owner, 2026-12-19). 0 on Free. */
  yearly: number;
  /** Credits a month. A yearly plan still gets them month by month, never all at once. */
  credits: number;
  description: string;
  features: string[];
  cta: string;
  highlight: boolean;
}

/**
 * Credits were multiplied by 10 on 2026-12-19 (owner): one credit now covers up to half a cent of
 * the AI behind it, where it used to cover five cents. Prices and margins did not change.
 */
export const CREDIT_USD = 0.005;

export type Billing = "month" | "year";
export const VICTORY_ADDON = { price: 5, yearly: 50, credits: 500 };
export const TRIAL = { days: 7, credits: 750 };

export const PLANS: Plan[] = [
  {
    id: "free", name: "Free", price: 0, yearly: 0, credits: 0, description: "Read and keep notes, free for good",
    features: [
      "The Bible Reader: Strong's, Greek and Hebrew, cross-references, search",
      "Highlights, bookmarks and notes",
      "Move to a plan any time, with a 7-day free trial",
    ],
    cta: "Start free", highlight: false,
  },
  {
    id: "believer", name: "Believer", price: 14.99, yearly: 149, credits: 1500, description: "For studying the Word deeply",
    features: [
      "7-day free trial",
      "Everything in Free",
      "The Study Engine: every mode and style",
      "The Study Builder: your own Bible study, with printable handouts",
      "The study assistant and Reader tools",
      "Enough credits for about 25 full studies a month",
    ],
    cta: "Choose Believer", highlight: false,
  },
  {
    id: "minister", name: "Minister", price: 34.99, yearly: 349, credits: 3500, description: "For preparing what you preach",
    features: [
      "7-day free trial",
      "Everything in Believer",
      "The Message Builder, drafted in your own voice",
      "Your Knowledge Base and voice profile",
      "Enough credits for about 40 sermon drafts a month",
    ],
    cta: "Choose Minister", highlight: true,
  },
];

export const PLAN_RANK: Record<PlanId, number> = { free: 0, believer: 1, minister: 2 };

/** Credit packs: one-time, add credits to the plan's own tools, valid 12 months. Keys match create-checkout. */
export const PACKS = [
  { key: "small", credits: 500, price: 9 },
  { key: "medium", credits: 1500, price: 24 },
  { key: "large", credits: 5000, price: 69 },
] as const;

/** What things cost, for the pricing page. The server's prices are the truth. */
export const CREDIT_COSTS: [string, string][] = [
  ["Sermon draft", "40 to 160, by complexity and voice reference"],
  ["Full study (all tabs)", "60"],
  ["Study Builder outline", "20"],
  ["Study Builder lesson, each week", "25"],
  ["Sermon Assistant message", "30"],
  ["Voice profile analysis", "60"],
  ["Study assistant, Michael, Reader tools", "10 a message"],
  ["Read aloud", "10"],
  ["Transcription", "2 a minute"],
  ["Bible Reader lookups and notes", "Free"],
];

/** A credit count as people read it: 1,500, not 1500. */
export const fmtCredits = (n: number) => Math.round(Number(n) || 0).toLocaleString("en-US");

export const money = (n: number) => (n === 0 ? "$0" : Number.isInteger(n) ? "$" + n : "$" + n.toFixed(2));

/** What a plan costs for one billing period (a month or a year), with or without Walk in Victory. */
export function planPrice(p: Plan | undefined, victory: boolean, billing: Billing = "month"): number {
  if (!p || p.price <= 0) return 0;
  return billing === "year"
    ? p.yearly + (victory ? VICTORY_ADDON.yearly : 0)
    : p.price + (victory ? VICTORY_ADDON.price : 0);
}

/** A yearly price spread over twelve months, for "$12.42 a month, billed yearly". */
export const perMonth = (yearly: number) => Math.round((yearly / 12) * 100) / 100;

/** What a year of monthly payments would cost against the yearly price. */
export const yearlySaving = (p: Plan | undefined, victory: boolean) =>
  Math.round((planPrice(p, victory, "month") * 12 - planPrice(p, victory, "year")) * 100) / 100;

export const billingWord = (b: Billing) => (b === "year" ? "year" : "month");
export const normalizeBilling = (b: string | null | undefined): Billing => (b === "year" || b === "yearly" ? "year" : "month");

/** Plan ids from before 2026-12-14 can still arrive from old sessions or links. */
export function normalizePlan(p: string | null | undefined): PlanId {
  if (p === "believer" || p === "pro") return "believer";
  if (p === "minister" || p === "minister_plus") return "minister";
  return "free";
}

export const planLabel = (p: string | null | undefined): string =>
  PLANS.find((x) => x.id === normalizePlan(p))?.name ?? "Free";

/** The one place a member's monthly price is worked out: plan price plus the Walk in Victory add-on. */
export const planMonthly = (p: string | null | undefined, victory: boolean): number => {
  const plan = PLANS.find((x) => x.id === normalizePlan(p));
  return plan && plan.price > 0 ? plan.price + (victory ? VICTORY_ADDON.price : 0) : 0;
};

/**
 * The bring-your-own-key plan (invite-only): the platform fee alone, half the standard price. The member's
 * own Anthropic account pays for the writing; a small allowance covers read-aloud and transcription.
 * Keep in step with the Stripe prices made by stripe-setup (STRIPE_PRICE_BYO_*) and credit_settings.byo_credits.
 */
export const BYO = { fee: { believer: 7.49, minister: 17.49 }, credits: 250, perCreditUsd: 0.0035 };

/** The pack that is cheapest per credit is the one a heavy user would buy, so the estimate uses the 1,500 pack. */
const PACK_PER_CREDIT = 24 / 1500;

/**
 * A rough monthly comparison for `credits` worth of work (a credit is about a third of a cent of the AI behind it):
 * the standard plan (its price plus packs beyond its allowance) against the own-key plan (the fee plus what
 * Anthropic bills the member). Walk in Victory costs the same either way, so it is left out of both.
 */
export function byoEstimate(plan: string | null | undefined, credits: number) {
  const id = normalizePlan(plan) === "believer" ? "believer" : "minister";
  const std = PLANS.find((p) => p.id === id)!;
  const standard = std.price + Math.max(0, credits - std.credits) * PACK_PER_CREDIT;
  const own = BYO.fee[id] + credits * BYO.perCreditUsd;
  return { standard, own, saves: standard - own };
}
