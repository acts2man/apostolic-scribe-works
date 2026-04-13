import { useState, useEffect, useCallback } from "react";
import {
  BookOpen, Languages, Link2, Lightbulb, Loader2, ChevronDown, ChevronUp,
  Sparkles, X, Heart, Eye, FileText, Scale, Search, Shield
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { supabase } from "@/integrations/supabase/client";

interface VerseInsight {
  simple_meaning?: string;
  key_words?: { word: string; meaning: string; original?: string }[];
  cross_references?: { reference: string; connection: string }[];
  context_summary?: string;
  context_governs_meaning?: string;
  theological_insight?: string;
  doctrinal_implication?: string;
  revelatory_center?: string;
  why_wording_matters?: string;
  what_shallow_readings_miss?: string;
  formation_insight?: string;
  governing_truth?: string;
  broader_scriptural_witness?: { reference: string; connection: string }[];
}

interface WordInsight {
  word?: string;
  simple_meaning?: string;
  original_language?: { term: string; transliteration: string; language: string; definition: string };
  contextual_meaning?: string;
  theological_weight?: string;
  why_this_word_matters?: string;
  deeper_insight?: string;
  usage_examples?: { reference: string; how_used: string }[];
  what_it_produces?: string;
}

interface SmartInsightsPanelProps {
  book: string;
  chapter: number;
  selectedVerse: number | null;
  verseText?: string;
  onNavigateRef?: (ref: string) => void;
  onClose: () => void;
}

function InsightSection({ title, icon: Icon, children, defaultOpen = true }: {
  title: string;
  icon: React.ComponentType<any>;
  children: React.ReactNode;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border-b border-border/30 last:border-b-0">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between px-5 py-3 hover:bg-muted/20 transition-colors"
      >
        <div className="flex items-center gap-2">
          <Icon className="h-3.5 w-3.5 text-accent" />
          <span className="text-xs font-semibold text-foreground">{title}</span>
        </div>
        {open ? <ChevronUp className="h-3 w-3 text-muted-foreground" /> : <ChevronDown className="h-3 w-3 text-muted-foreground" />}
      </button>
      {open && <div className="px-5 pb-4">{children}</div>}
    </div>
  );
}

export default function SmartInsightsPanel({ book, chapter, selectedVerse, verseText, onNavigateRef, onClose }: SmartInsightsPanelProps) {
  const [insight, setInsight] = useState<VerseInsight | null>(null);
  const [wordInsight, setWordInsight] = useState<WordInsight | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isWordLoading, setIsWordLoading] = useState(false);
  const [selectedWord, setSelectedWord] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isHighSensitivity, setIsHighSensitivity] = useState(false);

  const verseRef = selectedVerse ? `${book} ${chapter}:${selectedVerse}` : null;

  const fetchInsight = useCallback(async () => {
    if (!verseRef) return;
    setIsLoading(true);
    setError(null);
    setInsight(null);
    setWordInsight(null);
    setSelectedWord(null);
    setIsHighSensitivity(false);
    try {
      const { data, error: fnError } = await supabase.functions.invoke("study-engine", {
        body: { action: "verse-insight", verseRef, verseText },
      });
      if (fnError) throw fnError;
      if (data?.error) throw new Error(data.error);
      setInsight(data.results);
      setIsHighSensitivity(!!data.highSensitivity);
    } catch (e: any) {
      setError(e.message || "Failed to load insights");
    } finally {
      setIsLoading(false);
    }
  }, [verseRef, verseText]);

  useEffect(() => {
    if (verseRef) fetchInsight();
  }, [verseRef, fetchInsight]);

  const handleWordClick = async (word: string) => {
    const cleanWord = word.replace(/[.,;:!?"'()]/g, "").trim();
    if (!cleanWord || cleanWord.length < 2) return;
    setSelectedWord(cleanWord);
    setIsWordLoading(true);
    setWordInsight(null);
    try {
      const { data, error: fnError } = await supabase.functions.invoke("study-engine", {
        body: { action: "word-insight", word: cleanWord, verseRef, verseText },
      });
      if (fnError) throw fnError;
      if (data?.error) throw new Error(data.error);
      setWordInsight(data.results);
    } catch {
      setWordInsight(null);
    } finally {
      setIsWordLoading(false);
    }
  };

  return (
    <div className="w-80 xl:w-96 border-l border-border/50 bg-card flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between px-5 pt-5 pb-3">
        <div className="flex items-center gap-2">
          <div className="h-7 w-7 rounded-lg bg-accent/10 flex items-center justify-center">
            <Sparkles className="h-3.5 w-3.5 text-accent" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <h3 className="text-sm font-semibold text-foreground">Smart Insights</h3>
              {isHighSensitivity && !isLoading && (
                <div className="flex items-center gap-1 px-1.5 py-0.5 rounded bg-accent/10 border border-accent/20">
                  <Shield className="h-2.5 w-2.5 text-accent" />
                  <span className="text-[9px] font-medium text-accent">Deep Insight</span>
                </div>
              )}
            </div>
            {verseRef && <p className="text-[10px] text-accent">{verseRef}</p>}
          </div>
        </div>
        <Button variant="ghost" size="sm" onClick={onClose} className="h-7 w-7 p-0 rounded-lg">
          <X className="h-3.5 w-3.5" />
        </Button>
      </div>

      <Separator className="bg-border/30" />

      <ScrollArea className="flex-1">
        {/* No verse selected */}
        {!selectedVerse && (
          <div className="flex flex-col items-center justify-center py-16 px-6 text-center">
            <BookOpen className="h-10 w-10 text-muted-foreground/20 mb-4" />
            <p className="text-sm text-muted-foreground font-medium">Select a verse</p>
            <p className="text-xs text-muted-foreground/50 mt-1">Click any verse to see insights automatically</p>
          </div>
        )}

        {/* Loading */}
        {isLoading && (
          <div className="flex flex-col items-center justify-center py-16 gap-3">
            <Loader2 className="h-6 w-6 text-accent animate-spin" />
            <p className="text-xs text-muted-foreground">Studying {verseRef}…</p>
          </div>
        )}

        {/* Error */}
        {error && !isLoading && (
          <div className="p-5 text-center">
            <p className="text-xs text-destructive mb-2">{error}</p>
            <Button variant="outline" size="sm" onClick={fetchInsight} className="text-xs rounded-xl">Retry</Button>
          </div>
        )}

        {/* Verse text as clickable words */}
        {insight && verseText && !isLoading && (
          <div className="px-5 py-4 border-b border-border/30">
            <p className="text-[10px] uppercase tracking-wider text-muted-foreground/50 font-medium mb-2">Tap a word to study it</p>
            <p className="text-sm leading-relaxed text-foreground">
              {verseText.split(/\s+/).map((w, i) => (
                <span
                  key={i}
                  onClick={() => handleWordClick(w)}
                  className={`cursor-pointer rounded px-0.5 transition-colors hover:bg-accent/15 hover:text-accent ${
                    selectedWord && w.replace(/[.,;:!?"'()]/g, "").toLowerCase() === selectedWord.toLowerCase()
                      ? "bg-accent/20 text-accent font-medium"
                      : ""
                  }`}
                >
                  {w}{" "}
                </span>
              ))}
            </p>
          </div>
        )}

        {/* Word Study (layered) */}
        {selectedWord && (
          <div className="border-b border-border/30">
            <InsightSection title={`Word Study: ${selectedWord}`} icon={Languages}>
              {isWordLoading ? (
                <div className="flex items-center gap-2 py-3">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-accent" />
                  <span className="text-xs text-muted-foreground">Studying "{selectedWord}"…</span>
                </div>
              ) : wordInsight ? (
                <div className="space-y-3">
                  {/* Layer 1: Simple */}
                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-accent/60 font-medium mb-1">Meaning</p>
                    <p className="text-sm text-foreground/85 leading-relaxed">{wordInsight.simple_meaning}</p>
                  </div>
                  {/* Layer 2: Original language */}
                  {wordInsight.original_language?.term && (
                    <div className="bg-muted/30 rounded-xl p-3 space-y-1">
                      <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-medium">Original Language</p>
                      <p className="text-lg font-['Playfair_Display'] text-foreground">{wordInsight.original_language.term}</p>
                      <p className="text-xs text-muted-foreground italic">{wordInsight.original_language.transliteration} ({wordInsight.original_language.language})</p>
                      <p className="text-xs text-foreground/80 mt-1">{wordInsight.original_language.definition}</p>
                    </div>
                  )}
                  {/* Contextual meaning */}
                  {wordInsight.contextual_meaning && (
                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-accent/60 font-medium mb-1">In This Verse</p>
                      <p className="text-sm text-foreground/85 leading-relaxed">{wordInsight.contextual_meaning}</p>
                    </div>
                  )}
                  {/* Theological weight */}
                  {wordInsight.theological_weight && (
                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-accent/60 font-medium mb-1">Theological Weight</p>
                      <p className="text-sm text-foreground/85 leading-relaxed">{wordInsight.theological_weight}</p>
                    </div>
                  )}
                  {/* Why this word matters */}
                  {wordInsight.why_this_word_matters && (
                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-accent/60 font-medium mb-1">Why This Word Matters</p>
                      <p className="text-sm text-foreground/85 leading-relaxed">{wordInsight.why_this_word_matters}</p>
                    </div>
                  )}
                  {/* Layer 3: Deeper insight */}
                  {wordInsight.deeper_insight && (
                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-accent/60 font-medium mb-1">Deeper Insight</p>
                      <p className="text-sm text-foreground/85 leading-relaxed">{wordInsight.deeper_insight}</p>
                    </div>
                  )}
                  {wordInsight.what_it_produces && (
                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-accent/60 font-medium mb-1">What It Produces</p>
                      <p className="text-sm text-foreground/85 leading-relaxed">{wordInsight.what_it_produces}</p>
                    </div>
                  )}
                  {wordInsight.usage_examples?.length ? (
                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-medium mb-1">Other Uses</p>
                      {wordInsight.usage_examples.map((ex, i) => (
                        <button
                          key={i}
                          onClick={() => onNavigateRef?.(ex.reference)}
                          className="w-full text-left text-xs py-1.5 hover:text-accent transition-colors"
                        >
                          <span className="font-medium text-accent">{ex.reference}</span>
                          <span className="text-foreground/60 ml-1.5">— {ex.how_used}</span>
                        </button>
                      ))}
                    </div>
                  ) : null}
                </div>
              ) : (
                <p className="text-xs text-muted-foreground/50">No word study available</p>
              )}
            </InsightSection>
          </div>
        )}

        {/* Insight sections */}
        {insight && !isLoading && (
          <>
            {/* Simple Meaning */}
            {insight.simple_meaning && (
              <InsightSection title="What This Verse Says" icon={BookOpen}>
                <p className="text-sm text-foreground/85 leading-relaxed">{insight.simple_meaning}</p>
              </InsightSection>
            )}

            {/* Key Words */}
            {insight.key_words?.length ? (
              <InsightSection title="Key Words" icon={Languages} defaultOpen={false}>
                <div className="space-y-2">
                  {insight.key_words.map((kw, i) => (
                    <div key={i} className="flex gap-2">
                      <button
                        onClick={() => handleWordClick(kw.word)}
                        className="text-xs font-semibold text-accent hover:underline shrink-0"
                      >
                        {kw.word}
                      </button>
                      <span className="text-xs text-foreground/70">{kw.meaning}{kw.original ? ` (${kw.original})` : ""}</span>
                    </div>
                  ))}
                </div>
              </InsightSection>
            ) : null}

            {/* Cross References */}
            {insight.cross_references?.length ? (
              <InsightSection title="Cross References" icon={Link2} defaultOpen={false}>
                <div className="space-y-1.5">
                  {insight.cross_references.map((cr, i) => (
                    <button
                      key={i}
                      onClick={() => onNavigateRef?.(cr.reference)}
                      className="w-full text-left p-2.5 rounded-xl hover:bg-muted/30 transition-colors"
                    >
                      <span className="text-xs font-semibold text-accent">{cr.reference}</span>
                      <p className="text-xs text-foreground/60 mt-0.5">{cr.connection}</p>
                    </button>
                  ))}
                </div>
              </InsightSection>
            ) : null}

            {/* Context */}
            {insight.context_summary && (
              <InsightSection title="Context" icon={BookOpen} defaultOpen={false}>
                <p className="text-sm text-foreground/85 leading-relaxed">{insight.context_summary}</p>
              </InsightSection>
            )}

            {/* Context Governs Meaning */}
            {insight.context_governs_meaning && (
              <InsightSection title="Context Governs Meaning" icon={Scale}>
                <p className="text-sm text-foreground/85 leading-relaxed">{insight.context_governs_meaning}</p>
              </InsightSection>
            )}

            {/* Theological Insight */}
            {insight.theological_insight && (
              <InsightSection title="What God Is Revealing" icon={Lightbulb}>
                <p className="text-sm text-foreground/85 leading-relaxed">{insight.theological_insight}</p>
              </InsightSection>
            )}

            {/* Doctrinal Implication */}
            {insight.doctrinal_implication && (
              <InsightSection title="Doctrinal Implication" icon={FileText}>
                <p className="text-sm text-foreground/85 leading-relaxed">{insight.doctrinal_implication}</p>
              </InsightSection>
            )}

            {/* Revelatory Center */}
            {insight.revelatory_center && (
              <InsightSection title="Revelatory Center" icon={Sparkles}>
                <div className="bg-accent/5 border border-accent/15 rounded-xl p-3">
                  <p className="text-sm text-foreground font-medium leading-relaxed">{insight.revelatory_center}</p>
                </div>
              </InsightSection>
            )}

            {/* Why Wording Matters */}
            {insight.why_wording_matters && (
              <InsightSection title="Why This Wording Matters" icon={Languages} defaultOpen={false}>
                <p className="text-sm text-foreground/85 leading-relaxed">{insight.why_wording_matters}</p>
              </InsightSection>
            )}

            {/* What Shallow Readings Miss */}
            {insight.what_shallow_readings_miss && (
              <InsightSection title="What Shallow Readings Miss" icon={Eye} defaultOpen={false}>
                <p className="text-sm text-foreground/85 leading-relaxed">{insight.what_shallow_readings_miss}</p>
              </InsightSection>
            )}

            {/* Formation */}
            {insight.formation_insight && (
              <InsightSection title="What This Produces" icon={Heart} defaultOpen={false}>
                <p className="text-sm text-foreground/85 leading-relaxed">{insight.formation_insight}</p>
              </InsightSection>
            )}

            {/* Governing Truth */}
            {insight.governing_truth && (
              <InsightSection title="Governing Truth" icon={Sparkles}>
                <div className="bg-accent/5 border border-accent/15 rounded-xl p-3">
                  <p className="text-sm text-foreground font-medium leading-relaxed">{insight.governing_truth}</p>
                </div>
              </InsightSection>
            )}

            {/* Broader Scriptural Witness */}
            {insight.broader_scriptural_witness?.length ? (
              <InsightSection title="Broader Scriptural Witness" icon={Search} defaultOpen={false}>
                <div className="space-y-1.5">
                  {insight.broader_scriptural_witness.map((bw, i) => (
                    <button
                      key={i}
                      onClick={() => onNavigateRef?.(bw.reference)}
                      className="w-full text-left p-2.5 rounded-xl hover:bg-muted/30 transition-colors"
                    >
                      <span className="text-xs font-semibold text-accent">{bw.reference}</span>
                      <p className="text-xs text-foreground/60 mt-0.5">{bw.connection}</p>
                    </button>
                  ))}
                </div>
              </InsightSection>
            ) : null}
          </>
        )}
      </ScrollArea>
    </div>
  );
}