import { useState, useCallback } from "react";
import { ChevronDown, ChevronUp, ArrowDown, Loader2, BookOpen, Database, MessageCircleQuestion, Send, X, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { DeepenResult, OutputStyle } from "@/hooks/useStudyEngine";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

interface StudyResultsProps {
  results: any;
  studyMode: string;
  onDeepen: (sectionTitle: string, sectionContent: any, outputStyle?: OutputStyle) => Promise<any>;
  isDeepening: boolean;
  deepeningSection: string | null;
  deepenResult: DeepenResult | null;
  outputStyle: OutputStyle;
  onBuildMessage?: () => void;
}

interface SectionProps {
  title: string;
  content: any;
  onDeepen: (title: string, content: any) => void;
  isDeepening: boolean;
  isDeepeningThis: boolean;
  deepenResult: DeepenResult | null;
  onSaveToKB: (title: string, content: string) => void;
}

function StudySection({ title, content, onDeepen, isDeepening, isDeepeningThis, deepenResult, onSaveToKB }: SectionProps) {
  const [expanded, setExpanded] = useState(true);
  const [showQuestion, setShowQuestion] = useState(false);
  const [questionText, setQuestionText] = useState("");
  const [isAsking, setIsAsking] = useState(false);
  const [qaHistory, setQaHistory] = useState<{ q: string; a: string }[]>([]);

  const handleAskQuestion = async () => {
    if (!questionText.trim() || isAsking) return;
    const q = questionText.trim();
    setQuestionText("");
    setIsAsking(true);
    try {
      const { data, error } = await supabase.functions.invoke("study-engine", {
        body: { action: "question", question: q, sectionTitle: title, sectionContext: content },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      setQaHistory(prev => [...prev, { q, a: data.answer || "No response received." }]);
    } catch (e: any) {
      toast.error(e.message || "Failed to get answer");
    } finally {
      setIsAsking(false);
    }
  };

  if (!content || (typeof content === "string" && !content.trim())) return null;

  const renderContent = (data: any): React.ReactNode => {
    if (typeof data === "string") return <p className="text-sm text-foreground/85 leading-relaxed whitespace-pre-wrap">{data}</p>;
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
    <Card className="border-border/50 bg-card overflow-hidden">
      <div
        className="flex items-center justify-between p-4 cursor-pointer hover:bg-muted/30 transition-colors"
        onClick={() => setExpanded(!expanded)}
      >
        <h3 className="text-sm font-semibold text-foreground capitalize">
          {SECTION_DISPLAY_LABELS[title] || title.replace(/_/g, " ")}
        </h3>
        {expanded ? <ChevronUp className="h-4 w-4 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 text-muted-foreground" />}
      </div>

      {expanded && (
        <CardContent className="px-4 pb-4 pt-0 space-y-3">
          {renderContent(content)}

          {/* Deepen button */}
          <div className="pt-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={(e) => { e.stopPropagation(); onDeepen(title, content); }}
              disabled={isDeepening}
              className="text-xs text-accent hover:text-accent gap-1.5 rounded-xl h-7 px-2.5"
            >
              {isDeepeningThis && isDeepening ? (
                <>
                  <Loader2 className="h-3 w-3 animate-spin" /> Going deeper…
                </>
              ) : (
                <>
                  <ArrowDown className="h-3 w-3" /> Take Me Deeper
                </>
              )}
            </Button>
          </div>

          {/* Ask a Question button */}
          <div className="flex gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={(e) => { e.stopPropagation(); setShowQuestion(!showQuestion); }}
              className="text-xs text-muted-foreground hover:text-accent gap-1.5 rounded-xl h-7 px-2.5"
            >
              <MessageCircleQuestion className="h-3 w-3" />
              {showQuestion ? "Close" : "Ask a Question"}
            </Button>
          </div>

          {/* Q&A Panel */}
          {showQuestion && (
            <div className="mt-2 p-4 rounded-xl bg-muted/30 border border-border/50 space-y-3">
              {/* Previous Q&A */}
              {qaHistory.map((qa, i) => (
                <div key={i} className="space-y-2">
                  <div className="flex gap-2 items-start">
                    <span className="text-[10px] uppercase tracking-wider text-accent font-semibold mt-0.5 shrink-0">Q:</span>
                    <p className="text-sm text-foreground/90 font-medium">{qa.q}</p>
                  </div>
                  <div className="flex gap-2 items-start">
                    <span className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold mt-0.5 shrink-0">A:</span>
                    <p className="text-sm text-foreground/80 leading-relaxed whitespace-pre-wrap">{qa.a}</p>
                  </div>
                  {i < qaHistory.length - 1 && <div className="border-b border-border/30" />}
                </div>
              ))}

              {/* Input */}
              <div className="flex gap-2 items-end">
                <textarea
                  value={questionText}
                  onChange={(e) => setQuestionText(e.target.value)}
                  placeholder="Ask about this section…"
                  rows={2}
                  className="flex-1 text-sm bg-background border border-border/50 rounded-xl px-3 py-2 resize-none focus:outline-none focus:ring-1 focus:ring-accent/50 placeholder:text-muted-foreground/40"
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      if (!questionText.trim() || isAsking) return;
                      handleAskQuestion();
                    }
                  }}
                />
                <Button
                  size="sm"
                  disabled={!questionText.trim() || isAsking}
                  onClick={handleAskQuestion}
                  className="rounded-xl h-9 w-9 p-0 bg-accent hover:bg-accent/90 text-accent-foreground shrink-0"
                >
                  {isAsking ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
                </Button>
              </div>
            </div>
          )}

          {/* Deepen result */}
          {isDeepeningThis && deepenResult && (
            <div className="mt-3 p-4 rounded-xl bg-accent/5 border border-accent/20 space-y-3">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <BookOpen className="h-3.5 w-3.5 text-accent" />
                  <span className="text-xs font-semibold text-accent">Deeper Analysis</span>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    const text = [
                      deepenResult.deeper_analysis,
                      deepenResult.theological_implications,
                      deepenResult.practical_depth,
                    ].filter(Boolean).join("\n\n");
                    onSaveToKB(`${title.replace(/_/g, " ")} — Deeper Analysis`, text);
                  }}
                  className="text-xs gap-1.5 h-7 px-2.5 text-muted-foreground hover:text-accent"
                >
                  <Database className="h-3 w-3" /> Save to Knowledge Base
                </Button>
              </div>
              {deepenResult.deeper_analysis && (
                <p className="text-sm text-foreground/85 leading-relaxed whitespace-pre-wrap">{deepenResult.deeper_analysis}</p>
              )}
              {deepenResult.additional_references?.length ? (
                <div className="space-y-1.5">
                  <span className="text-[10px] uppercase tracking-wider text-muted-foreground font-medium">Additional References</span>
                  {deepenResult.additional_references.map((ref, i) => (
                    <p key={i} className="text-sm text-foreground/80">• <strong>{ref.reference}</strong> — {ref.connection}</p>
                  ))}
                </div>
              ) : null}
              {deepenResult.original_language_notes?.length ? (
                <div className="space-y-1.5">
                  <span className="text-[10px] uppercase tracking-wider text-muted-foreground font-medium">Original Language</span>
                  {deepenResult.original_language_notes.map((note, i) => (
                    <p key={i} className="text-sm text-foreground/80">• <em>{note.term}</em> — {note.insight}</p>
                  ))}
                </div>
              ) : null}
              {deepenResult.theological_implications && (
                <div className="space-y-1">
                  <span className="text-[10px] uppercase tracking-wider text-muted-foreground font-medium">Theological Implications</span>
                  <p className="text-sm text-foreground/85 leading-relaxed">{deepenResult.theological_implications}</p>
                </div>
              )}
              {deepenResult.practical_depth && (
                <div className="space-y-1">
                  <span className="text-[10px] uppercase tracking-wider text-muted-foreground font-medium">Practical Depth</span>
                  <p className="text-sm text-foreground/85 leading-relaxed">{deepenResult.practical_depth}</p>
                </div>
              )}
            </div>
          )}
        </CardContent>
      )}
    </Card>
  );
}

// ═══════════════════════════════════════════
// MAIN RESULTS RENDERER
// ═══════════════════════════════════════════

// Keys to skip in rendering (metadata, not content)
const SKIP_KEYS = ["title"];

const SECTION_DISPLAY_LABELS: Record<string, string> = {
  governing_truth: "Governing Truth",
  deepest_tension: "Deepest Tension",
  god_revealing: "What God Is Revealing Here",
  formation_purpose: "What This Text Is Producing",
  corruption_confronted: "What Is Being Confronted",
  spiritual_formation_arc: "Spiritual Formation Arc",
  highest_takeaway: "Highest Spiritual Takeaway",
  deeper_insight: "Deeper Insight",
  plain_explanation: "Plain Explanation",
  key_words: "Key Words",
  immediate_context: "Immediate Context",
  doctrinal_significance: "Doctrinal Significance",
  practical_meaning: "Practical Meaning",
  cross_references: "Cross References",
  verse_text: "Verse Text",
  passage_text: "Passage Text",
  flow_of_thought: "Flow of Thought",
  verse_by_verse: "Verse by Verse",
  major_themes: "Major Themes",
  climax_point: "Climax Point",
  chain_items: "Chain Items",
  full_progression: "Full Progression",
  progressive_revelation: "Progressive Revelation",
  big_picture_summary: "Big Picture Summary",
  formation_goal: "Formation Goal",
  suggested_message_directions: "Message Directions",
};

// Priority ordering for different study modes
const REVELATORY_KEYS = ["governing_truth", "deepest_tension", "god_revealing", "formation_purpose", "corruption_confronted", "spiritual_formation_arc", "highest_takeaway"];

const SECTION_ORDER: Record<string, string[]> = {
  verse: ["verse_text", "plain_explanation", "big_picture_summary", "key_words", "immediate_context", "doctrinal_significance", "practical_meaning", "cross_references", ...REVELATORY_KEYS, "formation_goal", "deeper_insight", "suggested_message_directions"],
  word: ["verse_context", "original_language", "lexical_meaning", "range_of_meaning", "usage_in_verse", "theological_significance", "related_passages", "spiritual_application", ...REVELATORY_KEYS, "formation_goal", "deeper_insight", "suggested_message_directions"],
  passage: ["passage_text", "passage_structure", "big_picture_summary", "flow_of_thought", "verse_by_verse", "major_themes", "doctrinal_movement", "practical_movement", "climax_point", ...REVELATORY_KEYS, "formation_goal", "deeper_insight", "suggested_message_directions"],
  context: ["book_context", "chapter_context", "audience", "historical_setting", "argument_flow", "why_it_matters", "common_misreadings", ...REVELATORY_KEYS, "formation_goal", "deeper_insight", "suggested_message_directions"],
  chain: ["passage_text", "overview", "chain_items", "full_progression", "why_order_matters", "practical_application", ...REVELATORY_KEYS, "formation_goal", "deeper_insight", "suggested_message_directions"],
  theme: ["definition", "old_testament_development", "new_testament_development", "key_passages", "doctrinal_connections", "progressive_revelation", "practical_significance", "preaching_angles", ...REVELATORY_KEYS, "formation_goal", "deeper_insight", "suggested_message_directions"],
  character: ["meaning_of_name", "key_references", "life_overview", "key_traits", "failures_and_struggles", "growth_and_development", "relationship_with_god", "doctrinal_significance", "practical_lessons", ...REVELATORY_KEYS, "formation_goal", "deeper_insight", "suggested_message_directions"],
};

export default function StudyResults({ results, studyMode, onDeepen, isDeepening, deepeningSection, deepenResult, outputStyle, onBuildMessage }: StudyResultsProps) {
  const { user } = useAuth();

  const handleDeepen = (sectionTitle: string, sectionContent: any) => {
    onDeepen(sectionTitle, sectionContent, outputStyle);
  };

  const handleSaveToKB = async (title: string, content: string) => {
    if (!user) { toast.error("Sign in to save to Knowledge Base"); return; }
    try {
      const { error } = await supabase.from("knowledge_base_entries").insert({
        user_id: user.id,
        title,
        content,
        tags: [studyMode],
        scripture_refs: [],
      });
      if (error) throw error;
      toast.success("Saved to Knowledge Base");
    } catch (e: any) {
      toast.error(e.message || "Failed to save");
    }
  };

  // Get ordered keys
  const orderedKeys = SECTION_ORDER[studyMode] || [];
  const allKeys = Object.keys(results).filter(k => !SKIP_KEYS.includes(k));
  const sortedKeys = [
    ...orderedKeys.filter(k => allKeys.includes(k)),
    ...allKeys.filter(k => !orderedKeys.includes(k)),
  ];

  // Separate message directions for special rendering
  const messageDirections = results.suggested_message_directions;
  const displayKeys = sortedKeys.filter(k => k !== "suggested_message_directions");

  return (
    <div className="space-y-3">
      {/* Build Message From This Study — prominent CTA */}
      {onBuildMessage && (
        <Card className="border-accent/30 bg-accent/5 hover:border-accent/50 transition-all cursor-pointer group" onClick={onBuildMessage}>
          <CardContent className="p-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-accent/15 flex items-center justify-center shrink-0 group-hover:bg-accent/25 transition-colors">
                <ArrowRight className="h-5 w-5 text-accent" />
              </div>
              <div>
                <p className="text-sm font-semibold text-foreground group-hover:text-accent transition-colors">Build Message From This Study</p>
                <p className="text-xs text-muted-foreground mt-0.5">Pass your study insights, notes, and revelatory depth into the Message Builder</p>
              </div>
            </div>
            <Badge className="bg-accent/15 text-accent border-accent/25 text-[10px] shrink-0 hover:bg-accent/15">Study → Message</Badge>
          </CardContent>
        </Card>
      )}

      {displayKeys.map((key) => (
        <StudySection
          key={key}
          title={key}
          content={results[key]}
          onDeepen={handleDeepen}
          isDeepening={isDeepening}
          isDeepeningThis={deepeningSection === key}
          deepenResult={deepeningSection === key ? deepenResult : null}
          onSaveToKB={handleSaveToKB}
        />
      ))}

      {/* Message Directions section */}
      {messageDirections && Array.isArray(messageDirections) && messageDirections.length > 0 && (
        <Card className="border-accent/20 bg-card overflow-hidden">
          <div className="p-4">
            <h3 className="text-sm font-semibold text-foreground mb-3">Suggested Message Directions</h3>
            <div className="space-y-2">
              {messageDirections.map((dir: any, i: number) => (
                <div key={i} className="bg-muted/30 rounded-xl p-3 space-y-1 hover:bg-accent/5 transition-colors cursor-pointer" onClick={onBuildMessage}>
                  <p className="text-sm font-medium text-foreground">{dir.direction}</p>
                  {dir.angle && <p className="text-xs text-foreground/70">{dir.angle}</p>}
                  {dir.key_scripture && (
                    <Badge variant="outline" className="text-[9px] text-accent/70 border-accent/20 mt-1">{dir.key_scripture}</Badge>
                  )}
                </div>
              ))}
            </div>
          </div>
          {onBuildMessage && (
            <div className="px-4 pb-4">
              <Button onClick={onBuildMessage} className="w-full rounded-xl bg-accent hover:bg-accent/90 text-accent-foreground gap-2 text-xs">
                <ArrowRight className="h-3.5 w-3.5" /> Build Message From This Study
              </Button>
            </div>
          )}
        </Card>
      )}
    </div>
  );
}
