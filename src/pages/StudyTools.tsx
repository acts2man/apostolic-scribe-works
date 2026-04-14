import { useState, useEffect, useRef } from "react";
import {
  BookMarked, Languages, Link2, Map, Cross, BookOpen,
  Lightbulb, ChevronDown, ChevronUp, Save,
  StickyNote, MessageSquare, ArrowRight, Search, Sparkles, Crown,
  Loader2, RefreshCw,
} from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useStudyEngine, type StudyMode, type OutputStyle } from "@/hooks/useStudyEngine";

const TRANSLATIONS = ["KJV", "NKJV", "ESV", "NIV", "NLT", "AMP"];

const LOADING_MESSAGES = [
  "Analyzing passage…",
  "Extracting context…",
  "Running word studies…",
  "Building doctrinal insight…",
  "Generating cross-references…",
];

function LoadingSkeleton() {
  const [msgIdx, setMsgIdx] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setMsgIdx(i => (i + 1) % LOADING_MESSAGES.length), 2400);
    return () => clearInterval(t);
  }, []);

  return (
    <div className="space-y-6 py-8 animate-fade-in">
      <div className="flex flex-col items-center gap-3 py-8">
        <Loader2 className="h-8 w-8 text-accent animate-spin" />
        <p className="text-sm text-muted-foreground font-medium">{LOADING_MESSAGES[msgIdx]}</p>
      </div>
      {Array.from({ length: 4 }, (_, i) => (
        <div key={i} className="bg-card rounded-2xl border border-border/50 p-6 shadow-sm space-y-3">
          <div className="h-5 w-48 rounded skeleton-shimmer" />
          <div className="h-4 w-full rounded skeleton-shimmer" />
          <div className="h-4 w-3/4 rounded skeleton-shimmer" />
          <div className="h-4 w-5/6 rounded skeleton-shimmer" />
        </div>
      ))}
    </div>
  );
}

function ResultSection({ title, content }: { title: string; content: any }) {
  const [expanded, setExpanded] = useState(true);
  if (!content || (typeof content === "string" && !content.trim())) return null;

  const displayTitle = title.replace(/_/g, " ").replace(/\b\w/g, c => c.toUpperCase());

  const renderContent = (data: any): React.ReactNode => {
    if (typeof data === "string") {
      return data.split("\n\n").map((para, j) => (
        <p key={j} className="text-foreground/80 leading-relaxed text-[15px] mb-3 last:mb-0">{para}</p>
      ));
    }
    if (Array.isArray(data)) {
      return (
        <div className="space-y-2">
          {data.map((item, i) => {
            if (typeof item === "string") return <p key={i} className="text-sm text-foreground/85 leading-relaxed">• {item}</p>;
            if (typeof item === "object" && item !== null) {
              return (
                <div key={i} className="bg-muted/40 rounded-xl p-3 space-y-1">
                  {Object.entries(item).map(([k, v]) => (
                    <div key={k} className="flex gap-2">
                      <span className="text-[10px] uppercase tracking-wider text-muted-foreground font-medium shrink-0 mt-0.5 min-w-[80px]">
                        {k.replace(/_/g, " ")}
                      </span>
                      <span className="text-sm text-foreground/85">{String(v)}</span>
                    </div>
                  ))}
                </div>
              );
            }
            return null;
          })}
        </div>
      );
    }
    if (typeof data === "object" && data !== null) {
      return (
        <div className="space-y-2">
          {Object.entries(data).map(([k, v]) => (
            <div key={k} className="flex gap-2">
              <span className="text-[10px] uppercase tracking-wider text-muted-foreground font-medium shrink-0 mt-0.5 min-w-[100px]">
                {k.replace(/_/g, " ")}
              </span>
              <span className="text-sm text-foreground/85">{typeof v === "object" ? JSON.stringify(v) : String(v)}</span>
            </div>
          ))}
        </div>
      );
    }
    return null;
  };

  return (
    <div className="bg-card rounded-2xl border border-border/50 p-6 shadow-sm transition-shadow hover:shadow-md">
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center justify-between text-left"
      >
        <div className="flex items-center gap-2.5">
          <div className="h-8 w-8 rounded-lg bg-accent/10 flex items-center justify-center shrink-0">
            <BookOpen className="h-4 w-4 text-accent" />
          </div>
          <h3 className="font-display text-lg font-semibold text-foreground">{displayTitle}</h3>
        </div>
        {expanded ? <ChevronUp className="h-5 w-5 text-muted-foreground" /> : <ChevronDown className="h-5 w-5 text-muted-foreground" />}
      </button>
      {expanded && <div className="mt-4">{renderContent(content)}</div>}
    </div>
  );
}

export default function StudyTools() {
  const navigate = useNavigate();
  const [verseInput, setVerseInput] = useState("");
  const [activeVerse, setActiveVerse] = useState("");
  const [translation, setTranslation] = useState("KJV");
  const [activeTab, setActiveTab] = useState("commentary");
  const [studyMode] = useState<StudyMode>("verse");
  const [outputStyle] = useState<OutputStyle>("deep");
  const prevVerseRef = useRef("");

  const {
    isStudying, results, runStudy, saveStudy, clearResults,
  } = useStudyEngine();

  const triggerStudy = async (verse: string) => {
    if (!verse.trim()) return;
    clearResults();
    setActiveTab("commentary");
    await runStudy(verse, studyMode, outputStyle);
  };

  const handleVerseSearch = () => {
    const trimmed = verseInput.trim();
    if (!trimmed) return;
    if (trimmed === activeVerse) {
      // Same verse — force refresh
      triggerStudy(trimmed);
      return;
    }
    setActiveVerse(trimmed);
  };

  // Watch for activeVerse changes and trigger study
  useEffect(() => {
    if (activeVerse && activeVerse !== prevVerseRef.current) {
      prevVerseRef.current = activeVerse;
      triggerStudy(activeVerse);
    }
  }, [activeVerse]);

  const handleSave = async () => {
    if (!results) return;
    await saveStudy(activeVerse, studyMode, outputStyle, results);
  };

  const handleAddToNotes = () => {
    navigate("/app/notes", { state: { fromStudyTools: true, verse: activeVerse, content: results?.title } });
    toast.success("Added to notes");
  };

  const handleBuildMessage = () => {
    if (!results) return;
    navigate("/app/sermon-builder", {
      state: {
        fromStudy: true,
        studyContext: {
          scripture: activeVerse,
          title: `Message from ${activeVerse}`,
          fullContext: JSON.stringify(results),
        },
      },
    });
  };

  // Extract tab data from results
  const getTabData = (tabName: string) => {
    if (!results) return null;
    // The study engine returns results with tab keys like commentary, greek_hebrew, cross_references, doctrinal, topical
    const tabMap: Record<string, string[]> = {
      commentary: ["commentary", "big_picture", "context", "plain_explanation", "governing_truth", "deepest_tension", "god_revealing", "formation_purpose"],
      greek: ["greek_hebrew", "word_study", "word_studies", "key_words", "key_terms", "original_language_reveals", "grammatical_insights"],
      crossref: ["cross_references", "primary_references", "thematic_parallels", "contrast_passages", "scripture_chain"],
      doctrine: ["doctrinal", "doctrinal_center", "doctrinal_significance", "doctrinal_connections", "apostolic_distinctives", "common_doctrinal_errors"],
      topical: ["topical", "topical_chains", "theme_chains", "related_topics", "progressive_revelation"],
    };

    const keys = tabMap[tabName] || [];
    const data: Record<string, any> = {};

    // Check if results has nested tab structure
    for (const key of keys) {
      if (results[key] !== undefined && results[key] !== null) {
        if (typeof results[key] === "object" && !Array.isArray(results[key])) {
          // Merge sub-objects
          Object.assign(data, results[key]);
        } else {
          data[key] = results[key];
        }
      }
    }

    // If no tab-specific keys found, for commentary show all non-title keys
    if (tabName === "commentary" && Object.keys(data).length === 0 && results) {
      const skip = ["title", "error"];
      for (const [k, v] of Object.entries(results)) {
        if (!skip.includes(k) && v !== undefined && v !== null) {
          data[k] = v;
        }
      }
    }

    return Object.keys(data).length > 0 ? data : null;
  };

  // Empty state
  if (!activeVerse && !isStudying) {
    return (
      <div className="max-w-[1100px] mx-auto py-12 text-center space-y-4">
        <BookMarked className="h-12 w-12 text-accent mx-auto" />
        <h1 className="font-display text-2xl font-bold text-foreground">Study Tools</h1>
        <p className="text-muted-foreground">Enter a verse to begin studying.</p>
        <div className="flex gap-2 max-w-md mx-auto">
          <Input
            value={verseInput}
            onChange={e => setVerseInput(e.target.value)}
            placeholder="e.g. John 3:5, Acts 2:38, Romans 6:1-4"
            onKeyDown={e => e.key === "Enter" && handleVerseSearch()}
          />
          <Button onClick={handleVerseSearch} className="bg-accent text-accent-foreground hover:bg-accent/90">
            <Search className="h-4 w-4 mr-1.5" /> Study
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[1100px] mx-auto space-y-6 pb-12">
      {/* Header */}
      <div>
        <h1 className="font-display text-2xl md:text-3xl font-bold text-foreground flex items-center gap-3">
          <BookMarked className="h-7 w-7 text-accent" /> Study Tools
          {activeVerse && (
            <span className="text-lg font-normal text-accent">— {activeVerse}</span>
          )}
        </h1>
        <p className="text-muted-foreground mt-1 text-sm max-w-2xl">
          Live scripture research powered by the multi-engine study pipeline.
        </p>
      </div>

      {/* Verse Selector */}
      <div className="bg-card rounded-2xl border border-border/50 p-5 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1 flex gap-2">
            <Input
              value={verseInput}
              onChange={e => setVerseInput(e.target.value)}
              placeholder="Enter verse or passage..."
              onKeyDown={e => e.key === "Enter" && handleVerseSearch()}
              className="flex-1"
            />
            <Button
              onClick={handleVerseSearch}
              size="sm"
              disabled={isStudying}
              className="bg-accent text-accent-foreground hover:bg-accent/90 shrink-0"
            >
              {isStudying ? <Loader2 className="h-4 w-4 animate-spin mr-1.5" /> : <Search className="h-4 w-4 mr-1.5" />}
              Study
            </Button>
          </div>
          <Select value={translation} onValueChange={setTranslation}>
            <SelectTrigger className="w-[120px] shrink-0">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {TRANSLATIONS.map(t => (
                <SelectItem key={t} value={t}>{t}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Primary Actions */}
        {results && !isStudying && (
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={handleSave} className="gap-1.5">
              <Save className="h-3.5 w-3.5" /> Save Study
            </Button>
            <Button variant="outline" size="sm" onClick={handleAddToNotes} className="gap-1.5">
              <StickyNote className="h-3.5 w-3.5" /> Add to Notes
            </Button>
            <Button size="sm" onClick={handleBuildMessage} className="bg-accent text-accent-foreground hover:bg-accent/90 gap-1.5">
              <MessageSquare className="h-3.5 w-3.5" /> Build Message From This
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => triggerStudy(activeVerse)}
              className="gap-1.5"
            >
              <RefreshCw className="h-3.5 w-3.5" /> Regenerate
            </Button>
          </div>
        )}
      </div>

      {/* Loading State */}
      {isStudying && <LoadingSkeleton />}

      {/* Results */}
      {results && !isStudying && (
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="bg-muted/50 h-12 w-full justify-start gap-1 overflow-x-auto">
            <TabsTrigger value="commentary" className="data-[state=active]:bg-card data-[state=active]:shadow-sm gap-1.5 text-sm font-medium">
              <BookOpen className="h-4 w-4" /> Commentary
            </TabsTrigger>
            <TabsTrigger value="greek" className="data-[state=active]:bg-card data-[state=active]:shadow-sm gap-1.5 text-sm font-medium">
              <Languages className="h-4 w-4" /> Greek / Hebrew
            </TabsTrigger>
            <TabsTrigger value="crossref" className="data-[state=active]:bg-card data-[state=active]:shadow-sm gap-1.5 text-sm font-medium">
              <Link2 className="h-4 w-4" /> Cross References
            </TabsTrigger>
            <TabsTrigger value="doctrine" className="data-[state=active]:bg-card data-[state=active]:shadow-sm gap-1.5 text-sm font-medium">
              <Cross className="h-4 w-4" /> Doctrinal Assistant
            </TabsTrigger>
            <TabsTrigger value="topical" className="data-[state=active]:bg-card data-[state=active]:shadow-sm gap-1.5 text-sm font-medium">
              <Map className="h-4 w-4" /> Topical Chains
            </TabsTrigger>
          </TabsList>

          {["commentary", "greek", "crossref", "doctrine", "topical"].map(tab => {
            const tabData = getTabData(tab);
            return (
              <TabsContent key={tab} value={tab} className="mt-6 space-y-4">
                {tabData ? (
                  Object.entries(tabData).map(([key, value]) => (
                    <ResultSection key={key} title={key} content={value} />
                  ))
                ) : (
                  <div className="text-center py-12 space-y-3">
                    <BookOpen className="h-10 w-10 text-muted-foreground/30 mx-auto" />
                    <p className="text-sm text-muted-foreground">No data available for this tab.</p>
                  </div>
                )}
              </TabsContent>
            );
          })}
        </Tabs>
      )}

      {/* Error state — no results after study */}
      {!results && !isStudying && activeVerse && (
        <div className="text-center py-12 space-y-4 bg-card rounded-2xl border border-border/50 p-8">
          <BookOpen className="h-10 w-10 text-muted-foreground/30 mx-auto" />
          <p className="text-sm text-muted-foreground">Unable to generate study for this verse.</p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => triggerStudy(activeVerse)}
            className="gap-1.5"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Retry
          </Button>
        </div>
      )}

      {/* Bottom Actions */}
      {results && !isStudying && (
        <div className="bg-card rounded-2xl border border-border/50 p-5 shadow-sm">
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={() => navigate("/app/study-engine")} className="gap-1.5">
              <ArrowRight className="h-3.5 w-3.5" /> Continue in Study Engine
            </Button>
            <Button variant="outline" size="sm" onClick={() => { setActiveVerse(""); setVerseInput(""); clearResults(); }} className="gap-1.5">
              <Search className="h-3.5 w-3.5" /> Study Another Passage
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
