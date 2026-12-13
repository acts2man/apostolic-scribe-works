import { useState, useCallback, useRef, useEffect, useMemo, lazy, Suspense } from "react";
import { useNavigate } from "react-router-dom";
import {
  ChevronDown, ChevronLeft, ChevronRight,
  Pencil, Clock, Settings as SettingsIcon,
  Loader2, BookOpen, MessageSquare, PenLine, Languages, Map as MapIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
// Lazily loaded: the map panel carries the clipped Natural Earth sheets, which
// are a few hundred KB of JSON that nobody who never opens a map should pay for.
const BibleMapPanel = lazy(() => import("@/components/bible/BibleMapPanel"));
// Same reasoning as the map: the reference desk pulls in eight panels, and a
// reader who never looks a word up should not download them.
const VerseReferenceDesk = lazy(() => import("@/components/reference/VerseReferenceDesk"));
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { useSidebar } from "@/components/ui/sidebar";
import { useIsMobile } from "@/hooks/use-mobile";
import { BIBLE_BOOKS, TRANSLATIONS, type TranslationId, type BibleVerse } from "@/services/bibleApi";
import { useBibleReader } from "@/hooks/useBibleReader";
import { useContainerSelection, SelectionNotePopup } from "@/components/notes/SelectionNotePopup";
import { BibleNavigationModal } from "@/components/bible/BibleNavigationModal";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { TranslationSheet } from "@/components/bible/TranslationSheet";
import {
  ReadingSettingsSheet,
  loadSettings,
  type ReadingSettings,
} from "@/components/bible/ReadingSettingsSheet";
import { VerseSelectionToolbar } from "@/components/bible/VerseSelectionToolbar";
import StudyChatPanel, { type StudyChatContext, type QuickAction } from "@/components/study-engine/StudyChatPanel";
import { useMobileNav } from "@/contexts/MobileNavContext";
import { useChapterInterlinear, type ChapterInterlinearWord } from "@/hooks/useChapterInterlinear";
import { InterlinearWordPopup } from "@/components/bible/InterlinearWordPopup";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

const HIGHLIGHT_CLASS = "bg-yellow-300/40 dark:bg-yellow-500/25 rounded px-0.5";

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

interface HistoryEntry { book: string; chapter: number; ts: number; }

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

export default function BibleReader() {
  const navigate = useNavigate();
  const isMobile = useIsMobile();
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

  // ── Mobile bottom-nav intent listener ──────────────────────────
  const mobileNav = useMobileNav();
  useEffect(() => {
    if (!mobileNav.intent) return;
    if (mobileNav.intent === "open-study-chat") {
      setChatOpen(true);
      mobileNav.clearIntent();
    } else if (mobileNav.intent === "bible-history") {
      setHistoryOpen(true);
      mobileNav.clearIntent();
    }
  }, [mobileNav.intent]);

  // ── Derived theme styles ───────────────────────────────────────
  const themeBg =
    settings.theme === "dark" ? "bg-zinc-950 text-zinc-100" :
    settings.theme === "sepia" ? "bg-[hsl(38_45%_94%)] text-[hsl(28_30%_18%)]" :
    "bg-background text-foreground";
  const themeMuted =
    settings.theme === "dark" ? "text-zinc-400" :
    settings.theme === "sepia" ? "text-[hsl(28_20%_38%)]" :
    "text-muted-foreground";
  const fontFamily =
    settings.font === "serif"
      ? `'Iowan Old Style', 'Charter', 'Georgia', 'Cambria', serif`
      : `'Aptos', 'Inter', -apple-system, sans-serif`;
  const lineHeight = settings.spacing === "comfortable" ? 1.85 : 1.55;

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
  return (
    <div className={cn("mos-bible flex flex-col h-[calc(100dvh-9rem)] md:h-full overflow-hidden relative transition-colors", themeBg)} data-reading-theme={settings.theme}>
      {/* Floating expand-sidebar tab on desktop when collapsed */}
      {!appSidebarOpen && !isMobile && (
        <button
          type="button"
          onClick={() => setAppSidebarOpen(true)}
          className="fixed left-0 top-1/2 -translate-y-1/2 z-50 bg-background border border-border rounded-r-lg p-2 shadow-md hover:bg-accent flex items-center justify-center transition-colors"
          aria-label="Expand main sidebar"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      )}

      {/* ─── TOP BAR ─── */}
      {isMobile ? (
        <div
          className={cn(
            "flex items-center gap-2 px-3 border-b border-border/60 shrink-0 sticky top-0 z-30 backdrop-blur-md h-[52px]",
            settings.theme === "dark" ? "bg-zinc-950/85" :
            settings.theme === "sepia" ? "bg-[hsl(38_45%_94%)]/85" :
            "bg-background/85"
          )}
        >
          {/* Left: history */}
          <button
            onClick={() => setHistoryOpen(o => !o)}
            className="h-9 w-9 rounded-full hover:bg-muted flex items-center justify-center transition-colors shrink-0"
            aria-label="Reading history"
            title="Recent chapters"
          >
            <Clock className="h-4.5 w-4.5" />
          </button>

          {/* Center: book + chapter pill */}
          <div className="flex-1 flex justify-center">
            <button
              onClick={() => setNavOpen(true)}
              className="h-9 px-4 rounded-full bg-muted hover:bg-muted/70 flex items-center gap-1.5 transition-colors max-w-[60vw]"
            >
              <span className="text-sm font-semibold tracking-tight truncate">{book} {chapter}</span>
              <ChevronDown className="h-3.5 w-3.5 opacity-60 shrink-0" />
            </button>
          </div>

          {/* Right: interlinear + translation + settings */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              onClick={() => setInterlinearOn(o => !o)}
              className={cn(
                "h-9 px-2.5 rounded-full flex items-center gap-1 transition-colors text-xs font-semibold",
                interlinearOn
                  ? "bg-amber-600 text-white hover:bg-amber-700"
                  : "bg-muted text-muted-foreground hover:text-foreground"
              )}
              aria-label={`Toggle ${languageLabel} interlinear`}
              title={`${languageLabel} interlinear`}
            >
              {interlinear.loading && interlinearOn ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Languages className="h-3.5 w-3.5" />
              )}
              <span className="tracking-wider">{languageLabel.slice(0, 3).toUpperCase()}</span>
            </button>
            <button
              onClick={() => setMapOpen(true)}
              className="h-9 px-2.5 rounded-full bg-muted text-muted-foreground hover:text-foreground flex items-center gap-1 transition-colors text-xs font-semibold"
              aria-label="Where this happens"
              title="Where this happens"
            >
              <MapIcon className="h-3.5 w-3.5" />
              <span className="tracking-wider">MAP</span>
            </button>
            <button
              onClick={() => setTranslationSheetOpen(true)}
              className="h-9 px-3 rounded-full bg-muted hover:bg-muted/70 flex items-center gap-1 transition-colors"
            >
              <span className="text-xs font-semibold tracking-wider">{translation.toUpperCase()}</span>
              <ChevronDown className="h-3 w-3 opacity-60" />
            </button>
            <button
              onClick={() => setSettingsOpen(true)}
              className="h-9 w-9 rounded-full hover:bg-muted flex items-center justify-center transition-colors"
              aria-label="Reading settings"
            >
              <SettingsIcon className="h-4 w-4" />
            </button>
          </div>

          {/* History dropdown (mobile) */}
          {historyOpen && (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setHistoryOpen(false)} />
              <div className="absolute top-full left-3 mt-2 w-64 bg-popover text-popover-foreground border border-border rounded-xl shadow-elevated z-50 p-2 animate-in fade-in slide-in-from-top-2">
                <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold px-2 py-1.5">Recent</p>
                {history.length === 0 ? (
                  <p className="text-xs text-muted-foreground px-2 py-3 text-center">No history yet</p>
                ) : (
                  history.map((h, i) => (
                    <button
                      key={i}
                      onClick={() => {
                        setBook(h.book);
                        setChapter(h.chapter);
                        setHistoryOpen(false);
                      }}
                      className="w-full text-left px-2 py-2 rounded-lg hover:bg-muted text-sm transition-colors"
                    >
                      {h.book} {h.chapter}
                    </button>
                  ))
                )}
              </div>
            </>
          )}
        </div>
      ) : (
        /* ─── DESKTOP TOP BAR ─── */
        <div
          className={cn(
            "mos-bible-toolbar flex items-center gap-4 px-6 border-b border-border shrink-0 sticky top-0 z-30 backdrop-blur-md min-h-[82px] relative flex-wrap py-3",
            settings.theme === "dark" ? "bg-zinc-950/90" :
            settings.theme === "sepia" ? "bg-[hsl(38_45%_94%)]/90" :
            "bg-card/90"
          )}
        >
          {/* Book dropdown */}
          <div className="flex flex-col gap-0.5">
            <label className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground px-1">Book</label>
            <Select value={book} onValueChange={(v) => setBook(v)}>
              <SelectTrigger className="w-44 h-9 text-sm font-medium">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="max-h-80">
                {BIBLE_BOOKS.map(b => (
                  <SelectItem key={b.name} value={b.name}>{b.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Chapter dropdown */}
          <div className="flex flex-col gap-0.5">
            <label className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground px-1">Chapter</label>
            <Select value={String(chapter)} onValueChange={(v) => setChapter(Number(v))}>
              <SelectTrigger className="w-24 h-9 text-sm">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="max-h-80">
                {Array.from({ length: currentBook?.chapters || 1 }, (_, i) => i + 1).map(c => (
                  <SelectItem key={c} value={String(c)}>{c}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Verse dropdown — scrolls to verse on select */}
          <div className="flex flex-col gap-0.5">
            <label className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground px-1">Verse</label>
            <Select
              value={selectedVerseNum ? String(selectedVerseNum) : ""}
              onValueChange={(v) => {
                const num = Number(v);
                if (!num) return;
                setSelectedVerseRef(`${book} ${chapter}:${num}`);
                setPendingScrollVerse(num);
              }}
              disabled={isLoading || verses.length === 0}
            >
              <SelectTrigger className="w-24 h-9 text-sm">
                <SelectValue placeholder="—" />
              </SelectTrigger>
              <SelectContent className="max-h-80">
                {verses.map(v => (
                  <SelectItem key={v.verse} value={String(v.verse)}>{v.verse}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Translation dropdown */}
          <div className="flex flex-col gap-0.5">
            <label className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground px-1">Version</label>
            <Select value={translation} onValueChange={(v) => setTranslation(v as TranslationId)}>
              <SelectTrigger className="w-40 h-9 text-sm font-medium">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {TRANSLATIONS.map(t => (
                  <SelectItem key={t.id} value={t.id}>{t.id.toUpperCase()} — {t.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Greek/Hebrew interlinear toggle — sits with the reading controls, after Version */}
          <div className="flex flex-col gap-0.5">
            <label className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground px-1">Original</label>
            <button
              onClick={() => setInterlinearOn(o => !o)}
              className={cn(
                "h-9 px-3 rounded-md flex items-center gap-1.5 text-xs font-medium transition-colors",
                interlinearOn
                  ? "bg-amber-600 text-white hover:bg-amber-700"
                  : "bg-muted text-muted-foreground hover:text-foreground"
              )}
              title={`${languageLabel} interlinear`}
            >
              {(interlinear.loading || interlinear.generating) && interlinearOn ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Languages className="h-4 w-4" />
              )}
              <span>{interlinearOn ? `${languageLabel} ON` : languageLabel}</span>
            </button>
          </div>

          {/* Where the chapter happens — beside the original-language toggle,
              because both answer "what am I actually looking at here". */}
          <div className="flex flex-col gap-0.5">
            <label className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground px-1">Place</label>
            <button
              onClick={() => setMapOpen(true)}
              className="h-9 px-3 rounded-md flex items-center gap-1.5 text-xs font-medium bg-muted text-muted-foreground hover:text-foreground transition-colors"
              title="Where this happens"
            >
              <MapIcon className="h-4 w-4" />
              <span>Map</span>
            </button>
          </div>

          {/* Spacer */}
          <div className="flex-1" />

          {/* Right cluster: notes + history + settings */}
          <div className="flex items-end gap-1.5 pb-px">
            <Button

              variant="outline"
              size="sm"
              onClick={() => navigate(`/notes?ref=${encodeURIComponent(`${book} ${chapter}`)}`)}
              className="h-9 gap-1.5"
              title="Open notes & workspace"
            >
              <PenLine className="h-4 w-4" />
              <span className="text-xs font-medium">Notes & Workspace</span>
            </Button>
            <button
              onClick={() => setHistoryOpen(o => !o)}
              className="h-9 w-9 rounded-md hover:bg-muted flex items-center justify-center transition-colors"
              aria-label="Reading history"
              title="Recent chapters"
            >
              <Clock className="h-4 w-4" />
            </button>
            <button
              onClick={() => setSettingsOpen(true)}
              className="h-9 w-9 rounded-md hover:bg-muted flex items-center justify-center transition-colors"
              aria-label="Reading settings"
              title="Reading settings"
            >
              <SettingsIcon className="h-4 w-4" />
            </button>
          </div>

          {/* History dropdown (desktop) */}
          {historyOpen && (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setHistoryOpen(false)} />
              <div className="absolute top-full right-6 mt-2 w-64 bg-popover text-popover-foreground border border-border rounded-xl shadow-elevated z-50 p-2 animate-in fade-in slide-in-from-top-2">
                <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold px-2 py-1.5">Recent</p>
                {history.length === 0 ? (
                  <p className="text-xs text-muted-foreground px-2 py-3 text-center">No history yet</p>
                ) : (
                  history.map((h, i) => (
                    <button
                      key={i}
                      onClick={() => {
                        setBook(h.book);
                        setChapter(h.chapter);
                        setHistoryOpen(false);
                      }}
                      className="w-full text-left px-2 py-2 rounded-lg hover:bg-muted text-sm transition-colors"
                    >
                      {h.book} {h.chapter}
                    </button>
                  ))
                )}
              </div>
            </>
          )}
        </div>
      )}

      {/* ─── MAIN AREA: scripture + (desktop) docked chat ─── */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
      <div
        ref={scrollRef}
        id="bible-scroll-container"
        data-bible-scroll="true"
        className="bible-text-container flex-1 overflow-y-auto min-w-0"
      >
        <article
          ref={proseRef}
          className={cn(
            "mos-bible-text mx-auto",
            isMobile ? "px-5 py-8 max-w-full" : "px-12 py-14 max-w-4xl"
          )}
          style={{
            fontFamily,
            fontSize: `${settings.fontSize}px`,
            lineHeight,
          }}
        >
          {/* Chapter heading */}
          <header className="mos-chapter-heading mb-10 pb-7 border-b border-current/10">
            <p className={cn("text-[11px] uppercase tracking-[0.2em] font-semibold", themeMuted)}>
              {TRANSLATIONS.find(t => t.id === translation)?.name}
            </p>
            <h1
              className="font-normal tracking-tight mt-3"
              style={{ fontFamily, fontSize: `${Math.max(28, settings.fontSize * 1.7)}px`, lineHeight: 1.15 }}
            >
              {book} {chapter}
            </h1>
          </header>

          {/* Selection toolbar */}
          {selection && (
            <VerseSelectionToolbar
              position={selection.position}
              onHighlight={handleHighlightSelection}
              onAddNote={() => setShowAddNoteModal(true)}
              onCopy={handleCopySelection}
              onShare={handleShareSelection}
              onStudy={handleStudySelection}
            />
          )}

          {/* Add-to-notes modal flow (re-uses the existing component) */}
          {showAddNoteModal && selection && (
            <SelectionNotePopup
              selectedText={selection.text}
              position={{ top: -9999, left: -9999 }}
              source="bible_reader"
              sourceReference={`${book} ${chapter}`}
              onClose={() => { setShowAddNoteModal(false); clearSelection(); }}
            />
          )}

          {/* Body */}
          {isLoading ? (
            <SkeletonScripture themeMuted={themeMuted} />
          ) : error ? (
            <div className="text-center py-16 space-y-3">
              <BookOpen className={cn("h-10 w-10 mx-auto opacity-30")} />
              {/* Show what actually went wrong. The Bible API layer returns
                  readable text ("The Bible service is busy right now…"), and
                  discarding it for a generic line told the reader nothing. */}
              <p className={cn("text-sm", themeMuted)}>
                {error || "Could not load this chapter."}
              </p>
              <Button variant="outline" size="sm" onClick={() => reloadChapter()}>Retry</Button>
            </div>
          ) : (
            <div className="prose-scripture">
              <p className="m-0">
                {/* Drop cap = chapter number */}
                <span
                  className="float-left mr-3 mt-1 font-bold text-accent"
                  style={{
                    fontFamily,
                    fontSize: `${settings.fontSize * 3.6}px`,
                    lineHeight: 0.85,
                    letterSpacing: "-0.03em",
                  }}
                >
                  {chapter}
                </span>
                {verses.map((verse) => {
                  const isSelected = selectedVerseNum === verse.verse;
                  const isHighlighted = highlights[verse.verse];
                  const ilVerse = interlinear.versesById[verse.verse];
                  const showInterlinear = interlinearOn && !interlinear.loading && ilVerse && ilVerse.words.length > 0;

                  return (
                    <span
                      key={verse.verse}
                      id={`verse-${verse.verse}`}
                      data-verse={verse.verse}
                      data-chapter={chapter}
                      data-book={book}
                      onClick={() => selectVerse(verse)}
                      className={cn(
                        "verse-text",
                        `verse-${verse.verse}`,
                        "cursor-pointer transition-colors",
                        showInterlinear && "block leading-relaxed my-3",
                        isHighlighted && HIGHLIGHT_CLASS,
                        isSelected && "ring-1 ring-accent/40 rounded px-0.5"
                      )}
                    >
                      <sup className="text-accent font-bold mr-1 select-none" style={{ fontSize: "11px", lineHeight: 1, top: "-0.6em", position: "relative" }}>
                        {verse.verse}
                      </sup>
                      {showInterlinear ? (
                        <>
                          {ilVerse!.words.map((w, i) => {
                            const englishRaw = (w.english_word ?? "").trim();
                            if (!englishRaw) return null;
                            const lower = englishRaw.toLowerCase().replace(/[^a-z']/g, "");
                            const showStrongs = !!w.strongs_number && !INTERLINEAR_SKIP_WORDS.has(lower);

                            if (!showStrongs) {
                              return <span key={i}>{englishRaw} </span>;
                            }
                            return (
                              <span key={i} style={{ whiteSpace: "nowrap" }}>
                                {englishRaw}
                                <sup
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
                                    setActiveWord({
                                      word: w,
                                      verseRef: `${book} ${chapter}:${verse.verse}`,
                                      rect,
                                    });
                                  }}
                                  className="font-mono cursor-pointer hover:opacity-80"
                                  style={{ fontSize: "0.65em", color: "hsl(var(--accent))", marginLeft: "2px" }}
                                >
                                  {w.strongs_number}
                                </sup>
                                {" "}
                              </span>
                            );
                          })}
                        </>
                      ) : (
                        <span>{verse.text.trim()}</span>
                      )}
                      {!showInterlinear && " "}
                    </span>
                  );
                })}
              </p>
            </div>
          )}

          {/* Chapter navigation */}
          <nav className="flex items-center justify-between gap-3 mt-12 pt-6 border-t border-border/40">
            <button
              onClick={goPrev}
              disabled={chapter <= 1}
              className={cn(
                "flex items-center gap-1.5 h-11 px-4 rounded-full text-sm font-medium transition-colors disabled:opacity-30",
                "bg-muted hover:bg-muted/70"
              )}
            >
              <ChevronLeft className="h-4 w-4" /> Previous
            </button>
            <span className={cn("text-xs tabular-nums font-medium", themeMuted)}>
              {chapter} / {currentBook?.chapters || "?"}
            </span>
            <button
              onClick={goNext}
              disabled={chapter >= (currentBook?.chapters || 1)}
              className={cn(
                "flex items-center gap-1.5 h-11 px-4 rounded-full text-sm font-medium transition-colors disabled:opacity-30",
                "bg-muted hover:bg-muted/70"
              )}
            >
              Next <ChevronRight className="h-4 w-4" />
            </button>
          </nav>
        </article>
      </div>

      {/* ─── DESKTOP DOCKED STUDY CHAT (always visible on >=md) ─── */}
      {!isMobile && (
        <aside className="w-[380px] xl:w-[420px] shrink-0 border-l border-border bg-card flex flex-col min-h-0">
          <StudyChatPanel
            variant="desktop"
            context={chatContext}
            quickActions={quickActions}
            autoSendQuickActions
          />
        </aside>
      )}
      </div>

      {/* ─── FLOATING ACTION BUTTONS (mobile only — desktop uses top-bar Notes button) ─── */}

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
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-30 bg-popover border border-border rounded-lg shadow-elevated px-4 py-2.5 text-xs text-muted-foreground max-w-sm text-center flex items-center gap-2">
          <Loader2 className="h-3.5 w-3.5 animate-spin text-amber-600" />
          <span>Generating {languageLabel} interlinear for {book} {chapter}…</span>
        </div>
      )}

      {/* Interlinear failed (rare — only after generation attempt) */}
      {interlinearOn && !interlinear.loading && !interlinear.generating && !interlinear.hasData && verses.length > 0 && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-30 bg-popover border border-border rounded-lg shadow-elevated px-4 py-2 text-xs text-muted-foreground max-w-sm text-center">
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

      {/* Study chat — mobile bottom sheet only (desktop has docked panel above) */}
      {chatOpen && isMobile && (
        <div
          className="fixed inset-0 z-50 bg-black/60 animate-in fade-in"
          onClick={() => setChatOpen(false)}
        >
          <div
            className="absolute bg-card shadow-2xl flex flex-col overflow-hidden animate-in inset-x-0 bottom-0 h-[75vh] rounded-t-2xl slide-in-from-bottom"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-center pt-2 pb-1 shrink-0">
              <div className="h-1 w-10 rounded-full bg-muted-foreground/30" />
            </div>
            <div className="flex-1 min-h-0">
              <StudyChatPanel
                variant="mobile"
                context={chatContext}
                quickActions={quickActions}
                autoSendQuickActions
                onClose={() => setChatOpen(false)}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Sub-components ─────────────────────────────────────────────

function FloatingFab({
  children, onClick, isMobile, ...rest
}: { children: React.ReactNode; onClick: () => void; isMobile: boolean } & React.HTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "rounded-full bg-accent text-accent-foreground shadow-elevated flex items-center justify-center transition-all hover:scale-105 active:scale-95",
        isMobile ? "h-13 w-13" : "h-11 w-11"
      )}
      style={isMobile ? { height: 52, width: 52 } : { height: 44, width: 44 }}
      {...rest}
    >
      {children}
    </button>
  );
}

function SkeletonScripture({ themeMuted }: { themeMuted: string }) {
  return (
    <div className="space-y-3 animate-pulse">
      {Array.from({ length: 10 }, (_, i) => (
        <div key={i} className="space-y-2">
          <div className="h-4 rounded bg-muted/60" style={{ width: `${70 + Math.random() * 25}%` }} />
          <div className="h-4 rounded bg-muted/60" style={{ width: `${55 + Math.random() * 30}%` }} />
        </div>
      ))}
      <div className="flex items-center gap-2 justify-center pt-4">
        <Loader2 className="h-3.5 w-3.5 animate-spin opacity-60" />
        <span className={cn("text-xs", themeMuted)}>Loading scripture…</span>
      </div>
    </div>
  );
}
