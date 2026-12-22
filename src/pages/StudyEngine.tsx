import { useState, useRef, useMemo, useEffect, useCallback, type PointerEvent as ReactPointerEvent } from "react";
import {
  ArrowLeft, ArrowRight, BookOpen, Check, ChevronDown, ChevronRight, Flame, History, Menu, PanelLeft, Plus, X,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useSidebar } from "@/components/ui/sidebar";
import MicButton from "@/components/ui/MicButton";
import { useMobileNav } from "@/contexts/MobileNavContext";
import { useStudyEngine, StudyMode, OutputStyle } from "@/hooks/useStudyEngine";
import { useAccess } from "@/hooks/useAccess";
import { getModeMismatch } from "@/lib/studyModeGuard";
import { useStudyNotes, HighlightColor } from "@/hooks/useStudyNotes";
import StudyResults from "@/components/study-engine/StudyResults";
import { TextSizeControl, useStudyTextScale, STUDY_SCALES, zoomOf } from "@/components/TextSizeControl";
import StudyEngineSidebar from "@/components/study-engine/StudyEngineSidebar";
import StudyNotesPanel from "@/components/study-engine/StudyNotesPanel";
import FeaturedStudyView from "@/components/study-engine/FeaturedStudyView";
import NotesToMessageFlow from "@/components/study-engine/NotesToMessageFlow";
import StudyChatPanel, { type StudyChatContext } from "@/components/study-engine/StudyChatPanel";
import { HighlightPopup, NoteInput, useTextSelection } from "@/components/study-engine/HighlightTools";
import { AddToNotesModal } from "@/components/notes/SelectionNotePopup";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";
import { useWorkspaceSession } from "@/hooks/useWorkspaceSession";
import { useEarlierStudy } from "@/hooks/useEarlierStudy";
import { useAuth } from "@/contexts/AuthContext";
import { useSavedStudies } from "@/components/study-engine/useSavedStudies";
import { GuidedStudy, type GuidedSaved } from "@/components/study-engine/GuidedStudy";
import { ScripturePreview, useScriptureLinks } from "@/components/study-engine/ScriptureLinks";
import "@/styles/app/engine.css";
import { Hint } from "@/components/ui/hint";
import { STUDY_MODE_TEXT } from "@/lib/hints";


const MODES: StudyMode[] = ["verse", "word", "passage", "context", "chain", "theme", "character", "word_journey", "type_shadow", "guided"];

/** The one word on each mode's button. */
const MODE_SHORT: Record<StudyMode, string> = {
  verse: "Verse", word: "Word", passage: "Passage", context: "Context", chain: "Chain", theme: "Theme", character: "Character",
  word_journey: "Follow a word", type_shadow: "Type & shadow", guided: "Guided",
};

const MODE_LABELS: Record<StudyMode, string> = {
  verse: "Verse study",
  word: "Word study",
  passage: "Passage study",
  context: "Context study",
  chain: "Chain study",
  theme: "Theme study",
  character: "Character study",
  word_journey: "Follow a word",
  type_shadow: "Type & shadow",
  guided: "Guided study",
};

/** What each mode does: shown under the mode and in its hover / tap note. */
const MODE_DESCRIPTIONS: Record<StudyMode, string> = STUDY_MODE_TEXT;

/** What each mode takes, shown in the empty box. */
const EXAMPLES: Record<StudyMode, string> = {
  verse: "John 3:16",
  word: "grace in Ephesians 2:8",
  passage: "Romans 8:28-39",
  context: "Philippians 2:5-11",
  chain: "2 Peter 1:5-7",
  theme: "Faith",
  character: "Peter",
  word_journey: "grace (or G5485)",
  type_shadow: "Exodus 12:1-13 or the Passover lamb",
  guided: "Psalm 23",
};

/** The five parts of a study, in the order they are shown while it is being written. */
const STAGES: [keyof ReturnType<typeof useStudyEngine>["tabStates"], string][] = [
  ["commentary", "Commentary"], ["greek_hebrew", "Greek / Hebrew"], ["cross_references", "Cross References"],
  ["doctrinal", "Doctrinal"], ["topical_chains", "Topical Chains"],
];

/** When something was saved, in the words a person would use. */
function when(iso: string) {
  const d = new Date(iso), now = new Date();
  const days = Math.round((new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime() - new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()) / 86400000);
  if (days <= 0) return "today";
  if (days === 1) return "yesterday";
  return d.toLocaleDateString(undefined, { day: "numeric", month: "short", ...(d.getFullYear() !== now.getFullYear() ? { year: "numeric" } : {}) });
}

// Starting examples, one per mode. Deliberately ordinary: they are there to
// show what each mode takes, not to point the study anywhere in particular.
const SUGGESTIONS = [
  { text: "John 3:16", mode: "verse" as StudyMode },
  { text: "grace in Ephesians 2:8", mode: "word" as StudyMode },
  { text: "Romans 8:28-39", mode: "passage" as StudyMode },
  { text: "Philippians 2:5-11", mode: "chain" as StudyMode },
  { text: "Faith", mode: "theme" as StudyMode },
  { text: "Peter", mode: "character" as StudyMode },
  { text: "mercy", mode: "word_journey" as StudyMode },
  { text: "Numbers 21:4-9", mode: "type_shadow" as StudyMode },
  { text: "Psalm 23", mode: "guided" as StudyMode },
];

export default function StudyEngine() {
  // Believer has the Study Engine but no preaching: no "build a message" ways out of a study.
  const { preach: canPreach } = useAccess();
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
  // Bigger letters for weaker eyes (owner, 2026-12-20); the same choice as in a study's results.
  const [studyScale, setStudyScale] = useStudyTextScale();
  const [notesOpen, setNotesOpen] = useState(false);
  const [showNotesToMessage, setShowNotesToMessage] = useState(false);
  const [showLeftSidebar, setShowLeftSidebar] = useState(true);
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);
  const [showStudyModesTooltip, setShowStudyModesTooltip] = useState(false);
  const [noteInput, setNoteInput] = useState<{ show: boolean; text: string; color: HighlightColor }>({ show: false, text: "", color: "gold" });

  const contentRef = useRef<HTMLDivElement>(null);
  // Guided study runs its own screen; a tapped reference opens in a preview sheet.
  const [guided, setGuided] = useState<{ passage: string; saved: GuidedSaved | null } | null>(null);
  const [refPreview, setRefPreview] = useState<string | null>(null);
  const resultsRef = useRef<HTMLElement>(null);
  const openRefPreview = useCallback((label: string) => setRefPreview(label), []);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const workspace = useWorkspaceSession({
    sessionType: "study_session",
    workspaceKey: "study_engine_current",
    debounceMs: 2000,
  });

  const {
    isStudying, isDeepening, tabStates, hasResults, resultTitle, coreData, deepenResult, deepeningSection,
    runStudy, openEarlierStudy, currentJobId, retryTab, deepenSection, saveStudy, loadResults, clearResults, refreshSections,
  } = useStudyEngine();
  const { user } = useAuth();
  const { study: earlier, finishWith: finishWithEarlier } = useEarlierStudy(user?.id, !hasResults && !isStudying);

  // The library: listed in the sidebar, and on the page under "Your recent studies".
  const { studies, refetch: refetchStudies, remove: removeStudy } = useSavedStudies();

  // Study Chat starts CLOSED on every visit. Auto-opens once results render.
  const [isChatOpen, setIsChatOpen] = useState<boolean>(false);
  // Below the width where the assistant is docked beside the study, it opens in a sheet.
  const [chatSheetOpen, setChatSheetOpen] = useState(false);

  // The phone dock's "Chat" button asks for the assistant.
  const mobileNav = useMobileNav();
  useEffect(() => {
    if (mobileNav.intent !== "open-study-chat") return;
    if (typeof window !== "undefined" && window.innerWidth >= 1024) setIsChatOpen(true);
    else setChatSheetOpen(true);
    mobileNav.clearIntent();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mobileNav.intent]);

  const { setOpen: setAppSidebarOpen, open: appSidebarOpen } = useSidebar();
  const autoCollapsedRef = useRef(false);
  const [showCollapseTooltip, setShowCollapseTooltip] = useState(false);

  // The app's own rail folds away as soon as the Study Engine is used, so only the
  // study sidebar (modes + library) is left on the left. Any press inside the page
  // folds it — choosing a mode, typing, a chip, a saved study — not only finished
  // results. The rail's own button, and the engine's "Expand main sidebar" tab,
  // still bring it back; the next press inside the page folds it again.
  // Tablet and wider only: on phones the rail is not drawn.
  const appSidebarOpenRef = useRef(appSidebarOpen);
  appSidebarOpenRef.current = appSidebarOpen;
  const railOpenOnEntryRef = useRef(appSidebarOpen);
  const foldAppRail = useCallback((e: ReactPointerEvent<HTMLDivElement>) => {
    if (typeof window === "undefined" || window.innerWidth < 768) return;
    if ((e.target as HTMLElement | null)?.closest?.(".mos-engine-rail")) return;
    if (appSidebarOpenRef.current) setAppSidebarOpen(false);
  }, [setAppSidebarOpen]);
  // Leaving the Study Engine gives the rest of the app its rail back as it was.
  // (setOpen from the sidebar changes identity whenever `open` changes, so it is
  // read through a ref here; as a dependency it would undo every fold at once.)
  const setAppSidebarOpenRef = useRef(setAppSidebarOpen);
  setAppSidebarOpenRef.current = setAppSidebarOpen;
  useEffect(() => () => { if (railOpenOnEntryRef.current) setAppSidebarOpenRef.current(true); }, []);
  // Opening the Study Engine folds it too (owner, 2026-12-15: "when you open the study engine, collapse the
  // main sidebar so just the study engine sidebar is there"), without waiting for the first press.
  useEffect(() => {
    if (typeof window !== "undefined" && window.innerWidth >= 768 && appSidebarOpenRef.current) setAppSidebarOpenRef.current(false);
  }, []);

  useEffect(() => {
    const hasRenderedResults = hasResults && !!resultTitle;
    if (hasRenderedResults && !autoCollapsedRef.current) {
      autoCollapsedRef.current = true;
      if (typeof window !== "undefined" && window.innerWidth >= 768) setAppSidebarOpen(false);
      // The study sidebar stays beside the results when there is room for it next to
      // the docked assistant; on narrower screens it folds for reading space.
      if (typeof window !== "undefined" && window.innerWidth < 1280) setShowLeftSidebar(false);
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

  // Every Scripture reference in the study's text becomes a link to the verse.
  useScriptureLinks(resultsRef, openRefPreview, !!results && !guided);

  // "View" on a saved mark opens My highlights (and puts the assistant away so the two do not crowd).
  const openHighlights = useCallback(() => { setIsChatOpen(false); setNotesOpen(true); }, []);
  const { notes, addHighlight, updateNote, deleteNote } = useStudyNotes(undefined, openHighlights);
  // The selection on its way to the Notes page (the Add to Notes sheet).
  const [toNotesText, setToNotesText] = useState<string | null>(null);
  const { selection, clearSelection } = useTextSelection(contentRef);

  // Advisory: does the typed input fit the selected mode? Non-blocking.
  const modeMismatch = useMemo(() => getModeMismatch(input, studyMode), [input, studyMode]);

  const handleStudy = async () => {
    if (!input.trim()) return;
    setShowFeatured(false);
    if (studyMode === "guided") { setGuided({ passage: input.trim(), saved: null }); return; }
    await runStudy(input.trim(), studyMode, FIXED_OUTPUT_STYLE, focus.trim());
  };

  // Relocate an essay-style entry from the main box into the Focus field.
  const moveInputToFocus = () => {
    setFocus((prev) => (prev.trim() ? `${prev.trim()}\n${input.trim()}` : input.trim()));
    setInput("");
    setShowFocus(true);
  };

  const handleSave = async () => {
    if (!hasResults) return;
    const saved = await saveStudy(input.trim(), studyMode, FIXED_OUTPUT_STYLE);
    // so the study just saved is in the library without a reload
    if (saved) { refetchStudies(); finishWithEarlier(currentJobId); }
  };

  // A study that was left while it was being written, or finished and never saved.
  const handleOpenEarlier = async () => {
    if (!earlier) return;
    const { input: subject, studyMode: mode, focus: aim } = earlier;
    if (!(await openEarlierStudy(earlier))) return;
    setInput(subject);
    setStudyMode(mode);
    setFocus(aim);
    setShowFeatured(false);
  };

  // Each step of a study starts at the top of the page: the box, the wait, the finished study.
  const phase = showFeatured && !hasResults && !isStudying ? "featured" : isStudying ? "running" : hasResults ? "done" : "idle";
  useEffect(() => {
    contentRef.current?.scrollTo({ top: 0 });
    document.getElementById("main-content")?.scrollTo({ top: 0 });
  }, [phase]);

  // The box grows with what is typed, as the old prompt box did.
  useEffect(() => {
    const ta = inputRef.current;
    if (!ta) return;
    ta.style.height = "auto";
    ta.style.height = `${Math.min(ta.scrollHeight + 2, 240)}px`;
  }, [input, studyMode, hasResults, isStudying, showFeatured]);

  const handleLoadStudy = async (study: { id: string; title: string; study_mode: string; input_text: string }) => {
    try {
      const { data, error } = await supabase
        .from("study_entries" as any)
        .select("*")
        .eq("id", study.id)
        .single() as any;
      if (error) throw error;
      if (data?.results && (data.study_mode || study.study_mode) === "guided") {
        setShowFeatured(false);
        setGuided({ passage: data.input_text || study.input_text, saved: (data.results?.guided ?? null) as GuidedSaved | null });
        return;
      }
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
    // Back to the plain screen: the study sidebar returns and the assistant (which belongs to a finished
    // study) goes. Resetting autoCollapsedRef here means the results effect never runs its own close, so
    // the assistant used to stay open on the plain screen and on Guided study.
    setShowLeftSidebar(true);
    setIsChatOpen(false);
    autoCollapsedRef.current = false;
    setTimeout(() => {
      const el = document.querySelector<HTMLTextAreaElement>('#center-pane textarea');
      el?.focus();
    }, 60);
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

  const handleAddToNotes = () => {
    if (!selection) return;
    setToNotesText(selection.text);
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
      studies={studies}
      onDeleteStudy={removeStudy}
    />
  );

  // What the assistant is told about the study in front of it.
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

  const governingTruth = coreData?.prior_analysis?.governing_truth;
  const recent = studies.slice(0, 6);

  return (
    <div className="mx mos-engine" onPointerDownCapture={foldAppRail}>
      {/* Bring the app's own rail back (when it is folded away). While the study sidebar is open this tab
          would sit on its edge, and the rail's own toggle does the same job, so it shows only when both are folded. */}
      {!appSidebarOpen && !showLeftSidebar && (
        <button
          type="button"
          onClick={() => setAppSidebarOpen(true)}
          className="mos-engine-rail"
          aria-label="Expand main sidebar"
          title="Expand main sidebar"
        >
          <ChevronRight />
        </button>
      )}

      {/* One-time tooltip on first auto-collapse */}
      {showCollapseTooltip && (
        <div className="mos-engine-railtip">
          Menu folded for reading space. Click the arrow on the left to bring it back.
        </div>
      )}

      {/* LEFT SIDEBAR — Study Modes + Library */}
      {showLeftSidebar && (
        <div className="mos-engine-side">
          {sidebarContent}
        </div>
      )}

      {/* MAIN CONTENT */}
      <div className="mos-engine-col">
        {/* CENTER PANE */}
        <div ref={contentRef} className="mos-engine-pane" id="center-pane">
          <div className="mos-engine-bar">
            {/* Phones: the sidebar opens in a sheet — "Study Modes", with a first-visit tooltip */}
            <Sheet open={mobileSheetOpen} onOpenChange={setMobileSheetOpen}>
              <SheetTrigger asChild>
                <button type="button" className="mx-tbtn mos-engine-modesbtn">
                  <Menu /> Study Modes <ChevronDown />
                </button>
              </SheetTrigger>
              <SheetContent side="left" className="mx mos-eside-sheet">
                <div className="mos-eside-sheethead">
                  <SheetTitle asChild><span className="mx-label">Study Modes</span></SheetTitle>
                  <button type="button" className="mx-x" onClick={() => setMobileSheetOpen(false)} aria-label="Close study modes">
                    <X />
                  </button>
                </div>
                <div className="mos-eside-sheetbody">
                  {sidebarContent}
                </div>
              </SheetContent>
            </Sheet>
            {showStudyModesTooltip && (
              <div className="mos-engine-tip">Tap to choose study mode</div>
            )}

            {/* Wider screens: fold the study sidebar away, or bring it back */}
            <button
              type="button"
              className="mx-icon-btn mos-engine-fold"
              onClick={() => setShowLeftSidebar(!showLeftSidebar)}
              aria-pressed={showLeftSidebar}
              aria-label={showLeftSidebar ? "Hide study modes sidebar" : "Expand study modes sidebar"}
              title={showLeftSidebar ? "Hide study modes" : "Expand study modes"}
            >
              <PanelLeft />
            </button>
          </div>

          {/* Highlight Popup */}
          {selection && (
            <HighlightPopup
              selectedText={selection.text}
              position={selection.position}
              onHighlight={handleHighlight}
              onAddNote={handleStartNote}
              onAddToNotes={handleAddToNotes}
              onClose={clearSelection}
            />
          )}

          <AddToNotesModal
            open={toNotesText !== null}
            onOpenChange={(o) => { if (!o) setToNotesText(null); }}
            selectedText={toNotesText ?? ""}
            source="study_engine"
            sourceReference={results?.tabs?.commentary?.passage_text?.reference || input || undefined}
          />

          {noteInput.show && (
            <div className="mx-epage">
              <NoteInput
                highlightedText={noteInput.text}
                highlightColor={noteInput.color}
                onSave={handleSaveNote}
                onCancel={() => setNoteInput({ show: false, text: "", color: "gold" })}
              />
            </div>
          )}

          {/* Study input */}
          {!results && !isStudying && !showFeatured && !guided && (
            <div className="mx-ecol mx-enter">
              <div>
                <p className="mx-eyebrow">Study Engine</p>
                <h1 className="mx-greet">What are you <em>studying</em>?</h1>
                <p className="mx-lede">Ten ways into the text. Choose one, name the passage, and aim it if you want to.</p>

                {/* Featured sits directly under the lede, where it is the
                    first thing offered, rather than below the suggestion
                    chips where it was the last thing on the page. */}
                <button type="button" className="mx-tool" style={{ marginTop: 18 }} onClick={() => setShowFeatured(true)}>
                  <span className="mx-ic"><BookOpen /></span>
                  <div>
                    <strong>Featured study</strong>
                    <small>2 Peter 1:1–10 · Building a Life That Cannot Fall</small>
                  </div>
                  <ChevronRight />
                </button>

                {earlier && (
                  <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 10 }}>
                    <button type="button" className="mx-tool" style={{ flex: 1, minWidth: 0 }} onClick={() => void handleOpenEarlier()}>
                      <span className="mx-ic"><History /></span>
                      <div>
                        <strong>{earlier.running ? "Your study is still being written" : "Your last study, not saved yet"}</strong>
                        <small>{earlier.input.slice(0, 60)} · {MODE_LABELS[earlier.studyMode] ?? "Study"}</small>
                      </div>
                      <ChevronRight />
                    </button>
                    <button type="button" className="mx-icon-btn" onClick={() => finishWithEarlier(earlier.id)} aria-label="Put this study away" title="Put this study away"><X /></button>
                  </div>
                )}
              </div>

              <div>
                <div className="mx-modes" role="group" aria-label="Study mode">
                  {MODES.map((m) => (
                    <Hint key={m} title={MODE_LABELS[m]} text={MODE_DESCRIPTIONS[m]} side="bottom">
                      <button type="button" className="mx-mode" aria-pressed={studyMode === m} onClick={() => setStudyMode(m)}>
                        {MODE_SHORT[m]}
                      </button>
                    </Hint>
                  ))}
                </div>

                <form
                  className="mx-askp"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!input.trim()) { inputRef.current?.focus(); return; }
                    handleStudy();
                  }}
                >
                  <p className="mx-label">{MODE_LABELS[studyMode]}</p>
                  <p className="mx-desc">{MODE_DESCRIPTIONS[studyMode]}</p>
                  <textarea
                    ref={inputRef}
                    className="mx-big"
                    rows={1}
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey && input.trim() && !isStudying) {
                        e.preventDefault();
                        handleStudy();
                      }
                    }}
                    placeholder={`e.g. ${EXAMPLES[studyMode]}`}
                    autoComplete="off"
                    aria-label={`${MODE_LABELS[studyMode]}: what to study`}
                  />
                  <div className="mos-engine-voice">
                    <MicButton
                      className="mos-engine-mic"
                      size="sm"
                      onTranscript={(t) => setInput((prev) => (prev ? prev + " " + t : t))}
                    />
                    <span>Or say it</span>
                  </div>

                  {/* Advisory mode-fit hint — suggests a better mode/tool, never blocks */}
                  {modeMismatch && (
                    <div className="mos-engine-fit">
                      {modeMismatch.message}
                      <div>
                        {modeMismatch.suggestions.map((m) => (
                          <button key={m} type="button" onClick={() => setStudyMode(m)}>
                            Switch to {MODE_LABELS[m]}
                          </button>
                        ))}
                        {modeMismatch.useFocusField && (
                          <button type="button" onClick={moveInputToFocus}>
                            Move it to the Focus box
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Optional Focus / direction — steer the study without changing the subject */}
                  {!showFocus && !focus ? (
                    // A 12px text link under a large input was easy to miss
                    // entirely, and focus is the field that most changes what
                    // the study comes back with. It is a real control now.
                    <button type="button" className="mx-focus-cta" onClick={() => setShowFocus(true)}>
                      <Plus /> Add a focus — aim the study in a direction
                    </button>
                  ) : (
                    <div className="mx-focus-box">
                      <div className="mos-engine-focushead">
                        <label htmlFor="study-focus">Focus · aim the study</label>
                        <button type="button" onClick={() => { setShowFocus(false); setFocus(""); }}>Clear</button>
                      </div>
                      <textarea
                        id="study-focus"
                        className="mos-engine-focus"
                        value={focus}
                        onChange={(e) => setFocus(e.target.value)}
                        rows={3}
                        placeholder="e.g. Trace the delay between the promise and the judgment. Keep every reference accurate."
                      />
                      <p>The engine still builds the full study — this just points it the way you want. It never overrides doctrine.</p>
                    </div>
                  )}

                  <button type="submit" className="mx-btn mx-lamp mx-wide">
                    Begin the study <ArrowRight />
                  </button>
                </form>

                {/* The two study surfaces answer different questions, and
                    their names never said which. */}
                <p className="mx-vnote mos-engine-also">
                  Want one verse looked up instead — Greek and Hebrew roots, cross references,
                  how the translations differ?{" "}
                  <button type="button" onClick={() => navigate("/study")}>Open Verse Reference</button>
                </p>
              </div>

              <section>
                <div className="mx-sechead" style={{ marginTop: 28 }}><span className="mx-label">Try these</span></div>
                <div className="mx-chips">
                  {SUGGESTIONS.map((s) => (
                    <button key={s.text} type="button" className="mx-chip" onClick={() => { setInput(s.text); setStudyMode(s.mode); }}>
                      {s.text}
                    </button>
                  ))}
                </div>
              </section>

              <section>
                <div className="mx-sechead"><h2 className="mx-sec">Your recent studies</h2></div>
                {recent.length > 0 ? (
                  <div className="mx-rows">
                    {recent.map((st) => (
                      <button key={st.id} type="button" className="mx-mrow" onClick={() => handleLoadStudy(st)}>
                        <strong>{st.title || st.input_text}</strong>
                        <span className="mx-label">{when(st.created_at)}</span>
                        <small>{MODE_LABELS[st.study_mode as StudyMode] ?? "Study"}</small>
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="mos-engine-none">The studies you save are kept here.</p>
                )}
              </section>
            </div>
          )}

          {/* Featured */}
          {showFeatured && !results && !isStudying && !guided && (
            <div className="mx-epage">
              <div className="mos-engine-backrow">
                <button type="button" className="mx-backl" onClick={() => setShowFeatured(false)}>
                  <ArrowLeft /> Back
                </button>
                <TextSizeControl steps={STUDY_SCALES} baseline={1} value={studyScale} onChange={setStudyScale} label="Text size of the study" />
              </div>
              <div className="mos-study-zoom" style={zoomOf(studyScale)}>
                <FeaturedStudyView onBuildMessage={canPreach ? () => navigate("/sermons") : undefined} />
              </div>
            </div>
          )}

          {/* Loading: the five parts of the study, each marked as it comes back */}
          {isStudying && !results && (
            <div className="mx-ecol mx-enter">
              <div className="mx-runp">
                <p className="mx-eyebrow" style={{ justifyContent: "center" }}>{MODE_LABELS[studyMode]}</p>
                <h2>Searching the scriptures…</h2>
                {input.trim() && <p className="mx-lede">{input.trim()}</p>}
                <div className="mx-stages">
                  {STAGES.map(([key, label]) => {
                    const st = tabStates[key].status;
                    return (
                      <div key={key} className="mx-stage" data-s={st === "loaded" ? "done" : st === "loading" ? "now" : st === "error" ? "bad" : "wait"}>
                        <i><Check strokeWidth={3} /></i>{label}
                      </div>
                    );
                  })}
                </div>
                <p className="mos-engine-runnote">This may take a moment for deeper analysis</p>
              </div>
            </div>
          )}

          {/* Results */}
          {/* Guided study: the person's own study, step by step */}
          {guided && (
            <div className="mx-epage">
              <div className="mos-engine-backrow is-end">
                <TextSizeControl steps={STUDY_SCALES} baseline={1} value={studyScale} onChange={setStudyScale} label="Text size of the study" />
              </div>
              <div className="mos-study-zoom" style={zoomOf(studyScale)}>
                <GuidedStudy key={guided.passage} passage={guided.passage} saved={guided.saved} onExit={() => setGuided(null)} />
              </div>
            </div>
          )}

          {/* Results — shown as soon as the first section is in; the rest fill in as they finish */}
          {results && !guided && (
            <article className="mx-epage" ref={resultsRef}>
              {isStudying && (
                <div className="mos-engine-still" role="status">
                  <span className="mos-engine-dots" aria-hidden="true"><i /><i /><i /></span>
                  Still writing: {STAGES.filter(([k]) => tabStates[k].status === "loading").map(([, l]) => l).join(", ") || "the last section"}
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
                selectionPill={false}
                onBuildMessage={canPreach ? handleBuildFromStudy : undefined}
                tabStates={tabStates}
                onRetryTab={(tab) => retryTab(tab as any, input, studyMode, FIXED_OUTPUT_STYLE)}
                onRefreshSections={refreshSections}
                head={{
                  eyebrow: MODE_LABELS[studyMode],
                  title: displayTitle,
                  onSave: handleSave,
                  onNewStudy: handleNewStudy,
                  onAsk: () => setChatSheetOpen(true),
                  onHighlights: openHighlights,
                  highlightCount: notes.length,
                }}
                governingTruth={typeof governingTruth === "string" ? governingTruth : undefined}
              >
                {canPreach && showNotesToMessage && notes.length > 0 && (
                  <div className="mos-engine-n2m">
                    <NotesToMessageFlow
                      notes={notes}
                      scripture={input}
                      onClose={() => setShowNotesToMessage(false)}
                      onSendToBuilder={(msg) => navigate("/sermons", { state: { fromNotes: msg } })}
                    />
                  </div>
                )}
              </StudyResults>
            </article>
          )}
        </div>

        {/* RIGHT PANEL — the study assistant (only mounts after results render) */}
        {isChatOpen && !isStudying && (
          <div className="mos-engine-aside">
            <StudyChatPanel context={chatContext} onClose={() => setIsChatOpen(false)} />
          </div>
        )}

        {/* Tab to re-open the assistant (only when results exist) */}
        {!isChatOpen && hasResults && !isStudying && (
          <button
            type="button"
            onClick={() => setIsChatOpen(true)}
            className="mos-engine-chattab"
            aria-label="Open study chat"
            title="Open the study assistant"
          >
            <Flame />
            <span>Ask</span>
          </button>
        )}

        {notesOpen && (
          <StudyNotesPanel
            open={notesOpen}
            onClose={() => setNotesOpen(false)}
            notes={notes}
            onUpdate={updateNote}
            onDelete={deleteNote}
            onBuildMessage={canPreach ? () => { setNotesOpen(false); setShowNotesToMessage(true); } : undefined}
          />
        )}
      </div>

      {/* A tapped Scripture reference: the verse, and a way into the Reader (the study is stashed first) */}
      <ScripturePreview
        label={refPreview}
        onClose={() => setRefPreview(null)}
        beforeLeave={() => {
          try { sessionStorage.setItem("study_engine_return", JSON.stringify({ input, studyMode, results })); } catch { /* the link still works */ }
        }}
      />

      {/* The assistant in a sheet, where there is no room to dock it */}
      <Sheet open={chatSheetOpen} onOpenChange={setChatSheetOpen}>
        <SheetContent side="bottom" className="mx mos-engine-chatsheet">
          <SheetTitle className="sr-only">Study assistant</SheetTitle>
          <span className="mx-grip" />
          {chatSheetOpen && (
            <StudyChatPanel variant="mobile" context={chatContext} onClose={() => setChatSheetOpen(false)} />
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
