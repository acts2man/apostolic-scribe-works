import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { AnimatePresence } from "framer-motion";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

import OnboardingProgress from "@/components/onboarding/OnboardingProgress";
import OnboardingWelcome from "@/components/onboarding/OnboardingWelcome";
import OnboardingRole, { primaryRole } from "@/components/onboarding/OnboardingRole";
import OnboardingName from "@/components/onboarding/OnboardingName";
import { cleanTitle } from "@/components/profile/TitleField";
import { useProfile } from "@/hooks/useProfile";
import { useAccess } from "@/hooks/useAccess";
import OnboardingStyle from "@/components/onboarding/OnboardingStyle";
import OnboardingIntent, { intentsFor } from "@/components/onboarding/OnboardingIntent";
import OnboardingVoice from "@/components/onboarding/OnboardingVoice";
import OnboardingExplainer from "@/components/onboarding/OnboardingExplainer";
import { Brand } from "@/components/site/kit";
import { displayError } from "@/lib/edgeFunctionError";

// The steps, in order. Preaching style and voice are only asked of ministers: a student,
// teacher or believer is not a preacher, and "How do you preach?" read as unintelligent.
type StepId = "welcome" | "role" | "name" | "style" | "intent" | "voice" | "explainer";
// Preaching style and voice training belong to the Message Builder, so they are only asked when the
// plan has it (owner, 2026-12-20: setup speaks only of what the plan includes).
const stepsFor = (isMinister: boolean, canPreach: boolean): StepId[] =>
  isMinister && canPreach
    ? ["welcome", "role", "name", "style", "intent", "voice", "explainer"]
    : ["welcome", "role", "name", "intent", "explainer"];

const intentToRoute: Record<string, string> = {
  sermons: "/sermons",
  study: "/study-engine",
  read: "/bible",
  victory: "/victory",
  explore: "/dashboard",
};

export default function Onboarding() {
  const { user, isViewingAs } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [step, setStep] = useState(0);
  // Every answer that fits them (owner, 2026-12-20); the first in the list's order is profiles.role.
  const [roles, setRoles] = useState<string[]>([]);
  const isMinister = roles.includes("minister");
  const [style, setStyle] = useState("");
  const [intent, setIntent] = useState("");
  const [saving, setSaving] = useState(false);
  const { profile, isFetching: profileFetching } = useProfile();
  // Questions and choices follow the plan: no Message Builder without Minister, no Walk in Victory
  // without the add-on. Never send anyone to a page their plan locks.
  const access = useAccess();
  const canPreach = !access.loading && access.preach;
  const [done, setDone] = useState(false);
  // Full name and title; prefilled from what they gave at sign-up or checkout.
  const [name, setName] = useState<string | null>(null);
  const [title, setTitle] = useState<string | null | undefined>(undefined);
  const fullName = name ?? profile?.display_name ?? (user?.user_metadata?.display_name as string | undefined) ?? "";
  const shownTitle = title === undefined ? profile?.ministerial_title ?? null : title;

  // Setup is a one-way door. Once it is finished, coming back here (the browser's Back button, an old
  // link) goes to the Overview and replaces this entry, so Back can never walk them through it again.
  useEffect(() => {
    if (!done && !isViewingAs && !profileFetching && profile?.onboarding_completed) navigate("/dashboard", { replace: true });
  }, [done, isViewingAs, profileFetching, profile?.onboarding_completed, navigate]);

  const steps = stepsFor(isMinister, canPreach);
  const current = steps[step];
  const total = steps.length;
  const next = () => setStep((s) => s + 1);

  const handleFinish = async () => {
    if (!user) return;
    // They may have picked a choice before going back and changing their answers, or one the plan
    // does not open: anything no longer on offer opens the Overview instead.
    const offered = intentsFor(isMinister, access).some((i) => i.value === intent);
    const finalIntent = offered ? intent : "explore";
    setSaving(true);
    try {
      const fields = {
        role: primaryRole(roles),
        roles,
        intent: finalIntent,
        display_name: fullName.trim() || null,
        ministerial_title: cleanTitle(shownTitle),
        preaching_style: isMinister && canPreach ? style || null : null,
        onboarding_completed: true,
      };
      const { error } = await supabase.from("profiles").update(fields as any).eq("user_id", user.id);

      if (error) throw error;
      // The Overview reads the cached profile: mark it finished there too, or it would send them
      // straight back into setup before the fresh read arrives.
      setDone(true);
      queryClient.setQueryData(["profile", user.id], (old: any) => (old ? { ...old, ...fields } : old));
      void queryClient.invalidateQueries({ queryKey: ["profile", user.id] });
      toast.success("Welcome! Your experience has been personalized.");
      // Replace: Back from their first screen must not land in setup again.
      navigate(intentToRoute[finalIntent] || "/dashboard", { replace: true });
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

  // Finished already: show nothing while the redirect above happens, never a flash of the first step.
  if (!done && !isViewingAs && profile?.onboarding_completed) return <div className="site-tokens s-onb" aria-busy="true" />;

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
          {current === "role" && <OnboardingRole key="role" selected={roles} onChange={setRoles} onNext={next} />}
          {current === "name" && <OnboardingName key="name" name={fullName} title={shownTitle} onName={setName} onTitle={setTitle} onNext={next} />}
          {current === "style" && <OnboardingStyle key="style" selected={style} onChange={setStyle} onNext={next} />}
          {current === "intent" && (access.loading
            ? <div key="intent-wait" className="h-40" aria-busy="true" />
            : <OnboardingIntent key="intent" isMinister={isMinister} access={access} selected={intent} onChange={setIntent} onNext={next} />)}
          {current === "voice" && <OnboardingVoice key="voice" onYes={handleVoiceYes} onSkip={next} />}
          {current === "explainer" && <OnboardingExplainer key="explainer" onFinish={handleFinish} saving={saving} preach={canPreach} />}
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
