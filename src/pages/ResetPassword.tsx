import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Check, Eye, EyeOff, Loader2, ShieldCheck, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import AuthStory from "@/components/site/AuthStory";
import { displayError } from "@/lib/edgeFunctionError";
import { clearRecovery, isRecoveryActive, subscribeRecovery } from "@/lib/passwordRecovery";

/** Supabase Auth → Password policy on the MinistryOS project: at least 6 characters, no character classes. */
export const MIN_PASSWORD_LENGTH = 6;

type Status = "checking" | "ready" | "invalid";

/** An error the auth server put in the address (expired or already-used link). */
export function readLinkError(hash: string, search: string): string | null {
  const params = new URLSearchParams(hash.replace(/^#/, ""));
  const query = new URLSearchParams(search);
  const code = params.get("error_code") || query.get("error_code");
  const error = params.get("error") || query.get("error");
  if (!code && !error) return null;
  if (code === "otp_expired") return "This reset link has expired or has already been used.";
  const description = params.get("error_description") || query.get("error_description");
  return (description || error || "This reset link is not valid.").replace(/\+/g, " ");
}

function cleanAddress() {
  window.history.replaceState(null, "", window.location.pathname);
}

export default function ResetPassword() {
  const navigate = useNavigate();
  const [status, setStatus] = useState<Status>("checking");
  const [linkError, setLinkError] = useState<string | null>(null);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const fail = (message: string) => {
      if (cancelled) return;
      setLinkError(message);
      setStatus("invalid");
    };

    const err = readLinkError(window.location.hash, window.location.search);
    if (err) {
      // A failed link carries no session; recovery is over, and the address can be cleaned.
      clearRecovery();
      cleanAddress();
      fail(err);
      return;
    }

    const decide = async () => {
      // PKCE links arrive as ?code=… and must be exchanged for the recovery session.
      const code = new URLSearchParams(window.location.search).get("code");
      if (code) {
        const { data: existing } = await supabase.auth.getSession();
        if (!existing.session) {
          const { error } = await supabase.auth.exchangeCodeForSession(code);
          if (error) return fail("This reset link has expired or has already been used.");
        }
      }
      // getSession() waits for the client to finish reading an implicit-flow link in the hash.
      const { data } = await supabase.auth.getSession();
      if (cancelled) return;
      if (data.session && isRecoveryActive()) {
        setStatus("ready");
        // The tokens are now held by the client; take them out of the address bar and history.
        if (window.location.hash || window.location.search) cleanAddress();
        return;
      }
      fail(
        data.session
          ? "This page opens from the link in a password reset email."
          : "This reset link has expired or has already been used.",
      );
    };
    decide();

    // A late PASSWORD_RECOVERY event (slow start-up) moves an undecided page to ready.
    const unsubscribe = subscribeRecovery(() => {
      if (isRecoveryActive()) decide();
    });
    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, []);

  const longEnough = password.length >= MIN_PASSWORD_LENGTH;
  const matches = confirm.length > 0 && password === confirm;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!longEnough) return setFormError(`Use at least ${MIN_PASSWORD_LENGTH} characters.`);
    if (password !== confirm) return setFormError("The two passwords do not match.");

    setSaving(true);
    const { error } = await supabase.auth.updateUser({ password });
    if (error) {
      setSaving(false);
      // Recovery stays active: the person can try again on this screen.
      setFormError(displayError(error, "Could not save your new password."));
      return;
    }

    // Saved. End the recovery session everywhere; if the server cannot be reached,
    // at least end it in this browser, and say so plainly.
    let signOutNote: string | null = null;
    const { error: globalError } = await supabase.auth.signOut();
    if (globalError) {
      const { error: localError } = await supabase.auth.signOut({ scope: "local" });
      signOutNote = localError
        ? "Your password was saved, but this browser could not be signed out. Close this tab before signing in again."
        : "Your password was saved and this browser is signed out, but other devices may stay signed in until their session ends.";
    }
    clearRecovery();
    cleanAddress();
    setSaving(false);
    navigate("/auth", { replace: true, state: { passwordUpdated: true, signOutNote } });
  };

  const leaveRecovery = async (to: string) => {
    // Leaving on purpose: drop the temporary recovery session so it cannot open the app.
    // (Someone already signed in who opened this page directly keeps their session.)
    if (isRecoveryActive()) await supabase.auth.signOut({ scope: "local" });
    clearRecovery();
    cleanAddress();
    navigate(to, { replace: true });
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-2 bg-background">
      <AuthStory className="hidden lg:flex" />

      <div className="flex items-center justify-center p-8">
        <div className="w-full max-w-sm space-y-6">
          {status === "checking" && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground" role="status">
              <Loader2 className="h-4 w-4 animate-spin" /> Checking your reset link…
            </div>
          )}

          {status === "invalid" && (
            <div className="space-y-5">
              <div>
                <h1 className="s-serif text-4xl text-foreground">Reset link not valid</h1>
                <p className="text-muted-foreground text-sm mt-2">
                  {linkError} Reset links work once, for one hour. You can ask for a new one.
                </p>
              </div>
              <Button
                type="button"
                onClick={() => leaveRecovery("/auth?mode=forgot")}
                className="w-full h-11 bg-accent text-accent-foreground hover:bg-accent/90"
              >
                Send a new reset link
              </Button>
              <button
                type="button"
                onClick={() => leaveRecovery("/auth")}
                className="text-sm text-muted-foreground hover:text-foreground transition-colors"
              >
                ← Back to sign in
              </button>
            </div>
          )}

          {status === "ready" && (
            <>
              <div>
                <h1 className="s-serif text-4xl text-foreground">Set a new password</h1>
                <p className="text-muted-foreground text-sm mt-1">
                  Choose a password you'll remember. A short phrase of a few words is strong and easy to recall.
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                <PasswordField
                  id="new-password"
                  label="New password"
                  value={password}
                  onChange={setPassword}
                  shown={showPassword}
                  onToggle={() => setShowPassword((v) => !v)}
                />
                <PasswordField
                  id="confirm-password"
                  label="Confirm new password"
                  value={confirm}
                  onChange={setConfirm}
                  shown={showConfirm}
                  onToggle={() => setShowConfirm((v) => !v)}
                />

                <ul className="space-y-1 text-xs" aria-label="Password requirements">
                  <Rule ok={longEnough}>At least {MIN_PASSWORD_LENGTH} characters</Rule>
                  <Rule ok={matches}>Both passwords match</Rule>
                </ul>

                {formError && (
                  <div role="alert" className="rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
                    {formError}
                  </div>
                )}

                <Button
                  type="submit"
                  disabled={saving}
                  className="w-full h-11 bg-accent text-accent-foreground hover:bg-accent/90"
                >
                  {saving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                  {saving ? "Saving…" : "Save new password"}
                </Button>
              </form>

              <button
                type="button"
                onClick={() => leaveRecovery("/auth")}
                className="text-sm text-muted-foreground hover:text-foreground transition-colors"
              >
                ← Back to sign in
              </button>
            </>
          )}

          <p className="flex items-center justify-center gap-1.5 text-xs text-muted-foreground pt-2">
            <ShieldCheck className="h-3.5 w-3.5" /> Secure account recovery
          </p>
        </div>
      </div>
    </div>
  );
}

function PasswordField(props: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  shown: boolean;
  onToggle: () => void;
}) {
  return (
    <div>
      <label htmlFor={props.id} className="text-sm font-medium text-foreground mb-1.5 block">
        {props.label}
      </label>
      <div className="relative">
        <Input
          id={props.id}
          type={props.shown ? "text" : "password"}
          autoComplete="new-password"
          value={props.value}
          onChange={(e) => props.onChange(e.target.value)}
          className="h-11 pr-11"
        />
        <button
          type="button"
          onClick={props.onToggle}
          aria-label={props.shown ? `Hide ${props.label.toLowerCase()}` : `Show ${props.label.toLowerCase()}`}
          className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-muted-foreground hover:text-foreground"
        >
          {props.shown ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>
    </div>
  );
}

function Rule({ ok, children }: { ok: boolean; children: React.ReactNode }) {
  return (
    <li className={`flex items-center gap-1.5 ${ok ? "text-emerald-600" : "text-muted-foreground"}`}>
      {ok ? <Check className="h-3.5 w-3.5" /> : <X className="h-3.5 w-3.5" />}
      {children}
    </li>
  );
}
