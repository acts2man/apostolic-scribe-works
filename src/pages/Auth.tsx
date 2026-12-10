import { useState } from "react";
import { useNavigate, Link, useLocation } from "react-router-dom";
import { Loader2, ArrowLeft, Lock, MailCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { MinistryBrand } from "@/components/SiteNav";
import studyImage from "@/assets/img-minister-studying.jpg";
import type { WarriorState } from "@/components/victory/WarriorVisual";
import { displayError } from "@/lib/edgeFunctionError";

type Mode = "signin" | "signup" | "forgot" | "sent";

export default function Auth() {
  const location = useLocation();
  const returnState = location.state as { returnTo?: string; plan?: string } | null;
  const [mode, setMode] = useState<Mode>(returnState?.plan ? "signup" : "signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [resetEmail, setResetEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [warriorState, setWarriorState] = useState<WarriorState>("idle");
  const { signIn, signUp } = useAuth();
  const navigate = useNavigate();

  const isSignUp = mode === "signup";
  const planLabel =
    returnState?.plan === "minister_plus" ? "Minister+" : returnState?.plan === "pro" ? "Pro" : null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (isSignUp) {
        await signUp(email, password, displayName);
        toast.success("Account created! Please check your email to verify your account.");
      } else {
        await signIn(email, password);
        setWarriorState("victory");
        toast.success("Welcome back!");

        if (returnState?.returnTo) {
          navigate(returnState.returnTo);
          return;
        }

        const { data: { user } } = await supabase.auth.getUser();
        const { data: profile } = await supabase
          .from("profiles")
          .select("onboarding_completed")
          .eq("user_id", user?.id!)
          .maybeSingle();
        if (profile && !profile.onboarding_completed) {
          navigate("/onboarding");
          return;
        }
        // Admins get a choice of destination; /welcome forwards everyone else
        // straight to the app, so no extra round trip for normal users.
        const { data: adminRole } = await supabase
          .from("user_roles" as any)
          .select("role")
          .eq("user_id", user?.id!)
          .eq("role", "admin")
          .maybeSingle();
        navigate(adminRole ? "/welcome" : "/dashboard");
      }
    } catch (err: any) {
      toast.error(displayError(err, "Authentication failed"));
    } finally {
      setLoading(false);
    }
  };

  const handleSendReset = async (e: React.FormEvent) => {
    e.preventDefault();
    const target = resetEmail.trim();
    if (!target) {
      toast.error("Enter the email on your account.");
      return;
    }
    setLoading(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(target, {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      if (error) throw error;
      setMode("sent");
    } catch (err: any) {
      toast.error(displayError(err, "Could not send the reset email."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mos-auth min-h-screen grid grid-cols-1 lg:grid-cols-2">
      <aside className="mos-auth-story">
        <img className="mos-auth-photo" src={studyImage} alt="" />
        <div className="mos-auth-shade" />
        <div className="mos-auth-brand"><MinistryBrand /></div>
        <div className="mos-auth-intro">
          <p className="mos-eyebrow">A life rooted in the Word</p>
          <h2>For the message.<br />For the ministry.<br /><em>For the walk.</em></h2>
          <p>Your study, your voice, and your daily growth.<br className="hidden sm:block" /> Together in one intentional space.</p>
          <div className="mos-auth-pillars"><span>01 <b>Study</b></span><span>02 <b>Preach</b></span><span>03 <b>Walk</b></span></div>
        </div>
      </aside>
      <div className="mos-auth-form flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-[400px] space-y-7">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Home
          </Link>

          {mode === "sent" ? (
            <div className="space-y-5">
              <div className="h-12 w-12 rounded-2xl bg-accent/10 flex items-center justify-center">
                <MailCheck className="h-6 w-6 text-accent" />
              </div>
              <div>
                <h1 className="font-display text-4xl font-medium text-foreground">Check your email</h1>
                <p className="text-muted-foreground text-sm mt-2">
                  We sent a password reset link to{" "}
                  <span className="text-foreground font-medium">{resetEmail.trim()}</span>. Open it on this device to set
                  a new password.
                </p>
              </div>
              <button
                onClick={() => setMode("signin")}
                className="text-sm text-accent font-medium hover:underline"
              >
                ← Back to sign in
              </button>
            </div>
          ) : mode === "forgot" ? (
            <div className="space-y-5">
              <div>
                <h1 className="font-display text-3xl font-bold text-foreground">Reset your password</h1>
                <p className="text-muted-foreground text-sm mt-1">
                  Enter your account email and we'll send you a reset link.
                </p>
              </div>
              <form onSubmit={handleSendReset} className="space-y-4">
                <div>
                  <label className="text-sm font-medium text-foreground mb-1.5 block">Email address</label>
                  <Input
                    type="email"
                    value={resetEmail}
                    onChange={(e) => setResetEmail(e.target.value)}
                    placeholder="your@email.com"
                    required
                    className="h-11"
                  />
                </div>
                <Button
                  type="submit"
                  disabled={loading}
                  className="w-full h-11 bg-accent text-accent-foreground hover:bg-accent/90"
                >
                  {loading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                  Send Reset Link
                </Button>
              </form>
              <button
                onClick={() => setMode("signin")}
                className="text-sm text-muted-foreground hover:text-foreground transition-colors"
              >
                ← Back to sign in
              </button>
            </div>
          ) : (
            <>
              <div>
                <h1 className="font-display text-3xl font-bold text-foreground">
                  {isSignUp ? (planLabel ? `Sign Up for ${planLabel}` : "Create your account") : "Welcome back"}
                </h1>
                <p className="text-muted-foreground text-sm mt-1">
                  {isSignUp
                    ? planLabel
                      ? `Create your account, then continue to checkout for the ${planLabel} plan`
                      : "Join Ministry OS"
                    : returnState?.plan
                      ? "Sign in to continue to checkout"
                      : "Sign in to access your ministry workspace."}
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                {isSignUp && (
                  <div>
                    <label className="text-sm font-medium text-foreground mb-1.5 block">Full Name</label>
                    <Input
                      placeholder="Your full name"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      className="h-11"
                    />
                  </div>
                )}
                <div>
                  <label className="text-sm font-medium text-foreground mb-1.5 block">Email address</label>
                  <Input
                    type="email"
                    placeholder="your@email.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    className="h-11"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium text-foreground mb-1.5 block">Password</label>
                  <Input
                    type="password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    minLength={6}
                    className="h-11"
                  />
                  {!isSignUp && (
                    <div className="flex justify-end mt-2">
                      <button
                        type="button"
                        onClick={() => {
                          setResetEmail(email);
                          setMode("forgot");
                        }}
                        className="text-sm font-medium text-accent hover:underline"
                      >
                        Forgot password?
                      </button>
                    </div>
                  )}
                </div>
                <Button
                  type="submit"
                  disabled={loading}
                  className="w-full h-11 bg-accent text-accent-foreground hover:bg-accent/90"
                >
                  {loading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                  {isSignUp
                    ? planLabel
                      ? `Create Account & Continue to ${planLabel}`
                      : "Create Account"
                    : returnState?.plan
                      ? "Sign In & Continue to Checkout"
                      : "Sign In"}
                </Button>
              </form>

              <p className="text-center text-sm text-muted-foreground">
                {isSignUp ? "Already have an account?" : "Don't have an account?"}{" "}
                <button
                  onClick={() => setMode(isSignUp ? "signin" : "signup")}
                  className="text-accent font-medium hover:underline"
                >
                  {isSignUp ? "Sign in" : "Sign up"}
                </button>
              </p>
            </>
          )}

          <p className="flex items-center justify-center gap-1.5 text-xs text-muted-foreground pt-2">
            <Lock className="h-3.5 w-3.5" /> Secure access
          </p>
        </div>
      </div>
    </div>
  );
}
