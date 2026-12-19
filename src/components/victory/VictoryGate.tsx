import { useState, useEffect, useRef, useCallback } from "react";
import { DEMO } from "@/demo/config";
import { Link, Outlet } from "react-router-dom";
import { Loader2, ArrowLeft, Flame, Delete } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { displayError } from "@/lib/edgeFunctionError";
import { invokeEdgeFunction, TIMEOUT } from "@/lib/invokeEdgeFunction";
import "@/styles/app/victory.css";
import { ViewOnlyNotice } from "@/components/viewas/ViewAs";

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
  const { isViewingAs } = useAuth();
  // Owner's decision (2026-12-16): Walk in Victory stays sealed behind the member's own
  // PIN during View As. The server hides every victory_* row while viewing as well.
  if (isViewingAs) return <ViewOnlyNotice what="Walk in Victory is private">This member keeps Walk in Victory behind their own PIN. It stays sealed while you view as them.</ViewOnlyNotice>;
  // The standalone demo has no PIN to share: Walk in Victory opens straight away.
  if (DEMO) return <Outlet />;
  return <VictoryGateInner />;
}

function VictoryGateInner() {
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
  // Set when the server says Victory is closed after five wrong PINs: the design's "Too many attempts" screen.
  const [lockedFor, setLockedFor] = useState<number | null>(null);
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
    setLockedFor(null);
    try {
      const data = await callPin("status");
      if (data?.locked) {
        setError("Too many attempts. Try again later.");
        setLockedFor(Math.ceil((data.retryAfterSeconds || 0) / 60) || 15);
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
        setLockedFor(mins);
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

  // The keypad and the keyboard both fill whichever row of four is being entered.
  const active = mode === "setup" && setupStep === "confirm" ? confirmPin : pin;
  const setActive = mode === "setup" && setupStep === "confirm" ? setConfirmPin : setPin;
  const pressKey = (d: string) => {
    if (busy || lockedFor !== null || (mode !== "enter" && mode !== "setup")) return;
    const i = active.findIndex((x) => !x);
    if (i < 0) return;
    const next = [...active]; next[i] = d; setActive(next); setError("");
  };
  const delKey = () => {
    if (busy) return;
    const i = active.map((x) => !!x).lastIndexOf(true);
    if (i < 0) return;
    const next = [...active]; next[i] = ""; setActive(next); setError("");
  };
  return (
    <PinScreen>
      <PinKeys onKey={pressKey} onDel={delKey} onEnter={() => { if (mode === "setup") void submitSetup(); }} armed={(mode === "enter" || mode === "setup") && lockedFor === null} />
      {mode === "loading" && !statusError && (
        <div className="vic-pin vic-view vic-enter">
          <span className="vic-pin-g"><Loader2 className="animate-spin" /></span>
          <p className="vic-eyebrow">Walk in Victory</p>
          <p className="vic-sub">Unlocking Victory…</p>
        </div>
      )}

      {mode === "loading" && statusError && (
        <div className="vic-pin vic-view vic-enter">
          <span className="vic-pin-g"><Flame /></span>
          <p className="vic-eyebrow">Walk in Victory</p>
          <h1 className="vic-v">Couldn’t reach the lock</h1>
          <p className="vic-sub">Couldn't reach the lock service. Victory stays closed until it answers.</p>
          <div className="vic-row" style={{ justifyContent: "center" }}><button type="button" className="vic-btn vic-wide" onClick={() => void loadStatus()}>Try again</button></div>
        </div>
      )}

      {mode === "enter" && lockedFor !== null && (
        <div className="vic-pin vic-view vic-enter">
          <span className="vic-pin-g"><Flame /></span>
          <p className="vic-eyebrow">Walk in Victory</p>
          <h1 className="vic-v">Too many attempts</h1>
          <p className="vic-sub">Try again in {lockedFor} min. Victory stays closed for 15 minutes after five wrong PINs.</p>
          <div className="vic-row" style={{ justifyContent: "center" }}>
            <button type="button" className="vic-btn vic-ghost" onClick={startReauth}>Forgot PIN?</button>
            <button type="button" className="vic-btn" onClick={() => void loadStatus()}>Try again</button>
          </div>
        </div>
      )}

      {((mode === "enter" && lockedFor === null) || mode === "setup") && (
        <div className="vic-pin vic-view vic-enter">
          <span className="vic-pin-g"><Flame /></span>
          <p className="vic-eyebrow">Walk in Victory</p>
          <h1 className="vic-v">{mode === "setup" ? (setupStep === "enter" ? "Create Your PIN" : "Confirm Your PIN") : "Enter Your PIN"}</h1>
          <p className="vic-sub">
            {mode === "setup"
              ? setupStep === "enter" ? "Create a 4-digit PIN to protect your private Victory space." : "Re-enter your PIN to confirm."
              : "Enter your 4-digit PIN to open Victory."}
          </p>
          <div key={error} className={`vic-pin-dots${error ? " vic-bad" : ""}`} role="img" aria-label={`${active.filter(Boolean).length} of 4 digits entered`}>
            {active.map((d, i) => <i key={i} className={d ? "vic-on" : undefined} />)}
          </div>
          <p className="vic-pin-err" role="alert">{error}</p>
          <div className="vic-pin-keys">
            {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((n) => <button key={n} type="button" className="vic-pk" disabled={busy} onClick={() => pressKey(n)}>{n}</button>)}
            <span />
            <button type="button" className="vic-pk" disabled={busy} onClick={() => pressKey("0")}>0</button>
            <button type="button" className="vic-pk vic-del" disabled={busy} onClick={delKey} aria-label="Delete"><Delete /></button>
          </div>
          {mode === "enter" ? (
            busy ? <div className="vic-row" style={{ justifyContent: "center", marginTop: 0 }}><Loader2 className="animate-spin" /></div>
              : <button type="button" className="vic-link" onClick={startReauth}>Forgot PIN?</button>
          ) : (
            <button type="button" className="vic-btn vic-wide" onClick={() => void submitSetup()}
              disabled={busy || (setupStep === "enter" ? !pin.every((d) => d) : !confirmPin.every((d) => d))}>
              {busy ? <Loader2 className="animate-spin" /> : setupStep === "enter" ? "Next" : "Create PIN"}
            </button>
          )}
        </div>
      )}

      {mode === "reauth_password" && (
        <div className="vic-pin vic-view vic-enter">
          <span className="vic-pin-g"><Flame /></span>
          <p className="vic-eyebrow">Walk in Victory</p>
          <h1 className="vic-v">Forgot PIN?</h1>
          <p className="vic-sub">Enter your account password to reset your Victory PIN. This doesn’t change your login.</p>
          <form className="vic-pin-f" onSubmit={(e) => { e.preventDefault(); void submitPasswordReauth(); }}>
            <input className="vic-field" type="password" autoFocus value={reauthPassword} disabled={busy} autoComplete="current-password"
              onChange={(e) => { setReauthPassword(e.target.value); setError(""); }} placeholder="Account password" aria-label="Account password" />
            {error && <p className="vic-pin-err" role="alert" style={{ margin: 0 }}>{error}</p>}
            <button type="submit" className="vic-btn vic-wide" disabled={busy || !reauthPassword}>
              {busy ? <Loader2 className="animate-spin" /> : "Confirm & Reset PIN"}
            </button>
          </form>
          <button type="button" className="vic-link" onClick={() => { setError(""); setLockedFor(null); setMode("enter"); setPin(["", "", "", ""]); }}><ArrowLeft /> Back</button>
        </div>
      )}
    </PinScreen>
  );
}

/** The section's frame around the PIN: its header with no nav (the design hides it while locked). */
function PinScreen({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx vic-app" data-pin="1">
      <header className="vic-top">
        <div className="vic-top-in">
          <div className="vic-brand">
            <Link className="vic-mosback" to="/dashboard" aria-label="Back to MinistryOS"><ArrowLeft /></Link>
            <b>Walk in Victory</b><i>the wall</i>
          </div>
        </div>
      </header>
      <main className="vic-canvas">{children}</main>
    </div>
  );
}

/** Number keys and Backspace work from the keyboard wherever the focus is (not inside a text field). */
function PinKeys({ onKey, onDel, onEnter, armed }: { onKey: (d: string) => void; onDel: () => void; onEnter: () => void; armed: boolean }) {
  useEffect(() => {
    if (!armed) return;
    const h = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA")) return;
      if (/^[0-9]$/.test(e.key)) { e.preventDefault(); onKey(e.key); }
      else if (e.key === "Backspace") { e.preventDefault(); onDel(); }
      else if (e.key === "Enter") onEnter();
    };
    document.addEventListener("keydown", h);
    return () => document.removeEventListener("keydown", h);
  }, [armed, onKey, onDel, onEnter]);
  return null;
}
