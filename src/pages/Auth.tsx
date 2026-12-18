import { useState } from "react";
import { useNavigate, Link, useLocation } from "react-router-dom";
import { Loader2, ArrowLeft, Lock, MailCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import AuthStory from "@/components/site/AuthStory";
import type { WarriorState } from "@/components/victory/WarriorVisual";
import { displayError } from "@/lib/edgeFunctionError";

type Mode = "signin" | "signup" | "forgot" | "sent" | "confirm";

export default function Auth() {
  const location = useLocation();
  const returnState = location.state as { returnTo?: string; plan?: string } | null;
  // "Start free" links arrive as /auth?mode=signup; a plan chosen on the pricing page also means a new account.
  const wantsSignUp = new URLSearchParams(location.search).get("mode") === "signup";
  const [mode, setMode] = useState<Mode>(returnState?.plan || wantsSignUp ? "signup" : "signin");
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
                className="text-sm text-accent font-medium hover:underline"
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
                <h1 className="s-serif text-4xl text-foreground">Reset your password</h1>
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
                {isSignUp && (
                  <p className="text-center text-xs text-muted-foreground">
                    By creating an account you agree to the{" "}
                    <Link to="/terms" className="text-accent hover:underline">Terms</Link> and{" "}
                    <Link to="/privacy" className="text-accent hover:underline">Privacy Policy</Link>.
                  </p>
                )}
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
