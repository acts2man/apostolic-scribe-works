/**
 * Verse Reference — Greek / Hebrew. Every word of the verse in the order the
 * King James gives it; the word that is open has its lexicon entry underneath.
 */
import { ArrowRight, Loader2 } from "lucide-react";
import type { InterlinearWord, LexiconEntry } from "@/hooks/useInterlinear";
import { Hint } from "@/components/ui/hint";
import { HINTS } from "@/lib/hints";

interface Props {
  words: InterlinearWord[];
  isFromDatabase: boolean;
  selectedWord: InterlinearWord | null;
  onWordClick: (word: InterlinearWord) => void;
  /** The lexicon entry for the selected word, once it has loaded. */
  lexicon?: LexiconEntry | null;
  /** Go to the Word Chain panel, which follows the selected word. */
  onTraceWord?: () => void;
  /** Open the word study (definition and the verses that share the root). */
  onOpenWordStudy?: () => void;
}

export function InterlinearPanel({ words, isFromDatabase, selectedWord, onWordClick, lexicon, onTraceWord, onOpenWordStudy }: Props) {
  const strongs = selectedWord?.strongs_number ?? null;
  const original = selectedWord?.greek_word || lexicon?.word || null;
  return (
    <div>
      {!isFromDatabase && (
        <p className="mos-e-none">
          Interlinear and word study data is not yet available for this passage.
          Doctrinal, commentary, and topical insights are still active in the other tabs.
        </p>
      )}
      <p className="mx-vnote">
        Every word, in the order the King James gives it. Tap one to open it. The small code under a word is its{" "}
        <Hint {...HINTS.strongs}><span className="mos-hint-term">Strong’s number</span></Hint>.
      </p>
      <div className="mx-il">
        {words.map((w) => {
          const hasStrongs = !!w.strongs_number;
          return (
            <button
              key={w.position}
              type="button"
              className={hasStrongs ? "mx-ilw" : "mx-ilw mx-plain"}
              onClick={() => onWordClick(w)}
              disabled={!hasStrongs && !isFromDatabase}
              aria-pressed={selectedWord?.position === w.position}
            >
              <span className="mx-en">{w.english_word}</span>
              {w.greek_word && <span className="mx-gr">{w.greek_word}</span>}
              {w.transliteration && <span className="mos-ref-tr">{w.transliteration}</span>}
              {hasStrongs && <span className="mx-no">{w.strongs_number}</span>}
            </button>
          );
        })}
      </div>

      {selectedWord && (
        <div className="mx-wcard">
          <Hint {...HINTS.lexicon} align="start"><p className="mx-label">The word behind it</p></Hint>
          {original && <p className="mx-lex-word">{original}</p>}
          {selectedWord.transliteration && <p className="mx-lex-tr">{selectedWord.transliteration}</p>}
          <p className="mos-ref-en">“{selectedWord.english_word}”</p>
          {lexicon?.definition && <p className="mx-lex-def">{lexicon.definition}</p>}
          {!lexicon && strongs && (
            <div className="mos-e-wait"><Loader2 className="animate-spin" /><span>Loading lexicon entry…</span></div>
          )}
          {!strongs && !selectedWord.greek_word && (
            <p className="mx-lex-def">No original-language data loaded for this word yet.</p>
          )}
          {strongs && (
            <div className="mx-lex-meta">
              <Hint {...HINTS.strongs}><span className="mx-tagp">Strong’s {strongs}</span></Hint>
              {/^[GH]/i.test(strongs) && <span className="mx-tagp mx-q">{/^G/i.test(strongs) ? "Greek" : "Hebrew"}</span>}
            </div>
          )}
          {(onTraceWord || onOpenWordStudy) && (
            <div className="mx-row">
              {onTraceWord && (
                <button type="button" className="mx-btn mx-ghost" onClick={onTraceWord}>
                  Trace this word through scripture <ArrowRight />
                </button>
              )}
              {onOpenWordStudy && (
                <button type="button" className="mx-btn mx-ghost" onClick={onOpenWordStudy}>
                  Open the word study
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
