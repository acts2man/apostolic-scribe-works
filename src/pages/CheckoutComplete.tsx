import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowRight, Check, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { invokeEdgeFunction, TIMEOUT } from "@/lib/invokeEdgeFunction";
import { clearPlanChoice } from "@/lib/planChoice";
import { planLabel } from "@/data/plans";
import { Site } from "@/components/site/kit";
import "@/styles/checkout.css";

interface Info { email: string; name: string; plan: string | null; victory: boolean; status: string; trial_end: string | null; account_exists: boolean }
const longDate = (iso: string) => new Date(iso).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });

/**
 * Back from Stripe after paying or starting a trial without an account: the payment is
 * confirmed with Stripe (finish-signup lookup), the person chooses a password, and the
 * account is created with the plan already on it.
 */
export default function CheckoutComplete() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const sessionId = params.get("session_id") ?? "";
  const [info, setInfo] = useState<Info | null>(null);
  const [problem, setProblem] = useState<{ code?: string; message: string } | null>(null);
  const [tries, setTries] = useState(0);
  const [password, setPassword] = useState("");
  const [again, setAgain] = useState("");
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    let stop = false;
    (async () => {
      const { data, error } = await invokeEdgeFunction<Info>("finish-signup", { action: "lookup", session_id: sessionId }, TIMEOUT.QUICK);
      if (stop) return;
      if (data) { setInfo(data); setProblem(null); return; }
      // Stripe can take a moment to attach the subscription; try a few more times.
      if (error?.code === "not_ready" && tries < 8) { setTimeout(() => setTries((t) => t + 1), 2000); return; }
      setProblem({ code: error?.code, message: error?.message ?? "We couldn't confirm your checkout." });
    })();
    return () => { stop = true; };
  }, [sessionId, tries]);

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (password.length < 8) return setFormError("Choose a password of at least 8 characters.");
    if (password !== again) return setFormError("The two passwords don't match.");
    if (!info) return;
    setBusy(true);
    const { data, error } = await invokeEdgeFunction<Info>("finish-signup", { action: "create", session_id: sessionId, password }, TIMEOUT.QUICK);
    if (!data) {
      setBusy(false);
      if (error?.code === "account_exists") { setInfo({ ...info, account_exists: true }); return; }
      return setFormError(error?.message ?? "Something went wrong. Your payment is safe. Please try again.");
    }
    const { error: signInError } = await supabase.auth.signInWithPassword({ email: info.email, password });
    clearPlanChoice();
    if (signInError) { setBusy(false); navigate("/auth", { state: { returnTo: "/onboarding" } }); return; }
    navigate("/onboarding", { replace: true });
  };

  const plan = planLabel(info?.plan);
  return (
    <Site title="Finish setting up — MinistryOS">
      <section className="s-band ink0 s-co-top">
        <div className="s-wrap narrow">
          {!info && !problem && (
            <div className="s-co-card s-co-done">
              <p className="s-co-wait"><Loader2 className="animate-spin" /> Confirming your checkout with Stripe…</p>
            </div>
          )}

          {problem && (
            <div className="s-co-card s-co-done">
              <h1 className="s-co-done-h">We couldn't finish this step</h1>
              <p className="s-co-err" role="alert">{problem.message}</p>
              <p className="s-co-fine">If you were charged, your payment is safe: sign up or sign in with the email you used at checkout and your plan will be attached. Questions: <a href="mailto:support@reputationguardians.net">support@reputationguardians.net</a>.</p>
              <Link to="/pricing" className="s-btn lamp wide">Back to the plans <ArrowRight /></Link>
            </div>
          )}

          {info && info.account_exists && (
            <div className="s-co-card s-co-done">
              <span className="s-eye">You're all set</span>
              <h1 className="s-co-done-h">Your {plan} plan is ready</h1>
              <p className="s-co-fine">There is already an account for <b>{info.email}</b>. Sign in and your plan will be there.</p>
              <Link to="/auth" state={{ returnTo: "/account?tab=plan" }} className="s-btn lamp wide">Sign in <ArrowRight /></Link>
            </div>
          )}

          {info && !info.account_exists && (
            <form className="s-co-card s-co-done" onSubmit={create} noValidate>
              <span className="s-eye">{info.status === "trialing" ? "Your free trial has started" : "Payment received"}</span>
              <h1 className="s-co-done-h">One last step: choose your password</h1>
              <ul className="s-co-high dark">
                <li><Check /> {plan} plan{info.victory ? " with Walk in Victory" : ""}</li>
                {info.trial_end
                  ? <li><Check /> Free until {longDate(info.trial_end)}. Cancel before then from My account → Plan and billing and you pay nothing.</li>
                  : <li><Check /> Your first month is paid.</li>}
              </ul>
              <div className="s-co-fields">
                <label><span>Email</span><input value={info.email} readOnly /></label>
                <label><span>Password</span>
                  <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" minLength={8} autoFocus />
                </label>
                <label><span>Password again</span>
                  <input type="password" value={again} onChange={(e) => setAgain(e.target.value)} autoComplete="new-password" minLength={8} />
                </label>
              </div>
              {formError && <p className="s-co-err" role="alert">{formError}</p>}
              <button className="s-btn lamp wide" type="submit" disabled={busy}>
                {busy ? <><Loader2 className="animate-spin" /> Creating your account</> : <>Create my account <ArrowRight /></>}
              </button>
              <p className="s-co-fine">This is the email you gave at checkout. You'll sign in with it and this password.</p>
            </form>
          )}
        </div>
      </section>
    </Site>
  );
}
