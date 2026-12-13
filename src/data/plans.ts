/**
 * The plans as they are sold. One list, used by the pricing page and by the
 * plans section on the home page, so the two can never disagree.
 */
export type PlanId = "free" | "pro" | "minister_plus";
export interface Plan { id: PlanId; name: string; price: string; period: string; description: string; features: string[]; cta: string; highlight: boolean }

export const PLANS: Plan[] = [
  { id: "free", name: "Free", price: "$0", period: "forever", description: "Get started with the essentials",
    features: ["Basic sermon builder", "Bible reader access", "Notes workspace"], cta: "Current Plan", highlight: false },
  { id: "pro", name: "Pro", price: "$14.99", period: "/month", description: "Everything you need to prepare powerful messages",
    features: ["Unlimited sermon generations", "Full rich-text editor", "All enhancement tools", "Topic & illustration generator", "Version history", "Preaching mode"],
    cta: "Upgrade to Pro", highlight: true },
  { id: "minister_plus", name: "Minister+", price: "$29.99", period: "/month", description: "The complete ministry preparation system",
    features: ["Everything in Pro", "Knowledge Base & Voice Profile", "Voice-matched sermon generation", "Advanced personalization", "Doctrine-aligned insights", "Priority support"],
    cta: "Upgrade to Minister+", highlight: false },
];
export const PLAN_RANK: Record<PlanId, number> = { free: 0, pro: 1, minister_plus: 2 };
