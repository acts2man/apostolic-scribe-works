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
    <div className="mos-ui-card">
      <div className="mos-ui-card-top">
        <span className="mos-icon"><Icon /></span>
        <h4>{title}</h4>
      </div>

      <p>{narrative}</p>

      {traits && traits.length > 0 && (
        <div className="mos-ui-chips">
          {traits.map((t, i) => (
            <span key={i} className="mos-ui-chip">{String(t).replace(/_/g, " ")}</span>
          ))}
        </div>
      )}

      {(stage || confidenceNote) && (
        <div className="mos-ui-card-foot">
          {stage && <ConfidencePips stage={stage} />}
          {confidenceNote && <small>{confidenceNote}</small>}
        </div>
      )}
    </div>
  );
}
