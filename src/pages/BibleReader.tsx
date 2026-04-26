import { useState, useCallback, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  BookOpen, Bookmark, Highlighter, Columns,
  ChevronLeft, ChevronRight, Mic, Loader2, Minus, Plus,
  Copy, Check, ChevronDown, MessageSquare,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useSidebar } from "@/components/ui/sidebar";
import { BIBLE_BOOKS, TRANSLATIONS, type TranslationId, type BibleVerse } from "@/services/bibleApi";
import { useBibleReader } from "@/hooks/useBibleReader";
import StudyChatPanel, { type StudyChatContext, type QuickAction } from "@/components/study-engine/StudyChatPanel";
import { SelectionNotePopup, useContainerSelection } from "@/components/notes/SelectionNotePopup";
import { toast } from "sonner";

const HIGHLIGHT_COLORS = [
  { name: "Yellow", class: "bg-yellow-300/40 dark:bg-yellow-500/25" },
  { name: "Blue", class: "bg-blue-300/40 dark:bg-blue-500/25" },
  { name: "Green", class: "bg-green-300/40 dark:bg-green-500/25" },
  { name: "Pink", class: "bg-pink-300/40 dark:bg-pink-500/25" },
  { name: "Purple", class: "bg-purple-300/40 dark:bg-purple-500/25" },
];

const OT_BOOKS = BIBLE_BOOKS.filter(b => b.testament === "OT");
const NT_BOOKS = BIBLE_BOOKS.filter(b => b.testament === "NT");

export default function BibleReader() {
  const navigate = useNavigate();
  const {
    book, chapter, translation, verses, isLoading, error,
    setBook, setChapter, setTranslation, navigateChapter,
    compareTranslation, setCompareTranslation, compareVerses, isCompareLoading, loadCompare,
  } = useBibleReader();

  const [highlights, setHighlights] = useState<Record<number, number>>({});
  const [bookmarks, setBookmarks] = useState<Set<number>>(new Set());
  const [showCompare, setShowCompare] = useState(false);
  const [selectedVerse, setSelectedVerse] = useState<number | null>(null);
  const [fontSize, setFontSize] = useState(16);
  const [copied, setCopied] = useState<number | null>(null);
  const [showBookPicker, setShowBookPicker] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(true);
  const scrollRef = useRef<HTMLDivElement>(null);
  const primaryColRef = useRef<HTMLDivElement>(null);
  const { selection: readerSelection, clear: clearReaderSelection } = useContainerSelection(primaryColRef);

  const currentBook = BIBLE_BOOKS.find(b => b.name === book);

  // Auto-collapse main app sidebar on entry; restore on leave.
  const { setOpen: setAppSidebarOpen, open: appSidebarOpen } = useSidebar();
  const wasOpenRef = useRef<boolean>(appSidebarOpen);
  useEffect(() => {
    wasOpenRef.current = appSidebarOpen;
    setAppSidebarOpen(false);
    return () => {
      // Restore on unmount
      setAppSidebarOpen(true);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Load compare when toggled
  useEffect(() => {
    if (showCompare) loadCompare();
  }, [showCompare, loadCompare]);

  // Scroll to top on chapter change
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0, behavior: "smooth" });
  }, [book, chapter]);

  const toggleHighlight = (idx: number) => {
    setHighlights(prev => {
      const next = { ...prev };
      if (idx in next) {
        const c = (next[idx] + 1) % (HIGHLIGHT_COLORS.length + 1);
        if (c === HIGHLIGHT_COLORS.length) delete next[idx];
        else next[idx] = c;
      } else {
        next[idx] = 0;
      }
      return next;
    });
  };

  const toggleBookmark = (idx: number) => {
    setBookmarks(prev => {
      const next = new Set(prev);
      next.has(idx) ? next.delete(idx) : next.add(idx);
      return next;
    });
    toast.success(bookmarks.has(idx) ? "Bookmark removed" : "Verse bookmarked");
  };

  const copyVerse = (verse: BibleVerse) => {
    const text = `${verse.text.trim()} — ${book} ${chapter}:${verse.verse} (${translation.toUpperCase()})`;
    navigator.clipboard.writeText(text);
    setCopied(verse.verse);
    setTimeout(() => setCopied(null), 2000);
    toast.success("Verse copied");
  };

  const selectVerse = useCallback((verseNum: number) => {
    setSelectedVerse(prev => prev === verseNum ? null : verseNum);
    setIsChatOpen(true);
  }, []);

  const verseRef = selectedVerse !== null ? `${book} ${chapter}:${selectedVerse}` : null;
  const selectedVerseText = selectedVerse !== null
    ? verses.find(v => v.verse === selectedVerse)?.text?.trim()
    : undefined;

  const chatContext: StudyChatContext = {
    book,
    chapter,
    ...(verseRef ? { verse_reference: verseRef } : {}),
    ...(selectedVerseText ? { verse_text: selectedVerseText } : {}),
  };

  const quickActions: QuickAction[] = verseRef
    ? [
        { label: "Smart Insights", prompt: `Give me smart insights on ${verseRef}: meaning, key words, governing truth, and what most readers miss.` },
        { label: "Cross-References", prompt: `Give me the most important cross-references for ${verseRef} and explain how each one connects.` },
        { label: "Greek / Hebrew", prompt: `Give me the original-language word study for ${verseRef} — the key Greek or Hebrew words, their meaning, and why they matter here.` },
        { label: "Commentary", prompt: `Give me Apostolic commentary on ${verseRef} — what is being said, what's at stake, and the doctrinal weight of it.` },
        { label: "Context", prompt: `Explain the surrounding context of ${verseRef} — what comes before, what comes after, and why this verse sits where it does.` },
      ]
    : [
        { label: "Chapter Summary", prompt: `Give me a summary of ${book} ${chapter} — the flow, the key moves, and what God is revealing.` },
        { label: "Cross-References", prompt: `Give me the most important cross-references for ${book} ${chapter}.` },
        { label: "Themes", prompt: `What are the main theological themes running through ${book} ${chapter}?` },
      ];

  return (
    <div className="flex h-[calc(100vh-3.5rem)] bg-background overflow-hidden relative">
      {/* Floating expand button for MAIN APP sidebar (when collapsed) */}
      {!appSidebarOpen && (
        <button
          type="button"
          onClick={() => setAppSidebarOpen(true)}
          className="fixed left-0 top-1/2 -translate-y-1/2 z-50 bg-background border border-border rounded-r-lg p-2 shadow-md hover:bg-accent flex items-center justify-center transition-colors"
          aria-label="Expand main sidebar"
          title="Expand main sidebar"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      )}

      {/* Main reader area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Toolbar */}
        <div className="flex flex-wrap items-center gap-2 p-3 border-b border-border bg-card backdrop-blur-sm relative z-30 shrink-0">
          {/* Book picker */}
          <div className="relative">
            <Button
              variant="outline"
              size="sm"
              className="w-40 justify-between text-sm"
              onClick={() => setShowBookPicker(!showBookPicker)}
            >
              {book}
              <ChevronDown className="h-3.5 w-3.5 ml-1 text-muted-foreground" />
            </Button>
            {showBookPicker && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setShowBookPicker(false)} />
                <div className="absolute top-full left-0 mt-1 z-50 w-[340px] border border-border rounded-xl shadow-xl p-3 max-h-[400px] overflow-auto animate-fade-in" style={{ opacity: 1, background: 'hsl(var(--background))' }}>
                  <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">Old Testament</p>
                  <div className="grid grid-cols-4 gap-1 mb-3">
                    {OT_BOOKS.map(b => (
                      <button
                        key={b.name}
                        onClick={() => { setBook(b.name); setShowBookPicker(false); }}
                        className={`text-xs px-2 py-1.5 rounded-md text-left truncate transition-colors ${b.name === book ? "bg-accent text-accent-foreground font-medium" : "hover:bg-muted text-foreground"}`}
                      >
                        {b.abbr}
                      </button>
                    ))}
                  </div>
                  <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">New Testament</p>
                  <div className="grid grid-cols-4 gap-1">
                    {NT_BOOKS.map(b => (
                      <button
                        key={b.name}
                        onClick={() => { setBook(b.name); setShowBookPicker(false); }}
                        className={`text-xs px-2 py-1.5 rounded-md text-left truncate transition-colors ${b.name === book ? "bg-accent text-accent-foreground font-medium" : "hover:bg-muted text-foreground"}`}
                      >
                        {b.abbr}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Chapter selector */}
          <Select value={String(chapter)} onValueChange={v => setChapter(Number(v))}>
            <SelectTrigger className="w-20 h-9"><SelectValue /></SelectTrigger>
            <SelectContent className="max-h-60">
              {Array.from({ length: currentBook?.chapters || 1 }, (_, i) => (
                <SelectItem key={i + 1} value={String(i + 1)}>{i + 1}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Translation */}
          <Select value={translation} onValueChange={v => setTranslation(v as TranslationId)}>
            <SelectTrigger className="w-24 h-9"><SelectValue /></SelectTrigger>
            <SelectContent>
              {TRANSLATIONS.map(t => (
                <SelectItem key={t.id} value={t.id}>{t.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          <div className="flex-1" />

          {/* Font size */}
          <div className="flex items-center gap-1 border border-border rounded-lg px-1">
            <button onClick={() => setFontSize(s => Math.max(12, s - 1))} className="p-1 hover:bg-muted rounded transition-colors">
              <Minus className="h-3 w-3 text-muted-foreground" />
            </button>
            <span className="text-[10px] text-muted-foreground w-6 text-center tabular-nums">{fontSize}</span>
            <button onClick={() => setFontSize(s => Math.min(24, s + 1))} className="p-1 hover:bg-muted rounded transition-colors">
              <Plus className="h-3 w-3 text-muted-foreground" />
            </button>
          </div>

          <Button
            variant="outline"
            size="sm"
            className="gap-1.5 h-9"
            onClick={() => navigate(`/sermons?start=scripture&scripture=${encodeURIComponent(`${book} ${chapter}`)}`)}
          >
            <Mic className="h-3.5 w-3.5" /> Build Sermon
          </Button>
          <Button variant={showCompare ? "secondary" : "ghost"} size="icon" className="h-9 w-9" onClick={() => setShowCompare(!showCompare)} title="Compare translations">
            <Columns className="h-4 w-4" />
          </Button>
        </div>

        {/* Compare translation selector */}
        {showCompare && (
          <div className="px-3 py-2 border-b border-border bg-muted/30 flex items-center gap-2 animate-fade-in shrink-0">
            <span className="text-xs text-muted-foreground">Compare with:</span>
            <Select value={compareTranslation} onValueChange={v => setCompareTranslation(v as TranslationId)}>
              <SelectTrigger className="w-24 h-8"><SelectValue /></SelectTrigger>
              <SelectContent>
                {TRANSLATIONS.filter(t => t.id !== translation).map(t => (
                  <SelectItem key={t.id} value={t.id}>{t.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        {/* Reader area */}
        <div ref={scrollRef} className={`flex-1 overflow-auto ${showCompare ? "grid grid-cols-2 divide-x divide-border" : ""}`}>
          {/* Primary column */}
          <div ref={primaryColRef} className="max-w-3xl mx-auto px-4 sm:px-8 py-8">
            {readerSelection && (
              <SelectionNotePopup
                selectedText={readerSelection.text}
                position={readerSelection.position}
                source="bible_reader"
                sourceReference={`${book} ${chapter}`}
                onClose={clearReaderSelection}
              />
            )}
            <div className="mb-6">
              <h2 className="font-display text-2xl md:text-3xl font-bold text-foreground tracking-tight">
                {book} {chapter}
              </h2>
              <p className="text-xs text-muted-foreground mt-1">
                {TRANSLATIONS.find(t => t.id === translation)?.name}
              </p>
            </div>

            {isLoading ? (
              <div className="space-y-3 animate-fade-in">
                {Array.from({ length: 12 }, (_, i) => (
                  <div key={i} className="flex gap-3">
                    <div className="w-5 h-4 rounded skeleton-shimmer shrink-0 mt-1" />
                    <div className="flex-1 space-y-1.5">
                      <div className="h-4 rounded skeleton-shimmer" style={{ width: `${60 + Math.random() * 40}%` }} />
                      {Math.random() > 0.5 && <div className="h-4 rounded skeleton-shimmer" style={{ width: `${40 + Math.random() * 30}%` }} />}
                    </div>
                  </div>
                ))}
              </div>
            ) : error ? (
              <div className="text-center py-12 space-y-3 animate-fade-in">
                <BookOpen className="h-10 w-10 text-muted-foreground/30 mx-auto" />
                <p className="text-sm text-muted-foreground">Could not load this chapter. Please try again.</p>
                <Button variant="outline" size="sm" onClick={() => window.location.reload()}>Retry</Button>
              </div>
            ) : (
              <div className="space-y-0.5 animate-fade-in" style={{ fontSize: `${fontSize}px` }}>
                {verses.map((verse) => {
                  const idx = verse.verse;
                  const isSelected = selectedVerse === idx;
                  const hasHighlight = idx in highlights;

                  return (
                    <div
                      key={idx}
                      className={`group relative py-0.5 rounded-sm transition-colors ${isSelected ? "bg-accent/10 ring-1 ring-accent/30" : ""}`}
                    >
                      <span
                        className={`inline rounded px-0.5 cursor-pointer ${hasHighlight ? HIGHLIGHT_COLORS[highlights[idx]].class : ""}`}
                        onClick={() => selectVerse(idx)}
                      >
                        <sup className="text-[0.65em] font-bold text-accent mr-1 select-none">{idx}</sup>
                        <span className="text-foreground leading-[1.9]">{verse.text.trim()}</span>
                      </span>

                      <span className="inline-flex ml-1.5 opacity-0 group-hover:opacity-100 transition-opacity duration-150 gap-0.5 align-middle">
                        <button onClick={() => toggleHighlight(idx)} className="p-1 hover:bg-muted rounded transition-colors" title="Highlight">
                          <Highlighter className="h-3 w-3 text-muted-foreground" />
                        </button>
                        <button onClick={() => toggleBookmark(idx)} className="p-1 hover:bg-muted rounded transition-colors" title="Bookmark">
                          <Bookmark className={`h-3 w-3 ${bookmarks.has(idx) ? "text-accent fill-accent" : "text-muted-foreground"}`} />
                        </button>
                        <button onClick={() => copyVerse(verse)} className="p-1 hover:bg-muted rounded transition-colors" title="Copy">
                          {copied === idx ? <Check className="h-3 w-3 text-accent" /> : <Copy className="h-3 w-3 text-muted-foreground" />}
                        </button>
                      </span>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Chapter navigation */}
            <div className="flex items-center justify-between mt-10 pt-6 border-t border-border">
              <Button
                variant="ghost"
                onClick={() => navigateChapter("prev", currentBook?.chapters || 1)}
                disabled={chapter <= 1}
                className="gap-1.5"
              >
                <ChevronLeft className="h-4 w-4" /> Previous
              </Button>
              <span className="text-sm text-muted-foreground font-medium tabular-nums">
                Chapter {chapter} of {currentBook?.chapters || "?"}
              </span>
              <Button
                variant="ghost"
                onClick={() => navigateChapter("next", currentBook?.chapters || 1)}
                disabled={chapter >= (currentBook?.chapters || 1)}
                className="gap-1.5"
              >
                Next <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* Compare column */}
          {showCompare && (
            <div className="p-6 lg:p-8 max-w-3xl overflow-auto">
              <div className="mb-6">
                <h2 className="font-display text-2xl md:text-3xl font-bold text-foreground tracking-tight">
                  {book} {chapter}
                </h2>
                <p className="text-xs text-muted-foreground mt-1">
                  {TRANSLATIONS.find(t => t.id === compareTranslation)?.name}
                </p>
              </div>
              {isCompareLoading ? (
                <div className="space-y-3">
                  {Array.from({ length: 8 }, (_, i) => (
                    <div key={i} className="h-5 rounded skeleton-shimmer" style={{ width: `${50 + Math.random() * 40}%` }} />
                  ))}
                </div>
              ) : (
                <div className="space-y-0.5" style={{ fontSize: `${fontSize}px` }}>
                  {compareVerses.map(verse => (
                    <p key={verse.verse} className="text-foreground leading-[1.9] py-0.5">
                      <sup className="text-[0.65em] font-bold text-accent mr-1">{verse.verse}</sup>
                      {verse.text.trim()}
                    </p>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* RIGHT — Study Chat */}
      {isChatOpen && (
        <StudyChatPanel
          context={chatContext}
          quickActions={quickActions}
          autoSendQuickActions
          onClose={() => setIsChatOpen(false)}
        />
      )}

      {/* Floating tab to re-open chat when collapsed */}
      {!isChatOpen && (
        <button
          type="button"
          onClick={() => setIsChatOpen(true)}
          className="hidden lg:flex fixed right-0 top-1/2 -translate-y-1/2 z-50 bg-background border border-border rounded-l-lg px-2 py-2 shadow-md hover:bg-accent items-center gap-1.5 text-xs transition-colors"
          aria-label="Open study chat"
          title="Open study chat"
        >
          <MessageSquare className="h-4 w-4" />
          <span>Chat</span>
        </button>
      )}
    </div>
  );
}
