// Word detail popup — desktop floating card / mobile bottom sheet.
// Reuses the same lexicon lookup that Study Tools uses.
import { useEffect, useState } from "react";
import { X, Loader2, ArrowRight } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { fetchLexicon, type LexiconEntry } from "@/hooks/useInterlinear";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import type { ChapterInterlinearWord } from "@/hooks/useChapterInterlinear";

interface Props {
  word: ChapterInterlinearWord;
  verseRef: string;
  isMobile: boolean;
  anchorRect?: DOMRect | null;
  onClose: () => void;
  /**
   * Open the reference desk on this verse without leaving the chapter. When a
   * host does not provide it, the button falls back to navigating to the
   * Verse Reference page as it always did.
   */
  onOpenReference?: () => void;
}

export function InterlinearWordPopup({ word, verseRef, isMobile, anchorRect, onClose, onOpenReference }: Props) {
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

  const content = (
    <div className="space-y-3">
      {/* Original word */}
      {word.greek_word && (
        <p className="text-2xl font-bold tracking-tight" lang="el">
          {word.greek_word}
        </p>
      )}

      {/* Transliteration */}
      {word.transliteration && (
        <p className="text-sm text-muted-foreground italic">
          {word.transliteration}
        </p>
      )}

      {/* Strong's number */}
      {word.strongs_number && (
        <span className="inline-block text-xs bg-amber-500/15 text-amber-700 dark:text-amber-400 px-2 py-0.5 rounded-full font-mono">
          {word.strongs_number}
        </span>
      )}

      {/* Definition */}
      <div className="text-sm">
        {loading ? (
          <div className="flex items-center gap-2 text-muted-foreground">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            <span className="text-xs">Loading lexicon…</span>
          </div>
        ) : lexicon?.definition ? (
          <p>{lexicon.definition}</p>
        ) : (
          <p className="text-muted-foreground text-xs">No lexicon entry available.</p>
        )}
      </div>

      {/* Usage in this verse */}
      {word.english_word && (
        <p className="text-xs text-muted-foreground border-t border-border pt-2">
          Used as: <span className="font-medium text-foreground">{word.english_word}</span>
        </p>
      )}

      {/* Actions */}
      <div className="flex gap-2 pt-2">
        <button
          onClick={handleDeepStudy}
          className="flex-1 text-xs px-3 py-2 rounded-lg bg-amber-600 text-white hover:bg-amber-700 transition-colors font-medium flex items-center justify-center gap-1.5"
        >
          Look it up <ArrowRight className="h-3 w-3" />
        </button>
      </div>
    </div>
  );

  if (isMobile) {
    return (
      <Sheet open onOpenChange={(o) => !o && onClose()}>
        <SheetContent side="bottom" className="rounded-t-2xl pt-6">
          {content}
        </SheetContent>
      </Sheet>
    );
  }

  // Desktop: floating card positioned near the clicked word.
  // Falls back to centered if no anchor is available.
  const top = anchorRect ? Math.min(anchorRect.bottom + 8, window.innerHeight - 320) : 100;
  const left = anchorRect
    ? Math.min(Math.max(anchorRect.left - 140, 16), window.innerWidth - 304)
    : 100;

  return (
    <>
      <div className="fixed inset-0 z-40" onClick={onClose} />
      <div
        className={cn(
          "fixed z-50 bg-popover text-popover-foreground border border-border rounded-xl shadow-elevated p-4 w-72 animate-in fade-in zoom-in-95"
        )}
        style={{ top, left }}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute top-2 right-2 h-7 w-7 rounded-md hover:bg-muted flex items-center justify-center"
          aria-label="Close"
        >
          <X className="h-4 w-4" />
        </button>
        {content}
      </div>
    </>
  );
}
