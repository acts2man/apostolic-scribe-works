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
  const { level, label } = getConfidenceLabel(stage ?? "insufficient_evidence");
  return (
    <div className="mx-pips" role="img" aria-label={`${label}, ${level} of ${CONFIDENCE_MAX_LEVEL}`}>
      {Array.from({ length: CONFIDENCE_MAX_LEVEL }).map((_, i) => (
        <i key={i} className={i < level ? "mx-on" : undefined} />
      ))}
    </div>
  );
}
