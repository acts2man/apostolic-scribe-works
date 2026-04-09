import { useState } from "react";
import { useNavigate, Link, useLocation } from "react-router-dom";
import { BookOpen, Loader2, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

export default function Auth() {
  const location = useLocation();
  const returnState = location.state as { returnTo?: string; plan?: string } | null;
  const [isSignUp, setIsSignUp] = useState(!!returnState?.plan);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [loading, setLoading] = useState(false);
  const { signIn, signUp } = useAuth();
  const navigate = useNavigate();

  const planLabel = returnState?.plan === "minister_plus" ? "Minister+" : returnState?.plan === "pro" ? "Pro" : null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (isSignUp) {
        await signUp(email, password, displayName);
        toast.success("Account created! Please check your email to verify your account.");
      } else {
        await signIn(email, password);
        toast.success("Welcome back!");

        // If they came from pricing with a plan, redirect back to pricing
        if (returnState?.returnTo) {
          navigate(returnState.returnTo);
          return;
        }

        // Check if onboarding is completed
        const { data: profile } = await (await import("@/integrations/supabase/client")).supabase
          .from("profiles")
          .select("onboarding_completed")
          .eq("user_id", (await (await import("@/integrations/supabase/client")).supabase.auth.getUser()).data.user?.id!)
          .maybeSingle();
        if (profile && !profile.onboarding_completed) {
          navigate("/onboarding");
        } else {
          navigate("/dashboard");
        }
      }
    } catch (err: any) {
      toast.error(err.message || "Authentication failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-md space-y-8">
        <Link to="/" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors">
          <ArrowLeft className="h-4 w-4" />
          Back to Home
        </Link>
        <div className="text-center">
          <div className="h-14 w-14 rounded-2xl bg-accent/10 flex items-center justify-center mx-auto mb-4">
            <BookOpen className="h-7 w-7 text-accent" />
          </div>
          <h1 className="font-display text-2xl font-bold text-foreground">
            {isSignUp
              ? planLabel
                ? `Sign Up for ${planLabel}`
                : "Create Your Account"
              : "Welcome Back"}
          </h1>
          <p className="text-muted-foreground text-sm mt-1">
            {isSignUp
              ? planLabel
                ? `Create your account, then you'll be taken to checkout for the ${planLabel} plan`
                : "Join the Apostolic Bible Ministry Suite"
              : returnState?.plan
                ? "Sign in to continue to checkout"
                : "Sign in to continue your ministry work"}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="glass-card p-6 space-y-4">
          {isSignUp && (
            <div>
              <label className="text-sm font-medium text-foreground mb-1.5 block">Full Name</label>
              <Input
                placeholder="Minister's name"
                value={displayName}
                onChange={e => setDisplayName(e.target.value)}
                className="h-11"
              />
            </div>
          )}
          <div>
            <label className="text-sm font-medium text-foreground mb-1.5 block">Email</label>
            <Input
              type="email"
              placeholder="your@email.com"
              value={email}
              onChange={e => setEmail(e.target.value)}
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
              onChange={e => setPassword(e.target.value)}
              required
              minLength={6}
              className="h-11"
            />
          </div>
          <Button
            type="submit"
            disabled={loading}
            className="w-full bg-accent text-accent-foreground hover:bg-accent/90 h-11"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
            {isSignUp
              ? planLabel ? `Create Account & Continue to ${planLabel}` : "Create Account"
              : returnState?.plan ? "Sign In & Continue to Checkout" : "Sign In"}
          </Button>
        </form>

        <p className="text-center text-sm text-muted-foreground">
          {isSignUp ? "Already have an account?" : "Don't have an account?"}{" "}
          <button
            onClick={() => setIsSignUp(!isSignUp)}
            className="text-accent font-medium hover:underline"
          >
            {isSignUp ? "Sign in" : "Sign up"}
          </button>
        </p>
      </div>
    </div>
  );
}
