import { CONFIDENCE_MAX_LEVEL, getConfidenceLabel } from "@/hooks/useVoiceProfile";

/**
 * Depth of detection, as filled gold pips.
 *
 * This replaces the coloured status text the report used to show per dimension.
 * "Strong" in green and "Moderate" in blue read as pass/fail on a page where
 * nothing is failing — a dimension with little evidence just means fewer
 * messages have shown it yet.
 */
export default function ConfidencePips({ stage }: { stage?: string | null }) {
  const { level } = getConfidenceLabel(stage ?? "insufficient_evidence");
  return (
    <span className="mos-vir-pips" aria-hidden="true">
      {Array.from({ length: CONFIDENCE_MAX_LEVEL }).map((_, i) => (
        <i key={i} className={i < level ? "on" : undefined} />
      ))}
    </span>
  );
}
