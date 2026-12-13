import { useEffect, useState } from "react";
import { ALargeSmall, ArrowRight } from "lucide-react";
import { BIBLE_BOOKS, type BibleBook } from "@/services/bibleApi";
import { BOOK_CODE, TONE_KEY, toneOf } from "./BookCategoryColors";
import { ReaderSheet } from "./ReaderSheet";

type Tab = "book" | "chapter" | "verse";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  book: string;
  chapter: number;
  onNavigate: (book: string, chapter: number, verse?: number) => void;
  onOpenSettings?: () => void;
  /** Kept for callers; the sheet lays itself out by screen width now. */
  isMobile?: boolean;
  /** How many verses the open chapter has, so its verse grid is exact rather than a guess. */
  verseCount?: number;
}

const TESTAMENTS = [
  { label: "Old Testament", books: BIBLE_BOOKS.filter((b) => b.testament === "OT") },
  { label: "New Testament", books: BIBLE_BOOKS.filter((b) => b.testament === "NT") },
];

// Best-effort verse counts — API doesn't expose. Use 50 max chips (will gracefully cover most chapters).
const VERSE_GRID_MAX = 50;

const TABS: [Tab, string][] = [["book", "Book"], ["chapter", "Chapter"], ["verse", "Verse"]];

export function BibleNavigationModal({
  open, onOpenChange, book, chapter, onNavigate, onOpenSettings, verseCount,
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

  // The chapter that is open is the one whose length is known; any other gets the best-effort grid.
  const verses = verseCount && pendingBook === book && pendingChapter === chapter ? verseCount : VERSE_GRID_MAX;

  return (
    <ReaderSheet
      open={open}
      onOpenChange={onOpenChange}
      label="Choose a book and chapter"
      eyebrow="Go to"
      title={tab === "verse" ? `${pendingBook} ${pendingChapter}` : pendingBook}
      className="mos-reader-nav"
      actions={onOpenSettings && (
        <button type="button" className="mx-x" onClick={onOpenSettings} aria-label="Text settings" title="Text settings">
          <ALargeSmall />
        </button>
      )}
    >
      {/* Type a reference */}
      <form className="mx-ask" onSubmit={(e) => { e.preventDefault(); handleGo(); }}>
        <input
          className="mx-field"
          value={reference}
          onChange={(e) => setReference(e.target.value)}
          placeholder="John 3:16"
          autoComplete="off"
          aria-label="Type a reference"
        />
        <button type="submit" className="mx-btn">Go <ArrowRight /></button>
      </form>

      {/* Or pick: book, then chapter, then verse */}
      <div className="mx-seg mos-reader-steps" role="group" aria-label="Pick by">
        {TABS.map(([t, name]) => (
          <button key={t} type="button" aria-pressed={tab === t} onClick={() => setTab(t)}>{name}</button>
        ))}
      </div>

      {tab === "book" && (
        <div className="mos-bookgrid-wrap">
          {TESTAMENTS.map((t) => (
            <div key={t.label}>
              <span className="mx-f-label">{t.label}</span>
              <div className="mos-bookgrid">
                {t.books.map((b) => (
                  <button
                    key={b.name}
                    type="button"
                    data-tone={toneOf(b.name)}
                    aria-pressed={b.name === pendingBook}
                    aria-label={b.name}
                    title={b.name}
                    onClick={() => handleBookPick(b)}
                  >
                    {BOOK_CODE[b.name] ?? b.abbr}
                  </button>
                ))}
              </div>
            </div>
          ))}
          <div className="mos-bookkey" aria-label="What the colours mean">
            {TONE_KEY.map((k) => (
              <span key={k.tone} data-tone={k.tone}><i />{k.nt ? `${k.ot} · ${k.nt}` : k.ot}</span>
            ))}
          </div>
        </div>
      )}

      {tab === "chapter" && pendingBookData && (
        <>
          <span className="mx-f-label">{pendingBookData.name} · Chapter</span>
          <div className="mx-chaps">
            {Array.from({ length: pendingBookData.chapters }, (_, i) => i + 1).map((c) => (
              <button key={c} type="button" aria-pressed={c === pendingChapter} onClick={() => handleChapterPick(c)}>{c}</button>
            ))}
          </div>
        </>
      )}

      {tab === "verse" && pendingBookData && (
        <>
          <span className="mx-f-label">{pendingBookData.name} {pendingChapter} · Verse</span>
          <div className="mx-chaps">
            {Array.from({ length: verses }, (_, i) => i + 1).map((v) => (
              <button key={v} type="button" onClick={() => handleVersePick(v)}>{v}</button>
            ))}
          </div>
          <p className="mx-vnote">Tap a verse to go there.</p>
        </>
      )}
    </ReaderSheet>
  );
}
