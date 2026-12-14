// Word study sheet — the original word behind a tapped English word.
// Reuses the same lexicon lookup that Study Tools uses.
import { useEffect, useState } from "react";
import { Loader2, ArrowRight, ListTree } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { fetchLexicon, type LexiconEntry } from "@/hooks/useInterlinear";
import type { ChapterInterlinearWord } from "@/hooks/useChapterInterlinear";
import { ReaderSheet } from "./ReaderSheet";

interface Props {
  word: ChapterInterlinearWord;
  verseRef: string;
  /** Kept for callers. The sheet places itself by screen width: bottom on a phone, centred on a wide screen. */
  isMobile?: boolean;
  anchorRect?: DOMRect | null;
  onClose: () => void;
  /**
   * Open the reference desk on this verse without leaving the chapter. When a
   * host does not provide it, the button falls back to navigating to the
   * Verse Reference page as it always did.
   */
  onOpenReference?: () => void;
  /** Every verse where this original word stands behind the English (the concordance). */
  onConcordance?: (strongs: string, original: string | null) => void;
}

/** Strong's numbers say which language they belong to: G… is Greek, H… is Hebrew. */
function languageOf(strongs: string | null): "Greek" | "Hebrew" | null {
  if (!strongs) return null;
  if (/^g/i.test(strongs)) return "Greek";
  if (/^h/i.test(strongs)) return "Hebrew";
  return null;
}

export function InterlinearWordPopup({ word, verseRef, onClose, onOpenReference, onConcordance }: Props) {
  const navigate = useNavigate();
  const [lexicon, setLexicon] = useState<LexiconEntry | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let active = true;
    if (!word.strongs_number) return;
    setLoading(true);
    fetchLexicon(word.strongs_number)
      .then((lex) => {
        if (active) setLexicon(lex);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [word.strongs_number]);

  // Tapping a word used to throw you out of the chapter and onto another page
  // to look the word up. The lookup comes to the word now.
  const handleDeepStudy = () => {
    onClose();
    if (onOpenReference) { onOpenReference(); return; }
    navigate(`/study?ref=${encodeURIComponent(verseRef)}${word.strongs_number ? `&strongs=${word.strongs_number}` : ""}`);
  };

  const language = languageOf(word.strongs_number);
  const english = (word.english_word ?? "").trim().replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "");

  return (
    <ReaderSheet
      open
      onOpenChange={(o) => !o && onClose()}
      label="Word study"
      className="mos-reader-word"
      head={
        <>
          <p className="mx-label">
            {english ? `“${english}” · ` : ""}{language ? `the ${language} behind it` : "the word behind it"}
          </p>
          {word.greek_word && (
            <p className="mx-lex-word" lang={language === "Hebrew" ? "he" : language === "Greek" ? "el" : undefined}>{word.greek_word}</p>
          )}
          {word.transliteration && <p className="mx-lex-tr">{word.transliteration}</p>}
        </>
      }
    >
      {/* Definition */}
      {loading ? (
        <p className="mx-lex-def mos-reader-wait-line"><Loader2 className="mos-reader-spin" /> Loading lexicon…</p>
      ) : lexicon?.definition ? (
        <p className="mx-lex-def">{lexicon.definition}</p>
      ) : (
        <p className="mx-lex-def mos-reader-quiet">No lexicon entry available.</p>
      )}

      <div className="mx-lex-meta">
        {word.strongs_number && <span className="mx-tagp">Strong’s {word.strongs_number}</span>}
        {language && <span className="mx-tagp mx-q">{language}</span>}
        <span className="mx-tagp mx-q">{verseRef}</span>
      </div>

      <div className="mx-row mos-lex-actions">
        {onConcordance && (word.strongs_number ?? "").split("+").map((n) => n.trim()).filter(Boolean).map((n, i, all) => (
          <button key={n} type="button" className="mx-btn" onClick={() => { onClose(); onConcordance(n, all.length === 1 ? word.greek_word : null); }}>
            <ListTree /> Every verse with {all.length === 1 ? "this word" : n}
          </button>
        ))}
        <button type="button" className={`mx-btn${onConcordance && word.strongs_number ? " mx-ghost" : ""}`} onClick={handleDeepStudy}>
          Open in Verse Reference <ArrowRight />
        </button>
      </div>
    </ReaderSheet>
  );
}
