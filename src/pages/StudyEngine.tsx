import { useState, useRef, useMemo } from "react";
import {
  BookOpen, Search, Layers, Map, Link2, Palette, User,
  Save, Loader2, Sparkles, ArrowRight, Copy, FileText, Menu, StickyNote, MessageSquare
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import PremiumPromptInput from "@/components/ui/premium-prompt-input";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { useStudyEngine, StudyMode, OutputStyle } from "@/hooks/useStudyEngine";
import { useStudyNotes, HighlightColor } from "@/hooks/useStudyNotes";
import StudyResults from "@/components/study-engine/StudyResults";
import StudyEngineSidebar from "@/components/study-engine/StudyEngineSidebar";
import StudyDetailPanel from "@/components/study-engine/StudyDetailPanel";
import StudyNotesPanel from "@/components/study-engine/StudyNotesPanel";
import FeaturedStudyView from "@/components/study-engine/FeaturedStudyView";
import { HighlightPopup, NoteInput, useTextSelection } from "@/components/study-engine/HighlightTools";
import NotesToMessageFlow from "@/components/study-engine/NotesToMessageFlow";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";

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
  verse: "Take a single verse and uncover its meaning, key words, immediate context, and doctrinal significance. Best for focused meditation on one scripture.",
  word: "Trace a biblical word back to its original language and explore how it's used across scripture. Great for understanding the depth behind familiar terms.",
  passage: "Walk through a passage verse by verse, examining flow, themes, and how each part connects. Ideal for preparing teachings or understanding larger sections.",
  context: "Understand why a passage was written — the audience, the book's purpose, the argument being made. Essential for avoiding misinterpretation.",
  chain: "Break down a biblical list or progression step by step, showing how each element builds on the last. Perfect for passages like 2 Peter 1:5–7 or the fruit of the Spirit.",
  theme: "Trace a theme across the whole of scripture — how it develops from Genesis to Revelation. Use this for topical study or sermon preparation.",
  character: "Study a biblical person's life, calling, failures, growth, and legacy. Powerful for devotional study and preaching illustrations.",
};

const PLACEHOLDERS: Record<StudyMode, string> = {
  verse: "Enter a verse reference… e.g. John 3:16, Acts 2:38",
  word: 'Enter a word and optional verse… e.g. "grace" or "faith in Hebrews 11:1"',
  passage: "Enter a passage range… e.g. Romans 8:28-39, 2 Peter 1:1-11",
  context: "Enter a scripture reference… e.g. Philippians 2:5-11",
  chain: "Enter a list passage… e.g. 2 Peter 1:5-7, Galatians 5:22-23",
  theme: "Enter a biblical theme… e.g. Holiness, Faith, Identity in Christ",
  character: "Enter a biblical person… e.g. David, Peter, Elijah",
};

const SUGGESTIONS = [
  { text: "Acts 2:38", mode: "verse" as StudyMode },
  { text: "grace in Ephesians 2:8", mode: "word" as StudyMode },
  { text: "Romans 8:28-39", mode: "passage" as StudyMode },
  { text: "2 Peter 1:5-7", mode: "chain" as StudyMode },
  { text: "Holiness", mode: "theme" as StudyMode },
  { text: "Peter", mode: "character" as StudyMode },
];

export default function StudyEngine() {
  const navigate = useNavigate();
  const [input, setInput] = useState("");
  const [studyMode, setStudyMode] = useState<StudyMode>("verse");
  const [outputStyle, setOutputStyle] = useState<OutputStyle>("simple");
  const [showFeatured, setShowFeatured] = useState(false);
  const [notesOpen, setNotesOpen] = useState(false);
  const [showNotesToMessage, setShowNotesToMessage] = useState(false);
  const [noteInput, setNoteInput] = useState<{ show: boolean; text: string; color: HighlightColor }>({ show: false, text: "", color: "gold" });
  const [detailPanel, setDetailPanel] = useState<{ open: boolean; title?: string; content?: any; type?: "word" | "verse" | "cross_reference" | "note" }>({ open: false });

  const contentRef = useRef<HTMLDivElement>(null);
  const sessionId = useMemo(() => crypto.randomUUID(), []);

  const {
    isStudying, isDeepening, results, deepenResult, deepeningSection,
    runStudy, deepenSection, saveStudy, loadResults, clearResults,
  } = useStudyEngine();

  const { notes, addHighlight, addNote, updateNote, deleteNote } = useStudyNotes(sessionId);
  const { selection, clearSelection } = useTextSelection(contentRef);

  const handleStudy = async () => {
    if (!input.trim()) return;
    setDetailPanel({ open: false });
    setShowFeatured(false);
    await runStudy(input.trim(), studyMode, outputStyle);
  };

  const handleSave = async () => {
    if (results) await saveStudy(input.trim(), studyMode, outputStyle, results);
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
        setShowFeatured(false);
        setDetailPanel({ open: false });
        // Load results directly into state
        clearResults();
        // Small delay to ensure state resets before loading
        setTimeout(() => {
          loadResults(data.results);
        }, 50);
      }
    } catch (e: any) {
      toast.error("Failed to load study");
    }
  };

  const handleNewStudy = () => {
    setInput("");
    setDetailPanel({ open: false });
    clearResults();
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

  const sidebarContent = (
    <StudyEngineSidebar
      activeMode={studyMode}
      onModeChange={(m) => { setStudyMode(m); if (results) handleNewStudy(); }}
      onNewStudy={handleNewStudy}
      onLoadStudy={handleLoadStudy}
    />
  );

  return (
    <div className="flex h-[calc(100vh-3.5rem)] bg-background overflow-hidden">
      {/* Desktop Sidebar */}
      <div className="hidden lg:flex w-64 shrink-0 border-r border-sidebar-border">
        {sidebarContent}
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 overflow-y-auto">
        {/* Mobile Header */}
        <div className="lg:hidden flex items-center gap-2 px-4 py-3 border-b border-border/50">
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="ghost" size="sm" className="h-8 w-8 p-0 rounded-lg">
                <Menu className="h-4 w-4" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="p-0 w-72">
              {sidebarContent}
            </SheetContent>
          </Sheet>
          <span className="text-sm font-semibold text-foreground">Study Engine</span>
        </div>

        <div className="flex-1 flex">
          {/* Center workspace */}
          <div ref={contentRef} className="flex-1 max-w-4xl mx-auto px-4 sm:px-8 py-8 sm:py-10 w-full relative">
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

            {/* Inline Note Input */}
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
            {/* Hero Header */}
            {!results && !isStudying && !showFeatured && (
              <div className="mb-10">
                <h1 className="font-['Playfair_Display'] text-2xl sm:text-3xl font-bold text-foreground mb-2">
                  Study Engine
                </h1>
                <p className="text-sm text-muted-foreground max-w-lg leading-relaxed">
                  {MODE_DESCRIPTIONS[studyMode]}
                </p>
              </div>
            )}

            {/* Input Section - shown when no results */}
            {!results && !isStudying && !showFeatured && (
              <div className="space-y-6">
                {/* Featured Study Card - shown first */}
                <Card className="border-accent/20 bg-card hover:border-accent/30 transition-all cursor-pointer group" onClick={() => setShowFeatured(true)}>
                  <CardContent className="p-5 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-xl bg-accent/10 flex items-center justify-center shrink-0">
                        <BookOpen className="h-5 w-5 text-accent" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-foreground group-hover:text-accent transition-colors">2 Peter 1:1–10 — Building a Life That Cannot Fall</p>
                        <p className="text-xs text-muted-foreground mt-0.5">Explore a flagship deep study on faith, growth, and godly character.</p>
                      </div>
                    </div>
                    <Badge className="bg-accent/10 text-accent border-accent/20 text-[10px] shrink-0 hover:bg-accent/10">Featured</Badge>
                  </CardContent>
                </Card>

                {/* Current Mode Indicator */}
                <div className="flex items-center gap-2">
                  <Badge className="bg-accent/10 text-accent border-accent/20 text-xs px-3 py-1 rounded-xl hover:bg-accent/10">
                    {MODE_LABELS[studyMode]}
                  </Badge>
                </div>

                {/* Output Style Chips */}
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

                {/* Main Input with Voice */}
                <PremiumPromptInput
                  value={input}
                  onChange={setInput}
                  onSubmit={handleStudy}
                  placeholder={PLACEHOLDERS[studyMode]}
                  isLoading={isStudying}
                  showMic={true}
                />

                {/* Quick Suggestions */}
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

            {/* Featured Study View */}
            {showFeatured && !results && !isStudying && (
              <div className="space-y-6">
                <div className="flex items-center gap-2">
                  <Button variant="ghost" size="sm" onClick={() => setShowFeatured(false)} className="rounded-xl text-xs gap-1.5 text-muted-foreground hover:text-foreground">
                    <ArrowRight className="h-3 w-3 rotate-180" /> Back
                  </Button>
                </div>
                <FeaturedStudyView onBuildMessage={() => navigate("/sermon-builder")} />
              </div>
            )}

            {/* Loading State */}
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
              <div className="space-y-6">
                {/* Results Header */}
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div>
                    <h2 className="font-['Playfair_Display'] text-xl sm:text-2xl font-bold text-foreground">
                      {results.title}
                    </h2>
                    <div className="flex items-center gap-2 mt-2">
                      <Badge className="bg-accent/10 text-accent border-accent/20 text-[10px] hover:bg-accent/10">
                        {MODE_LABELS[studyMode]}
                      </Badge>
                      <Badge variant="outline" className="text-[10px] text-muted-foreground/70">
                        {OUTPUT_STYLES.find(s => s.id === outputStyle)?.label}
                      </Badge>
                    </div>
                  </div>
                  <div className="flex gap-2 shrink-0 flex-wrap">
                    {notes.length > 0 && (
                      <Button
                        size="sm"
                        onClick={() => setShowNotesToMessage(!showNotesToMessage)}
                        className="rounded-xl gap-1.5 text-xs h-8 bg-accent hover:bg-accent/90 text-accent-foreground"
                      >
                        <MessageSquare className="h-3 w-3" /> Build Message From Notes
                      </Button>
                    )}
                    <Button variant="outline" size="sm" onClick={() => setNotesOpen(!notesOpen)} className="rounded-xl gap-1.5 text-xs h-8">
                      <StickyNote className="h-3 w-3" /> My Notes {notes.length > 0 && `(${notes.length})`}
                    </Button>
                    <Button variant="outline" size="sm" onClick={handleSave} className="rounded-xl gap-1.5 text-xs h-8">
                      <Save className="h-3 w-3" /> Save
                    </Button>
                    <Button variant="outline" size="sm" onClick={handleCopyResults} className="rounded-xl gap-1.5 text-xs h-8">
                      <Copy className="h-3 w-3" /> Copy
                    </Button>
                    <Button variant="outline" size="sm" onClick={handleNewStudy} className="rounded-xl gap-1.5 text-xs h-8">
                      <ArrowRight className="h-3 w-3" /> New Study
                    </Button>
                  </div>
                </div>

                {/* Notes to Message Flow */}
                {showNotesToMessage && notes.length > 0 && (
                  <NotesToMessageFlow
                    notes={notes}
                    scripture={input}
                    onClose={() => setShowNotesToMessage(false)}
                    onSendToBuilder={(msg) => {
                      navigate("/sermon-builder", { state: { fromNotes: msg } });
                    }}
                  />
                )}

                <StudyResults
                  results={results}
                  studyMode={studyMode}
                  onDeepen={deepenSection}
                  isDeepening={isDeepening}
                  deepeningSection={deepeningSection}
                  deepenResult={deepenResult}
                  outputStyle={outputStyle}
                />
              </div>
            )}
          </div>

          {/* Right Panels */}
          {!notesOpen && (
            <StudyDetailPanel
              open={detailPanel.open}
              onClose={() => setDetailPanel({ open: false })}
              title={detailPanel.title}
              content={detailPanel.content}
              type={detailPanel.type}
            />
          )}
          <StudyNotesPanel
            open={notesOpen}
            onClose={() => setNotesOpen(false)}
            notes={notes}
            onUpdate={updateNote}
            onDelete={deleteNote}
            onBuildMessage={() => { setNotesOpen(false); setShowNotesToMessage(true); }}
          />
        </div>
      </div>
    </div>
  );
}
