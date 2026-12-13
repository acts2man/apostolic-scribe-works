/**
 * Verse Reference — Translations: the King James beside the others, where the
 * wording parts, and which keeps the meaning.
 */
import type { TranslationComparePayload } from "./types";
import { PanelError, PanelLoading } from "./shared";

export function TranslationsPanel({
  loading, error, data,
}: {
  loading: boolean;
  error: string | null;
  data: TranslationComparePayload | null;
}) {
  if (loading && !data) return <PanelLoading label="Comparing translations…" />;
  if (error) return <PanelError>{error}</PanelError>;
  if (!data) return <PanelLoading label="Preparing translation comparison…" />;

  const comparisons = data.comparisons ?? [];
  const diffs = data.word_differences ?? [];
  const verdict = data.verdict;

  return (
    <div>
      <div className="mx-trow is-kjv">
        <span className="mx-k">KJV<span>{data.primary?.label || "King James Version (1611)"}</span></span>
        <p className="mx-q">{data.primary?.text || ""}</p>
      </div>

      {comparisons.length > 0 && (
        <div>
          {comparisons.map((c, i) => (
            <div key={i} className="mx-trow">
              <span className="mx-k">{c.abbreviation || c.label}{c.abbreviation && <span>{c.label}</span>}</span>
              <p className="mx-q">{c.text}</p>
            </div>
          ))}
        </div>
      )}

      {diffs.length > 0 && (
        <>
          <p className="mx-label mos-e-sub">Word Difference Analysis</p>
          {diffs.map((d, i) => (
            <div key={i} className="mos-ref-diff">
              <strong>
                {d.kjv_word}
                {d.original_word && <i>{d.original_word}</i>}
                {d.original_transliteration && <small>{d.original_transliteration}</small>}
              </strong>
              {d.other_renderings?.length > 0 && (
                <dl>
                  {d.other_renderings.map((r, j) => (
                    <div key={j} style={{ display: "contents" }}><dt>{r.translation}</dt><dd>{r.rendering}</dd></div>
                  ))}
                </dl>
              )}
              {d.explanation && (
                <div className="mos-e-well">
                  <span className="mx-label">More accurate to original{d.more_accurate ? `: ${d.more_accurate}` : ""}</span>
                  {d.explanation}
                </div>
              )}
              {d.doctrinal_impact && d.doctrinal_impact.trim() && (
                <div className="mos-e-well is-gold"><span className="mx-label">Doctrinal impact</span>{d.doctrinal_impact}</div>
              )}
            </div>
          ))}
        </>
      )}

      {verdict && (
        <>
          <p className="mx-label mos-e-sub">Translation Verdict</p>
          {verdict.best_preserves_meaning && (
            <div className="mos-e-well"><span className="mx-label">Best preserves the original meaning</span>{verdict.best_preserves_meaning}</div>
          )}
          {verdict.weakens_doctrine && verdict.weakens_doctrine.trim() && (
            <div className="mos-e-well"><span className="mx-label">Translations that may weaken doctrine</span>{verdict.weakens_doctrine}</div>
          )}
          {verdict.why_kjv_preferred && (
            <div className="mos-e-well is-gold"><span className="mx-label">Why KJV remains preferred</span>{verdict.why_kjv_preferred}</div>
          )}
        </>
      )}
    </div>
  );
}
