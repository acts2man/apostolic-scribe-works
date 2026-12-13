/**
 * Verse Reference — Doctrine: the doctrine this verse carries, and where
 * scripture first lays it down, develops it and fulfils it.
 */
import type { DoctrineTimelineEntry, DoctrineTimelinePayload } from "./types";
import { PanelError, PanelLoading } from "./shared";

export function DoctrineTimelinePanel({
  loading, error, data, onNavigateVerse,
}: {
  loading: boolean;
  error: string | null;
  data: DoctrineTimelinePayload | null;
  onNavigateVerse: (ref: string) => void;
}) {
  if (loading && !data) return <PanelLoading label="Tracing doctrine through Scripture…" />;
  if (error) return <PanelError>{error}</PanelError>;
  if (!data) return <PanelLoading label="Preparing doctrine timeline…" />;

  const ot = data.ot_foundation ?? [];
  const dev = data.progressive_development ?? [];
  const nt = data.nt_fulfillment ?? [];

  return (
    <div>
      <div className="mx-gov">
        <p className="mx-label">Doctrine · how it is established</p>
        <p className="mx-t">{data.doctrine_identified || "—"}</p>
      </div>

      {ot.length > 0 && (
        <DoctrineTimelineSection title="Old Testament Foundation" entries={ot} noteLabel="Establishes" noteKey="establishes" onNavigateVerse={onNavigateVerse} />
      )}
      {dev.length > 0 && (
        <DoctrineTimelineSection title="Progressive Development" entries={dev} noteLabel="Develops" noteKey="develops" onNavigateVerse={onNavigateVerse} />
      )}
      {nt.length > 0 && (
        <DoctrineTimelineSection title="New Testament Fulfillment" entries={nt} noteLabel="Fulfills" noteKey="fulfills" onNavigateVerse={onNavigateVerse} />
      )}

      {data.formation_implication && (
        <>
          <p className="mx-label mos-e-sub">Formation Implication</p>
          <p className="mos-e-prose">{data.formation_implication}</p>
        </>
      )}
      {data.apostolic_significance && data.apostolic_significance.trim() && (
        <div className="mos-e-well is-gold mos-e-sub">
          <span className="mx-label">Apostolic Significance</span>
          {data.apostolic_significance}
        </div>
      )}
    </div>
  );
}

function DoctrineTimelineSection({
  title, entries, noteLabel, noteKey, onNavigateVerse,
}: {
  title: string;
  entries: DoctrineTimelineEntry[];
  noteLabel: string;
  noteKey: "establishes" | "develops" | "fulfills";
  onNavigateVerse: (ref: string) => void;
}) {
  return (
    <>
      <p className="mx-label mos-e-sub">{title}</p>
      <div className="mx-chain">
        {entries.map((e, i) => (
          <div key={i} className="mx-cn">
            <i />
            <div>
              <button type="button" className="mos-e-ref" onClick={() => onNavigateVerse(e.reference)}>{e.reference}</button>
              {e.verse_text_kjv && <p className="mx-q">{e.verse_text_kjv}</p>}
              {e[noteKey] && <p className="mos-e-kv"><b>{noteLabel}</b>{e[noteKey]}</p>}
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
