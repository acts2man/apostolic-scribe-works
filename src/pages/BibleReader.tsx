import { useState, useCallback, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  BookOpen, Search, Bookmark, Highlighter, StickyNote, Columns,
  ChevronLeft, ChevronRight, Mic, Loader2, Minus, Plus, PanelRight,
  X, Copy, Check, ChevronDown,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { BIBLE_BOOKS, TRANSLATIONS, CROSS_REFERENCES, type TranslationId, searchBible, searchBibleKeyword, type BibleVerse, type BibleSearchResult } from "@/services/bibleApi";
import { useBibleReader } from "@/hooks/useBibleReader";
import StudyPanel from "@/components/bible/StudyPanel";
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
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [showSearch, setShowSearch] = useState(false);
  const [showCompare, setShowCompare] = useState(false);
  const [showStudyPanel, setShowStudyPanel] = useState(false);
  const [selectedVerse, setSelectedVerse] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<BibleSearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [fontSize, setFontSize] = useState(16);
  const [copied, setCopied] = useState<number | null>(null);
  const [showBookPicker, setShowBookPicker] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const currentBook = BIBLE_BOOKS.find(b => b.name === book);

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

  const handleSearch = async () => {
    if (!searchQuery.trim()) return;
    setIsSearching(true);
    try {
      // Check if query looks like a Bible reference (e.g. "John 3:16", "Acts 2", "1 Cor 13:4-7")
      const refPattern = /^(\d?\s?[a-zA-Z]+(?:\s[a-zA-Z]+)?)\s+\d+/i;
      if (refPattern.test(searchQuery.trim())) {
        const data = await searchBible(searchQuery, translation);
        setSearchResults(
          (data.verses || []).map(v => ({
            book_name: v.book_name,
            chapter: v.chapter,
            verse: v.verse,
            text: v.text,
          }))
        );
      } else {
        // Full-Bible keyword search
        const results = await searchBibleKeyword(searchQuery, translation);
        setSearchResults(results);
        if (results.length === 0) {
          toast.info("No verses found matching that keyword");
        }
      }
    } catch {
      toast.error("Search failed. Try again or use a reference like 'John 3:16'");
      setSearchResults([]);
    } finally {
      setIsSearching(false);
    }
  };

  const handleSaveNote = (key: string, text: string) => {
    setNotes(prev => ({ ...prev, [key]: text }));
    toast.success("Note saved");
  };

  const handleNavigateRef = (ref: string) => {
    // Parse reference like "Acts 2:38" → book="Acts", chapter=2
    const match = ref.match(/^(\d?\s?\w+(?:\s\w+)?)\s+(\d+)/);
    if (match) {
      setBook(match[1]);
      setChapter(Number(match[2]));
      setShowStudyPanel(false);
    }
  };

  const selectVerse = (verseNum: number) => {
    setSelectedVerse(prev => prev === verseNum ? null : verseNum);
    if (!showStudyPanel) setShowStudyPanel(true);
  };

  return (
    <div className="flex h-[calc(100vh-3.5rem)]">
      {/* Main content area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Toolbar */}
        <div className="flex flex-wrap items-center gap-2 p-3 border-b border-border bg-card backdrop-blur-sm relative z-30">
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
          <Button variant={showSearch ? "secondary" : "ghost"} size="icon" className="h-9 w-9" onClick={() => setShowSearch(!showSearch)}>
            <Search className="h-4 w-4" />
          </Button>
          <Button variant={showCompare ? "secondary" : "ghost"} size="icon" className="h-9 w-9" onClick={() => setShowCompare(!showCompare)}>
            <Columns className="h-4 w-4" />
          </Button>
          <Button variant={showStudyPanel ? "secondary" : "ghost"} size="icon" className="h-9 w-9" onClick={() => setShowStudyPanel(!showStudyPanel)}>
            <PanelRight className="h-4 w-4" />
          </Button>
        </div>

        {/* Search bar */}
        {showSearch && (
          <div className="p-3 border-b border-border bg-card/30 animate-fade-in">
            <div className="flex gap-2 max-w-lg">
              <Input
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Search by reference (John 3:16) or keyword..."
                className="text-sm"
                onKeyDown={e => e.key === "Enter" && handleSearch()}
              />
              <Button size="sm" onClick={handleSearch} disabled={isSearching} className="gap-1.5">
                {isSearching ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Search className="h-3.5 w-3.5" />}
                Search
              </Button>
            </div>
            {searchResults.length > 0 && (
              <div className="mt-3 space-y-2 max-h-48 overflow-auto">
                {searchResults.map((v, i) => (
                  <button
                    key={i}
                    onClick={() => {
                      setBook(v.book_name);
                      setChapter(v.chapter);
                      setShowSearch(false);
                      setSearchResults([]);
                    }}
                    className="w-full text-left glass-card p-2.5 hover:border-accent/30 transition-colors"
                  >
                    <span className="text-xs font-semibold text-accent">{v.book_name} {v.chapter}:{v.verse}</span>
                    <p className="text-xs text-foreground mt-0.5 line-clamp-1">{v.text.trim()}</p>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Compare translation selector */}
        {showCompare && (
          <div className="px-3 py-2 border-b border-border bg-muted/30 flex items-center gap-2 animate-fade-in">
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
          <div className="max-w-[1200px] mx-auto">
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
                  const hasNote = notes[`${book} ${chapter}:${idx}`];

                  return (
                    <div
                      key={idx}
                      className={`group relative py-0.5 rounded-sm transition-colors ${isSelected ? "bg-accent/8" : ""}`}
                    >
                      <span
                        className={`inline rounded px-0.5 cursor-pointer ${hasHighlight ? HIGHLIGHT_COLORS[highlights[idx]].class : ""}`}
                        onClick={() => selectVerse(idx)}
                      >
                        <sup className="text-[0.65em] font-bold text-accent mr-1 select-none">{idx}</sup>
                        <span className="text-foreground leading-[1.9]">{verse.text.trim()}</span>
                      </span>

                      {/* Inline actions */}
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

                      {/* Note indicator */}
                      {hasNote && (
                        <div className="ml-6 mt-1 mb-2 text-xs text-muted-foreground bg-accent/5 rounded px-2.5 py-1.5 border-l-2 border-accent/30">
                          {hasNote}
                        </div>
                      )}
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

      {/* Study Panel */}
      {showStudyPanel && (
        <div className="w-80 shrink-0 border-l border-border">
          <StudyPanel
            book={book}
            chapter={chapter}
            selectedVerse={selectedVerse}
            notes={notes}
            onSaveNote={handleSaveNote}
            onClose={() => setShowStudyPanel(false)}
            onNavigateRef={handleNavigateRef}
          />
        </div>
      )}
    </div>
  );
}
