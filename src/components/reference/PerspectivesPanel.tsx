/**
 * Verse Reference — Perspectives: how the verse has been read, with the
 * Apostolic reading first and what it rests on underneath.
 */
import type { PerspectivesPayload } from "./types";
import { PanelError, PanelLoading } from "./shared";

export function PerspectivesPanel({
  loading, error, data,
}: {
  loading: boolean;
  error: string | null;
  data: PerspectivesPayload | null;
}) {
  if (loading && !data) return <PanelLoading label="Gathering historical perspectives…" />;
  if (error) return <PanelError>{error}</PanelError>;
  if (!data) return <PanelLoading label="Preparing perspectives…" />;

  const hist = data.historical_church;
  const ref = data.reformation;
  const evan = data.evangelical_protestant;
  const apo = data.apostolic_analysis;
  const c = apo?.consistency;

  return (
    <div>
      <div className="mx-persp">
        {apo && (
          <div className="mx-pcell mx-apo">
            <p className="mx-label">Apostolic reading</p>
            {apo.interpretation && <p className="mos-ref-lead">{apo.interpretation}</p>}
            {apo.what_others_miss && (
              <div className="mos-ref-father">
                <p className="mx-label">What other perspectives miss</p>
                <p>{apo.what_others_miss}</p>
              </div>
            )}
          </div>
        )}

        {hist && (hist.summary || hist.fathers?.length) && (
          <div className="mx-pcell">
            <p className="mx-label">Early church</p>
            {hist.summary && <p>{hist.summary}</p>}
            {hist.fathers?.map((f, i) => (
              <div key={i} className="mos-ref-father">
                <b>{f.name}</b>{f.century && <small>{f.century}</small>}
                <p>{f.view}</p>
              </div>
            ))}
          </div>
        )}

        {ref && (ref.summary || ref.points?.length) && (
          <div className="mx-pcell">
            <p className="mx-label">Reformation era</p>
            {ref.summary && <p>{ref.summary}</p>}
            {ref.points?.length ? (
              <ul className="mos-e-list">{ref.points.map((p, i) => <li key={i}>{p}</li>)}</ul>
            ) : null}
          </div>
        )}

        {evan && (evan.summary || evan.agreements?.length || evan.differences_from_apostolic?.length) && (
          <div className="mx-pcell">
            <p className="mx-label">Evangelical / Protestant</p>
            {evan.summary && <p>{evan.summary}</p>}
            {evan.agreements?.length ? (
              <div className="mos-ref-father">
                <p className="mx-label">Where they agree</p>
                <ul className="mos-e-list">{evan.agreements.map((a, i) => <li key={i}>{a}</li>)}</ul>
              </div>
            ) : null}
            {evan.differences_from_apostolic?.length ? (
              <div className="mos-ref-father">
                <p className="mx-label">Where they differ</p>
                <ul className="mos-e-list">{evan.differences_from_apostolic.map((d, i) => <li key={i}>{d}</li>)}</ul>
              </div>
            ) : null}
          </div>
        )}
      </div>

      {c && (c.original_language || c.historical_context || c.progressive_revelation || c.full_counsel) && (
        <>
          <div className="mx-gov"><p className="mx-label">Consistency · how the Apostolic reading holds</p></div>
          <div className="mx-persp mx-two mos-ref-consist">
            {c.original_language && <ConsistencyCell label="Original language" text={c.original_language} />}
            {c.historical_context && <ConsistencyCell label="Historical context" text={c.historical_context} />}
            {c.progressive_revelation && <ConsistencyCell label="Progressive revelation" text={c.progressive_revelation} />}
            {c.full_counsel && <ConsistencyCell label="Full counsel of Scripture" text={c.full_counsel} />}
          </div>
        </>
      )}

      {data.formation_question && (
        <>
          <p className="mx-label mos-e-sub">Formation Question</p>
          <p className="mos-ref-quote">“{data.formation_question}”</p>
        </>
      )}
    </div>
  );
}

function ConsistencyCell({ label, text }: { label: string; text: string }) {
  return (
    <div className="mx-pcell">
      <p className="mx-label">{label}</p>
      <p>{text}</p>
    </div>
  );
}
