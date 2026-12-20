import { Link } from "react-router-dom";
import { ArrowRight, Loader2 } from "lucide-react";
import { useSubscription } from "@/hooks/useSubscription";
import { useAuth } from "@/contexts/AuthContext";
import { useBillingReady } from "@/hooks/usePlanBilling";
import { ChoosePlan } from "@/components/site/ChoosePlan";
import { CREDIT_COSTS, PACKS, PLAN_RANK, PLANS, TRIAL, VICTORY_ADDON, fmtCredits, planLabel, type Billing, type Plan } from "@/data/plans";
import { Faq, Head, PageHero, PlanCards, SIGN_UP, Site } from "@/components/site/kit";

const FAQ: [string, JSX.Element][] = [
  ["What is a credit?", <p>Tools that write or answer for you use credits; reading the Bible, looking things up and keeping notes never do. A full study is 60 credits, a message to the study assistant or Michael is 10, and a sermon draft is 40 to 160 depending on the complexity and how much of your own preaching it reads first. The table above lists them all.</p>],
  ["Can I use MinistryOS without paying?", <p>Yes. The Free plan has no time limit and does not ask for a card. It includes the Bible Reader and your notes. Free has no trial; Believer and Minister each start with a {TRIAL.days}-day free trial. The trial needs a card so your plan carries on without a break, but nothing is charged until it ends, and if you cancel before then you pay nothing.</p>],
  ["Is there a yearly plan?", <p>Yes. Pay for a year and get two months free: Believer is ${PLANS[1].yearly} a year and Minister ${PLANS[2].yearly}, with Walk in Victory ${VICTORY_ADDON.yearly} a year. Your credits still arrive month by month, the same {fmtCredits(PLANS[1].credits)} or {fmtCredits(PLANS[2].credits)} as the monthly plan, and each month's credits reset like any other month. Yearly payments are not refundable. You can move from monthly to yearly at any time from My account → Plan and billing, and you pay only the difference.</p>],
  ["What happens when I run out?", <p>The tools that use credits pause until your next month starts. You can buy a credit pack at any time; pack credits last twelve months and are used after your monthly credits. Monthly credits do not roll over.</p>],
  ["What is Walk in Victory?", <p>A private place for prayer, fasting and the nightly watch, with Michael as a companion. It is a ${VICTORY_ADDON.price} add-on to either plan (${VICTORY_ADDON.yearly} a year on a yearly plan) and adds {fmtCredits(VICTORY_ADDON.credits)} credits a month. Each plan card has a Walk in Victory switch, on by default; turn it off and the price drops by ${VICTORY_ADDON.price}. You can add or remove it later from My account → Plan and billing.</p>],
  ["Can I change or cancel my plan?", <p>Yes, at any time, from My account → Plan and billing in the app. Moving up from Believer to Minister happens straight away and you pay only the difference for the days left this month. A cancelled plan stays active until the end of the month (or year) you have paid for.</p>],
  ["How is payment handled?", <p>Checkout and billing are handled by Stripe. MinistryOS does not see or store your card number.</p>],
];

export default function Pricing() {
  const { user } = useAuth();
  const { plan: currentPlan, subscription, isOwner } = useSubscription();
  const { data: ready } = useBillingReady();
  const paymentsOpen = !!ready?.payments_ready;

  const mine = user ? currentPlan : null;       // the signed-in member's plan, once known
  const action = (p: Plan, victory: boolean, billing: Billing) => {
    const lampOrDark = p.highlight ? "dark" : "lamp";
    const quiet = `s-btn wide ${p.highlight ? "line" : "ghost"}`;
    if (!user) {
      return p.id === "free"
        ? <Link to={SIGN_UP} className="s-btn ghost wide">Start free <ArrowRight /></Link>
        : <ChoosePlan plan={p} victory={victory} billing={billing} className={`s-btn wide ${lampOrDark}`}>Start the {TRIAL.days}-day free trial <ArrowRight /></ChoosePlan>;
    }
    if (!mine) return <button className="s-btn ghost wide" disabled><Loader2 className="animate-spin" /> Checking your plan</button>;
    if (isOwner) return <button className={quiet} disabled>Included in your plan</button>;
    if (p.id === mine) return <Link to="/account?tab=plan" className={quiet}>Your current plan · Manage</Link>;
    if (p.id === "free") return <button className="s-btn ghost wide" disabled>Included</button>;
    const isUpgrade = PLAN_RANK[p.id] > PLAN_RANK[mine];
    const label = mine === "free" ? p.cta : `Move to ${p.name}`;
    return <ChoosePlan plan={p} victory={victory} billing={billing} className={`s-btn wide ${isUpgrade ? lampOrDark : "ghost"}`}>{label} <ArrowRight /></ChoosePlan>;
  };

  return (
    <Site title="Pricing — MinistryOS" description="Read free for good. Believer and Minister each start with a 7-day free trial. Choose Believer to study deeply, or Minister to prepare what you preach.">
      <PageHero eye="Pricing" title={<>Start free.<br /><em>Go as far as you need.</em></>}
        lede={`Read the Word and keep your notes free for good. Believer and Minister each start with a ${TRIAL.days}-day free trial, so you can see which fits how you use it.`} />
      <section className="s-band ink0" style={{ paddingTop: 0 }}>
        <div className="s-wrap">
          {subscription.subscribed && subscription.subscriptionEnd && mine && (
            <p className="s-plans-note" style={{ margin: "0 0 44px" }}>
              Your {planLabel(mine)} plan renews on{" "}
              {new Date(subscription.subscriptionEnd).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}.{" "}
              <Link to="/account?tab=plan">Manage your plan</Link>
            </p>
          )}
          {ready && !paymentsOpen && (
            <p className="s-plans-note" style={{ margin: "0 0 40px" }}>
              Paid plans open very soon. Start free today, and the plan you pick here is kept for you.
            </p>
          )}
          <PlanCards action={action} current={mine} />
          <p className="s-plans-note">
            {subscription.subscribed
              ? <><Link to="/account?tab=plan">Change or cancel your plan</Link> · <Link to="/dashboard">Back to your dashboard</Link></>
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
              <div key={p.key} className="s-pack"><strong>{fmtCredits(p.credits)} credits</strong><span>${p.price}</span></div>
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
