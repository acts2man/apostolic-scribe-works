import { useState, useRef, useMemo, useEffect } from "react";
import {
  BookOpen, Save, Loader2, ArrowRight, Copy, Menu, StickyNote, MessageSquare,
  ChevronRight, ChevronDown, PanelLeft, X, Crosshair, Plus,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { useSidebar } from "@/components/ui/sidebar";

import PremiumPromptInput from "@/components/ui/premium-prompt-input";
import { useStudyEngine, StudyMode, OutputStyle } from "@/hooks/useStudyEngine";
import { getModeMismatch } from "@/lib/studyModeGuard";
import { useStudyNotes, HighlightColor } from "@/hooks/useStudyNotes";
import StudyResults from "@/components/study-engine/StudyResults";
import StudyEngineSidebar from "@/components/study-engine/StudyEngineSidebar";
import StudyNotesPanel from "@/components/study-engine/StudyNotesPanel";
import FeaturedStudyView from "@/components/study-engine/FeaturedStudyView";
import NotesToMessageFlow from "@/components/study-engine/NotesToMessageFlow";
import StudyChatPanel, { type StudyChatContext } from "@/components/study-engine/StudyChatPanel";
import { HighlightPopup, NoteInput, useTextSelection } from "@/components/study-engine/HighlightTools";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";
import { useWorkspaceSession } from "@/hooks/useWorkspaceSession";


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
  verse: "Enter a verse reference… e.g. John 3:16, Romans 5:1",
  word: 'Enter a word and optional verse… e.g. "grace" or "faith in Hebrews 11:1"',
  passage: "Enter a passage range… e.g. Romans 8:28-39",
  context: "Enter a scripture reference… e.g. Philippians 2:5-11",
  chain: "Enter a list passage… e.g. 2 Peter 1:5-7",
  theme: "Enter a biblical theme… e.g. Faith, Mercy",
  character: "Enter a biblical person… e.g. David, Peter",
};

// Starting examples, one per mode. Deliberately ordinary: they are there to
// show what each mode takes, not to point the study anywhere in particular.
const SUGGESTIONS = [
  { text: "John 3:16", mode: "verse" as StudyMode },
  { text: "grace in Ephesians 2:8", mode: "word" as StudyMode },
  { text: "Romans 8:28-39", mode: "passage" as StudyMode },
  { text: "Philippians 2:5-11", mode: "chain" as StudyMode },
  { text: "Faith", mode: "theme" as StudyMode },
  { text: "Peter", mode: "character" as StudyMode },
];

export default function StudyEngine() {
  const navigate = useNavigate();
  const [input, setInput] = useState("");
  const [studyMode, setStudyMode] = useState<StudyMode>("verse");
// The Output picker is gone.
//
// Five buttons — Simple, Deep, Teaching, Preaching, Devotional — implied five
// different studies. In the path that actually runs (job-dispatcher ->
// job-worker), the style reaches exactly one of the five sections, as a bare
// line reading "Output Style: teaching" with nothing defining what that should
// change. The other four sections never saw it at all. So the buttons mostly
// changed a label on the screen.
//
// Rather than leave a control that promises five outcomes and delivers one
// shade of one, the engine now always runs its fullest form. "deep" is what
// the deeper model path keys on, so this is the richest of the five, not a
// compromise between them.
const FIXED_OUTPUT_STYLE: OutputStyle = "deep";
  // Optional direction/steering for the study — kept separate from the subject.
  const [focus, setFocus] = useState("");
  const [showFocus, setShowFocus] = useState(false);
  const [showFeatured, setShowFeatured] = useState(false);
  const [notesOpen, setNotesOpen] = useState(false);
  const [showNotesToMessage, setShowNotesToMessage] = useState(false);
  const [showLeftSidebar, setShowLeftSidebar] = useState(true);
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);
  const [showStudyModesTooltip, setShowStudyModesTooltip] = useState(false);
  const [noteInput, setNoteInput] = useState<{ show: boolean; text: string; color: HighlightColor }>({ show: false, text: "", color: "gold" });

  const contentRef = useRef<HTMLDivElement>(null);

  const workspace = useWorkspaceSession({
    sessionType: "study_session",
    workspaceKey: "study_engine_current",
    debounceMs: 2000,
  });

  const {
    isStudying, isDeepening, tabStates, hasResults, resultTitle, deepenResult, deepeningSection,
    runStudy, retryTab, deepenSection, saveStudy, loadResults, clearResults, refreshSections,
  } = useStudyEngine();

  // Study Chat starts CLOSED on every visit. Auto-opens once results render.
  const [isChatOpen, setIsChatOpen] = useState<boolean>(false);

  const { setOpen: setAppSidebarOpen, open: appSidebarOpen } = useSidebar();
  const autoCollapsedRef = useRef(false);
  const [showCollapseTooltip, setShowCollapseTooltip] = useState(false);
  useEffect(() => {
    const hasRenderedResults = hasResults && !!resultTitle;
    if (hasRenderedResults && !autoCollapsedRef.current) {
      autoCollapsedRef.current = true;
      setAppSidebarOpen(false);
      setShowLeftSidebar(false);
      setIsChatOpen(true);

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
      setIsChatOpen(false);
    }
  }, [hasResults, resultTitle, setAppSidebarOpen]);

  // First-visit tooltip pointing at the mobile "Study Modes" button
  useEffect(() => {
    const KEY = "study_modes_tooltip_shown";
    if (typeof window === "undefined") return;
    if (window.innerWidth >= 1024) return; // mobile/tablet only
    if (localStorage.getItem(KEY)) return;
    setShowStudyModesTooltip(true);
    const t = setTimeout(() => {
      setShowStudyModesTooltip(false);
      localStorage.setItem(KEY, "1");
    }, 3000);
    const dismiss = () => {
      setShowStudyModesTooltip(false);
      localStorage.setItem(KEY, "1");
      window.removeEventListener("pointerdown", dismiss);
    };
    window.addEventListener("pointerdown", dismiss);
    return () => {
      clearTimeout(t);
      window.removeEventListener("pointerdown", dismiss);
    };
  }, []);

  // Restore lightweight UI draft (input, mode, style) only — never auto-load past results.
  const restoredRef = useRef(false);
  useEffect(() => {
    if (restoredRef.current || workspace.isLoading || !workspace.isRestored || !workspace.session) return;
    restoredRef.current = true;
    const p = workspace.session.active_payload as Record<string, any>;
    // Coming back from Verse Reference: pick the study back up where it was.
    try {
      const raw = sessionStorage.getItem("study_engine_return");
      if (raw) {
        sessionStorage.removeItem("study_engine_return");
        const saved = JSON.parse(raw) as { input?: string; studyMode?: StudyMode; results?: unknown };
        if (saved?.results) {
          if (saved.input) setInput(saved.input);
          if (saved.studyMode) setStudyMode(saved.studyMode);
          setShowFeatured(false);
          loadResults(saved.results as never);
          return;
        }
      }
    } catch { /* unreadable stash — fall through to a clean engine */ }

    // The input is deliberately NOT restored. It came back from the saved
    // session, so the Study Engine opened with whatever was last typed — a
    // stray "grace" sitting in the box under Verse Study, firing the
    // not-a-reference warning before anyone had done anything.
    // The study MODE is deliberately not restored. It used to come back from the
    // saved session, so opening the Study Engine dropped you into whichever mode
    // you happened to leave in — usually Word — and it read as a wrong default.
    // Verse Study is the first mode and the one to start from.
  }, [workspace.isLoading, workspace.isRestored, workspace.session]);

  // Auto-save when study results change
  useEffect(() => {
    if (!hasResults || workspace.isLoading) return;
    workspace.saveSession({
      title: resultTitle || input || "Study Session",
      active_payload: {
        input, studyMode, outputStyle: FIXED_OUTPUT_STYLE,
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

  const { notes, addHighlight, updateNote, deleteNote } = useStudyNotes();
  const { selection, clearSelection } = useTextSelection(contentRef);

  // Advisory: does the typed input fit the selected mode? Non-blocking.
  const modeMismatch = useMemo(() => getModeMismatch(input, studyMode), [input, studyMode]);

  const handleStudy = async () => {
    if (!input.trim()) return;
    setShowFeatured(false);
    await runStudy(input.trim(), studyMode, FIXED_OUTPUT_STYLE, focus.trim());
  };

  // Relocate an essay-style entry from the main box into the Focus field.
  const moveInputToFocus = () => {
    setFocus((prev) => (prev.trim() ? `${prev.trim()}\n${input.trim()}` : input.trim()));
    setInput("");
    setShowFocus(true);
  };

  const handleSave = async () => {
    if (hasResults) await saveStudy(input.trim(), studyMode, FIXED_OUTPUT_STYLE);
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
    setFocus("");
    setShowFocus(false);
    clearResults();
    setStudyMode("verse");
    setShowFeatured(false);
    setAppSidebarOpen(true);
    setShowLeftSidebar(true);
    autoCollapsedRef.current = false;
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

  const handleBuildFromStudy = async () => {
    if (!results) return;
    const commentary = results.tabs?.commentary || {};
    const doctrinal = results.tabs?.doctrinal || {};
    const topical = results.tabs?.topical_chains || {};
    const greekHebrew = results.tabs?.greek_hebrew || {};
    const crossRefs = results.tabs?.cross_references || {};

    const scriptureRefs =
      commentary.verse_by_verse?.[0]?.reference ||
      commentary.passage_text?.reference ||
      input;

    const r = results as any;
    const studyPayload = {
      title: results.title || input,
      study_mode: studyMode,
      output_style: FIXED_OUTPUT_STYLE,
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
      tabs: { commentary, greek_hebrew: greekHebrew, cross_references: crossRefs, doctrinal, topical_chains: topical },
      user_notes: notes.filter(n => n.note_type === "note").map(n => n.content).join("\n"),
      user_highlights: notes.filter(n => n.note_type === "highlight").map(n => n.highlighted_text).join("\n"),
    };

    let queuedOk = false;
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const { error } = await supabase
          .from("study_to_message_queue" as any)
          .insert({ user_id: user.id, study_payload: studyPayload as any, consumed: false });
        if (!error) queuedOk = true;
      }
    } catch {}

    if (!queuedOk) {
      navigate("/sermons", { state: { fromStudy: studyPayload } });
      return;
    }
    navigate("/sermons");
  };

  const sidebarContent = (
    <StudyEngineSidebar
      activeMode={studyMode}
      onModeChange={(m) => { setStudyMode(m); clearResults(); }}
      onNewStudy={handleNewStudy}
      onLoadStudy={handleLoadStudy}
    />
  );

  return (
    <div className="study-workspace flex h-[calc(100dvh-9rem)] md:h-full bg-background overflow-hidden relative">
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

      {/* LEFT SIDEBAR — Study Modes + Library */}
      {showLeftSidebar && (
        <div className="hidden lg:flex w-56 shrink-0 border-r border-border">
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
          {/* Mobile sidebar trigger — labeled "Study Modes" with first-visit tooltip */}
          <div className="lg:hidden relative">
            <Sheet open={mobileSheetOpen} onOpenChange={setMobileSheetOpen}>
              <SheetTrigger asChild>
                <button className="flex items-center gap-2 px-3 py-2 rounded-lg bg-muted/50 border border-border hover:bg-muted transition-colors">
                  <Menu className="h-4 w-4" />
                  <span className="text-sm font-medium">Study Modes</span>
                  <ChevronDown className="h-3 w-3 text-muted-foreground" />
                </button>
              </SheetTrigger>
              <SheetContent
                side="left"
                className="p-0 w-72 flex flex-col bg-sidebar text-sidebar-foreground border-sidebar-border [&>button.absolute]:hidden"
              >
                <div className="flex items-center justify-between px-4 py-3 border-b border-sidebar-border shrink-0 bg-sidebar">
                  <span className="text-xs font-semibold uppercase tracking-widest text-sidebar-foreground/70">
                    Study Modes
                  </span>
                  <button
                    type="button"
                    onClick={() => setMobileSheetOpen(false)}
                    className="rounded-md p-1.5 text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent transition-colors"
                    aria-label="Close study modes"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
                <div className="flex-1 min-h-0 overflow-hidden bg-sidebar">
                  {sidebarContent}
                </div>
              </SheetContent>
            </Sheet>

            {showStudyModesTooltip && (
              <div className="absolute left-0 top-full mt-2 z-50 animate-in fade-in slide-in-from-top-1">
                <div className="relative bg-accent text-accent-foreground text-xs font-medium px-3 py-2 rounded-lg shadow-lg whitespace-nowrap">
                  <div className="absolute -top-1 left-4 h-2 w-2 rotate-45 bg-accent" />
                  Tap to choose study mode
                </div>
              </div>
            )}
          </div>


          {/* Left sidebar toggle (desktop) */}
          <Button variant="ghost" size="sm" onClick={() => setShowLeftSidebar(!showLeftSidebar)} className="hidden lg:flex h-8 w-8 p-0 rounded-lg">
            <PanelLeft className="h-4 w-4" />
          </Button>

          <div className="flex-1" />
        </div>

        {/* Main area */}
        <div className="flex-1 flex overflow-hidden">
          {/* CENTER PANE */}
          <div
            ref={contentRef}
            className="flex-1 overflow-y-auto"
            id="center-pane"
          >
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
                  <div className="mos-engine-welcome text-center mb-6">
                    <p className="mos-eyebrow">The Study Engine</p>
                    <h1>There's more <em>in the Word.</em></h1>
                    <p>
                      {MODE_DESCRIPTIONS[studyMode]}
                    </p>
                    {/* The two study surfaces answer different questions, and
                        their names never said which. */}
                    <p className="text-xs text-muted-foreground/70 mt-3">
                      Want one verse looked up instead — Greek and Hebrew roots, cross references,
                      how the translations differ?{" "}
                      <button
                        type="button"
                        onClick={() => navigate("/study")}
                        className="text-accent hover:underline font-medium"
                      >
                        Open Verse Reference
                      </button>.
                    </p>
                  </div>

                  {/* Featured sits directly under the lede, where it is the
                      first thing offered, rather than below the suggestion
                      chips where it was the last thing on the page. */}
                  <button
                    type="button"
                    className="mos-ui-featured"
                    onClick={() => setShowFeatured(true)}
                  >
                    <span className="mos-icon"><BookOpen /></span>
                    <span className="mos-ui-featured-body">
                      <strong>2 Peter 1:1–10 — Building a Life That Cannot Fall</strong>
                      <small>Explore a flagship deep study</small>
                    </span>
                    <span className="mos-ui-rank">Featured</span>
                  </button>

                  {/* Centred over the input it describes, rather than adrift
                      on the left. */}
                  <div className="flex justify-center">
                    <Badge className="bg-accent/10 text-accent border-accent/20 text-xs px-3 py-1 rounded-xl hover:bg-accent/10">
                      {MODE_LABELS[studyMode]}
                    </Badge>
                  </div>

                  <PremiumPromptInput
                    value={input}
                    onChange={setInput}
                    onSubmit={handleStudy}
                    placeholder={PLACEHOLDERS[studyMode]}
                    isLoading={isStudying}
                    showMic={true}
                  />

                  {/* Advisory mode-fit hint — suggests a better mode/tool, never blocks */}
                  {modeMismatch && (
                    <div className="rounded-xl border border-accent/30 bg-accent/5 px-4 py-3 text-xs text-muted-foreground">
                      <p className="mb-2">{modeMismatch.message}</p>
                      <div className="flex flex-wrap gap-1.5">
                        {modeMismatch.suggestions.map((m) => (
                          <button
                            key={m}
                            onClick={() => setStudyMode(m)}
                            className="px-3 py-1.5 rounded-lg bg-accent/10 text-accent font-medium hover:bg-accent/20 transition-colors"
                          >
                            Switch to {MODE_LABELS[m]}
                          </button>
                        ))}
                        {modeMismatch.useFocusField && (
                          <button
                            onClick={moveInputToFocus}
                            className="px-3 py-1.5 rounded-lg bg-accent/10 text-accent font-medium hover:bg-accent/20 transition-colors"
                          >
                            Move it to the Focus box
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Optional Focus / direction — steer the study without changing the subject */}
                  <div>
                    {!showFocus && !focus ? (
                      // A 12px text link under a large input was easy to miss
                      // entirely, and focus is the field that most changes what
                      // the study comes back with. It is a real control now.
                      <button
                        type="button"
                        onClick={() => setShowFocus(true)}
                        className="mos-ui-focus-cta"
                      >
                        <span className="mos-icon"><Crosshair /></span>
                        <span>
                          <strong>Aim this study</strong>
                          <small>Optional — tell the engine what to go after, and it builds toward it</small>
                        </span>
                        <Plus />
                      </button>
                    ) : (
                      <div className="rounded-xl border border-border/50 bg-card px-4 py-3">
                        <div className="flex items-center justify-between mb-1.5">
                          <label htmlFor="study-focus" className="text-[10px] uppercase tracking-wider text-muted-foreground/60 font-medium">
                            Focus this study (optional)
                          </label>
                          <button
                            onClick={() => { setShowFocus(false); setFocus(""); }}
                            className="text-[10px] text-muted-foreground/60 hover:text-foreground"
                          >
                            Clear
                          </button>
                        </div>
                        <textarea
                          id="study-focus"
                          value={focus}
                          onChange={(e) => setFocus(e.target.value)}
                          rows={3}
                          placeholder="Aim the study in a direction… e.g. 'Trace the delay between the promise and the judgment, through to the Babylonian exile. Keep every reference accurate.'"
                          className="w-full bg-transparent text-sm text-foreground placeholder:text-muted-foreground/50 resize-y outline-none"
                        />
                        <p className="text-[10px] text-muted-foreground/50 mt-1">
                          The engine still builds the full study — this just points it the way you want. It never overrides doctrine.
                        </p>
                      </div>
                    )}
                  </div>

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
                      </div>
                    </div>
                    <div className="flex items-center gap-2 overflow-x-auto flex-nowrap pb-2 mb-4">
                      <Button size="sm" onClick={handleBuildFromStudy} className="flex-shrink-0 rounded-xl gap-1.5 text-xs h-8 bg-accent hover:bg-accent/90 text-accent-foreground">
                        <ArrowRight className="h-3 w-3" /> Build Message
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
                    outputStyle={FIXED_OUTPUT_STYLE}
                    studyInput={input}
                    onBuildMessage={handleBuildFromStudy}
                    tabStates={tabStates}
                    onRetryTab={(tab) => retryTab(tab as any, input, studyMode, FIXED_OUTPUT_STYLE)}
                    onRefreshSections={refreshSections}
                  />
                </div>
              )}
            </div>
          </div>

          {/* RIGHT PANEL — Study Chat (only mounts after results render) */}
          {(() => {
            if (!isChatOpen) return null;
            const chatContext: StudyChatContext | undefined = results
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
            return <StudyChatPanel context={chatContext} onClose={() => setIsChatOpen(false)} />;
          })()}

          {/* Floating tab to re-open Study Chat (only when results exist) */}
          {!isChatOpen && hasResults && (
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

          {notesOpen && (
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
