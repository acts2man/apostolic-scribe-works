import { useState, useCallback, useRef, useEffect, useMemo, lazy, Suspense } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import {
  ALargeSmall, ArrowLeft, ArrowRight, BookOpen, ChevronDown, ChevronLeft, ChevronRight, Clock,
  Flame, Languages, Loader2, Map as MapIcon, PanelRight, PenLine, Sigma, SlidersHorizontal,
} from "lucide-react";
// Lazily loaded: the map panel carries the clipped Natural Earth sheets, which
// are a few hundred KB of JSON that nobody who never opens a map should pay for.
const BibleMapPanel = lazy(() => import("@/components/bible/BibleMapPanel"));
// Same reasoning as the map: the reference desk pulls in eight panels, and a
// reader who never looks a word up should not download them.
const VerseReferenceDesk = lazy(() => import("@/components/reference/VerseReferenceDesk"));
import { useSidebar } from "@/components/ui/sidebar";
import { useIsMobile } from "@/hooks/use-mobile";
import { BIBLE_BOOKS, TRANSLATIONS, type BibleVerse } from "@/services/bibleApi";
import { useBibleReader } from "@/hooks/useBibleReader";
import { useContainerSelection, AddToNotesModal } from "@/components/notes/SelectionNotePopup";
import { BibleNavigationModal } from "@/components/bible/BibleNavigationModal";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { TranslationSheet } from "@/components/bible/TranslationSheet";
import {
  ReadingSettingsSheet,
  loadSettings,
  type ReadingSettings,
} from "@/components/bible/ReadingSettingsSheet";
import { ReadingHistorySheet, type ReadingHistoryEntry } from "@/components/bible/ReadingHistorySheet";
import { ReaderSheet } from "@/components/bible/ReaderSheet";
import { VerseSelectionToolbar } from "@/components/bible/VerseSelectionToolbar";
import StudyChatPanel, { type StudyChatContext, type QuickAction } from "@/components/study-engine/StudyChatPanel";
import { useMobileNav } from "@/contexts/MobileNavContext";
import { useChapterInterlinear, type ChapterInterlinearWord } from "@/hooks/useChapterInterlinear";
import { InterlinearWordPopup } from "@/components/bible/InterlinearWordPopup";
import { toast } from "sonner";
import { loadRedLetter, chapterEntries, redSegments, redTokenFlags } from "@/lib/redLetter";
import "@/styles/app/reader.css";

// Common English words we skip showing Strong's numbers for — keeps the
// interlinear readable by only annotating theologically significant words.
const INTERLINEAR_SKIP_WORDS = new Set([
  // Articles
  "a", "an", "the",
  // Conjunctions
  "and", "but", "or", "nor", "for", "yet", "so", "that", "which", "who",
  "whom", "whose", "when", "where", "while", "because", "although", "though",
  "if", "unless", "until", "after", "before", "since", "as",
  // Prepositions
  "of", "in", "to", "with", "on", "at", "from", "by", "about", "against",
  "between", "into", "through", "during", "above", "below", "up", "down",
  "out", "off", "over", "under", "again", "further", "then", "once", "upon",
  "unto", "toward", "within", "without",
  // Pronouns
  "he", "she", "it", "they", "we", "i", "you", "his", "her", "its", "their",
  "our", "your", "my", "him", "them", "us", "me", "this", "these", "those",
  "there", "here", "such",
  // Auxiliary / linking verbs
  "is", "are", "was", "were", "be", "been", "being", "have", "has", "had",
  "do", "does", "did", "will", "would", "shall", "should", "may", "might",
  "must", "can", "could", "am",
  // Common particles / quantifiers
  "not", "no", "never", "also", "even", "only", "both", "either", "neither",
  "just", "very", "too", "more", "most", "own", "same", "than", "other",
  "another", "all", "any", "each", "every", "few", "much", "many", "some",
  "let", "one", "two", "three", "first", "second", "third", "then",
]);

const HISTORY_KEY = "bible_reader_history_v1";

type HistoryEntry = ReadingHistoryEntry;

function readHistory(): HistoryEntry[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch { return []; }
}

function pushHistory(book: string, chapter: number) {
  try {
    const cur = readHistory();
    const next = [{ book, chapter, ts: Date.now() }, ...cur.filter(h => !(h.book === book && h.chapter === chapter))].slice(0, 12);
    localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
  } catch {}
}

/** True from the width where the design docks the study assistant beside the page. */
function useWideLayout() {
  const query = "(min-width: 960px)";
  const [wide, setWide] = useState(() => typeof window !== "undefined" && window.matchMedia(query).matches);
  useEffect(() => {
    const m = window.matchMedia(query);
    const sync = () => setWide(m.matches);
    sync();
    m.addEventListener("change", sync);
    return () => m.removeEventListener("change", sync);
  }, []);
  return wide;
}

/** A word as the interlinear stores it, split so only the word itself is marked and not its punctuation. */
function splitToken(raw: string): [string, string, string] {
  const m = raw.match(/^([^\p{L}\p{N}]*)(.*?)([^\p{L}\p{N}]*)$/u);
  return m && m[2] ? [m[1], m[2], m[3]] : ["", raw, ""];
}

export default function BibleReader() {
  const navigate = useNavigate();
  const isMobile = useIsMobile();
  const isWide = useWideLayout();
  const {
    book, chapter, translation, verses, isLoading, error, reloadChapter,
    setBook, setChapter, setTranslation, navigateChapter,
  } = useBibleReader();

  // ── Local UI state ─────────────────────────────────────────────
  const [highlights, setHighlights] = useState<Record<number, boolean>>({});
  const [navOpen, setNavOpen] = useState(false);
  const [translationSheetOpen, setTranslationSheetOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  // Presentation only: whether the docked assistant is showing (wide screens), the
  // phone's tools sheet, and a prompt chip waiting for the assistant sheet to open.
  const [studyOn, setStudyOn] = useState(true);
  const [toolsOpen, setToolsOpen] = useState(false);
  const [pendingAsk, setPendingAsk] = useState<string | null>(null);
  const [settings, setSettings] = useState<ReadingSettings>(() => loadSettings());
  const [selectedVerseRef, setSelectedVerseRef] = useState<string | null>(null);
  const [pendingScrollVerse, setPendingScrollVerse] = useState<number | null>(null);

  // Interlinear toggle (persisted in localStorage)
  const [mapOpen, setMapOpen] = useState(false);
  const [referenceRef, setReferenceRef] = useState<string | null>(null);
  const [interlinearOn, setInterlinearOn] = useState<boolean>(() => {
    try { return localStorage.getItem("bible_interlinear_enabled") === "true"; }
    catch { return false; }
  });
  useEffect(() => {
    try { localStorage.setItem("bible_interlinear_enabled", String(interlinearOn)); } catch {}
  }, [interlinearOn]);

  const [activeWord, setActiveWord] = useState<{
    word: ChapterInterlinearWord;
    verseRef: string;
    rect: DOMRect | null;
  } | null>(null);

  const scrollRef = useRef<HTMLDivElement>(null);
  const proseRef = useRef<HTMLDivElement>(null);
  const { selection, clear: clearSelection } = useContainerSelection(proseRef);
  const [showAddNoteModal, setShowAddNoteModal] = useState(false);
  // The text the note is about, held from the moment "Note" is pressed so the
  // dialog does not lose it if the browser drops the selection.
  const [noteText, setNoteText] = useState<string | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const chatSheetRef = useRef<HTMLDivElement>(null);

  const currentBook = useMemo(() => BIBLE_BOOKS.find(b => b.name === book), [book]);
  const isOldTestament = currentBook?.testament === "OT";
  const languageLabel = isOldTestament ? "Hebrew" : "Greek";
  const interlinearLoadedVerses = useMemo(
    () => verses.map(v => ({ verse: v.verse, text: v.text })),
    [verses],
  );
  const interlinear = useChapterInterlinear(book, chapter, interlinearOn, interlinearLoadedVerses);

  // Auto-collapse main app sidebar on entry (desktop only)
  const { setOpen: setAppSidebarOpen, open: appSidebarOpen } = useSidebar();
  const wasOpenRef = useRef<boolean>(appSidebarOpen);
  useEffect(() => {
    wasOpenRef.current = appSidebarOpen;
    if (!isMobile) setAppSidebarOpen(false);
    return () => { setAppSidebarOpen(true); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Track history & scroll to top only on chapter changes. Do not depend on
  // pendingScrollVerse, because clearing it after a successful verse jump would
  // immediately reset the Bible container back to the top.
  useEffect(() => {
    pushHistory(book, chapter);
    if (pendingScrollVerse == null) {
      scrollRef.current?.scrollTo({ top: 0, behavior: "smooth" });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [book, chapter]);

  // ── Robust scroll-to-verse with retry loop ──────────────────────
  // Explicitly scrolls the Bible text container so document/page scroll
  // never intercepts verse navigation.
  const targetVerseRef = useRef<number | null>(null);

  const scrollToVerse = useCallback((verseNumber: number, retries = 15): boolean => {
    const verseEl =
      (document.querySelector(`[data-verse="${verseNumber}"]`) as HTMLElement | null) ||
      document.getElementById(`verse-${verseNumber}`);

    const scrollContainer =
      (document.getElementById("bible-scroll-container") as HTMLElement | null) ||
      (document.querySelector(".bible-text-container") as HTMLElement | null) ||
      (document.querySelector("[data-bible-scroll]") as HTMLElement | null);

    if (verseEl && scrollContainer) {
      const containerRect = scrollContainer.getBoundingClientRect();
      const verseRect = verseEl.getBoundingClientRect();
      const scrollTop =
        scrollContainer.scrollTop +
        verseRect.top -
        containerRect.top -
        containerRect.height / 2 +
        verseRect.height / 2;

      scrollContainer.scrollTo({ top: scrollTop, behavior: "smooth" });
      verseEl.classList.add("verse-target");
      window.setTimeout(() => verseEl.classList.remove("verse-target"), 3000);
      setSelectedVerseRef(`${book} ${chapter}:${verseNumber}`);
      targetVerseRef.current = null;
      console.log("Scrolled to verse", verseNumber, "scrollTop:", scrollTop);
      return true;
    }

    if (retries > 0) {
      console.log("Verse", verseNumber, "not found, retrying...", retries);
      window.setTimeout(() => scrollToVerse(verseNumber, retries - 1), 100);
      return false;
    }

    targetVerseRef.current = null;
    console.error("Could not find verse", verseNumber, "or scroll container after all retries");
    return false;
  }, [book, chapter]);

  // Kick off scroll when a target verse is queued and the chapter is ready.
  useEffect(() => {
    if (pendingScrollVerse == null) return;
    if (isLoading) return;
    if (verses.length === 0) return;
    const verseNum = pendingScrollVerse;
    targetVerseRef.current = verseNum;
    scrollToVerse(verseNum);
    setPendingScrollVerse(null);
  }, [pendingScrollVerse, isLoading, verses, scrollToVerse]);

  // Safety net: if a target is still pending after the verse list updates
  // (e.g. chapter content streamed in late), retry the scroll.
  useEffect(() => {
    if (targetVerseRef.current != null && verses.length > 0 && !isLoading) {
      scrollToVerse(targetVerseRef.current);
    }
  }, [verses, isLoading, scrollToVerse]);

  useEffect(() => {
    const verseElements = document.querySelectorAll("[data-verse]");
    console.log(
      "Verses in DOM:",
      verseElements.length,
      "First verse:",
      verseElements[0]?.getAttribute("data-verse")
    );
  }, [verses]);

  // Reset highlights per chapter (verse-index keyed)
  useEffect(() => { setHighlights({}); }, [book, chapter, translation]);

  // Red letters: the words of Jesus, for the King James text only (the table is
  // built from the KJV; another translation's words would not line up).
  const [redTable, setRedTable] = useState<Awaited<ReturnType<typeof loadRedLetter>> | null>(null);
  const redOn = settings.redLetters && translation === "kjv";
  useEffect(() => {
    if (!redOn || redTable) return;
    let live = true;
    loadRedLetter().then((t) => { if (live) setRedTable(t); }).catch(() => { /* stays in ordinary ink */ });
    return () => { live = false; };
  }, [redOn, redTable]);
  const redChapter = redOn ? chapterEntries(redTable, book, chapter) : null;

  // ── Mobile bottom-nav intent listener ──────────────────────────
  const mobileNav = useMobileNav();
  useEffect(() => {
    if (!mobileNav.intent) return;
    if (mobileNav.intent === "open-study-chat") {
      setChatOpen(true);
      setStudyOn(true);
      mobileNav.clearIntent();
    } else if (mobileNav.intent === "bible-history") {
      setHistoryOpen(true);
      mobileNav.clearIntent();
    } else if (mobileNav.intent === "bible-settings") {
      // The three below are not emitted by the dock today. They are here so the
      // dock can carry the design's Text / Greek / Map tabs without touching this page.
      setSettingsOpen(true);
      mobileNav.clearIntent();
    } else if (mobileNav.intent === "bible-interlinear") {
      setInterlinearOn(o => !o);
      mobileNav.clearIntent();
    } else if (mobileNav.intent === "bible-map") {
      setMapOpen(true);
      mobileNav.clearIntent();
    }
  }, [mobileNav.intent]);

  // The phone's ask bar sits on top of the dock, whichever bar the dock is showing.
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const dock = document.querySelector<HTMLElement>(".mos-mobile-nav");
    const measure = () => {
      const shown = dock && dock.isConnected && getComputedStyle(dock).display !== "none";
      root.style.setProperty("--mos-reader-dock", `${shown ? dock.offsetHeight : 0}px`);
    };
    measure();
    const ro = dock && typeof ResizeObserver !== "undefined" ? new ResizeObserver(measure) : null;
    if (dock && ro) ro.observe(dock);
    window.addEventListener("resize", measure);
    return () => { ro?.disconnect(); window.removeEventListener("resize", measure); };
  }, [mobileNav.currentLevel, mobileNav.currentSection, isMobile]);

  // A prompt chip pressed on the ask bar: once the assistant sheet is up, press
  // the matching quick action in it. (The panel has no way to be handed a prompt.)
  useEffect(() => {
    if (!chatOpen || !pendingAsk) return;
    const id = window.setTimeout(() => {
      const chip = Array.from(chatSheetRef.current?.querySelectorAll("button") ?? [])
        .find(b => b.textContent?.trim() === pendingAsk);
      chip?.click();
      setPendingAsk(null);
    }, 120);
    return () => window.clearTimeout(id);
  }, [chatOpen, pendingAsk]);

  // ── How the page reads: size, spacing and gap between verses ──
  const compact = settings.spacing === "compact";
  const readingStyle = {
    "--mx-rs": `${settings.fontSize}px`,
    "--mx-rl": compact ? 1.42 : 1.62,
    "--mx-rg": compact ? "3px" : "7px",
  } as React.CSSProperties;

  // ── Selection actions ──────────────────────────────────────────
  const handleHighlightSelection = () => {
    // Heuristic: highlight the verse(s) whose text contains selection start
    const text = selection?.text || "";
    if (!text) return;
    const matchingVerses = verses.filter(v => v.text.includes(text.split(/\s+/)[0]));
    if (matchingVerses.length === 0) {
      toast.info("Select text inside a verse");
      return;
    }
    setHighlights(prev => {
      const next = { ...prev };
      matchingVerses.slice(0, 1).forEach(v => { next[v.verse] = true; });
      return next;
    });
    toast.success("Highlighted");
    clearSelection();
  };

  const handleCopySelection = () => {
    if (!selection) return;
    const ref = `— ${book} ${chapter} (${translation.toUpperCase()})`;
    navigator.clipboard.writeText(`${selection.text} ${ref}`);
    toast.success("Copied to clipboard");
    clearSelection();
  };

  const handleShareSelection = async () => {
    if (!selection) return;
    const text = `${selection.text} — ${book} ${chapter} (${translation.toUpperCase()})`;
    if (navigator.share) {
      try { await navigator.share({ text }); } catch { /* user cancelled */ }
    } else {
      navigator.clipboard.writeText(text);
      toast.success("Copied — share with your community");
    }
    clearSelection();
  };

  const handleStudySelection = () => {
    const txt = selection?.text || "";
    clearSelection();
    navigate(`/study?passage=${encodeURIComponent(`${book} ${chapter}`)}&q=${encodeURIComponent(txt)}`);
  };

  // Tap a verse → reveal action set + open chat with that verse
  const selectVerse = useCallback((v: BibleVerse) => {
    const ref = `${book} ${chapter}:${v.verse}`;
    setSelectedVerseRef(prev => prev === ref ? null : ref);
  }, [book, chapter]);

  const selectedVerseNum = selectedVerseRef ? Number(selectedVerseRef.split(":")[1]) : null;
  const selectedVerseText = selectedVerseNum
    ? verses.find(v => v.verse === selectedVerseNum)?.text?.trim()
    : undefined;

  const chatContext: StudyChatContext = {
    book,
    chapter,
    ...(selectedVerseRef ? { verse_reference: selectedVerseRef } : {}),
    ...(selectedVerseText ? { verse_text: selectedVerseText } : {}),
  };

  const quickActions: QuickAction[] = selectedVerseRef
    ? [
        { label: "Smart Insights", prompt: `Give me smart insights on ${selectedVerseRef}: meaning, key words, governing truth, and what most readers miss.` },
        { label: "Cross-References", prompt: `Give me the most important cross-references for ${selectedVerseRef} and explain how each one connects.` },
        { label: "Greek / Hebrew", prompt: `Give me the original-language word study for ${selectedVerseRef}.` },
        { label: "Commentary", prompt: `Give me Apostolic commentary on ${selectedVerseRef}.` },
      ]
    : [
        { label: "Chapter Summary", prompt: `Give me a summary of ${book} ${chapter}.` },
        { label: "Themes", prompt: `What are the main theological themes running through ${book} ${chapter}?` },
      ];

  const history = useMemo(() => readHistory(), [historyOpen]);
  const goPrev = () => navigateChapter("prev", currentBook?.chapters || 1);
  const goNext = () => navigateChapter("next", currentBook?.chapters || 1);

  // ── Render ─────────────────────────────────────────────────────
  const lastChapter = currentBook?.chapters || 1;
  const translationLabel = TRANSLATIONS.find(t => t.id === translation)?.label ?? translation.toUpperCase();
  const place = selectedVerseRef ?? `${book} ${chapter}`;
  // The verse a text selection starts in, for the action bar's label.
  const selectionLabel = (() => {
    if (!selection) return null;
    const node = window.getSelection()?.anchorNode;
    const el = node instanceof Element ? node : node?.parentElement;
    const v = el?.closest("[data-verse]")?.getAttribute("data-verse");
    return v ? `${chapter}:${v}` : null;
  })();
  const interlinearBusy = (interlinear.loading || interlinear.generating) && interlinearOn;
  const LanguageIcon = isOldTestament ? Languages : Sigma;
  const openNotes = () => navigate(`/notes?ref=${encodeURIComponent(`${book} ${chapter}`)}`);
  const openAssistant = (ask?: string) => {
    if (ask) setPendingAsk(ask);
    setChatOpen(true);
  };

  return (
    <div ref={rootRef} className="mx mos-reader">
      {/* ─── BAR: where you are, and the reading tools ─── */}
      <div className="mos-reader-bar mos-reader-rise">
        <div className="mx-rbar">
          <button type="button" className="mx-icon-btn" onClick={() => navigate("/dashboard")} aria-label="Back to the Overview" title="Back to the Overview">
            <ArrowLeft />
          </button>
          <button type="button" className="mx-loc" onClick={() => setNavOpen(true)} aria-label={`${book} ${chapter} — choose a book, chapter or verse`}>
            <span className="mos-reader-place"><span>{book}</span>&nbsp;{chapter}</span> <ChevronDown />
          </button>
          <button type="button" className="mx-tr" onClick={() => setTranslationSheetOpen(true)} aria-label={`Translation: ${translationLabel}`}>
            {translationLabel} <ChevronDown />
          </button>
          <span className="mx-sp" />

          {/* Wide screens: every tool by name */}
          <button
            type="button"
            className="mx-tbtn mx-deskonly"
            onClick={() => setInterlinearOn(o => !o)}
            aria-pressed={interlinearOn}
            title={`${languageLabel} interlinear`}
          >
            {interlinearBusy ? <Loader2 className="mos-reader-spin" /> : <LanguageIcon />} <span>{languageLabel}</span>
          </button>
          <button type="button" className="mx-tbtn mx-deskonly" onClick={() => setMapOpen(true)} title="Where this happens">
            <MapIcon /> <span>Map</span>
          </button>
          <button type="button" className="mx-tbtn mx-deskonly" onClick={() => setHistoryOpen(o => !o)} aria-label="Reading history" title="Recent chapters">
            <Clock /> <span>History</span>
          </button>
          <button type="button" className="mx-tbtn mx-deskonly" onClick={() => setSettingsOpen(true)} aria-label="Reading settings" title="Reading settings">
            <ALargeSmall /> <span>Text</span>
          </button>
          <button type="button" className="mx-tbtn mx-deskonly" onClick={openNotes} title="Open notes & workspace">
            <PenLine /> <span>Notes</span>
          </button>
          <button type="button" className="mx-tbtn mx-deskonly" onClick={() => setStudyOn(o => !o)} aria-pressed={studyOn} title={studyOn ? "Hide the study assistant" : "Show the study assistant"}>
            <PanelRight /> <span>Study</span>
          </button>

          {/* Phones: the original-language switch, and the rest behind one button */}
          {/* Greek / Hebrew on phones is the dock's Greek tab. */}
          <button type="button" className="mx-icon-btn mos-reader-phoneonly" onClick={() => setToolsOpen(true)} aria-label="Reader tools" title="Reader tools">
            <SlidersHorizontal />
          </button>
        </div>
      </div>

      {/* ─── MAIN AREA: the page, and (wide screens) the docked assistant ─── */}
      <div
        ref={scrollRef}
        id="bible-scroll-container"
        data-bible-scroll="true"
        data-study={isWide && studyOn}
        className="bible-text-container mx-rwrap mos-reader-wrap mos-reader-rise"
      >
        <article ref={proseRef} className="mx-page" data-read={settings.theme}>
          {/* Chapter heading */}
          <header className="mx-chap">
            <div>
              <span className="mx-bk">{isOldTestament ? "Old Testament" : "New Testament"} · {translationLabel}</span>
              <h1>{book}<em>{chapter}</em></h1>
            </div>
            <div className="mx-nav">
              <button type="button" onClick={goPrev} disabled={chapter <= 1} aria-label="Previous chapter"><ChevronLeft /></button>
              <button type="button" onClick={goNext} disabled={chapter >= lastChapter} aria-label="Next chapter"><ChevronRight /></button>
            </div>
          </header>

          {/* Body */}
          {isLoading ? (
            <SkeletonScripture />
          ) : error ? (
            <div className="mos-reader-state">
              <BookOpen />
              {/* Show what actually went wrong. The Bible API layer returns
                  readable text ("The Bible service is busy right now…"), and
                  discarding it for a generic line told the reader nothing. */}
              <p>{error || "Could not load this chapter."}</p>
              <button type="button" className="mx-btn mx-ghost mx-sm" onClick={() => reloadChapter()}>Retry</button>
            </div>
          ) : (
            <div className="mx-verses prose-scripture" data-font={settings.font} style={readingStyle}>
              {verses.map((verse) => {
                const isSelected = selectedVerseNum === verse.verse;
                const isHighlighted = highlights[verse.verse];
                const ilVerse = interlinear.versesById[verse.verse];
                const showInterlinear = interlinearOn && !interlinear.loading && ilVerse && ilVerse.words.length > 0;
                const redEntry = redChapter?.[String(verse.verse)];
                const plainRed = !showInterlinear ? redSegments(verse.text.trim(), redEntry) : null;
                const ilRed = showInterlinear ? redTokenFlags(ilVerse!.words.map((w) => (w.english_word ?? "").trim()), redEntry) : null;

                return (
                  <div
                    key={verse.verse}
                    id={`verse-${verse.verse}`}
                    data-verse={verse.verse}
                    data-chapter={chapter}
                    data-book={book}
                    role="button"
                    tabIndex={0}
                    aria-pressed={isSelected}
                    onClick={() => selectVerse(verse)}
                    onKeyDown={(e) => {
                      if (e.target !== e.currentTarget || (e.key !== "Enter" && e.key !== " ")) return;
                      e.preventDefault();
                      selectVerse(verse);
                    }}
                    className={`mx-verse verse-text verse-${verse.verse}${isHighlighted ? " mx-hl" : ""}`}
                  >
                    <span className="mx-vn">{verse.verse}</span>
                    <span>
                      <span className="mx-vt">
                        {showInterlinear ? (
                          ilVerse!.words.map((w, i) => {
                            const englishRaw = (w.english_word ?? "").trim();
                            if (!englishRaw) return null;
                            const red = ilRed?.[i] ?? false;
                            const lower = englishRaw.toLowerCase().replace(/[^a-z']/g, "");
                            const showStrongs = !!w.strongs_number && !INTERLINEAR_SKIP_WORDS.has(lower);
                            // The Greek or Hebrew under the English word it stands behind.
                            const original = (w.greek_word ?? "").trim();
                            const lang = w.strongs_number?.startsWith("H") ? "he" : w.strongs_number?.startsWith("G") ? "el" : undefined;
                            const under = original
                              ? <span className="mx-il-o" lang={lang} dir={lang === "he" ? "rtl" : undefined}>{original}</span>
                              : <span className="mx-il-o" aria-hidden="true">{"\u00a0"}</span>;

                            if (!showStrongs) {
                              return (
                                <span key={i} className={`mx-il${red ? " mx-red" : ""}`}>
                                  <span className="mx-il-e">{englishRaw}</span>
                                  {under}
                                </span>
                              );
                            }
                            const [before, word, after] = splitToken(englishRaw);
                            const openWord = (target: HTMLElement) => setActiveWord({
                              word: w,
                              verseRef: `${book} ${chapter}:${verse.verse}`,
                              rect: target.getBoundingClientRect(),
                            });
                            return (
                              <span key={i} className={`mx-il${red ? " mx-red" : ""}`}>
                                <span className="mx-il-e">
                                  {before}
                                  <span
                                    className="mx-w"
                                    role="button"
                                    tabIndex={0}
                                    title={w.strongs_number ?? undefined}
                                    onClick={(e) => { e.stopPropagation(); openWord(e.currentTarget); }}
                                    onKeyDown={(e) => {
                                      if (e.key !== "Enter" && e.key !== " ") return;
                                      e.preventDefault();
                                      e.stopPropagation();
                                      openWord(e.currentTarget);
                                    }}
                                  >
                                    {word}
                                  </span>
                                  {after}
                                </span>
                                {under}
                              </span>
                            );
                          })
                        ) : plainRed ? (
                          plainRed.map((seg, i) => (seg.red ? <span key={i} className="mx-red">{seg.text}</span> : seg.text))
                        ) : (
                          verse.text.trim()
                        )}
                      </span>
                    </span>
                  </div>
                );
              })}
            </div>
          )}

          {/* Chapter navigation */}
          <nav className="mx-more-v" aria-label="Chapters">
            <button type="button" onClick={goPrev} disabled={chapter <= 1}>
              <ArrowLeft /> {chapter > 1 ? `${book} ${chapter - 1}` : "Previous"}
            </button>
            <span>{chapter} of {currentBook?.chapters || "?"}</span>
            <button type="button" onClick={goNext} disabled={chapter >= lastChapter}>
              {chapter < lastChapter ? `${book} ${chapter + 1}` : "Next"} <ArrowRight />
            </button>
          </nav>

          {/* Selection toolbar */}
          {selection && (
            <VerseSelectionToolbar
              position={selection.position}
              label={selectionLabel}
              onHighlight={handleHighlightSelection}
              onAddNote={() => { setNoteText(selection.text); setShowAddNoteModal(true); }}
              onCopy={handleCopySelection}
              onShare={handleShareSelection}
              onStudy={handleStudySelection}
            />
          )}
        </article>

        {/* ─── DOCKED STUDY ASSISTANT (wide screens; the Study button folds it away) ─── */}
        {isWide && (
          <aside className="mx-study mos-reader-study" aria-label="Study assistant">
            <StudyChatPanel
              variant="desktop"
              context={chatContext}
              quickActions={quickActions}
              autoSendQuickActions
            />
          </aside>
        )}
      </div>

      {/* ─── ASK BAR (phones and narrow windows): opens the assistant ─── */}
      {!isWide && (
        <div className="mx-peek">
          <button type="button" className="mx-askb" onClick={() => openAssistant()}>
            <Flame /> <span>Ask about {place}…</span>
          </button>
          <button type="button" className="mx-pc" onClick={() => openAssistant(quickActions[0].label)}>
            {selectedVerseRef ? "Insights" : "Summary"}
          </button>
        </div>
      )}

      {/* Add-to-notes dialog for the selected text (the notes screen's own component) */}
      {showAddNoteModal && noteText !== null && (
        <AddToNotesModal
          open
          onOpenChange={(o) => {
            if (o) return;
            setShowAddNoteModal(false);
            setNoteText(null);
            clearSelection();
          }}
          selectedText={noteText}
          source="bible_reader"
          sourceReference={`${book} ${chapter}`}
        />
      )}

      {/* Interlinear word popup */}
      {activeWord && (
        <InterlinearWordPopup
          word={activeWord.word}
          verseRef={activeWord.verseRef}
          isMobile={isMobile}
          anchorRect={activeWord.rect}
          onClose={() => setActiveWord(null)}
          onOpenReference={() => setReferenceRef(activeWord.verseRef)}
        />
      )}

      {/* Interlinear generating indicator */}
      {interlinearOn && interlinear.generating && (
        <div className="mos-reader-note" role="status">
          <Loader2 className="mos-reader-spin" />
          <span>Generating {languageLabel} interlinear for {book} {chapter}…</span>
        </div>
      )}

      {/* Interlinear failed (rare — only after generation attempt) */}
      {interlinearOn && !interlinear.loading && !interlinear.generating && !interlinear.hasData && verses.length > 0 && (
        <div className="mos-reader-note" role="status">
          {interlinear.error
            ? `Could not load ${languageLabel} interlinear: ${interlinear.error}`
            : `${languageLabel} interlinear isn't available for ${book} ${chapter} yet.`}
        </div>
      )}

      {/* ─── MODALS / SHEETS ─── */}
      <BibleNavigationModal
        open={navOpen}
        onOpenChange={setNavOpen}
        book={book}
        chapter={chapter}
        isMobile={isMobile}
        verseCount={verses.length}
        onNavigate={(b, c, v) => {
          setBook(b);
          setChapter(c);
          if (v) setPendingScrollVerse(v);
        }}
        onOpenSettings={() => { setNavOpen(false); setSettingsOpen(true); }}
      />

      {/* The reference desk, on the verse you are reading. */}
      <Sheet open={!!referenceRef} onOpenChange={(o) => !o && setReferenceRef(null)}>
        <SheetContent side="right" className="w-full sm:max-w-3xl p-0 overflow-y-auto">
          <SheetHeader className="px-6 pt-6 pb-3 border-b border-border">
            <SheetTitle className="text-left font-display text-lg">
              {referenceRef}
            </SheetTitle>
          </SheetHeader>
          <div className="px-6 py-5">
            {referenceRef && (
              <Suspense fallback={<p className="text-sm text-muted-foreground">Opening the reference desk…</p>}>
                <VerseReferenceDesk reference={referenceRef} onVerseChange={setReferenceRef} showExport />
              </Suspense>
            )}
          </div>
        </SheetContent>
      </Sheet>

      {mapOpen && (
        <Suspense fallback={null}>
          <BibleMapPanel
            open={mapOpen}
            onClose={() => setMapOpen(false)}
            book={book}
            chapter={chapter}
          />
        </Suspense>
      )}

      <TranslationSheet
        open={translationSheetOpen}
        onOpenChange={setTranslationSheetOpen}
        current={translation}
        onSelect={(t) => setTranslation(t)}
      />

      <ReadingSettingsSheet
        open={settingsOpen}
        onOpenChange={setSettingsOpen}
        value={settings}
        onChange={setSettings}
      />

      <ReadingHistorySheet
        open={historyOpen}
        onOpenChange={setHistoryOpen}
        entries={history}
        book={book}
        chapter={chapter}
        onPick={(h) => {
          setBook(h.book);
          setChapter(h.chapter);
          setHistoryOpen(false);
        }}
      />

      {/* Phones: the tools the wide bar names one by one */}
      <ReaderSheet open={toolsOpen} onOpenChange={setToolsOpen} label="Reader tools" eyebrow="Reader tools" title={`${book} ${chapter}`}>
        <div className="mos-reader-menu">
          <button type="button" className="mx-mi" onClick={() => { setToolsOpen(false); setSettingsOpen(true); }}>
            <ALargeSmall />Text<small>Size, typeface, page</small>
          </button>
          <button type="button" className="mx-mi" onClick={() => { setToolsOpen(false); setMapOpen(true); }}>
            <MapIcon />Map<small>Where this happens</small>
          </button>
          <button type="button" className="mx-mi" onClick={() => { setToolsOpen(false); setHistoryOpen(true); }}>
            <Clock />History<small>Recent chapters</small>
          </button>
          <button type="button" className="mx-mi" onClick={() => { setToolsOpen(false); openNotes(); }}>
            <PenLine />Notes &amp; Workspace
          </button>
        </div>
      </ReaderSheet>

      {/* Study assistant — a sheet on phones and narrow windows (wide screens dock it above) */}
      {chatOpen && !isWide && createPortal(
        // In a portal so it rises over the dock, which lives outside this page.
        <div className="mx mos-reader-layer">
          <div className="mx-scrim mx-enter" onClick={() => setChatOpen(false)} />
          <div ref={chatSheetRef} className="mos-reader-chat" role="dialog" aria-modal="true" aria-label="Study assistant">
            <span className="mx-grip" />
            <div className="mos-reader-chat-in">
              <StudyChatPanel
                variant="mobile"
                context={chatContext}
                quickActions={quickActions}
                autoSendQuickActions
                onClose={() => setChatOpen(false)}
              />
            </div>
          </div>
        </div>,
        document.body,
      )}
    </div>
  );
}

// ─── Sub-components ─────────────────────────────────────────────

function SkeletonScripture() {
  // Line lengths are fixed so the placeholder does not jump on every render.
  const widths = [92, 78, 96, 64, 88, 94, 71, 90, 83, 58];
  return (
    <div className="mos-reader-wait" aria-busy="true">
      {widths.map((w, i) => <i key={i} style={{ width: `${w}%` }} />)}
      <p><Loader2 className="mos-reader-spin" /> Loading scripture…</p>
    </div>
  );
}
