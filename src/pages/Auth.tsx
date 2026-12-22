import { useState } from "react";
import { useNavigate, Link, useLocation } from "react-router-dom";
import { Loader2, ArrowLeft, Lock, MailCheck, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import AuthStory from "@/components/site/AuthStory";
import type { WarriorState } from "@/components/victory/WarriorVisual";
import { displayError } from "@/lib/edgeFunctionError";
import { MIN_PASSWORD_LENGTH, passwordError } from "@/lib/passwordError";

type Mode = "signin" | "signup" | "forgot" | "sent" | "confirm";

export default function Auth() {
  const location = useLocation();
  const returnState = location.state as
    | { returnTo?: string; plan?: string; passwordUpdated?: boolean; signOutNote?: string | null }
    | null;
  // "Start free" links arrive as /auth?mode=signup; a plan chosen on the pricing page also means a new account.
  // An expired reset link sends people to /auth?mode=forgot to ask for a new one.
  const modeParam = new URLSearchParams(location.search).get("mode");
  const [mode, setMode] = useState<Mode>(
    returnState?.plan || modeParam === "signup" ? "signup" : modeParam === "forgot" ? "forgot" : "signin",
  );
  const passwordUpdated = !!returnState?.passwordUpdated;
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
    returnState?.plan === "minister" ? "Minister" : returnState?.plan === "believer" ? "Believer" : null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (isSignUp) {
        await signUp(email, password, displayName);
        // A toast alone vanished after four seconds and left the filled form on screen, so
        // people pressed Create Account again. Show the next step until they act on it.
        setMode("confirm");
      } else {
        await signIn(email, password);
        setWarriorState("victory");
        toast.success("Welcome back!");

        if (returnState?.returnTo) {
          navigate(returnState.returnTo, { replace: true });
          return;
        }

        const { data: { user } } = await supabase.auth.getUser();
        const { data: profile } = await supabase
          .from("profiles")
          .select("onboarding_completed")
          .eq("user_id", user?.id!)
          .maybeSingle();
        if (profile && !profile.onboarding_completed) {
          navigate("/onboarding", { replace: true });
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
        // Replace the sign-in page: Back from the app should not show the sign-in form again.
        navigate(adminRole ? "/welcome" : "/dashboard", { replace: true });
      }
    } catch (err: any) {
      toast.error(passwordError(err, "Authentication failed"));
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
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-2 bg-background">
      <AuthStory />
      <div className="flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-[400px] space-y-7">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Home
          </Link>

          {mode === "confirm" ? (
            <div className="space-y-5">
              <div className="h-12 w-12 rounded-2xl bg-accent/10 flex items-center justify-center">
                <MailCheck className="h-6 w-6 text-accent" />
              </div>
              <div>
                <h1 className="s-serif text-4xl text-foreground">Confirm your email</h1>
                <p className="text-muted-foreground text-sm mt-2">
                  Your account is created. We sent a confirmation link to{" "}
                  <span className="text-foreground font-medium">{email.trim()}</span>. Open it to finish signing up,
                  then sign in. If it is not there in a few minutes, check your spam folder.
                </p>
              </div>
              <button
                onClick={() => setMode("signin")}
                className="text-sm text-[#7a602d] font-medium hover:underline"
              >
                ← Back to sign in
              </button>
            </div>
          ) : mode === "sent" ? (
            <div className="space-y-5">
              <div className="h-12 w-12 rounded-2xl bg-accent/10 flex items-center justify-center">
                <MailCheck className="h-6 w-6 text-accent" />
              </div>
              <div>
                <h1 className="s-serif text-4xl text-foreground">Check your email</h1>
                <p className="text-muted-foreground text-sm mt-2">
                  If there is a MinistryOS account for{" "}
                  <span className="text-foreground font-medium">{resetEmail.trim()}</span>, a link to set a new password
                  is on its way. It works once, for one hour.
                </p>
                <p className="text-muted-foreground text-sm mt-2">
                  Nothing after a few minutes? Check your spam folder, or go back and make sure the address is right.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMode("signin")}
                className="text-sm text-[#7a602d] font-medium hover:underline"
              >
                ← Back to sign in
              </button>
            </div>
          ) : mode === "forgot" ? (
            <div className="space-y-5">
              <div>
                <h1 className="s-serif text-4xl text-foreground">Reset your password</h1>
                <p className="text-muted-foreground text-sm mt-1">
                  Enter the email you sign in with and we'll send you a link to set a new password.
                </p>
              </div>
              <form onSubmit={handleSendReset} className="space-y-4">
                <div>
                  <label htmlFor="reset-email" className="text-sm font-medium text-foreground mb-1.5 block">Email address</label>
                  <Input
                    id="reset-email"
                    autoComplete="email"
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
                  {loading ? "Sending…" : "Send reset link"}
                </Button>
              </form>
              <button
                type="button"
                onClick={() => setMode("signin")}
                className="text-sm text-muted-foreground hover:text-foreground transition-colors"
              >
                ← Back to sign in
              </button>
            </div>
          ) : (
            <>
              <div>
                <h1 className="s-serif text-4xl text-foreground">
                  {isSignUp ? (planLabel ? `Sign Up for ${planLabel}` : "Create your account") : "Welcome back"}
                </h1>
                <p className="text-muted-foreground text-sm mt-1">
                  {isSignUp
                    ? planLabel
                      ? `Create your account, then continue to checkout for the ${planLabel} plan`
                      : "Join MinistryOS"
                    : returnState?.plan
                      ? "Sign in to continue to checkout"
                      : "Sign in to access your ministry workspace."}
                </p>
              </div>

              {passwordUpdated && !isSignUp && (
                <div
                  role="status"
                  className="flex gap-2 rounded-lg border border-emerald-600/30 bg-emerald-600/10 p-3 text-sm text-foreground"
                >
                  <CheckCircle2 className="h-4 w-4 mt-0.5 shrink-0 text-emerald-600" />
                  <span>
                    <strong className="font-semibold">Password updated.</strong> Sign in with your new password.
                    {returnState?.signOutNote ? <span className="block mt-1 text-muted-foreground">{returnState.signOutNote}</span> : null}
                  </span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                {isSignUp && (
                  <div>
                    <label htmlFor="auth-name" className="text-sm font-medium text-foreground mb-1.5 block">Full Name</label>
                    <Input
                      id="auth-name"
                      autoComplete="name"
                      placeholder="Your full name"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      className="h-11"
                    />
                  </div>
                )}
                <div>
                  <label htmlFor="auth-email" className="text-sm font-medium text-foreground mb-1.5 block">Email address</label>
                  <Input
                    id="auth-email"
                    autoComplete="email"
                    type="email"
                    placeholder="your@email.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    className="h-11"
                  />
                </div>
                <div>
                  <label htmlFor="auth-password" className="text-sm font-medium text-foreground mb-1.5 block">Password</label>
                  <Input
                    id="auth-password"
                    autoComplete={isSignUp ? "new-password" : "current-password"}
                    type="password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    minLength={isSignUp ? MIN_PASSWORD_LENGTH : undefined}
                    className="h-11"
                  />
                  {isSignUp && (
                    <p className="text-xs text-muted-foreground mt-1.5">At least {MIN_PASSWORD_LENGTH} characters.</p>
                  )}
                  {!isSignUp && (
                    <div className="flex justify-end mt-2">
                      <button
                        type="button"
                        onClick={() => {
                          setResetEmail(email);
                          setMode("forgot");
                        }}
                        className="text-sm font-medium text-[#7a602d] hover:underline"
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
                {isSignUp && (
                  <p className="text-center text-xs text-muted-foreground">
                    By creating an account you agree to the{" "}
                    <Link to="/terms" className="text-[#7a602d] hover:underline">Terms</Link> and{" "}
                    <Link to="/privacy" className="text-[#7a602d] hover:underline">Privacy Policy</Link>.
                  </p>
                )}
              </form>

              <p className="text-center text-sm text-muted-foreground">
                {isSignUp ? "Already have an account?" : "Don't have an account?"}{" "}
                <button
                  onClick={() => setMode(isSignUp ? "signin" : "signup")}
                  className="text-[#7a602d] font-medium hover:underline"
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
