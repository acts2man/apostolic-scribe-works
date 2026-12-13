import { ArrowRight, Check, Clock } from "lucide-react";
import { VoiceProfile } from "@/hooks/useVoiceProfile";

function deriveStrengths(profile: VoiceProfile): string[] {
  const strengths: string[] = [];
  const ci = profile.core_identity || {} as any;
  const cc = profile.category_confidence || {} as any;

  if (cc.structural === "strong" || cc.structural === "deeply_verified") strengths.push("Strong structural precision — your message architecture is clear and consistent");
  if (cc.theological === "strong" || cc.theological === "deeply_verified") strengths.push("Deep doctrinal clarity — careful, text-driven handling of scripture");
  if (ci.revelation_method) strengths.push(`Distinctive revelation style — truth unfolds through ${String(ci.revelation_method).replace(/_/g, " ")}`);
  if (ci.dominant_opening && ci.dominant_opening !== "unknown") strengths.push(`Recognizable entry pattern — ${String(ci.dominant_opening).replace(/_/g, " ")} openings`);
  if (cc.tone && cc.tone !== "insufficient_evidence") strengths.push("Consistent tonal identity across messages");
  if (profile.preaching_mind?.governing_metaphors) strengths.push("Active governing frameworks that shape how concepts are built");

  return strengths.length > 0 ? strengths : ["Choose more messages for voice training to surface signature strengths"];
}

function deriveGrowthAreas(profile: VoiceProfile): string[] {
  const areas: string[] = [];
  const cc = profile.category_confidence || {} as any;

  if (cc.application === "insufficient_evidence" || cc.application === "early_pattern") areas.push("Application patterns are still forming — more examples will sharpen the match");
  if (cc.altar_call === "insufficient_evidence") areas.push("Altar call and response patterns need more evidence to read reliably");
  if (cc.context_coverage === "insufficient_evidence" || cc.context_coverage === "early_pattern") areas.push("Broader topic coverage will help across different preaching contexts");

  return areas;
}

interface Props {
  profile: VoiceProfile;
}

export default function StrengthsGrowth({ profile }: Props) {
  const strengths = deriveStrengths(profile);
  const growth = deriveGrowthAreas(profile);

  return (
    <div className="mx-rgrid" style={growth.length > 0 ? undefined : { gridTemplateColumns: "minmax(0, 1fr)" }}>
      <div className="mx-rcard">
        <h4><Check />Signature Strengths</h4>
        <ul className="mx-rlist">
          {strengths.map((s, i) => (
            <li key={i}><Check /><span>{s}</span></li>
          ))}
        </ul>
      </div>

      {growth.length > 0 && (
        <div className="mx-rcard">
          <h4><Clock />Still Forming</h4>
          <ul className="mx-rlist">
            {growth.map((g, i) => (
              <li key={i}><ArrowRight /><span>{g}</span></li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
