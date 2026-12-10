import { useState, useEffect, useRef, useCallback } from "react";
import { Outlet } from "react-router-dom";
import { Lock, ShieldCheck, Loader2, KeyRound, ArrowLeft } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { displayError } from "@/lib/edgeFunctionError";
import { invokeEdgeFunction, TIMEOUT } from "@/lib/invokeEdgeFunction";

// Whole-Victory-section PIN gate. Unlock state lives ONLY in memory here — it is
// never persisted, so a refresh/reopen, navigating out of Victory (this layout
// route unmounts), backgrounding the tab, or 5 minutes of inactivity all relock.
// All PIN operations go to the server-side `victory-pin` edge function; the hash
// is never read by the client.

const IDLE_MS = 5 * 60 * 1000;
const RESET_PENDING_KEY = "victory_pin_reset_pending"; // transient OAuth round-trip marker (NOT unlock state)

type Mode = "loading" | "enter" | "setup" | "reauth_password";

async function callPin(action: string, extra: Record<string, unknown> = {}) {
  const { data, error } = await invokeEdgeFunction("victory-pin", { action, ...extra }, TIMEOUT.QUICK);
  if (error) throw new Error(error.message || "Network error");
  return data as Record<string, any>;
}

export default function VictoryGate() {
  const { user } = useAuth();
  const [unlocked, setUnlocked] = useState(false);
  const [mode, setMode] = useState<Mode>("loading");
  const [statusError, setStatusError] = useState(false);
  const [pin, setPin] = useState(["", "", "", ""]);
  const [confirmPin, setConfirmPin] = useState(["", "", "", ""]);
  const [setupStep, setSetupStep] = useState<"enter" | "confirm">("enter");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [reauthPassword, setReauthPassword] = useState("");
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);
  const confirmRefs = useRef<(HTMLInputElement | null)[]>([]);

  const provider = ((user as any)?.app_metadata?.provider as string) || "email";
  const isPasswordUser = provider === "email";

  const focusAt = (refs: typeof inputRefs, i: number) =>
    setTimeout(() => refs.current[i]?.focus(), 0);

  const loadStatus = useCallback(async () => {
    setMode("loading");
    setStatusError(false);
    setError("");
    setPin(["", "", "", ""]);
    setConfirmPin(["", "", "", ""]);
    setSetupStep("enter");
    try {
      const data = await callPin("status");
      if (data?.locked) {
        setError("Too many attempts. Try again later.");
        setMode("enter");
      } else if (data?.hasPin) {
        setMode("enter");
      } else {
        setMode("setup");
      }
    } catch {
      // Never auto-unlock on error — show a retry instead.
      setStatusError(true);
      setMode("loading");
    }
  }, []);

  // On mount: complete a pending OAuth-based reset if one is in flight, else load status.
  useEffect(() => {
    (async () => {
      if (sessionStorage.getItem(RESET_PENDING_KEY) === "1") {
        sessionStorage.removeItem(RESET_PENDING_KEY);
        try {
          // Make sure the post-OAuth-redirect session is parsed/loaded before we
          // ask the server to verify re-auth freshness; retry once if it raced.
          await supabase.auth.getSession();
          let data = await callPin("reset");
          if (!data?.ok && data?.error === "reauth_required") {
            await new Promise((r) => setTimeout(r, 1000));
            data = await callPin("reset");
          }
          if (data?.ok) {
            toast.success("Identity confirmed. Set a new PIN.");
            setMode("setup");
            return;
          }
        } catch {
          /* fall through to normal status */
        }
      }
      void loadStatus();
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Relock triggers — only armed while unlocked.
  useEffect(() => {
    if (!unlocked) return;
    let timer: ReturnType<typeof setTimeout>;
    const relock = () => {
      setUnlocked(false);
      void loadStatus();
    };
    const resetTimer = () => {
      clearTimeout(timer);
      timer = setTimeout(relock, IDLE_MS);
    };
    const onVisibility = () => {
      if (document.hidden) relock();
    };
    const activity: Array<keyof DocumentEventMap> = [
      "pointerdown", "pointermove", "keydown", "scroll", "touchstart",
    ];
    activity.forEach((e) => document.addEventListener(e, resetTimer, { passive: true } as any));
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", relock);
    resetTimer();
    return () => {
      clearTimeout(timer);
      activity.forEach((e) => document.removeEventListener(e, resetTimer as any));
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", relock);
    };
  }, [unlocked, loadStatus]);

  const onDigit = (
    val: string,
    i: number,
    arr: string[],
    setArr: (v: string[]) => void,
    refs: typeof inputRefs,
  ) => {
    if (!/^\d?$/.test(val)) return;
    const next = [...arr];
    next[i] = val;
    setArr(next);
    setError("");
    if (val && i < 3) focusAt(refs, i + 1);
  };
  const onKeyDown = (
    e: React.KeyboardEvent,
    i: number,
    arr: string[],
    refs: typeof inputRefs,
  ) => {
    if (e.key === "Backspace" && !arr[i] && i > 0) focusAt(refs, i - 1);
  };

  const submitEnter = useCallback(async () => {
    const code = pin.join("");
    if (code.length < 4 || busy) return;
    setBusy(true);
    setError("");
    try {
      const data = await callPin("verify", { pin: code });
      if (data?.ok) {
        setUnlocked(true);
        return;
      }
      if (data?.locked) {
        const mins = Math.ceil((data.retryAfterSeconds || 0) / 60) || 15;
        setError(`Too many attempts. Try again in ${mins} min.`);
      } else if (typeof data?.remainingAttempts === "number") {
        setError(
          `Incorrect PIN. ${data.remainingAttempts} attempt${data.remainingAttempts === 1 ? "" : "s"} left.`,
        );
      } else if (data?.hasPin === false) {
        setMode("setup");
      } else {
        setError("Incorrect PIN.");
      }
      setPin(["", "", "", ""]);
      focusAt(inputRefs, 0);
    } catch {
      setError("Could not verify. Try again.");
      setPin(["", "", "", ""]);
    } finally {
      setBusy(false);
    }
  }, [pin, busy]);

  // Auto-submit verify once 4 digits are entered.
  useEffect(() => {
    if (mode === "enter" && pin.every((d) => d) && !busy) void submitEnter();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pin, mode]);

  const submitSetup = useCallback(async () => {
    const code = pin.join("");
    if (code.length < 4) return;
    if (setupStep === "enter") {
      setSetupStep("confirm");
      setConfirmPin(["", "", "", ""]);
      focusAt(confirmRefs, 0);
      return;
    }
    if (code !== confirmPin.join("")) {
      setError("PINs don't match. Start over.");
      setPin(["", "", "", ""]);
      setConfirmPin(["", "", "", ""]);
      setSetupStep("enter");
      focusAt(inputRefs, 0);
      return;
    }
    setBusy(true);
    setError("");
    try {
      const data = await callPin("set", { pin: code });
      if (data?.ok) {
        setUnlocked(true);
        return;
      }
      if (data?.error === "already_set") {
        await loadStatus(); // a PIN already exists — drop into enter mode
      } else {
        setError("Could not set PIN. Try again.");
      }
    } catch {
      setError("Could not set PIN. Try again.");
    } finally {
      setBusy(false);
    }
  }, [pin, confirmPin, setupStep, loadStatus]);

  // ── Forgot PIN → step-up re-authentication via the user's existing login ──
  const startReauth = () => {
    setError("");
    if (isPasswordUser) {
      setReauthPassword("");
      setMode("reauth_password");
    } else {
      void oauthReauth();
    }
  };
  const oauthReauth = async () => {
    try {
      sessionStorage.setItem(RESET_PENDING_KEY, "1");
      const { error: e } = await supabase.auth.signInWithOAuth({
        provider: provider as any,
        options: { redirectTo: `${window.location.origin}/victory/foundation` },
      });
      if (e) {
        sessionStorage.removeItem(RESET_PENDING_KEY);
        toast.error(displayError(e, "Could not start re-authentication."));
      }
    } catch {
      sessionStorage.removeItem(RESET_PENDING_KEY);
      toast.error("Could not start re-authentication.");
    }
  };
  const submitPasswordReauth = async () => {
    if (!user?.email || !reauthPassword || busy) return;
    setBusy(true);
    setError("");
    try {
      const { error: signErr } = await supabase.auth.signInWithPassword({
        email: user.email,
        password: reauthPassword,
      });
      if (signErr) {
        setError("Incorrect password.");
        return;
      }
      const data = await callPin("reset");
      if (data?.ok) {
        toast.success("Identity confirmed. Set a new PIN.");
        setReauthPassword("");
        setPin(["", "", "", ""]);
        setConfirmPin(["", "", "", ""]);
        setSetupStep("enter");
        setMode("setup");
      } else if (data?.error === "reauth_required") {
        // "Try again" is wrong here: the password step itself has to be redone,
        // so repeating the reset will fail the same way every time.
        setError("Your sign-in needs confirming again. Please re-enter your password above.");
      } else {
        setError("Could not reset PIN. Please try again.");
      }
    } catch {
      setError("Could not reset PIN. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  if (unlocked) return <Outlet />;

  const digitRow = (
    arr: string[],
    setArr: (v: string[]) => void,
    refs: typeof inputRefs,
    autoFocus: boolean,
  ) => (
    <div className="flex gap-3 justify-center">
      {arr.map((digit, i) => (
        <input
          key={i}
          ref={(el) => { refs.current[i] = el; }}
          type="password"
          inputMode="numeric"
          maxLength={1}
          value={digit}
          disabled={busy}
          onChange={(e) => onDigit(e.target.value, i, arr, setArr, refs)}
          onKeyDown={(e) => onKeyDown(e, i, arr, refs)}
          autoFocus={autoFocus && i === 0}
          className={cn(
            "w-14 h-14 text-center text-2xl font-bold rounded-xl border-2 bg-charcoal-black/60 text-warm-white",
            "focus:outline-none focus:ring-2 focus:ring-accent/40 transition-all",
            digit ? "border-accent/50" : "border-warm-white/10",
          )}
        />
      ))}
    </div>
  );

  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] px-4">
      <div
        className="relative overflow-hidden rounded-[2rem] bg-charcoal-black border border-accent/20 p-8 sm:p-12 w-full max-w-md text-center space-y-6"
        style={{ boxShadow: "0 24px 60px -20px hsl(var(--gold) / 0.2), inset 0 1px 0 hsl(var(--warm-white) / 0.04)" }}
      >
        <div className="pointer-events-none absolute inset-0" style={{ background: "linear-gradient(180deg, transparent 0%, hsl(var(--gold) / 0.04) 100%)" }} />

        <div className="relative space-y-5">
          {mode === "loading" && !statusError && (
            <div className="py-6 flex flex-col items-center gap-3 text-warm-white/60">
              <Loader2 className="h-7 w-7 animate-spin text-accent/70" />
              <p className="text-sm">Unlocking Victory…</p>
            </div>
          )}

          {mode === "loading" && statusError && (
            <div className="py-4 space-y-4">
              <div className="mx-auto h-16 w-16 rounded-2xl bg-accent/10 flex items-center justify-center">
                <Lock className="h-8 w-8 text-accent/70" />
              </div>
              <p className="text-sm text-warm-white/60">Couldn't reach the lock service.</p>
              <Button onClick={() => void loadStatus()} className="w-full bg-accent text-accent-foreground hover:bg-accent/90">
                Try again
              </Button>
            </div>
          )}

          {(mode === "enter" || mode === "setup") && (
            <>
              <div className="mx-auto h-16 w-16 rounded-2xl bg-accent/10 flex items-center justify-center">
                {mode === "setup" ? (
                  <ShieldCheck className="h-8 w-8 text-accent/70" />
                ) : (
                  <Lock className="h-8 w-8 text-accent/70" />
                )}
              </div>
              <div className="space-y-2">
                <h2 className="font-display text-xl font-semibold text-warm-white">
                  {mode === "setup"
                    ? setupStep === "enter" ? "Create Your PIN" : "Confirm Your PIN"
                    : "Enter Your PIN"}
                </h2>
                <p className="text-sm text-warm-white/40">
                  {mode === "setup"
                    ? setupStep === "enter"
                      ? "Create a 4-digit PIN to protect your private Victory space."
                      : "Re-enter your PIN to confirm."
                    : "Enter your 4-digit PIN to open Victory."}
                </p>
              </div>

              {mode === "enter" && digitRow(pin, setPin, inputRefs, true)}
              {mode === "setup" && setupStep === "enter" && digitRow(pin, setPin, inputRefs, true)}
              {mode === "setup" && setupStep === "confirm" && digitRow(confirmPin, setConfirmPin, confirmRefs, true)}

              {error && <p className="text-sm text-destructive animate-fade-in">{error}</p>}

              {mode === "setup" && (
                <Button
                  onClick={() => void submitSetup()}
                  disabled={busy || (setupStep === "enter" ? !pin.every((d) => d) : !confirmPin.every((d) => d))}
                  className="w-full bg-accent text-accent-foreground hover:bg-accent/90"
                >
                  {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : setupStep === "enter" ? "Next" : "Create PIN"}
                </Button>
              )}

              {mode === "enter" && (
                <div className="space-y-3">
                  {busy && <Loader2 className="h-5 w-5 animate-spin text-accent/70 mx-auto" />}
                  <button
                    type="button"
                    onClick={startReauth}
                    className="inline-flex items-center gap-1.5 text-[12px] text-warm-white/45 hover:text-accent transition-colors"
                  >
                    <KeyRound className="h-3.5 w-3.5" /> Forgot PIN?
                  </button>
                </div>
              )}
            </>
          )}

          {mode === "reauth_password" && (
            <>
              <div className="mx-auto h-16 w-16 rounded-2xl bg-accent/10 flex items-center justify-center">
                <KeyRound className="h-8 w-8 text-accent/70" />
              </div>
              <div className="space-y-2">
                <h2 className="font-display text-xl font-semibold text-warm-white">Confirm It's You</h2>
                <p className="text-sm text-warm-white/40">
                  Enter your account password to reset your Victory PIN. This doesn't change your login.
                </p>
              </div>
              <Input
                type="password"
                autoFocus
                value={reauthPassword}
                disabled={busy}
                onChange={(e) => { setReauthPassword(e.target.value); setError(""); }}
                onKeyDown={(e) => { if (e.key === "Enter") void submitPasswordReauth(); }}
                placeholder="Account password"
                className="bg-charcoal-black/60 border-warm-white/10 text-warm-white placeholder:text-warm-white/30 focus-visible:ring-accent/40"
              />
              {error && <p className="text-sm text-destructive animate-fade-in">{error}</p>}
              <div className="space-y-2">
                <Button
                  onClick={() => void submitPasswordReauth()}
                  disabled={busy || !reauthPassword}
                  className="w-full bg-accent text-accent-foreground hover:bg-accent/90"
                >
                  {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : "Confirm & Reset PIN"}
                </Button>
                <button
                  type="button"
                  onClick={() => { setError(""); setMode("enter"); setPin(["", "", "", ""]); }}
                  className="inline-flex items-center gap-1.5 text-[12px] text-warm-white/45 hover:text-warm-white transition-colors"
                >
                  <ArrowLeft className="h-3.5 w-3.5" /> Back
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
