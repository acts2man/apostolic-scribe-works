/**
 * Verse Reference — Cross References: the verses the reference tables link to
 * this one. Each opens in the desk.
 */
import { niceRef } from "./shared";

interface Props {
  verseRef: string;
  crossRefs: { target_verse: string; text?: string }[];
  onOpenVerse: (ref: string) => void;
}

export function CrossRefsPanel({ verseRef, crossRefs, onOpenVerse }: Props) {
  return (
    <div>
      <p className="mx-vnote">Cross references for {verseRef}, from your reference tables.</p>
      {crossRefs.length === 0 ? (
        <p className="mos-e-none">No cross references loaded for this verse yet.</p>
      ) : (
        <div>
          {crossRefs.map((xr) => {
            const ref = niceRef(xr.target_verse);
            return (
              <button key={xr.target_verse} type="button" className="mx-xr" onClick={() => onOpenVerse(ref)}>
                <strong>{ref}</strong>
                {xr.text
                  ? <span className="mx-q">{xr.text}</span>
                  : <small>Verse text not loaded yet — tap to open.</small>}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
