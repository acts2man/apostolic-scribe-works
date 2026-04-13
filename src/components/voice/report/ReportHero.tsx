import { cn } from "@/lib/utils";
import { Progress } from "@/components/ui/progress";
import { Shield, Sparkles, Brain, TrendingUp } from "lucide-react";
import { VoiceProfile, getConfidenceLabel } from "@/hooks/useVoiceProfile";

const MATURITY_STAGES = [
  { max: 20, label: "Early Profile", description: "The system is beginning to detect initial patterns from your content." },
  { max: 45, label: "Developing Profile", description: "Clear patterns are emerging. More content will sharpen detection significantly." },
  { max: 70, label: "Strong Profile", description: "The system is strongly detecting your preaching identity across multiple dimensions." },
  { max: 100, label: "Highly Refined Profile", description: "Your voice model is deeply established. The system adapts with high precision." },
];

function getMaturity(confidence: number) {
  return MATURITY_STAGES.find(s => confidence <= s.max) || MATURITY_STAGES[3];
}

interface Props {
  profile: VoiceProfile;
}

export default function ReportHero({ profile }: Props) {
  const confidence = profile.overall_confidence ?? 0;
  const stage = profile.confidence_stage ?? "insufficient_evidence";
  const stageLabel = getConfidenceLabel(stage);
  const maturity = getMaturity(confidence);

  const ci = profile.core_identity || {} as any;

  // Build a narrative summary from detected patterns
  const summaryParts: string[] = [];
  if (ci.dominant_opening) summaryParts.push(`a ${String(ci.dominant_opening).replace(/_/g, " ")} approach to openings`);
  if (ci.revelation_method) summaryParts.push(`${String(ci.revelation_method).replace(/_/g, " ")} revelation development`);
  if (ci.application_approach) summaryParts.push(`${String(ci.application_approach).replace(/_/g, " ")} application`);
  if (ci.intensity_pattern) summaryParts.push(`${String(ci.intensity_pattern).replace(/_/g, " ")} intensity`);

  const narrativeSummary = summaryParts.length > 0
    ? `Your preaching voice shows ${summaryParts.slice(0, 3).join(", ")}. This profile shapes how the system builds, structures, and adapts every output to match your natural communication pattern.`
    : "Your profile is being built. Upload more content to see a detailed voice intelligence summary.";

  return (
    <section className="space-y-6">
      {/* Title row */}
      <div className="space-y-1">
        <div className="flex items-center gap-2.5">
          <Sparkles className="h-5 w-5 text-accent" />
          <h2 className="text-2xl font-bold tracking-tight text-foreground">
            Voice Intelligence Report
          </h2>
        </div>
        <p className="text-sm text-muted-foreground max-w-2xl leading-relaxed">
          A living analysis of how you think, build, and deliver truth — drawn from your uploaded sermons, notes, and corrections.
        </p>
      </div>

      {/* Maturity + Confidence card */}
      <div className="rounded-2xl bg-card/60 border border-accent/15 p-7 space-y-5 shadow-soft">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <Shield className="h-4 w-4 text-accent" />
              <p className="text-xs uppercase tracking-widest text-accent font-semibold">{maturity.label}</p>
            </div>
            <p className="text-4xl font-bold text-foreground tracking-tight">
              {confidence}<span className="text-lg text-muted-foreground font-normal">%</span>
            </p>
            <p className={cn("text-sm font-medium", stageLabel.color)}>{stageLabel.label}</p>
          </div>
          <div className="flex gap-3 sm:gap-4">
            {[
              { icon: Brain, label: "Patterns", value: profile.total_uploads_analyzed || 0 },
              { icon: TrendingUp, label: "Words", value: profile.total_words_analyzed ? `${(profile.total_words_analyzed / 1000).toFixed(1)}k` : "0" },
            ].map(({ icon: Icon, label, value }) => (
              <div key={label} className="text-center px-4 py-2 rounded-xl bg-muted/20 border border-border/30">
                <Icon className="h-3.5 w-3.5 text-accent mx-auto mb-1" />
                <p className="text-lg font-semibold text-foreground">{value}</p>
                <p className="text-[10px] text-muted-foreground uppercase tracking-wider">{label}</p>
              </div>
            ))}
          </div>
        </div>

        <Progress value={confidence} className="h-1.5" />

        <p className="text-sm text-foreground/80 leading-relaxed">
          {narrativeSummary}
        </p>

        <p className="text-xs text-muted-foreground italic">
          {maturity.description}
        </p>
      </div>
    </section>
  );
}
