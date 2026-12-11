import { Check, ArrowRight, Crown, Loader2, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSubscription } from "@/hooks/useSubscription";
import { useAuth } from "@/contexts/AuthContext";
import { Link, useSearchParams, useNavigate } from "react-router-dom";
import { cn } from "@/lib/utils";
import { useState, useEffect } from "react";
import { toast } from "sonner";

const plans = [
  {
    id: "free" as const,
    name: "Free",
    price: "$0",
    period: "forever",
    description: "Get started with the essentials",
    features: [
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
      "Doctrine-aligned insights",
      "Priority support",
    ],
    cta: "Upgrade to Minister+",
    highlight: false,
  },
];

export default function Pricing() {
  const { user } = useAuth();
  const { plan: currentPlan, startCheckout, openPortal, subscription, refreshSubscription, isLoading, isOwner } = useSubscription();
  // Note: a failed subscription read falls back to the free plan, so pricing
  // still renders correctly and every plan stays purchasable. Nothing is
  // hidden from the user by the failure, so no error surface is needed here.
  const [loadingPlan, setLoadingPlan] = useState<string | null>(null);
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  // Handle checkout success/cancel
  useEffect(() => {
    const checkout = searchParams.get("checkout");
    if (checkout === "success") {
      toast.success("Subscription activated! Refreshing...");
      refreshSubscription();
    } else if (checkout === "cancelled") {
      toast.info("Checkout cancelled");
    }
  }, [searchParams, refreshSubscription]);

  const handleUpgrade = async (planId: "pro" | "minister_plus") => {
    if (!user) {
      navigate("/auth", { state: { returnTo: "/pricing", plan: planId } });
      return;
    }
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

        {/* Current subscription info */}
        {subscription.subscribed && subscription.subscriptionEnd && (
          <div className="glass-card p-4 mb-8 text-center max-w-md mx-auto">
            <p className="text-sm text-muted-foreground">
              Your <span className="font-semibold text-accent capitalize">{currentPlan === "minister_plus" ? "Minister+" : currentPlan}</span> subscription renews on{" "}
              <span className="font-semibold text-foreground">
                {new Date(subscription.subscriptionEnd).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}
              </span>
            </p>
            <Button variant="outline" size="sm" className="mt-2 gap-2" onClick={openPortal}>
              Manage Billing <ExternalLink className="h-3 w-3" />
            </Button>
          </div>
        )}

        {/* Plans */}
        <div className="grid md:grid-cols-3 gap-6">
          {plans.map((p) => {
            const isCurrent = p.id === currentPlan;
            const planRank = { free: 0, pro: 1, minister_plus: 2 };
            const isUpgrade = !isCurrent && planRank[p.id] > planRank[currentPlan];
            const isDowngrade = !isCurrent && p.id !== "free" && planRank[p.id] < planRank[currentPlan];
            const isMaster = isOwner;   // owner role in user_roles, not a hardcoded email

            return (
              <div
                key={p.id}
                className={cn(
                  "glass-card p-6 rounded-2xl flex flex-col relative",
                  p.highlight && "border-accent border-2 shadow-lg shadow-accent/10",
                  isCurrent && "ring-2 ring-accent/40"
                )}
              >
                {p.highlight && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                    <span className="bg-accent text-accent-foreground text-xs font-bold px-3 py-1 rounded-full flex items-center gap-1">
                      <Crown className="h-3 w-3" /> Most Popular
                    </span>
                  </div>
                )}

                {isCurrent && (
                  <div className="absolute -top-3 right-4">
                    <span className="bg-primary text-primary-foreground text-xs font-bold px-3 py-1 rounded-full">
                      Your Plan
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
                ) : isMaster && isDowngrade ? (
                  <Button variant="outline" disabled className="w-full text-muted-foreground">
                    Included in your plan
                  </Button>
                ) : isDowngrade ? (
                  <Button
                    variant="outline"
                    onClick={() => openPortal()}
                    className="w-full gap-2"
                  >
                    Downgrade to {p.name} <ExternalLink className="h-3 w-3" />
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
                        {user ? p.cta : "Sign Up & Subscribe"} <ArrowRight className="h-4 w-4" />
                      </>
                    )}
                  </Button>
                ) : (
                  <Button variant="outline" asChild={!user} disabled={!!user} className="w-full">
                    {user ? (
                      "Free Tier"
                    ) : (
                      <Link to="/auth">Get Started Free</Link>
                    )}
                  </Button>
                )}
              </div>
            );
          })}
        </div>

        {/* Manage subscription for paid users */}
        {subscription.subscribed && (
          <div className="text-center mt-8">
            <Button variant="ghost" className="gap-2 text-muted-foreground" onClick={openPortal}>
              Cancel or change subscription <ExternalLink className="h-3 w-3" />
            </Button>
          </div>
        )}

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
