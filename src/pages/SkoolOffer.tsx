import { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { ArrowRight, Check, Loader2, Lock } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { usePlanActions, usePlanStatus } from "@/hooks/usePlanBilling";
import { invokeEdgeFunction, TIMEOUT } from "@/lib/invokeEdgeFunction";
import { referralCheckoutFields } from "@/lib/referral";
import { SKOOL_PERCENT, skoolPrice, skoolVictory } from "@/lib/skool";
import { PLANS, TRIAL, VICTORY_ADDON, fmtCredits, money, planLabel, planPrice } from "@/data/plans";
import { PLAN_DETAILS } from "@/data/planDetails";
import { Site } from "@/components/site/kit";
import "@/styles/checkout.css";

type Paid = "believer" | "minister";
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const day = (s: string) => new Date(s).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });

/**
 * /skool/:code — the member price for the owner's Skool community (2027-01-02). Posted only inside
 * the community; nothing on the public site links here. New people start a plan; someone already on
 * a monthly plan gets the price from their next bill.
 */
export default function SkoolOffer() {
  const { code = "" } = useParams();
  const [params] = useSearchParams();
  const { user, loading: authLoading } = useAuth();
  const { data: status, isLoading: statusLoading, error: statusError } = usePlanStatus();
  const act = usePlanActions();
  const [link, setLink] = useState<"checking" | "live" | string>("checking");
  const [plan, setPlan] = useState<Paid>("believer");
  const [victory, setVictory] = useState(true);
  const [form, setForm] = useState({ name: "", email: "", skoolName: "", skoolEmail: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ code?: string; message: string } | null>(null);
  const [applied, setApplied] = useState<string | null>(null);

  useEffect(() => {
    let stop = false;
    void invokeEdgeFunction("skool-discount", { action: "lookup", code }, TIMEOUT.QUICK).then(({ data, error: e }) => {
      if (!stop) setLink(data ? "live" : e?.message ?? "We couldn't open this page. Please try again.");
    });
    return () => { stop = true; };
  }, [code]);

  // A free account has no subscription; anything else here means they already pay for a plan.
  const paying = !!user && !!status && status.status !== "free";
  const chosen = PLANS.find((p) => p.id === plan)!;
  const price = skoolPrice(plan, victory);
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const skool = { code, name: form.skoolName.trim(), email: form.skoolEmail.trim() };
    if (!user && !form.name.trim()) return setError({ message: "Please enter your name." });
    if (!user && !EMAIL.test(form.email.trim())) return setError({ message: "Please enter a valid email address." });
    if (!skool.name) return setError({ message: "Please enter your name as it shows on Skool." });
    if (!EMAIL.test(skool.email)) return setError({ message: "Please enter the email you use on Skool." });
    setBusy(true);
    if (paying) {
      const { data, error: err } = await invokeEdgeFunction<{ next_bill: string }>("skool-discount", { action: "apply", skool }, TIMEOUT.INTERACTIVE);
      setBusy(false);
      if (!data) return setError({ code: err?.code, message: err?.message ?? "The discount could not be added. Please try again." });
      setApplied(data.next_bill);
      void act.refreshAll();
      return;
    }
    const { data, error: err } = await invokeEdgeFunction<{ url: string }>(user ? "create-checkout" : "start-checkout",
      { plan, victory, billing: "month", skool, ...(user ? {} : { name: form.name.trim(), email: form.email.trim() }), ...referralCheckoutFields() }, TIMEOUT.INTERACTIVE);
    if (data?.url) { window.location.href = data.url; return; }
    setBusy(false);
    setError({ code: err?.code, message: err?.message ?? "Checkout could not be started. Nothing was charged. Please try again." });
  };

  if (link !== "live" || applied) {
    return (
      <Site title="Skool member price — MinistryOS">
        <section className="s-band ink0 s-co-top"><div className="s-wrap narrow"><div className="s-co-card s-co-done">
          {applied ? (
            <>
              <h1 className="s-co-done-h">Your member price is on</h1>
              <p className="s-co-fine" role="status">Your plan is {SKOOL_PERCENT}% off from your next bill on {day(applied)}, for as long as you are a paid member of the community.</p>
              <Link to="/account?tab=plan" className="s-btn lamp wide">See Plan and billing <ArrowRight /></Link>
            </>
          ) : link === "checking" ? <p className="s-co-wait"><Loader2 className="animate-spin" /> Opening your member price…</p> : (
            <>
              <h1 className="s-co-done-h">This page isn't open</h1>
              <p className="s-co-fine" role="alert">{link}</p>
              <Link to="/pricing" className="s-btn lamp wide">See the plans <ArrowRight /></Link>
            </>
          )}
        </div></div></section>
      </Site>
    );
  }

  return (
    <Site title="Skool member price — MinistryOS">
      <section className="s-band ink0 s-co-top">
        <div className="s-wrap s-co-grid">
          <div className="s-co-intro">
            <span className="s-eye">For paid members of our Skool community</span>
            <h1 className="s-h2">{SKOOL_PERCENT}% off MinistryOS<em>,</em> for as long as you are a member<em>.</em></h1>
            <p className="s-lede">Believer is {money(skoolPrice("believer", false))} a month instead of {money(PLANS[1].price)}. Minister is {money(skoolPrice("minister", false))} instead of {money(PLANS[2].price)}. Every tool and every credit in the plan is the same.</p>
          </div>

          <div className="s-co-sell">
            <h2 className="s-co-sell-h">{paying ? "How it works" : `What you get with ${chosen.name}`}</h2>
            {!paying && (
              <ul className="s-co-sell-list">
                {PLAN_DETAILS[plan].sell.map(([t, d]) => <li key={t}><Check /><div><b>{t}</b><span>{d}</span></div></li>)}
                {victory && <li className="vic"><Check /><div><b>Walk in Victory</b><span>The daily walk, your wall and Michael, a private place to rebuild, with {fmtCredits(VICTORY_ADDON.credits)} more credits a month.</span></div></li>}
              </ul>
            )}
            <div className="s-co-terms">
              <b>The rules, plainly</b>
              <span>The price is for monthly plans and lasts while you are a paid member of the community. If you leave, your plan carries on at the normal price, and we email you at least 7 days before you pay it. You can cancel any time.</span>
              <span>It can't be combined with another discount, and credit packs stay at their normal price.</span>
            </div>
          </div>

          <form className="s-co-card" onSubmit={submit} noValidate>
            {paying ? (
              <>
                <div className="s-co-card-head"><strong>{planLabel(status!.plan)}</strong><span><b>{SKOOL_PERCENT}% off</b></span></div>
                <p className="s-co-trialline">You already have a plan, so nothing is charged now. The member price starts with your next bill.</p>
              </>
            ) : (
              <>
                <div className="s-co-card-head"><strong>{chosen.name}</strong><span><s>{money(planPrice(chosen, victory))}</s> <b>{money(price)}</b> / month</span></div>
                <div className="s-billing s-co-plans" role="radiogroup" aria-label="Plan">
                  {(["believer", "minister"] as const).map((p) => (
                    <button key={p} type="button" role="radio" aria-checked={plan === p} data-on={plan === p || undefined} onClick={() => setPlan(p)}>{planLabel(p)}</button>
                  ))}
                </div>
                <label className="s-vswitch s-co-v">
                  <input type="checkbox" checked={victory} onChange={(e) => setVictory(e.target.checked)} />
                  <span className="track"><i /></span>
                  <span className="txt">
                    <b>Walk in Victory {victory ? "included" : "not included"}</b>
                    <small>{victory ? `+${money(skoolVictory())} a month, +${fmtCredits(VICTORY_ADDON.credits)} credits` : `Add it for ${money(skoolVictory())} a month`}</small>
                  </span>
                </label>
                <p className="s-co-trialline"><b>New to a paid plan?</b> Your first {TRIAL.days} days are free, and your card is charged {money(price)} only after that. If you have had a plan or trial before, {money(price)} is due today. The next page shows the exact date before you pay.</p>
              </>
            )}

            <div className="s-co-fields">
              {!user && (
                <>
                  <label><span>Your name</span><input value={form.name} onChange={set("name")} autoComplete="name" maxLength={120} /></label>
                  <label><span>Email for your MinistryOS account</span><input type="email" value={form.email} onChange={set("email")} autoComplete="email" inputMode="email" /></label>
                </>
              )}
              <label><span>Your name on Skool</span><input value={form.skoolName} onChange={set("skoolName")} maxLength={120} /></label>
              <label><span>The email you use on Skool</span><input type="email" value={form.skoolEmail} onChange={set("skoolEmail")} inputMode="email" /></label>
              <p className="s-co-fine">We check these against the community's member list, so please write them as they are on Skool.</p>
            </div>
            {user && <p className="s-co-who">Signed in as <b>{user.email}</b>.</p>}
            {params.get("cancelled") === "1" && !error && <p className="s-co-note">Checkout was cancelled. Nothing was charged.</p>}
            {(error || (user && statusError)) && (
              <p className="s-co-err" role="alert">
                {error?.message ?? "We couldn't read your plan just now. Please refresh the page."}{" "}
                {error?.code === "account_exists" && <Link to="/auth" state={{ returnTo: `/skool/${code}` }}>Sign in</Link>}
              </p>
            )}
            <button className="s-btn lamp wide" type="submit" disabled={busy || authLoading || (!!user && (statusLoading || !status))}>
              {busy ? <><Loader2 className="animate-spin" /> One moment</> : <>{paying ? "Add my member price" : "Continue to secure checkout"} <ArrowRight /></>}
            </button>
            {!user && <p className="s-co-fine">Already have an account? <Link to="/auth" state={{ returnTo: `/skool/${code}` }}>Sign in first</Link>, and the price goes on it.</p>}
            <p className="s-co-secure"><Lock /> <span>Payment is on Stripe's secure page. By continuing you agree to the <Link to="/terms">terms</Link>.</span></p>
          </form>
        </div>
      </section>
    </Site>
  );
}
