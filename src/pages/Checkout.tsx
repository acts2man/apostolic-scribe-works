import { useEffect, useMemo, useState } from "react";
import { Link, Navigate, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ArrowRight, Check, CreditCard, Loader2, Lock, ShieldCheck } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useBillingReady, usePlanActions } from "@/hooks/usePlanBilling";
import { invokeEdgeFunction, TIMEOUT } from "@/lib/invokeEdgeFunction";
import { savePlanChoice } from "@/lib/planChoice";
import { PLANS, TRIAL, VICTORY_ADDON, money } from "@/data/plans";
import { PLAN_DETAILS, VICTORY_DETAIL, type DetailGroup } from "@/data/planDetails";
import { Faq, Head, Site } from "@/components/site/kit";
import { ReferralBox } from "@/components/site/ReferralBits";
import { referralCheckoutFields } from "@/lib/referral";
import "@/styles/checkout.css";

type Paid = "believer" | "minister";
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const longDate = (d: Date) => d.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });

/**
 * The checkout page for one plan. Someone without an account fills in their name and
 * email, pays (or starts the trial) in Stripe, and creates their account afterwards at
 * /checkout/complete. A signed-in member goes straight to Stripe for their own account.
 */
export default function Checkout() {
  const { plan: planParam } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { data: ready, isLoading: readyLoading } = useBillingReady();
  const act = usePlanActions();

  const id = (planParam === "believer" || planParam === "minister" ? planParam : null) as Paid | null;
  const plan = PLANS.find((p) => p.id === id);
  const [victory, setVictory] = useState(params.get("victory") !== "0");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ code?: string; message: string } | null>(null);
  const cancelled = params.get("cancelled") === "1";

  useEffect(() => { if (id) savePlanChoice(id, victory); }, [id, victory]);

  const trialEnds = useMemo(() => longDate(new Date(Date.now() + TRIAL.days * 86400000)), []);
  if (!id || !plan) return <Navigate to="/pricing" replace />;
  const detail = PLAN_DETAILS[id];
  const monthly = plan.price + (victory ? VICTORY_ADDON.price : 0);
  const credits = plan.credits + (victory ? VICTORY_ADDON.credits : 0);
  const open = !!ready?.payments_ready;
  const victoryOpen = !open || !!ready?.victory_ready;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (user) {
      setBusy(true);
      const r = await act.checkout(id, victory);
      if (!r.ok) { setBusy(false); setError({ code: r.code, message: r.message ?? "Checkout could not be started. Please try again." }); }
      return;
    }
    if (!name.trim()) return setError({ code: "bad_name", message: "Please enter your name." });
    if (!EMAIL.test(email.trim())) return setError({ code: "bad_email", message: "Please enter a valid email address." });
    setBusy(true);
    const { data, error: err } = await invokeEdgeFunction<{ url: string }>("start-checkout",
      { plan: id, victory, name: name.trim(), email: email.trim(), ...referralCheckoutFields() }, TIMEOUT.QUICK);
    if (data?.url) { window.location.href = data.url; return; }
    setBusy(false);
    setError({ code: err?.code, message: err?.message ?? "Checkout could not be started. Nothing was charged. Please try again." });
  };

  const other = id === "believer" ? "minister" : "believer";
  const faq: [string, JSX.Element][] = [
    ["Why do you need a card for a free trial?", <p>So your plan carries on without a break when the trial ends. You are not charged today. If you cancel before {trialEnds}, you pay nothing at all.</p>],
    ["How do I cancel?", <p>From Your plan in the app, at any time. During the trial, cancelling means you are never charged. After it, your plan stays active to the end of the month you have paid for.</p>],
    ["Can I get a refund?", <p>No. Payments are final, which is why every paid plan starts with {TRIAL.days} free days: use it fully, and cancel before {trialEnds} if it isn't for you. See the <Link to="/terms">terms</Link>.</p>],
    ["Who gets the free trial?", <p>Each person gets one {TRIAL.days}-day trial of a paid plan. If this email has had a plan before, checkout will show the first payment due today instead.</p>],
    ["What do I get during the trial?", <p>Every tool in the {plan.name} plan{victory ? ", and Walk in Victory" : ""}, with {TRIAL.credits} credits to use. Your full {credits} credits arrive with your first paid month.</p>],
    ["Can I change plans later?", <p>Yes. {id === "believer" ? "Move up to Minister at any time and pay only the difference for the rest of the month." : "Move to Believer from Your plan; the lower price starts with your next bill."} Walk in Victory can be added or removed at any time.</p>],
    ["Is my card safe?", <p>Payment is handled by Stripe on its own secure page. MinistryOS never sees or stores your card number.</p>],
  ];

  return (
    <Site title={`${plan.name} plan — MinistryOS`} description={`${detail.tagline} ${TRIAL.days}-day free trial, then ${money(plan.price)} a month.`}>
      <section className="s-band ink0 s-co-top">
        <div className="s-wrap s-co-grid">
          <div className="s-co-intro">
            <Link to="/pricing" className="s-co-back">← All plans</Link>
            <span className="s-eye">The {plan.name} plan</span>
            <h1 className="s-h2">{detail.tagline.replace(/\.$/, "")}<em>.</em></h1>
            <p className="s-lede">{detail.forWho}</p>
            <div className="s-co-price">
              <b>{money(monthly)}</b><span>/ month after {TRIAL.days} days free</span>
            </div>
          </div>

          <div className="s-co-sell">
            <h2 className="s-co-sell-h">What you get</h2>
            <ul className="s-co-sell-list">
              {detail.sell.map(([t, d]) => <li key={t}><Check /><div><b>{t}</b><span>{d}</span></div></li>)}
              {victory && (
                <li className="vic"><Check /><div><b>Walk in Victory <small>+{money(VICTORY_ADDON.price)}/mo</small></b><span>The nightly watch, the Wall and Michael, a private place to rebuild, with {VICTORY_ADDON.credits} more credits a month.</span></div></li>
              )}
            </ul>
            <div className="s-co-terms">
              <b>How the free trial works</b>
              <span>Nothing is charged today. Your {plan.name} plan carries on from {trialEnds} at {money(monthly)} a month, and if you cancel before then you pay nothing. Cancel any time from Your plan.</span>
            </div>
          </div>

          <form className="s-co-card" onSubmit={submit} noValidate>
            <div className="s-co-card-head">
              <strong>{plan.name}</strong>
              <span><b>{money(monthly)}</b> / month</span>
            </div>

            <label className="s-vswitch s-co-v">
              <input type="checkbox" checked={victory} onChange={(e) => setVictory(e.target.checked)} disabled={!victoryOpen} />
              <span className="track"><i /></span>
              <span className="txt">
                <b>Walk in Victory {victory ? "included" : "not included"}</b>
                <small>{victory ? `+${money(VICTORY_ADDON.price)} a month, +${VICTORY_ADDON.credits} credits` : `Add it for ${money(VICTORY_ADDON.price)} a month`}</small>
              </span>
            </label>

            <dl className="s-co-sum">
              <div><dt>{plan.name} plan</dt><dd>{money(plan.price)}/mo</dd></div>
              {victory && <div><dt>Walk in Victory</dt><dd>{money(VICTORY_ADDON.price)}/mo</dd></div>}
              <div className="due"><dt>Due today</dt><dd>$0.00</dd></div>
              <div className="then"><dt>From {trialEnds}</dt><dd>{money(monthly)}/mo</dd></div>
            </dl>

            <p className="s-co-trialline"><b>{TRIAL.days} days free.</b> Your card is saved today and nothing is charged. {money(monthly)} starts {trialEnds}; cancel before then and you pay nothing.</p>

            {user ? (
              <p className="s-co-who">Signed in as <b>{user.email}</b>. This plan will be added to your account.</p>
            ) : (
              <div className="s-co-fields">
                <label><span>Your name</span>
                  <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" maxLength={120} />
                </label>
                <label><span>Email</span>
                  <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" inputMode="email" />
                </label>
                <p className="s-co-fine">You'll create your password right after checkout.</p>
              </div>
            )}

            <ReferralBox />

            {cancelled && !error && <p className="s-co-note">Checkout was cancelled. Nothing was charged.</p>}
            {error && (
              <p className="s-co-err" role="alert">
                {error.message}{" "}
                {error.code === "account_exists" && <Link to="/auth" state={{ returnTo: `/account/plan?plan=${id}&victory=${victory ? 1 : 0}`, plan: id }}>Sign in</Link>}
                {error.code === "already_subscribed" && <Link to="/account/plan">Go to Your plan</Link>}
              </p>
            )}

            {readyLoading ? (
              <button className="s-btn lamp wide" type="button" disabled><Loader2 className="animate-spin" /> One moment</button>
            ) : open ? (
              <button className="s-btn lamp wide" type="submit" disabled={busy}>
                {busy ? <><Loader2 className="animate-spin" /> Opening secure checkout</> : <>Start my {TRIAL.days}-day free trial <ArrowRight /></>}
              </button>
            ) : (
              <>
                <button className="s-btn lamp wide" type="button" disabled>Paid plans open very soon</button>
                <p className="s-co-fine">Your choice is saved in this browser. <button type="button" className="s-co-link" onClick={() => navigate(user ? "/dashboard" : "/auth?mode=signup")}>{user ? "Back to your dashboard" : "Start free in the meantime"}</button></p>
              </>
            )}

            <p className="s-co-secure"><Lock /> Card required. You enter it on Stripe's secure page, and MinistryOS never sees it.</p>
          </form>
        </div>
      </section>

      <section className="s-band paper">
        <div className="s-wrap">
          <Head eye="What's included" title={<>Everything in <em>{plan.name}.</em></>} />
          <div className="s-co-groups">
            {detail.groups.map((g) => <Group key={g.title} g={g} />)}
            {victory && <Group g={VICTORY_DETAIL} badge={`+${money(VICTORY_ADDON.price)}/mo`} />}
          </div>
          {detail.note && <p className="s-co-never">{detail.note}</p>}
          {!victory && (
            <div className="s-co-addv">
              <div>
                <strong>Add Walk in Victory for {money(VICTORY_ADDON.price)} a month</strong>
                <p>{VICTORY_DETAIL.intro} The nightly watch, the Wall, Michael, and {VICTORY_ADDON.credits} more credits a month.</p>
              </div>
              <button type="button" className="s-btn dark" onClick={() => { setVictory(true); window.scrollTo({ top: 0, behavior: "smooth" }); }}>Add it <ArrowRight /></button>
            </div>
          )}
        </div>
      </section>

      <section className="s-band">
        <div className="s-wrap narrow">
          <Head eye="Credits" title={<>{credits} credits, <em>every month.</em></>}
            lede="Tools that write or answer for you use credits. Reading the Bible, looking things up and keeping notes never do." />
          <div className="s-co-credits">
            <p>{detail.creditsExample}</p>
            {victory && <p>Walk in Victory adds {VICTORY_ADDON.credits} credits a month; a message to Michael is 1.</p>}
            <p>Monthly credits reset each month and do not roll over. If you run out, a credit pack adds more, for the tools in your plan, and lasts twelve months. <Link to="/pricing">See what each tool costs</Link>.</p>
          </div>
          <p className="s-co-switch">
            Looking for {other === "minister" ? "the Message Builder and your own voice" : "study without the preaching tools"}?{" "}
            <Link to={`/checkout/${other}?victory=${victory ? 1 : 0}`}>See the {other === "minister" ? "Minister" : "Believer"} plan</Link>
          </p>
        </div>
      </section>

      <section className="s-band paper">
        <div className="s-wrap narrow">
          <Head eye="Before you start" title={<>Plain answers about <em>the trial.</em></>} />
          <Faq items={faq} />
          <p className="s-co-trust"><ShieldCheck /> Secure payment by Stripe <CreditCard /> All major cards</p>
        </div>
      </section>
    </Site>
  );
}

function Group({ g, badge }: { g: DetailGroup; badge?: string }) {
  return (
    <article className="s-co-group">
      <header>
        <h3>{g.title}{badge && <small>{badge}</small>}</h3>
        {g.intro && <p>{g.intro}</p>}
      </header>
      <ul>
        {g.items.map(([t, d]) => <li key={t}><Check /><div><b>{t}</b><span>{d}</span></div></li>)}
      </ul>
    </article>
  );
}
