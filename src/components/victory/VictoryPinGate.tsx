import { useState, useRef, useEffect, useCallback } from "react";
import { Lock, ShieldCheck, Eye, EyeOff } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useProfile } from "@/hooks/useProfile";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

async function hashPin(pin: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(pin + "victory-salt-2024");
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

interface VictoryPinGateProps {
  children: React.ReactNode;
}

export default function VictoryPinGate({ children }: VictoryPinGateProps) {
  const { user } = useAuth();
  const { profile, refetch } = useProfile();
  const [unlocked, setUnlocked] = useState(false);
  const [pin, setPin] = useState(["", "", "", ""]);
  const [confirmPin, setConfirmPin] = useState(["", "", "", ""]);
  const [isSetup, setIsSetup] = useState(false);
  const [step, setStep] = useState<"enter" | "confirm">("enter");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);
  const confirmRefs = useRef<(HTMLInputElement | null)[]>([]);

  const hasPin = !!(profile as any)?.victory_pin_hash;

  useEffect(() => {
    if (!hasPin) setIsSetup(true);
  }, [hasPin]);

  const focusInput = useCallback((refs: React.MutableRefObject<(HTMLInputElement | null)[]>, index: number) => {
    setTimeout(() => refs.current[index]?.focus(), 0);
  }, []);

  const handleDigit = (
    value: string,
    index: number,
    arr: string[],
    setArr: (v: string[]) => void,
    refs: React.MutableRefObject<(HTMLInputElement | null)[]>
  ) => {
    if (!/^\d?$/.test(value)) return;
    const next = [...arr];
    next[index] = value;
    setArr(next);
    setError("");
    if (value && index < 3) focusInput(refs, index + 1);
  };

  const handleKeyDown = (
    e: React.KeyboardEvent,
    index: number,
    arr: string[],
    setArr: (v: string[]) => void,
    refs: React.MutableRefObject<(HTMLInputElement | null)[]>
  ) => {
    if (e.key === "Backspace" && !arr[index] && index > 0) {
      focusInput(refs, index - 1);
    }
  };

  const handleUnlock = async () => {
    const code = pin.join("");
    if (code.length < 4) return;
    setLoading(true);
    const hashed = await hashPin(code);
    if (hashed === (profile as any)?.victory_pin_hash) {
      setUnlocked(true);
    } else {
      setError("Incorrect PIN. Try again.");
      setPin(["", "", "", ""]);
      focusInput(inputRefs, 0);
    }
    setLoading(false);
  };

  const handleSetup = async () => {
    const code = pin.join("");
    if (code.length < 4) return;

    if (step === "enter") {
      setStep("confirm");
      setConfirmPin(["", "", "", ""]);
      setTimeout(() => confirmRefs.current[0]?.focus(), 100);
      return;
    }

    const confirm = confirmPin.join("");
    if (code !== confirm) {
      setError("PINs don't match. Start over.");
      setPin(["", "", "", ""]);
      setConfirmPin(["", "", "", ""]);
      setStep("enter");
      focusInput(inputRefs, 0);
      return;
    }

    setLoading(true);
    const hashed = await hashPin(code);
    const { error: updateError } = await supabase
      .from("profiles")
      .update({ victory_pin_hash: hashed } as any)
      .eq("user_id", user!.id);

    if (updateError) {
      toast.error("Failed to save PIN");
      setLoading(false);
      return;
    }

    await refetch();
    toast.success("PIN created successfully");
    setUnlocked(true);
    setLoading(false);
  };

  // Auto-submit when all 4 digits entered
  useEffect(() => {
    if (pin.every((d) => d) && !isSetup) handleUnlock();
    if (pin.every((d) => d) && isSetup && step === "enter") {
      // wait for user to proceed
    }
  }, [pin]);

  useEffect(() => {
    if (confirmPin.every((d) => d) && isSetup && step === "confirm") {
      // wait for user to proceed
    }
  }, [confirmPin]);

  if (unlocked) return <>{children}</>;

  const renderPinInputs = (
    arr: string[],
    setArr: (v: string[]) => void,
    refs: React.MutableRefObject<(HTMLInputElement | null)[]>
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
          onChange={(e) => handleDigit(e.target.value, i, arr, setArr, refs)}
          onKeyDown={(e) => handleKeyDown(e, i, arr, setArr, refs)}
          autoFocus={i === 0 && step === "enter"}
          className={cn(
            "w-14 h-14 text-center text-2xl font-bold rounded-xl border-2 bg-charcoal-black/60 text-warm-white",
            "focus:outline-none focus:ring-2 focus:ring-accent/40 transition-all",
            digit ? "border-accent/50" : "border-warm-white/10"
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

        <div className="relative space-y-4">
          <div className="mx-auto h-16 w-16 rounded-2xl bg-accent/10 flex items-center justify-center">
            {isSetup ? (
              <ShieldCheck className="h-8 w-8 text-accent/70" />
            ) : (
              <Lock className="h-8 w-8 text-accent/70" />
            )}
          </div>

          <div className="space-y-2">
            <h2 className="font-display text-xl font-semibold text-warm-white">
              {isSetup
                ? step === "enter"
                  ? "Create Your PIN"
                  : "Confirm Your PIN"
                : "Enter Your PIN"}
            </h2>
            <p className="text-sm text-warm-white/40">
              {isSetup
                ? step === "enter"
                  ? "Create a 4-digit PIN to protect your personal context entries."
                  : "Re-enter your PIN to confirm."
                : "Enter your 4-digit PIN to access your Knowledge Base."}
            </p>
          </div>

          {step === "enter" && renderPinInputs(pin, setPin, inputRefs)}
          {step === "confirm" && isSetup && renderPinInputs(confirmPin, setConfirmPin, confirmRefs)}

          {error && (
            <p className="text-sm text-destructive animate-fade-in">{error}</p>
          )}

          <Button
            onClick={isSetup ? handleSetup : handleUnlock}
            disabled={loading || (step === "enter" ? !pin.every((d) => d) : !confirmPin.every((d) => d))}
            className="w-full bg-accent text-accent-foreground hover:bg-accent/90 mt-2"
          >
            {loading
              ? "Processing…"
              : isSetup
                ? step === "enter"
                  ? "Next"
                  : "Create PIN"
                : "Unlock"}
          </Button>
        </div>
      </div>
    </div>
  );
}
