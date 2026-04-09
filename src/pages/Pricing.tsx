import { Check, ArrowRight, Sparkles, Crown, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSubscription } from "@/hooks/useSubscription";
import { useAuth } from "@/contexts/AuthContext";
import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";
import { useState } from "react";

const plans = [
  {
    id: "free" as const,
    name: "Free",
    price: "$0",
    period: "forever",
    description: "Get started with the essentials",
    features: [
      "3 sermon generations per month",
      "Basic sermon builder",
      "Bible reader access",
      "Notes workspace",
    ],
    cta: "Current Plan",
    highlight: false,
  },
  {
    id: "pro" as const,
    name: "Pro",
    price: "$14.99",
    period: "/month",
    description: "Everything you need to prepare powerful messages",
    features: [
      "Unlimited sermon generations",
      "Full rich-text editor",
      "All enhancement tools",
      "Topic & illustration generator",
      "Version history",
      "Preaching mode",
    ],
    cta: "Upgrade to Pro",
    highlight: true,
  },
  {
    id: "minister_plus" as const,
    name: "Minister+",
    price: "$29.99",
    period: "/month",
    description: "The complete ministry preparation system",
    features: [
      "Everything in Pro",
      "Knowledge Base & Voice Profile",
      "Voice-matched sermon generation",
      "Advanced personalization",
      "Apostolic doctrine insights",
      "Priority support",
    ],
    cta: "Upgrade to Minister+",
    highlight: false,
  },
];

export default function Pricing() {
  const { user } = useAuth();
  const { plan: currentPlan, startCheckout } = useSubscription();
  const [loadingPlan, setLoadingPlan] = useState<string | null>(null);

  const handleUpgrade = async (planId: "pro" | "minister_plus") => {
    setLoadingPlan(planId);
    await startCheckout(planId);
    setLoadingPlan(null);
  };

  return (
    <div className="min-h-screen bg-background py-16 px-4">
      <div className="max-w-5xl mx-auto">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="font-display text-3xl md:text-4xl font-bold text-foreground">
            Choose Your Plan
          </h1>
          <p className="text-muted-foreground mt-2 max-w-lg mx-auto">
            Invest in your ministry preparation. Every plan is designed to help you deliver more powerful, Spirit-led messages.
          </p>
        </div>

        {/* Plans */}
        <div className="grid md:grid-cols-3 gap-6">
          {plans.map((p) => {
            const isCurrent = p.id === currentPlan;
            const isUpgrade = !isCurrent && p.id !== "free";

            return (
              <div
                key={p.id}
                className={cn(
                  "glass-card p-6 rounded-2xl flex flex-col relative",
                  p.highlight && "border-accent border-2 shadow-lg shadow-accent/10"
                )}
              >
                {p.highlight && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                    <span className="bg-accent text-accent-foreground text-xs font-bold px-3 py-1 rounded-full flex items-center gap-1">
                      <Sparkles className="h-3 w-3" /> Most Popular
                    </span>
                  </div>
                )}

                <div className="mb-6">
                  <h3 className="font-display text-xl font-bold text-foreground flex items-center gap-2">
                    {p.id === "minister_plus" && <Crown className="h-5 w-5 text-accent" />}
                    {p.name}
                  </h3>
                  <div className="mt-3">
                    <span className="text-3xl font-bold text-foreground">{p.price}</span>
                    <span className="text-muted-foreground text-sm">{p.period}</span>
                  </div>
                  <p className="text-sm text-muted-foreground mt-2">{p.description}</p>
                </div>

                <ul className="space-y-3 mb-8 flex-1">
                  {p.features.map((f) => (
                    <li key={f} className="flex items-start gap-2 text-sm">
                      <Check className="h-4 w-4 text-accent shrink-0 mt-0.5" />
                      <span className="text-foreground">{f}</span>
                    </li>
                  ))}
                </ul>

                {isCurrent ? (
                  <Button variant="outline" disabled className="w-full">
                    Current Plan
                  </Button>
                ) : isUpgrade ? (
                  <Button
                    onClick={() => handleUpgrade(p.id as "pro" | "minister_plus")}
                    disabled={!!loadingPlan}
                    className={cn(
                      "w-full gap-2",
                      p.highlight
                        ? "bg-accent text-accent-foreground hover:bg-accent/90"
                        : "bg-primary text-primary-foreground"
                    )}
                  >
                    {loadingPlan === p.id ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <>
                        {p.cta} <ArrowRight className="h-4 w-4" />
                      </>
                    )}
                  </Button>
                ) : (
                  <Button variant="outline" disabled className="w-full">
                    {user ? "Current Plan" : "Get Started"}
                  </Button>
                )}
              </div>
            );
          })}
        </div>

        {/* Back link */}
        <div className="text-center mt-10">
          <Link to="/dashboard" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
            ← Back to Dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}
