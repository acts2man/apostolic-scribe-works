import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowRight, ExternalLink, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useSubscription } from "@/hooks/useSubscription";
import { useAuth } from "@/contexts/AuthContext";
import { CREDIT_COSTS, PACKS, PLAN_RANK, TRIAL, VICTORY_ADDON, planLabel, type Plan } from "@/data/plans";
import { Faq, Head, PageHero, PlanCards, SIGN_UP, Site } from "@/components/site/kit";

const FAQ: [string, JSX.Element][] = [
  ["What is a credit?", <p>Tools that write or answer for you use credits; reading the Bible, looking things up and keeping notes never do. A full study is 6 credits, a message to the study assistant or Michael is 1, and a sermon draft is 4 to 16 depending on the complexity and how much of your own preaching it reads first. The table above lists them all.</p>],
  ["Can I use Ministry OS without paying?", <p>Yes. The Free plan has no time limit and does not ask for a card. It includes the Bible Reader and your notes. Free has no trial; Believer and Minister each start with a {TRIAL.days}-day free trial.</p>],
  ["What happens when I run out?", <p>The tools that use credits pause until your next month starts. You can buy a credit pack at any time; pack credits last twelve months and are used after your monthly credits. Monthly credits do not roll over.</p>],
  ["What is Walk in Victory?", <p>A private place for prayer, fasting and the nightly watch, with Michael as a companion. It is a ${VICTORY_ADDON.price} add-on to either plan, adds {VICTORY_ADDON.credits} credits a month, and is ticked by default. Untick it above if you do not want it.</p>],
  ["Can I change or cancel my plan?", <p>Yes, at any time, from My account. A cancelled plan stays active until the end of the month you have paid for.</p>],
  ["How is payment handled?", <p>Checkout and billing are handled by Stripe. Ministry OS does not see or store your card number.</p>],
];

export default function Pricing() {
  const { user } = useAuth();
  const { plan: currentPlan, startCheckout, openPortal, subscription, refreshSubscription, isOwner } = useSubscription();
  const [loadingPlan, setLoadingPlan] = useState<string | null>(null);
  const [victory, setVictory] = useState(true);
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  useEffect(() => {
    const checkout = searchParams.get("checkout");
    if (checkout === "success") { toast.success("Thank you. Your plan is being set up."); void refreshSubscription(); }
    else if (checkout === "cancelled") toast.info("Checkout cancelled");
  }, [searchParams, refreshSubscription]);

  const handleUpgrade = async (planId: "believer" | "minister") => {
    if (!user) { navigate("/auth", { state: { returnTo: "/pricing", plan: planId } }); return; }
    setLoadingPlan(planId);
    await startCheckout(planId, victory);
    setLoadingPlan(null);
  };

  const mine = user ? currentPlan : null;       // the signed-in member's plan, once known
  const action = (p: Plan) => {
    const lampOrDark = p.highlight ? "dark" : "lamp";
    const paidId = p.id as "believer" | "minister";
    if (!user) {
      return p.id === "free"
        ? <Link to={SIGN_UP} className="s-btn ghost wide">Start free <ArrowRight /></Link>
        : <button className={`s-btn wide ${lampOrDark}`} onClick={() => handleUpgrade(paidId)}>Sign up and choose {p.name} <ArrowRight /></button>;
    }
    if (!mine) return <button className="s-btn ghost wide" disabled><Loader2 className="animate-spin" /> Checking your plan</button>;
    if (p.id === mine) return <button className={`s-btn wide ${p.highlight ? "line" : "ghost"}`} disabled>Your current plan</button>;
    if (isOwner) return <button className={`s-btn wide ${p.highlight ? "line" : "ghost"}`} disabled>Included in your plan</button>;
    if (p.id === "free") return <button className="s-btn ghost wide" disabled>Included</button>;
    // A member who already pays changes plans in Stripe's billing page, so the
    // charge is prorated against the subscription they have.
    if (mine !== "free") {
      return <button className={`s-btn wide ${p.highlight ? "line" : "ghost"}`} onClick={() => openPortal()}>Move to {p.name} <ExternalLink /></button>;
    }
    const isUpgrade = PLAN_RANK[p.id] > PLAN_RANK[mine];
    return <button className={`s-btn wide ${isUpgrade ? lampOrDark : "ghost"}`} disabled={!!loadingPlan} onClick={() => handleUpgrade(paidId)}>
      {loadingPlan === p.id ? <Loader2 className="animate-spin" /> : <>{p.cta} <ArrowRight /></>}</button>;
  };

  return (
    <Site title="Pricing — Ministry OS" description="Read free for good. Believer and Minister each start with a 7-day free trial. Choose Believer to study deeply, or Minister to prepare what you preach.">
      <PageHero eye="Pricing" title={<>Start free.<br /><em>Go as far as you need.</em></>}
        lede={`Read the Word and keep your notes free for good. Believer and Minister each start with a ${TRIAL.days}-day free trial, so you can see which fits how you use it.`} />
      <section className="s-band ink0" style={{ paddingTop: 0 }}>
        <div className="s-wrap">
          {subscription.subscribed && subscription.subscriptionEnd && mine && (
            <p className="s-plans-note" style={{ margin: "0 0 44px" }}>
              Your {planLabel(mine)} plan renews on{" "}
              {new Date(subscription.subscriptionEnd).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}.{" "}
              <button onClick={openPortal}>Manage billing</button>
            </p>
          )}
          <label className="s-plans-note s-victory-toggle">
            <input type="checkbox" checked={victory} onChange={(e) => setVictory(e.target.checked)} />
            <span>Include Walk in Victory (+${VICTORY_ADDON.price} a month, +{VICTORY_ADDON.credits} credits)</span>
          </label>
          <PlanCards action={action} current={mine} victory={victory} />
          <p className="s-plans-note">
            {subscription.subscribed
              ? <><button onClick={openPortal}>Cancel or change your subscription</button> · <Link to="/dashboard">Back to your dashboard</Link></>
              : user ? <Link to="/dashboard">Back to your dashboard</Link> : <>Already have an account? <Link to="/auth">Sign in</Link></>}
          </p>
        </div>
      </section>
      <section className="s-band paper">
        <div className="s-wrap narrow">
          <Head eye="Credits" title={<>What each tool <em>costs.</em></>}
            lede="Monthly credits reset each month. Credit packs add credits to the tools your plan includes, and last twelve months." />
          <table className="s-costs">
            <tbody>{CREDIT_COSTS.map(([what, cost]) => <tr key={what}><td>{what}</td><td>{cost}</td></tr>)}</tbody>
          </table>
          <div className="s-packs">
            {PACKS.map((p) => (
              <div key={p.key} className="s-pack"><strong>{p.credits} credits</strong><span>${p.price}</span></div>
            ))}
          </div>
          <p className="s-plans-note s-plans-note-dark">Packs are bought from My account once you have signed in.</p>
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
