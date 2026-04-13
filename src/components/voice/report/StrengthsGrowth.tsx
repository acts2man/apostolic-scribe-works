import { Check, Lightbulb } from "lucide-react";
import { VoiceProfile } from "@/hooks/useVoiceProfile";

function deriveStrengths(profile: VoiceProfile): string[] {
  const strengths: string[] = [];
  const ci = profile.core_identity || {} as any;
  const cc = profile.category_confidence || {} as any;

  if (cc.structural === "strong" || cc.structural === "deeply_verified") strengths.push("Strong structural precision — your message architecture is clear and consistent");
  if (cc.theological === "strong" || cc.theological === "deeply_verified") strengths.push("Deep doctrinal clarity — the system detects careful, text-driven handling of scripture");
  if (ci.revelation_method) strengths.push(`Distinctive revelation style — truth unfolds through ${String(ci.revelation_method).replace(/_/g, " ")}`);
  if (ci.dominant_opening && ci.dominant_opening !== "unknown") strengths.push(`Recognizable entry pattern — ${String(ci.dominant_opening).replace(/_/g, " ")} openings detected`);
  if (cc.tone !== "insufficient_evidence") strengths.push("Consistent tonal identity across messages");
  if (profile.preaching_mind?.governing_metaphors) strengths.push("Active governing frameworks that shape how concepts are built");

  return strengths.length > 0 ? strengths : ["Upload more content for the system to identify signature strengths"];
}

function deriveGrowthAreas(profile: VoiceProfile): string[] {
  const areas: string[] = [];
  const cc = profile.category_confidence || {} as any;

  if (cc.application === "insufficient_evidence" || cc.application === "early_pattern") areas.push("Application patterns are still forming — more examples will help the system match your style");
  if (cc.altar_call === "insufficient_evidence") areas.push("Altar call / response patterns need more content to detect reliably");
  if (cc.context_coverage === "insufficient_evidence" || cc.context_coverage === "early_pattern") areas.push("Broader topic coverage will help the system adapt across different sermon contexts");

  return areas;
}

interface Props {
  profile: VoiceProfile;
}

export default function StrengthsGrowth({ profile }: Props) {
  const strengths = deriveStrengths(profile);
  const growth = deriveGrowthAreas(profile);

  return (
    <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
      {/* Strengths */}
      <div className="rounded-2xl bg-card/50 border border-accent/15 p-6 space-y-4">
        <h3 className="text-xs font-semibold uppercase tracking-widest text-accent flex items-center gap-2">
          <Check className="h-3.5 w-3.5" />
          Signature Strengths
        </h3>
        <ul className="space-y-3">
          {strengths.map((s, i) => (
            <li key={i} className="text-sm text-foreground/80 leading-relaxed flex items-start gap-2.5">
              <span className="text-accent mt-0.5 shrink-0">●</span>
              {s}
            </li>
          ))}
        </ul>
      </div>

      {/* Growth */}
      {growth.length > 0 && (
        <div className="rounded-2xl bg-card/50 border border-border/40 p-6 space-y-4">
          <h3 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground flex items-center gap-2">
            <Lightbulb className="h-3.5 w-3.5" />
            Refinement Opportunities
          </h3>
          <ul className="space-y-3">
            {growth.map((g, i) => (
              <li key={i} className="text-sm text-muted-foreground leading-relaxed flex items-start gap-2.5">
                <span className="text-muted-foreground/50 mt-0.5 shrink-0">○</span>
                {g}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
