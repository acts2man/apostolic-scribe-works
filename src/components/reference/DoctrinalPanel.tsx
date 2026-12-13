/**
 * Verse Reference — Doctrinal: the insight, what it means, the points to preach
 * and the commentary, written for the verse (and the word, when one is open).
 */
import type { DoctrinalPayload } from "./types";
import { PanelError, PanelLoading } from "./shared";

export function DoctrinalPanel({
  loading, error, data,
}: {
  loading: boolean;
  error: string | null;
  data: DoctrinalPayload | null;
}) {
  if (loading && !data) return <PanelLoading label="Building doctrinal study…" />;
  if (error) return <PanelError>{error}</PanelError>;
  if (!data) return <PanelLoading label="Preparing study…" />;
  const points = data.preaching_points ?? [];
  return (
    <div className="mos-ref-esecs">
      {data.doctrinal_insight && (
        <div className="mx-esec">
          <h3>Doctrinal insight</h3>
          <p className="mos-e-prose">{data.doctrinal_insight}</p>
        </div>
      )}
      {data.theological_meaning && (
        <div className="mx-esec">
          <h3>Theological meaning</h3>
          <p className="mos-e-prose">{data.theological_meaning}</p>
        </div>
      )}
      {points.length > 0 && (
        <div className="mx-esec">
          <h3>Preaching points</h3>
          <ol className="mos-e-list">
            {points.map((p, i) => <li key={i}>{p}</li>)}
          </ol>
        </div>
      )}
      {data.commentary && (
        <div className="mx-esec">
          <h3>Commentary</h3>
          <p className="mos-e-prose">{data.commentary}</p>
        </div>
      )}
    </div>
  );
}
