import { useState, useRef, useMemo, useEffect, useCallback } from "react";
import {
  BookOpen, Search, Layers, Map, Link2, Palette, User,
  Save, Loader2, ArrowRight, Copy, Menu, StickyNote, MessageSquare,
  ChevronLeft, ChevronRight, Highlighter, Bookmark, Columns, Minus, Plus,
  ChevronDown, Check, PanelLeft,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { useSidebar } from "@/components/ui/sidebar";

import PremiumPromptInput from "@/components/ui/premium-prompt-input";
import { useStudyEngine, StudyMode, OutputStyle } from "@/hooks/useStudyEngine";
import { useStudyNotes, HighlightColor } from "@/hooks/useStudyNotes";
import { useBibleReader } from "@/hooks/useBibleReader";
import { BIBLE_BOOKS, TRANSLATIONS, type TranslationId, type BibleVerse } from "@/services/bibleApi";
import StudyResults from "@/components/study-engine/StudyResults";
import StudyEngineSidebar from "@/components/study-engine/StudyEngineSidebar";
import StudyNotesPanel from "@/components/study-engine/StudyNotesPanel";
import SmartInsightsPanel from "@/components/study-engine/SmartInsightsPanel";
import SmartSearchPanel from "@/components/study-engine/SmartSearchPanel";
import FeaturedStudyView from "@/components/study-engine/FeaturedStudyView";
import NotesToMessageFlow from "@/components/study-engine/NotesToMessageFlow";
import StudyChatPanel, { type StudyChatContext } from "@/components/study-engine/StudyChatPanel";
import { Lightbulb } from "lucide-react";
import { HighlightPopup, NoteInput, useTextSelection } from "@/components/study-engine/HighlightTools";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";
import { useWorkspaceSession } from "@/hooks/useWorkspaceSession";

const OUTPUT_STYLES: { id: OutputStyle; label: string }[] = [
  { id: "simple", label: "Simple" },
  { id: "deep", label: "Deep" },
  { id: "teaching", label: "Teaching" },
  { id: "preaching", label: "Preaching" },
  { id: "devotional", label: "Devotional" },
];

const MODE_LABELS: Record<StudyMode, string> = {
  verse: "Verse Study",
  word: "Word Study",
  passage: "Passage Study",
  context: "Context Study",
  chain: "Chain / List Study",
  theme: "Theme Study",
  character: "Character Study",
};

const MODE_DESCRIPTIONS: Record<StudyMode, string> = {
  verse: "Take a single verse and uncover its meaning, key words, immediate context, and doctrinal significance.",
  word: "Trace a biblical word back to its original language and explore how it's used across scripture.",
  passage: "Walk through a passage verse by verse, examining flow, themes, and connections.",
  context: "Understand why a passage was written — the audience, the book's purpose, the argument being made.",
  chain: "Break down a biblical list or progression step by step.",
  theme: "Trace a theme across the whole of scripture — how it develops from Genesis to Revelation.",
  character: "Study a biblical person's life, calling, failures, growth, and legacy.",
};

const PLACEHOLDERS: Record<StudyMode, string> = {
  verse: "Enter a verse reference… e.g. John 3:16, Acts 2:38",
  word: 'Enter a word and optional verse… e.g. "grace" or "faith in Hebrews 11:1"',
  passage: "Enter a passage range… e.g. Romans 8:28-39",
  context: "Enter a scripture reference… e.g. Philippians 2:5-11",
  chain: "Enter a list passage… e.g. 2 Peter 1:5-7",
  theme: "Enter a biblical theme… e.g. Holiness, Faith",
  character: "Enter a biblical person… e.g. David, Peter",
};

const SUGGESTIONS = [
  { text: "Acts 2:38", mode: "verse" as StudyMode },
  { text: "grace in Ephesians 2:8", mode: "word" as StudyMode },
  { text: "Romans 8:28-39", mode: "passage" as StudyMode },
  { text: "2 Peter 1:5-7", mode: "chain" as StudyMode },
  { text: "Holiness", mode: "theme" as StudyMode },
  { text: "Peter", mode: "character" as StudyMode },
];

const OT_BOOKS = BIBLE_BOOKS.filter(b => b.testament === "OT");
const NT_BOOKS = BIBLE_BOOKS.filter(b => b.testament === "NT");

const HIGHLIGHT_COLORS = [
  { name: "Yellow", class: "bg-yellow-300/40 dark:bg-yellow-500/25" },
  { name: "Blue", class: "bg-blue-300/40 dark:bg-blue-500/25" },
  { name: "Green", class: "bg-green-300/40 dark:bg-green-500/25" },
  { name: "Pink", class: "bg-pink-300/40 dark:bg-pink-500/25" },
];

type ViewMode = "reader" | "study" | "search";

export default function StudyEngine() {
  const navigate = useNavigate();
  // Default to "study" view so a fresh visit lands on the Verse Study screen,
  // not the Bible reader. The Reader tab is still accessible manually.
  const [viewMode, setViewMode] = useState<ViewMode>("study");
  const [input, setInput] = useState("");
  const [studyMode, setStudyMode] = useState<StudyMode>("verse");
  const [outputStyle, setOutputStyle] = useState<OutputStyle>("simple");
  const [showFeatured, setShowFeatured] = useState(false);
  const [notesOpen, setNotesOpen] = useState(false);
  const [showNotesToMessage, setShowNotesToMessage] = useState(false);
  const [showInsightsPanel, setShowInsightsPanel] = useState(false);
  const [rightPanelMode, setRightPanelMode] = useState<"insights" | "chat">("insights");
  const [showLeftSidebar, setShowLeftSidebar] = useState(true);
  const [noteInput, setNoteInput] = useState<{ show: boolean; text: string; color: HighlightColor }>({ show: false, text: "", color: "gold" });
  const [showBookPicker, setShowBookPicker] = useState(false);
  const [showCompare, setShowCompare] = useState(false);
  const [selectedVerse, setSelectedVerse] = useState<number | null>(null);
  const [highlights, setHighlights] = useState<Record<number, number>>({});
  const [bookmarks, setBookmarks] = useState<Set<number>>(new Set());
  const [fontSize, setFontSize] = useState(16);
  const [copied, setCopied] = useState<number | null>(null);

  const contentRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const sessionId = useMemo(() => crypto.randomUUID(), []);

  const workspace = useWorkspaceSession({
    sessionType: "study_session",
    workspaceKey: "study_engine_current",
    debounceMs: 2000,
  });

  const {
    isStudying, isDeepening, tabStates, hasResults, resultTitle, deepenResult, deepeningSection,
    runStudy, retryTab, deepenSection, saveStudy, loadResults, clearResults, refreshSections,
  } = useStudyEngine();

  // Auto-collapse BOTH sidebars only AFTER study results actually appear.
  // Do NOT collapse on page load or while just browsing study modes.
  // When results are cleared, re-expand both sidebars.
  const { setOpen: setAppSidebarOpen, open: appSidebarOpen } = useSidebar();
  const autoCollapsedRef = useRef(false);
  const [showCollapseTooltip, setShowCollapseTooltip] = useState(false);
  useEffect(() => {
    const hasRenderedResults = hasResults && !!resultTitle;
    if (hasRenderedResults && !autoCollapsedRef.current) {
      autoCollapsedRef.current = true;
      setAppSidebarOpen(false);
      setShowLeftSidebar(false);

      // Show one-time tooltip per session
      const TOOLTIP_KEY = "study-sidebar-collapse-tip-shown";
      if (!sessionStorage.getItem(TOOLTIP_KEY)) {
        sessionStorage.setItem(TOOLTIP_KEY, "1");
        setShowCollapseTooltip(true);
        setTimeout(() => setShowCollapseTooltip(false), 3000);
      }
    }
    if (!hasRenderedResults && autoCollapsedRef.current) {
      autoCollapsedRef.current = false;
      setAppSidebarOpen(true);
      setShowLeftSidebar(true);
    }
  }, [hasResults, resultTitle, setAppSidebarOpen]);

  // Study Chat panel open/closed state, persisted in localStorage so the
  // user's preference is remembered across visits.
  const CHAT_OPEN_KEY = "study-chat-panel-open";
  const [isChatOpen, setIsChatOpen] = useState<boolean>(() => {
    try {
      const v = localStorage.getItem(CHAT_OPEN_KEY);
      return v === null ? true : v === "1";
    } catch { return true; }
  });
  useEffect(() => {
    try { localStorage.setItem(CHAT_OPEN_KEY, isChatOpen ? "1" : "0"); } catch { /* ignore */ }
  }, [isChatOpen]);

  // Workspace session: we still load lightweight UI state (last input draft,
  // selected mode, current book/chapter for the reader) so the user's place
  // is remembered — but we no longer auto-restore previous study RESULTS.
  // A fresh visit always starts with empty results. The Recent Studies list
  // in the sidebar lets the user re-open a study intentionally.
  const restoredRef = useRef(false);
  useEffect(() => {
    if (restoredRef.current || workspace.isLoading || !workspace.isRestored || !workspace.session) return;
    restoredRef.current = true;
    const p = workspace.session.active_payload as Record<string, any>;
    if (p?.input) setInput(p.input);
    if (p?.studyMode) setStudyMode(p.studyMode);
    if (p?.outputStyle) setOutputStyle(p.outputStyle);
    if (p?.book) setBook(p.book);
    if (p?.chapter) setChapter(p.chapter);
    // Intentionally do NOT restore p.viewMode or p.resultData — we want a
    // fresh study surface every time the page is opened.
  }, [workspace.isLoading, workspace.isRestored, workspace.session]);

  // Auto-save when study results change
  useEffect(() => {
    if (!hasResults || workspace.isLoading) return;
    workspace.saveSession({
      title: resultTitle || input || "Study Session",
      active_payload: {
        input, studyMode, outputStyle, viewMode, book, chapter,
        hasResults: true,
        resultData: {
          title: resultTitle,
          tabs: {
            commentary: tabStates.commentary.data,
            greek_hebrew: tabStates.greek_hebrew.data,
            cross_references: tabStates.cross_references.data,
            doctrinal: tabStates.doctrinal.data,
            topical_chains: tabStates.topical_chains.data,
          },
        },
      },
    });
  }, [hasResults, resultTitle]);

  const displayTitle = useMemo(() => {
    const source = resultTitle || input || "Study Results";
    const [beforeColon] = source.split(/[:–—]/);
    const base = beforeColon && beforeColon.trim().length >= 8 ? beforeColon.trim() : source.trim();
    const words = base.split(/\s+/).filter(Boolean);

    return words.length > 8 ? `${words.slice(0, 8).join(" ")}…` : base;
  }, [resultTitle, input]);

  const results = hasResults ? {
    title: resultTitle,
    tabs: {
      commentary: tabStates.commentary.data,
      greek_hebrew: tabStates.greek_hebrew.data,
      cross_references: tabStates.cross_references.data,
      doctrinal: tabStates.doctrinal.data,
      topical_chains: tabStates.topical_chains.data,
    },
  } : null;

  const { notes, addHighlight, addNote, updateNote, deleteNote } = useStudyNotes();

  const {
    book, chapter, translation, verses, isLoading: isChapterLoading, error: chapterError,
    setBook, setChapter, setTranslation, navigateChapter,
    compareTranslation, setCompareTranslation, compareVerses, isCompareLoading, loadCompare,
  } = useBibleReader();

  const currentBook = BIBLE_BOOKS.find(b => b.name === book);

  useEffect(() => {
    if (showCompare) loadCompare();
  }, [showCompare, loadCompare]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0, behavior: "smooth" });
  }, [book, chapter]);

  const { selection, clearSelection } = useTextSelection(contentRef);

  const handleStudy = async () => {
    if (!input.trim()) return;
    setViewMode("study");
    setShowFeatured(false);
    await runStudy(input.trim(), studyMode, outputStyle);
  };

  const handleSave = async () => {
    if (hasResults) await saveStudy(input.trim(), studyMode, outputStyle);
  };

  const handleLoadStudy = async (study: { id: string; title: string; study_mode: string; input_text: string }) => {
    try {
      const { data, error } = await supabase
        .from("study_entries" as any)
        .select("*")
        .eq("id", study.id)
        .single() as any;
      if (error) throw error;
      if (data?.results) {
        setInput(data.input_text || study.input_text);
        setStudyMode((data.study_mode || study.study_mode) as StudyMode);
        if (data.output_style) setOutputStyle(data.output_style as OutputStyle);
        setViewMode("study");
        setShowFeatured(false);
        clearResults();
        setTimeout(() => loadResults(data.results), 50);
      }
    } catch {
      toast.error("Failed to load study");
    }
  };

  const handleNewStudy = () => {
    setInput("");
    clearResults();
    // Always land on the Verse Study surface — never the Reader.
    setStudyMode("verse");
    setViewMode("study");
    setShowFeatured(false);
    // Re-expand both sidebars so navigation and modes are visible again.
    setAppSidebarOpen(true);
    setShowLeftSidebar(true);
    autoCollapsedRef.current = false;
    // Focus the verse input on next tick (after the input renders).
    setTimeout(() => {
      const el = document.querySelector<HTMLTextAreaElement>('#center-pane textarea');
      el?.focus();
    }, 60);
  };

  const handleCopyResults = () => {
    if (!results) return;
    navigator.clipboard.writeText(JSON.stringify(results, null, 2));
    toast.success("Study copied to clipboard");
  };

  const handleHighlight = (color: HighlightColor) => {
    if (!selection) return;
    addHighlight(selection.text, color, input || undefined, studyMode);
    clearSelection();
  };

  const handleStartNote = (color: HighlightColor) => {
    if (!selection) return;
    setNoteInput({ show: true, text: selection.text, color });
    clearSelection();
  };

  const handleSaveNote = (content: string, color: HighlightColor) => {
    addHighlight(noteInput.text, color, input || undefined, studyMode, content);
    setNoteInput({ show: false, text: "", color: "gold" });
  };

  const selectVerse = (verseNum: number) => {
    setSelectedVerse(prev => prev === verseNum ? null : verseNum);
    if (!showInsightsPanel) setShowInsightsPanel(true);
  };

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

  const copyVerse = (verse: BibleVerse) => {
    const text = `${verse.text.trim()} — ${book} ${chapter}:${verse.verse} (${translation.toUpperCase()})`;
    navigator.clipboard.writeText(text);
    setCopied(verse.verse);
    setTimeout(() => setCopied(null), 2000);
    toast.success("Verse copied");
  };

  const handleNavigateRef = (ref: string) => {
    const match = ref.match(/^(\d?\s?\w+(?:\s\w+)?)\s+(\d+)/);
    if (match) {
      setBook(match[1]);
      setChapter(Number(match[2]));
      setViewMode("reader");
      setSelectedVerse(null);
    }
  };

  const handleSmartStudy = (inputText: string, mode: StudyMode) => {
    setInput(inputText);
    setStudyMode(mode);
    setViewMode("study");
    runStudy(inputText, mode, outputStyle);
  };

  const handleBuildFromStudy = async () => {
    if (!results) return;
    const commentary = results.tabs?.commentary || {};
    const doctrinal = results.tabs?.doctrinal || {};
    const topical = results.tabs?.topical_chains || {};
    const greekHebrew = results.tabs?.greek_hebrew || {};
    const crossRefs = results.tabs?.cross_references || {};

    // Best-effort scripture extraction
    const scriptureRefs =
      commentary.verse_by_verse?.[0]?.reference ||
      commentary.passage_text?.reference ||
      input;

    const r = results as any;
    const studyPayload = {
      title: results.title || input,
      study_mode: studyMode,
      output_style: outputStyle,
      scripture_refs: scriptureRefs,
      governing_truth: commentary.governing_truth || r.governing_truth || "",
      deepest_tension: commentary.deepest_tension || r.deepest_tension || "",
      what_god_reveals: commentary.what_god_reveals || commentary.god_revealing || "",
      what_shallow_readings_miss: commentary.what_shallow_readings_miss || "",
      formation_purpose: commentary.formation_purpose || r.formation_purpose || "",
      suggested_message_directions:
        topical.message_directions ||
        commentary.suggested_message_directions ||
        [],
      commentary,
      tabs: {
        commentary,
        greek_hebrew: greekHebrew,
        cross_references: crossRefs,
        doctrinal,
        topical_chains: topical,
      },
      user_notes: notes.filter(n => n.note_type === "note").map(n => n.content).join("\n"),
      user_highlights: notes.filter(n => n.note_type === "highlight").map(n => n.highlighted_text).join("\n"),
    };

    // Try to queue in DB so Message Builder can consume it
    let queuedOk = false;
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const { error } = await supabase
          .from("study_to_message_queue" as any)
          .insert({
            user_id: user.id,
            study_payload: studyPayload as any,
            consumed: false,
          });
        if (!error) queuedOk = true;
      }
    } catch {}

    if (!queuedOk) {
      // Fallback: still pass via location state so the workflow never breaks
      navigate("/sermons", { state: { fromStudy: studyPayload } });
      return;
    }

    navigate("/sermons");
  };

  const selectedVerseText = selectedVerse
    ? verses.find(v => v.verse === selectedVerse)?.text?.trim()
    : undefined;

  const sidebarContent = (
    <StudyEngineSidebar
      activeMode={studyMode}
      onModeChange={(m) => { setStudyMode(m); setViewMode("study"); clearResults(); }}
      onNewStudy={handleNewStudy}
      onLoadStudy={handleLoadStudy}
    />
  );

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

      {/* One-time tooltip on first auto-collapse */}
      {showCollapseTooltip && (
        <div className="fixed left-12 top-1/2 -translate-y-1/2 z-50 bg-popover text-popover-foreground text-xs px-3 py-2 rounded-md shadow-lg border border-border max-w-[220px] animate-in fade-in slide-in-from-left-2">
          Sidebars hidden for reading space. Click the arrows on the left to expand.
        </div>
      )}

      {/* LEFT SIDEBAR — Scripture Nav + Study Modes + Notes */}
      {showLeftSidebar && (
        <div className="hidden lg:flex w-64 shrink-0 border-r border-sidebar-border">
          {sidebarContent}
        </div>
      )}

      {/* MAIN CONTENT */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden relative">
        {/* Floating expand button for STUDY MODE sidebar (when collapsed) */}
        {!showLeftSidebar && (
          <button
            type="button"
            onClick={() => setShowLeftSidebar(true)}
            className="hidden lg:flex absolute left-0 top-16 z-40 bg-background border border-border rounded-r-lg px-2 py-1.5 shadow-md hover:bg-accent items-center gap-1 text-xs transition-colors"
            aria-label="Expand study modes sidebar"
            title="Expand study modes"
          >
            <ChevronRight className="h-3 w-3" />
            <span>Modes</span>
          </button>
        )}

        {/* Top toolbar */}
        <div className="flex flex-wrap items-center gap-2 px-3 py-2 border-b border-border bg-card/50 backdrop-blur-sm shrink-0">
          {/* Mobile sidebar trigger */}
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="ghost" size="sm" className="lg:hidden h-8 w-8 p-0 rounded-lg">
                <Menu className="h-4 w-4" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="p-0 w-72">
              {sidebarContent}
            </SheetContent>
          </Sheet>

          {/* Left sidebar toggle (desktop) */}
          <Button variant="ghost" size="sm" onClick={() => setShowLeftSidebar(!showLeftSidebar)} className="hidden lg:flex h-8 w-8 p-0 rounded-lg">
            <PanelLeft className="h-4 w-4" />
          </Button>

          {/* View mode tabs */}
          <div className="flex items-center bg-muted/50 rounded-xl p-0.5">
            <button
              onClick={() => setViewMode("reader")}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${viewMode === "reader" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}
            >
              <BookOpen className="h-3.5 w-3.5 inline mr-1.5" />Reader
            </button>
            <button
              onClick={() => setViewMode("study")}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${viewMode === "study" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}
            >
              <Search className="h-3.5 w-3.5 inline mr-1.5" />Study
            </button>
            <button
              onClick={() => setViewMode("search")}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${viewMode === "search" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}
            >
              <Search className="h-3.5 w-3.5 inline mr-1.5" />Search
            </button>
          </div>

          {/* Reader controls */}
          {viewMode === "reader" && (
            <>
              {/* Book picker */}
              <div className="relative">
                <Button variant="outline" size="sm" className="w-32 justify-between text-xs h-8" onClick={() => setShowBookPicker(!showBookPicker)}>
                  {book}
                  <ChevronDown className="h-3 w-3 ml-1 text-muted-foreground" />
                </Button>
                {showBookPicker && (
                  <>
                    <div className="fixed inset-0 z-40" onClick={() => setShowBookPicker(false)} />
                    <div className="absolute top-full left-0 mt-1 z-50 w-[320px] bg-background border border-border rounded-xl shadow-xl p-3 max-h-[400px] overflow-auto">
                      <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">Old Testament</p>
                      <div className="grid grid-cols-4 gap-1 mb-3">
                        {OT_BOOKS.map(b => (
                          <button key={b.name} onClick={() => { setBook(b.name); setShowBookPicker(false); }}
                            className={`text-[10px] px-2 py-1.5 rounded-md text-left truncate transition-colors ${b.name === book ? "bg-accent text-accent-foreground font-medium" : "hover:bg-muted text-foreground"}`}>
                            {b.abbr}
                          </button>
                        ))}
                      </div>
                      <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">New Testament</p>
                      <div className="grid grid-cols-4 gap-1">
                        {NT_BOOKS.map(b => (
                          <button key={b.name} onClick={() => { setBook(b.name); setShowBookPicker(false); }}
                            className={`text-[10px] px-2 py-1.5 rounded-md text-left truncate transition-colors ${b.name === book ? "bg-accent text-accent-foreground font-medium" : "hover:bg-muted text-foreground"}`}>
                            {b.abbr}
                          </button>
                        ))}
                      </div>
                    </div>
                  </>
                )}
              </div>

              <Select value={String(chapter)} onValueChange={v => setChapter(Number(v))}>
                <SelectTrigger className="w-16 h-8 text-xs"><SelectValue /></SelectTrigger>
                <SelectContent className="max-h-60">
                  {Array.from({ length: currentBook?.chapters || 1 }, (_, i) => (
                    <SelectItem key={i + 1} value={String(i + 1)}>{i + 1}</SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={translation} onValueChange={v => setTranslation(v as TranslationId)}>
                <SelectTrigger className="w-20 h-8 text-xs"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {TRANSLATIONS.map(t => (
                    <SelectItem key={t.id} value={t.id}>{t.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <div className="flex-1" />

              {/* Font size */}
              <div className="hidden sm:flex items-center gap-1 border border-border rounded-lg px-1">
                <button onClick={() => setFontSize(s => Math.max(12, s - 1))} className="p-1 hover:bg-muted rounded transition-colors">
                  <Minus className="h-3 w-3 text-muted-foreground" />
                </button>
                <span className="text-[10px] text-muted-foreground w-5 text-center tabular-nums">{fontSize}</span>
                <button onClick={() => setFontSize(s => Math.min(24, s + 1))} className="p-1 hover:bg-muted rounded transition-colors">
                  <Plus className="h-3 w-3 text-muted-foreground" />
                </button>
              </div>

              <Button variant={showCompare ? "secondary" : "ghost"} size="icon" className="h-8 w-8" onClick={() => setShowCompare(!showCompare)}>
                <Columns className="h-3.5 w-3.5" />
              </Button>
            </>
          )}

          {/* Right panel toggle: Smart Insights only (chat is permanent) */}
          <div className="flex items-center bg-muted/50 rounded-xl p-0.5">
            <button
              onClick={() => {
                setRightPanelMode("insights");
                setShowInsightsPanel((s) => !(s && rightPanelMode === "insights"));
              }}
              title="Smart Insights"
              className={`h-7 w-7 rounded-lg flex items-center justify-center transition-all ${
                showInsightsPanel && rightPanelMode === "insights"
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Lightbulb className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Compare selector */}
        {viewMode === "reader" && showCompare && (
          <div className="px-3 py-2 border-b border-border bg-muted/30 flex items-center gap-2 shrink-0">
            <span className="text-xs text-muted-foreground">Compare with:</span>
            <Select value={compareTranslation} onValueChange={v => setCompareTranslation(v as TranslationId)}>
              <SelectTrigger className="w-24 h-8 text-xs"><SelectValue /></SelectTrigger>
              <SelectContent>
                {TRANSLATIONS.filter(t => t.id !== translation).map(t => (
                  <SelectItem key={t.id} value={t.id}>{t.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        {/* Main area */}
        <div className="flex-1 flex overflow-hidden">
          {/* CENTER PANE */}
          <div
            ref={contentRef}
            className="flex-1 overflow-y-auto"
            id="center-pane"
          >
            {/* ══════════ READER VIEW ══════════ */}
            {viewMode === "reader" && (
              <div ref={scrollRef} className={`h-full overflow-auto ${showCompare ? "grid grid-cols-2 divide-x divide-border" : ""}`}>
                <div className="max-w-3xl mx-auto px-4 sm:px-8 py-8">
                  <div className="mb-6">
                    <h2 className="font-['Playfair_Display'] text-2xl md:text-3xl font-bold text-foreground tracking-tight">
                      {book} {chapter}
                    </h2>
                    <p className="text-xs text-muted-foreground mt-1">
                      {TRANSLATIONS.find(t => t.id === translation)?.name}
                    </p>
                  </div>

                  {isChapterLoading ? (
                    <div className="space-y-3">
                      {Array.from({ length: 12 }, (_, i) => (
                        <div key={i} className="flex gap-3">
                          <div className="w-5 h-4 rounded bg-muted animate-pulse shrink-0 mt-1" />
                          <div className="flex-1 space-y-1.5">
                            <div className="h-4 rounded bg-muted animate-pulse" style={{ width: `${60 + Math.random() * 40}%` }} />
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : chapterError ? (
                    <div className="text-center py-12 space-y-3">
                      <BookOpen className="h-10 w-10 text-muted-foreground/30 mx-auto" />
                      <p className="text-sm text-muted-foreground">Could not load this chapter.</p>
                    </div>
                  ) : (
                    <div className="space-y-0.5" style={{ fontSize: `${fontSize}px` }}>
                      {verses.map((verse) => {
                        const idx = verse.verse;
                        const isSelected = selectedVerse === idx;
                        const hasHighlight = idx in highlights;
                        return (
                          <div key={idx} className={`group relative py-0.5 rounded-sm transition-colors ${isSelected ? "bg-accent/8" : ""}`}>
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
                    <Button variant="ghost" onClick={() => navigateChapter("prev", currentBook?.chapters || 1)} disabled={chapter <= 1} className="gap-1.5">
                      <ChevronLeft className="h-4 w-4" /> Previous
                    </Button>
                    <span className="text-sm text-muted-foreground font-medium tabular-nums">
                      Chapter {chapter} of {currentBook?.chapters || "?"}
                    </span>
                    <Button variant="ghost" onClick={() => navigateChapter("next", currentBook?.chapters || 1)} disabled={chapter >= (currentBook?.chapters || 1)} className="gap-1.5">
                      Next <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                </div>

                {/* Compare column */}
                {showCompare && (
                  <div className="max-w-3xl mx-auto px-4 sm:px-8 py-8">
                    <div className="mb-6">
                      <h2 className="font-['Playfair_Display'] text-2xl font-bold text-foreground tracking-tight opacity-60">
                        {book} {chapter}
                      </h2>
                      <p className="text-xs text-muted-foreground mt-1">
                        {TRANSLATIONS.find(t => t.id === compareTranslation)?.name}
                      </p>
                    </div>
                    {isCompareLoading ? (
                      <Loader2 className="h-6 w-6 animate-spin text-muted-foreground mx-auto mt-12" />
                    ) : (
                      <div className="space-y-0.5" style={{ fontSize: `${fontSize}px` }}>
                        {compareVerses.map(v => (
                          <div key={v.verse} className="py-0.5">
                            <sup className="text-[0.65em] font-bold text-muted-foreground mr-1">{v.verse}</sup>
                            <span className="text-foreground/70 leading-[1.9]">{v.text.trim()}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* ══════════ STUDY VIEW ══════════ */}
            {viewMode === "study" && (
              <div className="max-w-4xl mx-auto px-4 sm:px-8 py-8 sm:py-10">
                {/* Highlight Popup */}
                {selection && (
                  <HighlightPopup
                    selectedText={selection.text}
                    position={selection.position}
                    onHighlight={handleHighlight}
                    onAddNote={handleStartNote}
                    onClose={clearSelection}
                  />
                )}

                {noteInput.show && (
                  <div className="mb-4">
                    <NoteInput
                      highlightedText={noteInput.text}
                      highlightColor={noteInput.color}
                      onSave={handleSaveNote}
                      onCancel={() => setNoteInput({ show: false, text: "", color: "gold" })}
                    />
                  </div>
                )}

                {/* Study input */}
                {!results && !isStudying && !showFeatured && (
                  <div className="space-y-6">
                    <div className="mb-6">
                      <h1 className="font-['Playfair_Display'] text-2xl sm:text-3xl font-bold text-foreground mb-2">
                        Study Engine
                      </h1>
                      <p className="text-sm text-muted-foreground max-w-lg leading-relaxed">
                        {MODE_DESCRIPTIONS[studyMode]}
                      </p>
                    </div>

                    {/* Featured Study */}
                    <Card className="border-accent/20 bg-card hover:border-accent/30 transition-all cursor-pointer group" onClick={() => setShowFeatured(true)}>
                      <CardContent className="p-5 flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="h-10 w-10 rounded-xl bg-accent/10 flex items-center justify-center shrink-0">
                            <BookOpen className="h-5 w-5 text-accent" />
                          </div>
                          <div>
                            <p className="text-sm font-semibold text-foreground group-hover:text-accent transition-colors">2 Peter 1:1–10 — Building a Life That Cannot Fall</p>
                            <p className="text-xs text-muted-foreground mt-0.5">Explore a flagship deep study</p>
                          </div>
                        </div>
                        <Badge className="bg-accent/10 text-accent border-accent/20 text-[10px] shrink-0 hover:bg-accent/10">Featured</Badge>
                      </CardContent>
                    </Card>

                    <div className="flex items-center gap-2">
                      <Badge className="bg-accent/10 text-accent border-accent/20 text-xs px-3 py-1 rounded-xl hover:bg-accent/10">
                        {MODE_LABELS[studyMode]}
                      </Badge>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-[10px] uppercase tracking-wider text-muted-foreground/60 font-medium">Output</span>
                      <div className="flex gap-1.5 flex-wrap">
                        {OUTPUT_STYLES.map((style) => (
                          <button
                            key={style.id}
                            onClick={() => setOutputStyle(style.id)}
                            className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-all duration-150 ${
                              outputStyle === style.id
                                ? "bg-accent text-accent-foreground shadow-sm"
                                : "bg-muted/60 text-muted-foreground hover:text-foreground hover:bg-muted"
                            }`}
                          >
                            {style.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <PremiumPromptInput
                      value={input}
                      onChange={setInput}
                      onSubmit={handleStudy}
                      placeholder={PLACEHOLDERS[studyMode]}
                      isLoading={isStudying}
                      showMic={true}
                    />

                    <div className="space-y-2.5">
                      <p className="text-[10px] uppercase tracking-wider text-muted-foreground/50 font-medium">Try these</p>
                      <div className="flex flex-wrap gap-2">
                        {SUGGESTIONS.map((s) => (
                          <button
                            key={s.text}
                            onClick={() => { setInput(s.text); setStudyMode(s.mode); }}
                            className="px-3.5 py-2 rounded-xl border border-border/50 bg-card text-xs text-muted-foreground hover:text-foreground hover:border-accent/30 hover:bg-accent/5 transition-all duration-150"
                          >
                            {s.text}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* Featured */}
                {showFeatured && !results && !isStudying && (
                  <div className="space-y-6">
                    <Button variant="ghost" size="sm" onClick={() => setShowFeatured(false)} className="rounded-xl text-xs gap-1.5 text-muted-foreground hover:text-foreground">
                      <ArrowRight className="h-3 w-3 rotate-180" /> Back
                    </Button>
                    <FeaturedStudyView onBuildMessage={() => navigate("/sermons")} />
                  </div>
                )}

                {/* Loading */}
                {isStudying && (
                  <div className="flex flex-col items-center justify-center py-24 gap-4">
                    <div className="h-14 w-14 rounded-2xl bg-accent/10 flex items-center justify-center animate-pulse">
                      <BookOpen className="h-7 w-7 text-accent" />
                    </div>
                    <p className="text-sm text-muted-foreground font-medium">Studying scripture…</p>
                    <p className="text-xs text-muted-foreground/40">This may take a moment for deeper analysis</p>
                  </div>
                )}

                {/* Results */}
                {results && !isStudying && (
                  <div className="space-y-4">
                    <div className="space-y-3">
                      <div>
                        <h2 className="text-xl font-bold leading-tight mb-2">
                          {displayTitle}
                        </h2>
                        <div className="flex items-center gap-2">
                          <Badge className="bg-accent/10 text-accent border-accent/20 text-[10px] hover:bg-accent/10">
                            {MODE_LABELS[studyMode]}
                          </Badge>
                          <Badge variant="outline" className="text-[10px] text-muted-foreground/70">
                            {OUTPUT_STYLES.find(s => s.id === outputStyle)?.label}
                          </Badge>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 overflow-x-auto flex-nowrap pb-2 mb-4">
                        <Button size="sm" onClick={handleBuildFromStudy} className="flex-shrink-0 rounded-xl gap-1.5 text-xs h-8 bg-accent hover:bg-accent/90 text-accent-foreground">
                          <ArrowRight className="h-3 w-3" /> Build Message
                        </Button>
                        {notes.length > 0 && (
                          <Button size="sm" variant="outline" onClick={() => setShowNotesToMessage(!showNotesToMessage)} className="flex-shrink-0 rounded-xl gap-1.5 text-xs h-8">
                            <MessageSquare className="h-3 w-3" /> From Notes
                          </Button>
                        )}
                        <Button variant="outline" size="sm" onClick={() => setNotesOpen(!notesOpen)} className="flex-shrink-0 rounded-xl gap-1.5 text-xs h-8">
                          <StickyNote className="h-3 w-3" /> Notes {notes.length > 0 && `(${notes.length})`}
                        </Button>
                        <Button variant="outline" size="sm" onClick={handleSave} className="flex-shrink-0 rounded-xl gap-1.5 text-xs h-8">
                          <Save className="h-3 w-3" /> Save
                        </Button>
                        <Button variant="outline" size="sm" onClick={handleCopyResults} className="flex-shrink-0 rounded-xl gap-1.5 text-xs h-8">
                          <Copy className="h-3 w-3" /> Copy
                        </Button>
                        <Button variant="outline" size="sm" onClick={handleNewStudy} className="flex-shrink-0 rounded-xl gap-1.5 text-xs h-8">
                          <ArrowRight className="h-3 w-3" /> New
                        </Button>
                      </div>
                    </div>

                    {showNotesToMessage && notes.length > 0 && (
                      <div>
                        <NotesToMessageFlow
                          notes={notes}
                          scripture={input}
                          onClose={() => setShowNotesToMessage(false)}
                          onSendToBuilder={(msg) => navigate("/sermons", { state: { fromNotes: msg } })}
                        />
                      </div>
                    )}

                    <StudyResults
                      results={results}
                      studyMode={studyMode}
                      onDeepen={deepenSection}
                      isDeepening={isDeepening}
                      deepeningSection={deepeningSection}
                      deepenResult={deepenResult}
                      outputStyle={outputStyle}
                      onBuildMessage={handleBuildFromStudy}
                      tabStates={tabStates}
                      onRetryTab={(tab) => retryTab(tab as any, input, studyMode, outputStyle)}
                      onRefreshSections={refreshSections}
                    />
                  </div>
                )}
              </div>
            )}

            {/* ══════════ SEARCH VIEW ══════════ */}
            {viewMode === "search" && (
              <div className="max-w-3xl mx-auto px-4 sm:px-8 py-8 sm:py-10">
                <div className="mb-8">
                  <h1 className="font-['Playfair_Display'] text-2xl sm:text-3xl font-bold text-foreground mb-2">
                    Intelligent Search
                  </h1>
                  <p className="text-sm text-muted-foreground max-w-lg leading-relaxed">
                    Ask any question about scripture. Get relevant passages, explanations, and suggested study paths.
                  </p>
                </div>
                <SmartSearchPanel
                  onNavigateRef={handleNavigateRef}
                  onStartStudy={handleSmartStudy}
                />
              </div>
            )}
          </div>

          {/* RIGHT PANEL — Smart Insights (reader only, toggleable) */}
          {showInsightsPanel && rightPanelMode === "insights" && viewMode === "reader" && (
            <SmartInsightsPanel
              book={book}
              chapter={chapter}
              selectedVerse={selectedVerse}
              verseText={selectedVerseText}
              onNavigateRef={handleNavigateRef}
              onClose={() => setShowInsightsPanel(false)}
            />
          )}

          {/* RIGHT PANEL — Study Chat (collapsible, persisted in localStorage)
              Only inject study context when a study has actually been run
              and has results. Otherwise the chat behaves as a general
              Apostolic theology assistant — open in the reader does NOT
              lock the chat to that verse. */}
          {(() => {
            const chatContext: StudyChatContext | undefined =
              viewMode === "study" && results
                ? {
                    study_title: results.title,
                    study_mode: studyMode,
                    ...(input ? { verse_reference: input } : {}),
                    study_results_summary: (() => {
                      const c = results.tabs?.commentary || {};
                      const parts = [
                        c.governing_truth && `Governing truth: ${c.governing_truth}`,
                        c.deepest_tension && `Deepest tension: ${c.deepest_tension}`,
                        c.what_god_reveals && `What God reveals: ${c.what_god_reveals}`,
                        c.formation_purpose && `Formation purpose: ${c.formation_purpose}`,
                        c.big_picture_summary && `Summary: ${c.big_picture_summary}`,
                      ].filter(Boolean);
                      return parts.length > 0 ? parts.join("\n\n") : undefined;
                    })(),
                  }
                : undefined;
            return isChatOpen
              ? <StudyChatPanel context={chatContext} onClose={() => setIsChatOpen(false)} />
              : null;
          })()}

          {/* Floating tab to re-open Study Chat when collapsed */}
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

          {notesOpen && viewMode === "study" && (
            <StudyNotesPanel
              open={notesOpen}
              onClose={() => setNotesOpen(false)}
              notes={notes}
              onUpdate={updateNote}
              onDelete={deleteNote}
              onBuildMessage={() => { setNotesOpen(false); setShowNotesToMessage(true); }}
            />
          )}
        </div>
      </div>
    </div>
  );
}