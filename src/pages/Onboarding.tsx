import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { BookOpen, Mic, Users, Church, GraduationCap, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

const roles = [
  {
    value: "general_user",
    label: "Bible Student",
    description: "Study scripture, take notes, and grow in understanding",
    icon: BookOpen,
  },
  {
    value: "minister",
    label: "Minister / Preacher",
    description: "Prepare sermons, develop messages, and lead your congregation",
    icon: Mic,
  },
];

const intents = [
  { value: "study", label: "Study the Bible", icon: BookOpen },
  { value: "sermons", label: "Prepare Sermons", icon: Mic },
  { value: "both", label: "Both", icon: Church },
];

const preachingStyles = [
  { value: "expository", label: "Expository", description: "Verse-by-verse teaching through scripture" },
  { value: "topical", label: "Topical", description: "Theme-driven messages addressing specific subjects" },
  { value: "narrative", label: "Narrative", description: "Story-driven preaching that walks through biblical accounts" },
  { value: "evangelistic", label: "Evangelistic", description: "Salvation-focused messages with urgency and invitation" },
];

const experienceLevels = [
  { value: "new", label: "Just Getting Started", description: "New to preaching or in training" },
  { value: "developing", label: "Developing", description: "A few years of experience, building confidence" },
  { value: "experienced", label: "Experienced", description: "Seasoned minister with years of pulpit ministry" },
];

export default function Onboarding() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);

  const [role, setRole] = useState("");
  const [intent, setIntent] = useState("");
  const [preachingStyle, setPreachingStyle] = useState("");
  const [experienceLevel, setExperienceLevel] = useState("");

  const isMinister = role === "minister";
  const totalSteps = isMinister ? 4 : 2;

  const canAdvance = () => {
    if (step === 0) return !!role;
    if (step === 1) return !!intent;
    if (step === 2 && isMinister) return !!preachingStyle;
    if (step === 3 && isMinister) return !!experienceLevel;
    return false;
  };

  const handleFinish = async () => {
    if (!user) return;
    setSaving(true);
    try {
      const { error } = await supabase.from("profiles").update({
        role,
        intent,
        preaching_style: isMinister ? preachingStyle : null,
        experience_level: isMinister ? experienceLevel : null,
        onboarding_completed: true,
      }).eq("user_id", user.id);

      if (error) throw error;

      toast.success("Welcome! Your experience has been personalized.");

      if (isMinister || intent === "sermons") {
        navigate("/sermons");
      } else {
        navigate("/bible");
      }
    } catch (err: any) {
      toast.error(err.message || "Could not save preferences");
    } finally {
      setSaving(false);
    }
  };

  const handleNext = () => {
    if (step === 0 && !isMinister) {
      setStep(1);
    } else if (step < totalSteps - 1) {
      setStep(step + 1);
    } else {
      handleFinish();
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-lg space-y-8">
        {/* Header */}
        <div className="text-center">
          <div className="h-14 w-14 rounded-2xl bg-accent/10 flex items-center justify-center mx-auto mb-4">
            <Church className="h-7 w-7 text-accent" />
          </div>
          <h1 className="font-display text-2xl md:text-3xl font-bold text-foreground">
            Let's Personalize Your Experience
          </h1>
          <p className="text-muted-foreground text-sm mt-1.5">
            Help us tailor the tools to your ministry needs
          </p>
        </div>

        {/* Progress */}
        <div className="flex gap-2">
          {Array.from({ length: totalSteps }).map((_, i) => (
            <div
              key={i}
              className={cn(
                "h-1.5 flex-1 rounded-full transition-colors",
                i <= step ? "bg-accent" : "bg-muted"
              )}
            />
          ))}
        </div>

        {/* Step Content */}
        <div className="glass-card p-6 space-y-5">
          {step === 0 && (
            <>
              <h2 className="font-display text-lg font-semibold text-foreground">
                How will you use this system?
              </h2>
              <div className="space-y-3">
                {roles.map((r) => (
                  <button
                    key={r.value}
                    onClick={() => setRole(r.value)}
                    className={cn(
                      "w-full p-4 rounded-xl border-2 text-left transition-all flex items-start gap-4",
                      role === r.value
                        ? "border-accent bg-accent/5"
                        : "border-border hover:border-accent/40"
                    )}
                  >
                    <div className={cn(
                      "h-10 w-10 rounded-lg flex items-center justify-center shrink-0",
                      role === r.value ? "bg-accent/20" : "bg-muted"
                    )}>
                      <r.icon className={cn("h-5 w-5", role === r.value ? "text-accent" : "text-muted-foreground")} />
                    </div>
                    <div>
                      <p className="font-semibold text-foreground">{r.label}</p>
                      <p className="text-sm text-muted-foreground mt-0.5">{r.description}</p>
                    </div>
                  </button>
                ))}
              </div>
            </>
          )}

          {step === 1 && (
            <>
              <h2 className="font-display text-lg font-semibold text-foreground">
                What's your primary focus?
              </h2>
              <div className="space-y-3">
                {intents.map((i) => (
                  <button
                    key={i.value}
                    onClick={() => setIntent(i.value)}
                    className={cn(
                      "w-full p-4 rounded-xl border-2 text-left transition-all flex items-center gap-4",
                      intent === i.value
                        ? "border-accent bg-accent/5"
                        : "border-border hover:border-accent/40"
                    )}
                  >
                    <div className={cn(
                      "h-10 w-10 rounded-lg flex items-center justify-center shrink-0",
                      intent === i.value ? "bg-accent/20" : "bg-muted"
                    )}>
                      <i.icon className={cn("h-5 w-5", intent === i.value ? "text-accent" : "text-muted-foreground")} />
                    </div>
                    <p className="font-semibold text-foreground">{i.label}</p>
                  </button>
                ))}
              </div>
            </>
          )}

          {step === 2 && isMinister && (
            <>
              <h2 className="font-display text-lg font-semibold text-foreground">
                What's your preaching style?
              </h2>
              <div className="space-y-3">
                {preachingStyles.map((s) => (
                  <button
                    key={s.value}
                    onClick={() => setPreachingStyle(s.value)}
                    className={cn(
                      "w-full p-4 rounded-xl border-2 text-left transition-all",
                      preachingStyle === s.value
                        ? "border-accent bg-accent/5"
                        : "border-border hover:border-accent/40"
                    )}
                  >
                    <p className="font-semibold text-foreground">{s.label}</p>
                    <p className="text-sm text-muted-foreground mt-0.5">{s.description}</p>
                  </button>
                ))}
              </div>
            </>
          )}

          {step === 3 && isMinister && (
            <>
              <h2 className="font-display text-lg font-semibold text-foreground">
                What's your experience level?
              </h2>
              <div className="space-y-3">
                {experienceLevels.map((l) => (
                  <button
                    key={l.value}
                    onClick={() => setExperienceLevel(l.value)}
                    className={cn(
                      "w-full p-4 rounded-xl border-2 text-left transition-all flex items-start gap-4",
                      experienceLevel === l.value
                        ? "border-accent bg-accent/5"
                        : "border-border hover:border-accent/40"
                    )}
                  >
                    <div className={cn(
                      "h-10 w-10 rounded-lg flex items-center justify-center shrink-0",
                      experienceLevel === l.value ? "bg-accent/20" : "bg-muted"
                    )}>
                      <GraduationCap className={cn("h-5 w-5", experienceLevel === l.value ? "text-accent" : "text-muted-foreground")} />
                    </div>
                    <div>
                      <p className="font-semibold text-foreground">{l.label}</p>
                      <p className="text-sm text-muted-foreground mt-0.5">{l.description}</p>
                    </div>
                  </button>
                ))}
              </div>
            </>
          )}
        </div>

        {/* Navigation */}
        <div className="flex justify-between">
          <Button
            variant="ghost"
            onClick={() => setStep(Math.max(0, step - 1))}
            disabled={step === 0}
          >
            Back
          </Button>
          <Button
            onClick={handleNext}
            disabled={!canAdvance() || saving}
            className="bg-accent text-accent-foreground hover:bg-accent/90 min-w-[120px]"
          >
            {saving && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
            {step === totalSteps - 1 ? "Get Started" : "Continue"}
          </Button>
        </div>
      </div>
    </div>
  );
}
