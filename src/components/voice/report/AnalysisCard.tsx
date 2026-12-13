import ConfidencePips from "./ConfidencePips";

interface Props {
  icon: React.ElementType;
  title: string;
  narrative: string;
  traits?: string[];
  /** Confidence stage for this dimension, e.g. "strong" or "early_pattern". */
  stage?: string | null;
  /** Plain-language note shown beside the pips. */
  confidenceNote?: string;
}

export default function AnalysisCard({
  icon: Icon, title, narrative, traits, stage, confidenceNote,
}: Props) {
  return (
    <div className="mx-rcard">
      <h4><Icon />{title}</h4>

      <p>{narrative}</p>

      {traits && traits.length > 0 && (
        <div className="mx-kchips">
          {traits.map((t, i) => (
            <span key={i} className="mx-kc">{String(t).replace(/_/g, " ")}</span>
          ))}
        </div>
      )}

      {(stage || confidenceNote) && (
        <div className="mx-conf">
          {stage && <ConfidencePips stage={stage} />}
          {confidenceNote && <span>{confidenceNote}</span>}
        </div>
      )}
    </div>
  );
}
