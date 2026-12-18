import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { AnimatePresence } from "framer-motion";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

import OnboardingProgress from "@/components/onboarding/OnboardingProgress";
import OnboardingWelcome from "@/components/onboarding/OnboardingWelcome";
import OnboardingRole from "@/components/onboarding/OnboardingRole";
import OnboardingName from "@/components/onboarding/OnboardingName";
import { cleanTitle } from "@/components/profile/TitleField";
import { useProfile } from "@/hooks/useProfile";
import { useAccess } from "@/hooks/useAccess";
import OnboardingStyle from "@/components/onboarding/OnboardingStyle";
import OnboardingIntent from "@/components/onboarding/OnboardingIntent";
import OnboardingVoice from "@/components/onboarding/OnboardingVoice";
import OnboardingExplainer from "@/components/onboarding/OnboardingExplainer";
import { Brand } from "@/components/site/kit";
import { displayError } from "@/lib/edgeFunctionError";

// The steps, in order. Preaching style and voice are only asked of ministers: a student,
// teacher or believer is not a preacher, and "How do you preach?" read as unintelligent.
type StepId = "welcome" | "role" | "name" | "style" | "intent" | "voice" | "explainer";
// Voice training belongs to the Message Builder, so it is only asked when the plan has it.
const stepsFor = (role: string, canPreach: boolean): StepId[] =>
  role === "minister"
    ? ["welcome", "role", "name", "style", "intent", ...(canPreach ? (["voice"] as StepId[]) : []), "explainer"]
    : ["welcome", "role", "name", "intent", "explainer"];

const intentToRoute: Record<string, string> = {
  sermons: "/sermons",
  study: "/study-engine",
  victory: "/victory",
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
  const { profile } = useProfile();
  // A minister on the Believer plan has no Message Builder yet: never send them to a locked page.
  const access = useAccess();
  const canPreach = access.loading || access.preach;
  // Full name and title; prefilled from what they gave at sign-up or checkout.
  const [name, setName] = useState<string | null>(null);
  const [title, setTitle] = useState<string | null | undefined>(undefined);
  const fullName = name ?? profile?.display_name ?? (user?.user_metadata?.display_name as string | undefined) ?? "";
  const shownTitle = title === undefined ? profile?.ministerial_title ?? null : title;

  const steps = stepsFor(role, canPreach);
  const current = steps[step];
  const total = steps.length;
  const next = () => setStep((s) => s + 1);

  const handleFinish = async () => {
    if (!user) return;
    // They may have picked "Build a message" before going back and changing their role.
    // And a Believer plan has no Message Builder, so that choice opens the Overview instead.
    const finalIntent = (role !== "minister" || !canPreach) && intent === "sermons" ? "explore" : intent;
    setSaving(true);
    try {
      const { error } = await supabase.from("profiles").update({
        role,
        intent: finalIntent,
        display_name: fullName.trim() || null,
        ministerial_title: cleanTitle(shownTitle),
        preaching_style: role === "minister" ? style || null : null,
        onboarding_completed: true,
      }).eq("user_id", user.id);

      if (error) throw error;
      toast.success("Welcome! Your experience has been personalized.");
      navigate(intentToRoute[finalIntent] || "/dashboard");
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
    <div className="site-tokens s-onb">
      <Brand />
      <div className="s-onb-card space-y-8">
        {/* Progress */}
        {step > 0 && (
          <OnboardingProgress current={step} total={total} />
        )}

        {/* Steps */}
        <AnimatePresence mode="wait">
          {current === "welcome" && <OnboardingWelcome key="welcome" onNext={next} />}
          {current === "role" && <OnboardingRole key="role" selected={role} onChange={setRole} onNext={next} />}
          {current === "name" && <OnboardingName key="name" name={fullName} title={shownTitle} onName={setName} onTitle={setTitle} onNext={next} />}
          {current === "style" && <OnboardingStyle key="style" selected={style} onChange={setStyle} onNext={next} />}
          {current === "intent" && <OnboardingIntent key="intent" role={role} canPreach={canPreach} selected={intent} onChange={setIntent} onNext={next} />}
          {current === "voice" && <OnboardingVoice key="voice" onYes={handleVoiceYes} onSkip={next} />}
          {current === "explainer" && <OnboardingExplainer key="explainer" onFinish={handleFinish} saving={saving} />}
        </AnimatePresence>

        {/* Back link */}
        {step > 0 && step < total && (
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
