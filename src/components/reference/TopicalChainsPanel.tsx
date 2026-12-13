/**
 * Verse Reference — Topical Chains: the themes this verse belongs to, each with
 * the scriptures that carry it. One chain is open at a time; a scripture opens
 * in the desk.
 */
import { useState } from "react";
import type { InterlinearWord } from "@/hooks/useInterlinear";
import type { TopicalChainsPayload } from "./types";
import { PanelError, PanelLoading } from "./shared";

interface Props {
  verseRef: string;
  selectedWord: InterlinearWord | null;
  topical: TopicalChainsPayload | null;
  topicalLoading: boolean;
  topicalError: string | null;
  onOpenVerse: (ref: string) => void;
}

export function TopicalChainsPanel({
  verseRef, selectedWord, topical, topicalLoading, topicalError, onOpenVerse,
}: Props) {
  const [open, setOpen] = useState(0);
  if (topicalLoading && !topical) return <PanelLoading label="Mapping topical chains…" />;
  if (topicalError) return <PanelError>{topicalError}</PanelError>;
  const chains = topical?.topical_chains ?? [];
  if (!chains.length) return <PanelLoading label="Building topical chains…" />;
  const chain = chains[Math.min(open, chains.length - 1)];
  return (
    <div>
      <p className="mx-vnote">
        Topical chains for {selectedWord?.strongs_number ? `“${selectedWord.english_word}” (${selectedWord.strongs_number})` : verseRef}.
      </p>
      {chains.length > 1 && (
        <div className="mx-chips mos-ref-pick" role="group" aria-label="Topical chains">
          {chains.map((c, i) => (
            <button key={i} type="button" className="mx-chip" aria-pressed={chain === c} onClick={() => setOpen(i)}>
              {c.theme}
            </button>
          ))}
        </div>
      )}
      <div className="mx-gov">
        <p className="mx-label">Topical chain</p>
        <p className="mx-t">{chain.theme}</p>
        {chain.summary && <p className="mos-e-prose">{chain.summary}</p>}
      </div>
      <div className="mx-chain">
        {(chain.scriptures ?? []).map((s, j) => (
          <div key={j} className="mx-cn">
            <i />
            <div>
              <button type="button" className="mos-e-ref" onClick={() => onOpenVerse(s)}>{s}</button>
            </div>
          </div>
        ))}
      </div>
      {chain.progression_note && (
        <div className="mos-e-well">
          <span className="mx-label">Progression</span>
          {chain.progression_note}
        </div>
      )}
    </div>
  );
}
