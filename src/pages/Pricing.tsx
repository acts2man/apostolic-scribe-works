import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowRight, ExternalLink, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useSubscription } from "@/hooks/useSubscription";
import { useAuth } from "@/contexts/AuthContext";
import { PLAN_RANK, type Plan } from "@/data/plans";
import { Faq, Head, PageHero, PlanCards, SIGN_UP, Site } from "@/components/site/kit";

const FAQ: [string, JSX.Element][] = [
  ["Can I use Ministry OS without paying?", <p>Yes. The Free plan has no time limit and does not ask for a card. It includes the Bible Reader, your notes and the basic message builder.</p>],
  ["Can I change or cancel my plan?", <p>Yes, at any time. Open Settings in the app, choose Billing, and manage your subscription from there. The same page is linked below once you are subscribed.</p>],
  ["Which plan do I need for it to learn my voice?", <p>Minister+. That plan adds the Knowledge Base, where you upload your own messages, and the voice profile that message preparation is then matched to.</p>],
  ["How is payment handled?", <p>Checkout and billing are handled by Stripe. Ministry OS does not see or store your card number.</p>],
];

export default function Pricing() {
  const { user } = useAuth();
  const { plan: currentPlan, startCheckout, openPortal, subscription, refreshSubscription, isOwner } = useSubscription();
  // A failed subscription read falls back to the free plan, so pricing still
  // renders and every plan stays purchasable. `plan` is null until it is known.
  const [loadingPlan, setLoadingPlan] = useState<string | null>(null);
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  useEffect(() => {
    const checkout = searchParams.get("checkout");
    if (checkout === "success") { toast.success("Subscription activated! Refreshing..."); refreshSubscription(); }
    else if (checkout === "cancelled") toast.info("Checkout cancelled");
  }, [searchParams, refreshSubscription]);

  const handleUpgrade = async (planId: "pro" | "minister_plus") => {
    if (!user) { navigate("/auth", { state: { returnTo: "/pricing", plan: planId } }); return; }
    setLoadingPlan(planId);
    await startCheckout(planId);
    setLoadingPlan(null);
  };

  const mine = user ? currentPlan : null;       // the signed-in member's plan, once known
  const action = (p: Plan) => {
    const lampOrDark = p.highlight ? "dark" : "lamp";
    if (!user) {
      return p.id === "free"
        ? <Link to={SIGN_UP} className="s-btn ghost wide">Start free <ArrowRight /></Link>
        : <button className={`s-btn wide ${lampOrDark}`} onClick={() => handleUpgrade(p.id as "pro" | "minister_plus")}>Sign up and choose {p.name} <ArrowRight /></button>;
    }
    if (!mine) return <button className="s-btn ghost wide" disabled><Loader2 className="animate-spin" /> Checking your plan</button>;
    if (p.id === mine) return <button className={`s-btn wide ${p.highlight ? "line" : "ghost"}`} disabled>Your current plan</button>;
    const isUpgrade = PLAN_RANK[p.id] > PLAN_RANK[mine];
    if (isUpgrade) {
      return <button className={`s-btn wide ${lampOrDark}`} disabled={!!loadingPlan} onClick={() => handleUpgrade(p.id as "pro" | "minister_plus")}>
        {loadingPlan === p.id ? <Loader2 className="animate-spin" /> : <>{p.cta} <ArrowRight /></>}</button>;
    }
    if (p.id === "free") return <button className="s-btn ghost wide" disabled>Included</button>;
    if (isOwner) return <button className={`s-btn wide ${p.highlight ? "line" : "ghost"}`} disabled>Included in your plan</button>;
    return <button className={`s-btn wide ${p.highlight ? "line" : "ghost"}`} onClick={() => openPortal()}>Move to {p.name} <ExternalLink /></button>;
  };

  return (
    <Site title="Pricing — Ministry OS" description="Start free. Step up when you are preparing messages every week, or when you want Ministry OS to learn your voice.">
      <PageHero eye="Pricing" title={<>Start free.<br /><em>Go as far as you need.</em></>}
        lede="Read and study without paying anything. Step up when you are preparing messages every week, or when you want it to learn how you preach." />
      <section className="s-band ink0" style={{ paddingTop: 0 }}>
        <div className="s-wrap">
          {subscription.subscribed && subscription.subscriptionEnd && mine && (
            <p className="s-plans-note" style={{ margin: "0 0 44px" }}>
              Your {mine === "minister_plus" ? "Minister+" : mine === "pro" ? "Pro" : "Free"} subscription renews on{" "}
              {new Date(subscription.subscriptionEnd).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}.{" "}
              <button onClick={openPortal}>Manage billing</button>
            </p>
          )}
          <PlanCards action={action} current={mine} />
          <p className="s-plans-note">
            {subscription.subscribed
              ? <><button onClick={openPortal}>Cancel or change your subscription</button> · <Link to="/dashboard">Back to your dashboard</Link></>
              : user ? <Link to="/dashboard">Back to your dashboard</Link> : <>Already have an account? <Link to="/auth">Sign in</Link></>}
          </p>
        </div>
      </section>
      <section className="s-band">
        <div className="s-wrap narrow">
          <Head eye="Before you choose" title={<>Plain answers about <em>the plans.</em></>} />
          <Faq items={FAQ} />
        </div>
      </section>
    </Site>
  );
}
