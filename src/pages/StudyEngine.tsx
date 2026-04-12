import { useState } from "react";
import { BookOpen, Search, Layers, Map, Link2, Palette, User, ChevronDown, Save, Loader2, ArrowRight, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useStudyEngine, StudyMode, OutputStyle } from "@/hooks/useStudyEngine";
import StudyResults from "@/components/study-engine/StudyResults";

const STUDY_MODES: { id: StudyMode; label: string; icon: React.ComponentType<any>; description: string }[] = [
  { id: "verse", label: "Verse Study", icon: BookOpen, description: "Deep dive into a single verse" },
  { id: "word", label: "Word Study", icon: Search, description: "Explore a word's meaning and significance" },
  { id: "passage", label: "Passage Study", icon: Layers, description: "Study a section of scripture" },
  { id: "context", label: "Context Study", icon: Map, description: "Understand the setting and background" },
  { id: "chain", label: "Chain Study", icon: Link2, description: "Break down a list or progression" },
  { id: "theme", label: "Theme Study", icon: Palette, description: "Trace a theme across scripture" },
  { id: "character", label: "Character Study", icon: User, description: "Study a biblical person's life" },
];

const OUTPUT_STYLES: { id: OutputStyle; label: string }[] = [
  { id: "simple", label: "Simple" },
  { id: "deep", label: "Deep" },
  { id: "teaching", label: "Teaching" },
  { id: "preaching", label: "Preaching" },
  { id: "devotional", label: "Devotional" },
];

export default function StudyEngine() {
  const [input, setInput] = useState("");
  const [studyMode, setStudyMode] = useState<StudyMode>("verse");
  const [outputStyle, setOutputStyle] = useState<OutputStyle>("simple");
  const { isStudying, isDeepening, results, deepenResult, deepeningSection, runStudy, deepenSection, saveStudy, clearResults } = useStudyEngine();

  const handleStudy = async () => {
    if (!input.trim()) return;
    await runStudy(input.trim(), studyMode, outputStyle);
  };

  const handleSave = async () => {
    if (results) {
      await saveStudy(input.trim(), studyMode, outputStyle, results);
    }
  };

  const handleNewStudy = () => {
    setInput("");
    clearResults();
  };

  const placeholders: Record<StudyMode, string> = {
    verse: "Enter a verse reference… e.g. John 3:16, Acts 2:38",
    word: 'Enter a word and optional verse… e.g. "grace" or "faith in Hebrews 11:1"',
    passage: "Enter a passage range… e.g. Romans 8:28-39, 2 Peter 1:1-11",
    context: "Enter a scripture reference… e.g. Philippians 2:5-11",
    chain: "Enter a list passage… e.g. 2 Peter 1:5-7, Galatians 5:22-23",
    theme: "Enter a biblical theme… e.g. Holiness, Faith, Identity in Christ",
    character: "Enter a biblical person… e.g. David, Peter, Elijah",
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
        {/* Header */}
        <div className="mb-10">
          <div className="flex items-center gap-3 mb-3">
            <div className="h-10 w-10 rounded-2xl bg-accent/10 flex items-center justify-center">
              <BookOpen className="h-5 w-5 text-accent" />
            </div>
            <h1 className="font-['Playfair_Display'] text-2xl sm:text-3xl font-bold text-foreground">
              Study Engine
            </h1>
          </div>
          <p className="text-muted-foreground text-sm max-w-xl">
            Go deeper into scripture with structured verse studies, word studies, passage analysis, and more.
          </p>
        </div>

        {/* Study Mode Selector */}
        {!results && (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2 mb-8">
              {STUDY_MODES.map((mode) => {
                const Icon = mode.icon;
                const isActive = studyMode === mode.id;
                return (
                  <button
                    key={mode.id}
                    onClick={() => setStudyMode(mode.id)}
                    className={`group flex flex-col items-center gap-1.5 p-3 rounded-2xl border transition-all duration-200 text-center ${
                      isActive
                        ? "border-accent bg-accent/8 text-foreground"
                        : "border-border bg-card hover:border-accent/40 text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    <Icon className={`h-4.5 w-4.5 ${isActive ? "text-accent" : "opacity-50 group-hover:opacity-80"}`} />
                    <span className="text-xs font-medium leading-tight">{mode.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Output Style */}
            <div className="flex items-center gap-2 mb-6">
              <span className="text-xs text-muted-foreground font-medium">Output:</span>
              <div className="flex gap-1.5">
                {OUTPUT_STYLES.map((style) => (
                  <button
                    key={style.id}
                    onClick={() => setOutputStyle(style.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-all ${
                      outputStyle === style.id
                        ? "bg-accent text-accent-foreground"
                        : "bg-muted text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {style.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Input */}
            <Card className="border-border/60 bg-card shadow-sm mb-6">
              <CardContent className="p-5">
                <Textarea
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder={placeholders[studyMode]}
                  className="min-h-[100px] resize-none border-0 bg-transparent text-foreground placeholder:text-muted-foreground/50 focus-visible:ring-0 text-base p-0"
                />
                <div className="flex items-center justify-between mt-4 pt-4 border-t border-border/40">
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="text-[10px] border-accent/30 text-accent">
                      {STUDY_MODES.find(m => m.id === studyMode)?.label}
                    </Badge>
                    <Badge variant="outline" className="text-[10px]">
                      {OUTPUT_STYLES.find(s => s.id === outputStyle)?.label}
                    </Badge>
                  </div>
                  <Button
                    onClick={handleStudy}
                    disabled={!input.trim() || isStudying}
                    className="rounded-xl bg-accent hover:bg-accent/90 text-accent-foreground gap-2"
                  >
                    {isStudying ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Studying…
                      </>
                    ) : (
                      <>
                        <Sparkles className="h-4 w-4" />
                        Begin Study
                      </>
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Quick Suggestions */}
            <div className="space-y-3">
              <p className="text-xs text-muted-foreground font-medium">Try these:</p>
              <div className="flex flex-wrap gap-2">
                {[
                  { text: "Acts 2:38", mode: "verse" as StudyMode },
                  { text: "grace in Ephesians 2:8", mode: "word" as StudyMode },
                  { text: "Romans 8:28-39", mode: "passage" as StudyMode },
                  { text: "2 Peter 1:5-7", mode: "chain" as StudyMode },
                  { text: "Holiness", mode: "theme" as StudyMode },
                  { text: "Peter", mode: "character" as StudyMode },
                ].map((suggestion) => (
                  <button
                    key={suggestion.text}
                    onClick={() => {
                      setInput(suggestion.text);
                      setStudyMode(suggestion.mode);
                    }}
                    className="px-3 py-1.5 rounded-xl border border-border bg-card text-xs text-muted-foreground hover:text-foreground hover:border-accent/40 transition-all"
                  >
                    {suggestion.text}
                  </button>
                ))}
              </div>
            </div>
          </>
        )}

        {/* Loading State */}
        {isStudying && (
          <div className="flex flex-col items-center justify-center py-20 gap-4">
            <div className="h-12 w-12 rounded-2xl bg-accent/10 flex items-center justify-center animate-pulse">
              <BookOpen className="h-6 w-6 text-accent" />
            </div>
            <p className="text-sm text-muted-foreground">Studying scripture…</p>
            <p className="text-xs text-muted-foreground/60">This may take a moment for deeper analysis</p>
          </div>
        )}

        {/* Results */}
        {results && !isStudying && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-['Playfair_Display'] text-xl font-bold text-foreground">
                  {results.title}
                </h2>
                <div className="flex items-center gap-2 mt-1.5">
                  <Badge variant="outline" className="text-[10px] border-accent/30 text-accent">
                    {STUDY_MODES.find(m => m.id === studyMode)?.label}
                  </Badge>
                  <Badge variant="outline" className="text-[10px]">
                    {OUTPUT_STYLES.find(s => s.id === outputStyle)?.label}
                  </Badge>
                </div>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={handleSave} className="rounded-xl gap-1.5 text-xs">
                  <Save className="h-3.5 w-3.5" /> Save
                </Button>
                <Button variant="outline" size="sm" onClick={handleNewStudy} className="rounded-xl gap-1.5 text-xs">
                  <ArrowRight className="h-3.5 w-3.5" /> New Study
                </Button>
              </div>
            </div>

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
    </div>
  );
}
