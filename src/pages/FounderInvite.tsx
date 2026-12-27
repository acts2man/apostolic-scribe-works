import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowRight, Check, Loader2 } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { invokeEdgeFunction, TIMEOUT } from "@/lib/invokeEdgeFunction";
import { clearPlanChoice } from "@/lib/planChoice";
import { PLANS, VICTORY_ADDON, fmtCredits, money, planLabel } from "@/data/plans";
import { PLAN_DETAILS } from "@/data/planDetails";
import { VIDEO_QUESTIONS, halfPrice } from "@/lib/founder";
import { Site } from "@/components/site/kit";
import "@/styles/checkout.css";

interface Invite { name: string | null; plan: "believer" | "minister"; victory: boolean; free_days: number }

/**
 * /founder/:code — a founding tester's private, single-use invitation (owner, 2026-12-27).
 * Creates a NEW account with the plan already on it: no card and no checkout. Nothing on the
 * public site links here. Someone already signed in (Troy checking a link, say) is told whose
 * account is open and cannot use the invitation up.
 */
export default function FounderInvite() {
  const { code = "" } = useParams();
  const navigate = useNavigate();
  const { actualUser, loading: authLoading, signOut } = useAuth();
  const [invite, setInvite] = useState<Invite | null>(null);
  const [problem, setProblem] = useState<{ code?: string; message: string } | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ code?: string; message: string } | null>(null);

  useEffect(() => {
    let stop = false;
    (async () => {
      const { data, error } = await invokeEdgeFunction<Invite>("founder-invite", { action: "lookup", code }, TIMEOUT.QUICK);
      if (stop) return;
      if (data) { setInvite(data); setName((n) => n || data.name || ""); }
      else setProblem({ code: error?.code, message: error?.message ?? "We couldn't open this invitation." });
    })();
    return () => { stop = true; };
  }, [code]);

  const accept = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!name.trim()) return setError({ message: "Please enter your name." });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return setError({ message: "Please enter a valid email address." });
    if (password.length < 8) return setError({ message: "Choose a password of at least 8 characters." });
    setBusy(true);
    const { data, error: err } = await invokeEdgeFunction("founder-invite",
      { action: "redeem", code, name: name.trim(), email: email.trim(), password }, TIMEOUT.INTERACTIVE);
    if (!data) {
      setBusy(false);
      return setError({ code: err?.code, message: err?.message ?? "Something went wrong. Please try again." });
    }
    clearPlanChoice();
    const { error: signInError } = await supabase.auth.signInWithPassword({ email: email.trim().toLowerCase(), password });
    if (signInError) { navigate("/auth", { replace: true, state: { returnTo: "/onboarding" } }); return; }
    navigate("/onboarding", { replace: true });
  };

  const plan = PLANS.find((p) => p.id === invite?.plan);
  const full = plan ? plan.price + (invite!.victory ? VICTORY_ADDON.price : 0) : 0;
  const label = plan ? `${plan.name}${invite!.victory ? " with Walk in Victory" : ""}` : "";

  return (
    <Site title="Your founding tester invitation — MinistryOS">
      <section className="s-band ink0 s-co-top">
        {!invite ? (
          <div className="s-wrap narrow">
            <div className="s-co-card s-co-done">
              {!problem ? <p className="s-co-wait"><Loader2 className="animate-spin" /> Opening your invitation…</p> : (
                <>
                  <h1 className="s-co-done-h">{problem.code === "used" ? "This invitation is already in use" : "We couldn't open this invitation"}</h1>
                  <p className="s-co-fine" role="alert">{problem.message}</p>
                  {problem.code === "used" && <Link to="/auth" className="s-btn lamp wide">Sign in <ArrowRight /></Link>}
                </>
              )}
            </div>
          </div>
        ) : (
          <div className="s-wrap s-co-grid">
            <div className="s-co-intro">
              <span className="s-eye">Founding tester invitation</span>
              <h1 className="s-h2">{invite.free_days} days free<em>.</em> Then half price for life<em>.</em></h1>
              <p className="s-lede">You are one of a few people invited to use MinistryOS before we open it widely. {label} is yours free for {invite.free_days} days, with no card. All we ask for is a short video about it.</p>
            </div>

            <div className="s-co-sell">
              <h2 className="s-co-sell-h">What we ask</h2>
              <ul className="s-co-sell-list">
                <li><Check /><div><b>Use it for something real</b><span>{invite.plan === "minister" ? "Prepare a message, a lesson or a Bible study with it." : "Study a passage or a question you have been carrying."}</span></div></li>
                <li><Check /><div><b>Record 60 to 90 seconds on your phone</b><span>{VIDEO_QUESTIONS.join(" ")} Send it to Troy before your {invite.free_days} days end. We may share it on our website and social pages.</span></div></li>
                <li><Check /><div><b>Keep it at half price</b><span>Once your video is in, you can carry on at {money(halfPrice(full))} a month instead of {money(full)}, for as long as you keep your plan. If you would rather not, you simply move to the Free plan. Nothing is ever charged without you adding a card.</span></div></li>
              </ul>
              <h2 className="s-co-sell-h" style={{ marginTop: 28 }}>What you get</h2>
              <ul className="s-co-sell-list">
                {PLAN_DETAILS[invite.plan].sell.filter(([t]) => !/credits/i.test(t)).map(([t, d]) => <li key={t}><Check /><div><b>{t}</b><span>{d}</span></div></li>)}
                {invite.victory && <li className="vic"><Check /><div><b>Walk in Victory</b><span>The daily walk, your wall and Michael, a private place to rebuild.</span></div></li>}
              </ul>
            </div>

            {/* `busy` keeps this away while a new tester's own sign-in completes. */}
            {actualUser && !busy ? (
              <div className="s-co-card">
                <div className="s-co-card-head"><strong>This invitation is for a new account</strong></div>
                <p className="s-co-who">You are signed in as <b>{actualUser.email}</b>. The invitation has not been used, and your account has not changed.</p>
                <p className="s-co-fine">Is it yours? Sign out, and the form to create your new account will appear here.</p>
                <button className="s-btn lamp wide" type="button" onClick={() => signOut()}>Sign out and create a new account <ArrowRight /></button>
                <p className="s-co-fine">Only checking the link? Leave this page and send the link as it is. <Link to="/dashboard">Back to my account</Link></p>
              </div>
            ) : (
              <form className="s-co-card" onSubmit={accept} noValidate>
                <div className="s-co-card-head"><strong>{planLabel(invite.plan)}</strong><span><b>$0</b> for {invite.free_days} days</span></div>
                <p className="s-co-trialline"><b>No card needed.</b> {fmtCredits(plan!.credits + (invite.victory ? VICTORY_ADDON.credits : 0))} credits to use{invite.victory ? ", with Walk in Victory included" : ""}.</p>
                <div className="s-co-fields">
                  <label><span>Your name</span><input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" maxLength={120} /></label>
                  <label><span>Email</span><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" inputMode="email" /></label>
                  <label><span>Choose a password</span><input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" minLength={8} /></label>
                  <p className="s-co-fine">At least 8 characters. Check your email address carefully: it is how you sign in.</p>
                </div>
                {error && (
                  <p className="s-co-err" role="alert">
                    {error.message}
                  </p>
                )}
                <button className="s-btn lamp wide" type="submit" disabled={busy || authLoading}>
                  {busy ? <><Loader2 className="animate-spin" /> Setting up your account</> : <>Create my account <ArrowRight /></>}
                </button>
                <p className="s-co-fine">This invitation is for you alone and works once. By starting you agree to the <Link to="/terms">terms</Link> and <Link to="/privacy">privacy policy</Link>.</p>
              </form>
            )}
          </div>
        )}
      </section>
    </Site>
  );
}
