import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { AnimatePresence } from "framer-motion";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

import OnboardingProgress from "@/components/onboarding/OnboardingProgress";
import OnboardingWelcome from "@/components/onboarding/OnboardingWelcome";
import OnboardingRole from "@/components/onboarding/OnboardingRole";
import OnboardingStyle from "@/components/onboarding/OnboardingStyle";
import OnboardingIntent from "@/components/onboarding/OnboardingIntent";
import OnboardingVoice from "@/components/onboarding/OnboardingVoice";
import OnboardingExplainer from "@/components/onboarding/OnboardingExplainer";
import { MinistryBrand } from "@/components/SiteNav";
import { displayError } from "@/lib/edgeFunctionError";

const TOTAL_STEPS = 6;

const intentToRoute: Record<string, string> = {
  sermons: "/sermons",
  study: "/study-engine",
  victory: "/victory/checkin",
  explore: "/dashboard",
};

export default function Onboarding() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [step, setStep] = useState(0);
  const [role, setRole] = useState("");
  const [style, setStyle] = useState("");
  const [intent, setIntent] = useState("");
  const [saving, setSaving] = useState(false);

  const next = () => setStep((s) => s + 1);

  const handleFinish = async () => {
    if (!user) return;
    setSaving(true);
    try {
      const { error } = await supabase.from("profiles").update({
        role,
        intent,
        preaching_style: style || null,
        onboarding_completed: true,
      }).eq("user_id", user.id);

      if (error) throw error;
      toast.success("Welcome! Your experience has been personalized.");
      navigate(intentToRoute[intent] || "/dashboard");
    } catch (err: any) {
      toast.error(displayError(err, "Could not save preferences"));
    } finally {
      setSaving(false);
    }
  };

  const handleVoiceYes = () => {
    // Save preference and move to explainer; voice setup happens in settings
    next();
  };

  return (
    <div className="mos-onboarding min-h-screen flex flex-col items-center justify-center px-5 py-10">
      <div className="mos-onboarding-brand"><MinistryBrand /></div>
      <div className="mos-onboarding-card w-full max-w-xl space-y-8">
        {/* Progress */}
        {step > 0 && (
          <OnboardingProgress current={step} total={TOTAL_STEPS} />
        )}

        {/* Steps */}
        <AnimatePresence mode="wait">
          {step === 0 && <OnboardingWelcome key="welcome" onNext={next} />}
          {step === 1 && <OnboardingRole key="role" selected={role} onChange={setRole} onNext={next} />}
          {step === 2 && <OnboardingStyle key="style" selected={style} onChange={setStyle} onNext={next} />}
          {step === 3 && <OnboardingIntent key="intent" selected={intent} onChange={setIntent} onNext={next} />}
          {step === 4 && <OnboardingVoice key="voice" onYes={handleVoiceYes} onSkip={next} />}
          {step === 5 && <OnboardingExplainer key="explainer" onFinish={handleFinish} saving={saving} />}
        </AnimatePresence>

        {/* Back link */}
        {step > 0 && step < TOTAL_STEPS && (
          <button
            onClick={() => setStep((s) => Math.max(0, s - 1))}
            className="text-sm text-muted-foreground/50 hover:text-muted-foreground transition-colors mx-auto block"
          >
            ← Back
          </button>
        )}
      </div>
    </div>
  );
}
