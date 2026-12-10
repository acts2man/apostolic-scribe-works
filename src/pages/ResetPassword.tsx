import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Loader2, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import WarriorVisual from "@/components/victory/WarriorVisual";
import { displayError } from "@/lib/edgeFunctionError";

function readHashError(): string | null {
  const hash = typeof window !== "undefined" ? window.location.hash.replace(/^#/, "") : "";
  if (!hash) return null;
  const params = new URLSearchParams(hash);
  const description = params.get("error_description");
  const error = params.get("error");
  if (description) return description.replace(/\+/g, " ");
  return error ? error.replace(/\+/g, " ") : null;
}

export default function ResetPassword() {
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [linkError, setLinkError] = useState<string | null>(null);

  useEffect(() => {
    const err = readHashError();
    if (err) {
      setLinkError(err);
      return;
    }
    // PKCE-style recovery links arrive as ?code=... and must be exchanged
    // for the temporary recovery session before updateUser() will work.
    const code = new URLSearchParams(window.location.search).get("code");
    if (code) {
      supabase.auth.exchangeCodeForSession(code).then(({ error }) => {
        if (error) setLinkError(error.message);
        else window.history.replaceState(null, "", window.location.pathname);
      });
    }
  }, []);


  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 6) {
      toast.error("Password must be at least 6 characters.");
      return;
    }
    if (password !== confirm) {
      toast.error("Passwords do not match.");
      return;
    }
    setLoading(true);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      await supabase.auth.signOut();
      window.history.replaceState(null, "", window.location.pathname);
      toast.success("Password updated. Please sign in with your new password.");
      navigate("/auth", { replace: true });
    } catch (err: any) {
      toast.error(displayError(err, "Could not update your password."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-2 bg-background">
      <div className="relative hidden lg:flex flex-col items-center justify-center bg-charcoal-black overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_0%,hsl(var(--accent)/0.10),transparent_65%)]" />
        <div className="relative z-10 flex flex-col items-center">
          <p className="font-display text-5xl font-bold tracking-tight mb-3">
            <span className="text-warm-white">Ministry</span>{" "}
            <span className="text-accent">OS</span>
          </p>
          <WarriorVisual state="engaged" height="h-[460px]" opacity={1} brightness={1.15} scale={1.05} />
          <p className="mt-8 text-warm-white/70 text-xs md:text-sm tracking-[0.28em] uppercase text-center px-8">
            Study · Preach · Walk in Victory
          </p>
          <div className="mt-4 h-px w-16 bg-accent/60" />
        </div>

      </div>

      <div className="flex items-center justify-center p-8">
        <div className="w-full max-w-sm space-y-6">
          <div>
            <h1 className="font-display text-3xl font-bold text-foreground">Set a new password</h1>
            <p className="text-muted-foreground text-sm mt-1">Choose a password you'll remember.</p>
          </div>

          {linkError && (
            <div className="rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
              {linkError} — request a new reset link from the sign-in page.
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="text-sm font-medium text-foreground mb-1.5 block">New password</label>
              <Input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                minLength={6}
                required
                className="h-11"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-foreground mb-1.5 block">Confirm password</label>
              <Input
                type="password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                placeholder="••••••••"
                minLength={6}
                required
                className="h-11"
              />
            </div>
            <Button type="submit" disabled={loading} className="w-full h-11 bg-accent text-accent-foreground hover:bg-accent/90">
              {loading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
              Update Password
            </Button>
          </form>

          <button
            onClick={() => navigate("/auth", { replace: true })}
            className="text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            ← Back to sign in
          </button>

          <p className="flex items-center justify-center gap-1.5 text-xs text-muted-foreground pt-2">
            <ShieldCheck className="h-3.5 w-3.5" /> Secure account recovery
          </p>
        </div>
      </div>
    </div>
  );
}
