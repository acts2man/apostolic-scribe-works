import { useEffect, useState } from "react";
import { X, Settings, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { BIBLE_BOOKS, type BibleBook } from "@/services/bibleApi";
import { CATEGORY_STYLES, getCategory } from "./BookCategoryColors";
import { cn } from "@/lib/utils";

type Tab = "book" | "chapter" | "verse";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  book: string;
  chapter: number;
  onNavigate: (book: string, chapter: number, verse?: number) => void;
  onOpenSettings?: () => void;
  isMobile: boolean;
}

const OT = BIBLE_BOOKS.filter(b => b.testament === "OT");
const NT = BIBLE_BOOKS.filter(b => b.testament === "NT");

// Best-effort verse counts — API doesn't expose. Use 50 max chips (will gracefully cover most chapters).
const VERSE_GRID_MAX = 50;

export function BibleNavigationModal({
  open, onOpenChange, book, chapter, onNavigate, onOpenSettings, isMobile,
}: Props) {
  const [tab, setTab] = useState<Tab>("book");
  const [pendingBook, setPendingBook] = useState<string>(book);
  const [pendingChapter, setPendingChapter] = useState<number>(chapter);
  const [reference, setReference] = useState(`${book} ${chapter}`);

  useEffect(() => {
    if (open) {
      setTab("book");
      setPendingBook(book);
      setPendingChapter(chapter);
      setReference(`${book} ${chapter}`);
    }
  }, [open, book, chapter]);

  const pendingBookData: BibleBook | undefined = BIBLE_BOOKS.find(b => b.name === pendingBook);

  const handleBookPick = (b: BibleBook) => {
    setPendingBook(b.name);
    setPendingChapter(1);
    setReference(`${b.name} 1`);
    setTab("chapter");
  };

  const handleChapterPick = (c: number) => {
    setPendingChapter(c);
    setReference(`${pendingBook} ${c}`);
    setTab("verse");
  };

  const handleVersePick = (v: number) => {
    onNavigate(pendingBook, pendingChapter, v);
    onOpenChange(false);
  };

  const handleGo = () => {
    // Parse reference like "John 3" or "John 3:16"
    const match = reference.trim().match(/^((?:[1-3]\s)?[A-Za-z]+(?:\sof\s[A-Za-z]+)?)\s+(\d+)(?::(\d+))?$/i);
    if (!match) return;
    const [, parsedBook, parsedChapter, parsedVerse] = match;
    const found = BIBLE_BOOKS.find(b => b.name.toLowerCase() === parsedBook.toLowerCase().trim());
    if (!found) return;
    const ch = Math.min(Number(parsedChapter), found.chapters);
    onNavigate(found.name, ch, parsedVerse ? Number(parsedVerse) : undefined);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className={cn(
          // Hide the auto-injected DialogPrimitive.Close X (top-right) — we use our own ✕ on the left
          "p-0 gap-0 bg-background border-border [&>button.absolute]:hidden",
          isMobile
            ? "max-w-full w-screen h-[100dvh] sm:h-screen rounded-none top-0 left-0 translate-x-0 translate-y-0 bible-nav-modal-mobile"
            : "max-w-[480px] rounded-2xl"
        )}
      >
        <DialogTitle className="sr-only">Bible Navigation</DialogTitle>

        {/* Mobile open animation: fade + slide up */}
        <style>{`
          @keyframes bibleNavSlideUp {
            from { opacity: 0; transform: translateY(20px); }
            to   { opacity: 1; transform: translateY(0); }
          }
          .bible-nav-modal-mobile[data-state="open"] {
            animation: bibleNavSlideUp 200ms ease-out;
          }
        `}</style>

        {/* Header */}
        <div className="flex items-center justify-between pl-3 pr-4 h-14 border-b border-border shrink-0">
          <button
            onClick={() => onOpenChange(false)}
            className="h-9 w-9 rounded-full hover:bg-muted flex items-center justify-center transition-colors"
            aria-label="Close"
          >
            <X className="h-5 w-5 text-foreground" />
          </button>
          <h2 className="text-sm font-semibold tracking-wide text-foreground">Bible Navigation</h2>
          <button
            onClick={onOpenSettings}
            className="h-9 w-9 rounded-full hover:bg-muted flex items-center justify-center transition-colors"
            aria-label="Settings"
          >
            <Settings className="h-4.5 w-4.5 text-muted-foreground" />
          </button>
        </div>

        {/* Search bar */}
        <div className="px-3 py-3 border-b border-border shrink-0">
          <div className="flex items-center gap-2">
            <Input
              value={reference}
              onChange={(e) => setReference(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") handleGo(); }}
              placeholder="John 3:16"
              className="h-10 text-sm"
            />
            <Button onClick={handleGo} className="h-10 px-4 bg-accent text-accent-foreground hover:bg-accent/90 gap-1">
              GO <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>

        {/* Tabs */}
        <div className="grid grid-cols-3 border-b border-border shrink-0">
          {(["book", "chapter", "verse"] as Tab[]).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={cn(
                "py-3 text-xs font-semibold uppercase tracking-wider transition-colors",
                tab === t
                  ? "text-accent border-b-2 border-accent"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {t}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="overflow-y-auto flex-1 p-3" style={{ maxHeight: isMobile ? "calc(100dvh - 11rem)" : "60vh" }}>
          {tab === "book" && (
            <div className="space-y-4">
              <Section title="Old Testament">
                <BookGrid books={OT} active={pendingBook} onPick={handleBookPick} />
              </Section>
              <Section title="New Testament">
                <BookGrid books={NT} active={pendingBook} onPick={handleBookPick} />
              </Section>
            </div>
          )}

          {tab === "chapter" && pendingBookData && (
            <div>
              <p className="text-[11px] uppercase tracking-wider text-muted-foreground font-semibold mb-2 px-1">
                {pendingBookData.name} — Chapter
              </p>
              <div className="grid grid-cols-6 gap-2">
                {Array.from({ length: pendingBookData.chapters }, (_, i) => i + 1).map((c) => (
                  <button
                    key={c}
                    onClick={() => handleChapterPick(c)}
                    className={cn(
                      "h-11 rounded-lg text-sm font-medium tabular-nums transition-all",
                      c === pendingChapter
                        ? "bg-accent text-accent-foreground shadow-sm"
                        : "bg-muted hover:bg-muted/70 text-foreground"
                    )}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>
          )}

          {tab === "verse" && pendingBookData && (
            <div>
              <p className="text-[11px] uppercase tracking-wider text-muted-foreground font-semibold mb-2 px-1">
                {pendingBookData.name} {pendingChapter} — Verse
              </p>
              <div className="grid grid-cols-6 gap-2">
                {Array.from({ length: VERSE_GRID_MAX }, (_, i) => i + 1).map((v) => (
                  <button
                    key={v}
                    onClick={() => handleVersePick(v)}
                    className="h-11 rounded-lg text-sm font-medium tabular-nums bg-muted hover:bg-accent hover:text-accent-foreground text-foreground transition-all"
                  >
                    {v}
                  </button>
                ))}
              </div>
              <p className="text-[11px] text-muted-foreground/70 mt-3 text-center">
                Tap a verse to navigate
              </p>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="text-[11px] uppercase tracking-wider text-muted-foreground font-semibold mb-2 px-1">
        {title}
      </p>
      {children}
    </div>
  );
}

function BookGrid({ books, active, onPick }: { books: BibleBook[]; active: string; onPick: (b: BibleBook) => void }) {
  return (
    <div className="grid grid-cols-6 gap-1.5">
      {books.map((b) => {
        const cat = getCategory(b.name);
        const styles = CATEGORY_STYLES[cat];
        const isActive = b.name === active;
        return (
          <button
            key={b.name}
            onClick={() => onPick(b)}
            title={b.name}
            className={cn(
              "h-11 rounded-lg text-[11px] font-bold uppercase tracking-wider transition-all px-1 truncate",
              isActive ? styles.active + " shadow-sm" : styles.base
            )}
          >
            {b.abbr.toUpperCase()}
          </button>
        );
      })}
    </div>
  );
}
