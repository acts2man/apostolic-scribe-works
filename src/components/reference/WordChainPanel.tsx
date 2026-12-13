/**
 * Verse Reference — Word Chain: the selected word followed through scripture,
 * in canonical order, and what the uses add up to.
 */
import type { WordChainPayload } from "./types";
import { PanelError, PanelLoading } from "./shared";

export function WordChainPanel({
  loading, error, data, onNavigateVerse,
}: {
  loading: boolean;
  error: string | null;
  data: WordChainPayload | null;
  onNavigateVerse: (ref: string) => void;
}) {
  if (loading && !data) return <PanelLoading label="Tracing word through Scripture…" />;
  if (error) return <PanelError>{error}</PanelError>;
  if (!data) return <PanelLoading label="Preparing word chain…" />;

  const w = data.word ?? { english: "" };
  const occurrences = data.occurrences ?? [];
  const full = data.full_picture;

  return (
    <div>
      <div className="mx-gov">
        <p className="mx-label">
          Word chain{w.original ? ` · ${w.original}` : ""}{w.transliteration ? ` · ${w.transliteration}` : ""}
        </p>
        <p className="mx-t">{w.english ? `“${w.english}”` : "—"}</p>
        {(w.strongs_number || (typeof w.total_occurrences === "number" && w.total_occurrences > 0)) && (
          <div className="mx-lex-meta">
            {w.strongs_number && <span className="mx-tagp">Strong’s {w.strongs_number}</span>}
            {typeof w.total_occurrences === "number" && w.total_occurrences > 0 && (
              <span className="mx-tagp mx-q">{w.total_occurrences} occurrences in Scripture</span>
            )}
          </div>
        )}
      </div>

      <p className="mx-label mos-e-sub">Canonical timeline</p>
      {occurrences.length === 0 ? (
        <p className="mos-e-none">No occurrences returned.</p>
      ) : (
        <div className="mx-chain">
          {occurrences.map((occ, i) => (
            <div key={i} className="mx-cn">
              <i />
              <div>
                <button type="button" className="mos-e-ref" onClick={() => onNavigateVerse(occ.reference)}>{occ.reference}</button>
                {occ.era && <span className="mx-tl-tag">{occ.era}</span>}
                {occ.verse_text_kjv && <p className="mx-q">{occ.verse_text_kjv}</p>}
                {occ.usage_here && <p className="mos-e-kv"><b>Usage here</b>{occ.usage_here}</p>}
                {occ.adds_to_meaning && <p className="mos-e-kv"><b>Adds to meaning</b>{occ.adds_to_meaning}</p>}
              </div>
            </div>
          ))}
        </div>
      )}

      {full && (
        <>
          <p className="mx-label mos-e-sub">Full picture</p>
          {full.across_usages && (
            <div className="mos-e-well"><span className="mx-label">Across all usages</span>{full.across_usages}</div>
          )}
          {full.theological_significance && (
            <div className="mos-e-well"><span className="mx-label">Theological significance</span>{full.theological_significance}</div>
          )}
          {full.changes_how_you_read_origin && (
            <div className="mos-e-well is-gold"><span className="mx-label">Changes how you read the original verse</span>{full.changes_how_you_read_origin}</div>
          )}
        </>
      )}
    </div>
  );
}
