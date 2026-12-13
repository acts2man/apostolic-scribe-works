/**
 * STUDY RESULTS LAYOUT — LOCKED
 *
 * This component's render structure is finalized. Do NOT modify the
 * following without explicit approval:
 *
 * - The tab navigation row structure
 * - The single active tab render pattern
 * - The HtmlProse sanitization wrapper
 * - The page-level scroll behavior
 * - The lack of fixed heights / visibility tricks
 *
 * Previous attempts to "improve" this layout caused weeks of broken UI.
 * The current approach works because:
 *   1. Only the active tab renders (no DOM stacking)
 *   2. Page scrolls naturally (no nested scroll containers)
 *   3. HTML content is sanitized to prevent font/style leakage
 *   4. Section data is properly synced via backfillSections() in useJobRunner
 *
 * If layout changes are needed, preserve all of the above patterns.
 */
import { useState, useCallback, useRef } from "react";
import { SelectionNotePopup, useContainerSelection } from "@/components/notes/SelectionNotePopup";
import { ChevronDown, ChevronUp, ArrowDown, Loader2, BookOpen, MessageCircleQuestion, Send, ArrowRight, BookOpenCheck, Languages, Link2, Shield, GitBranch, RefreshCw, Flame, StickyNote } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

import { Skeleton } from "@/components/ui/skeleton";
import { useNavigate } from "react-router-dom";
import { useStudyNotesV2 } from "@/hooks/useStudyNotesV2";
import { DeepenResult, OutputStyle, TabState } from "@/hooks/useStudyEngine";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { displayError } from "@/lib/edgeFunctionError";
import { invokeEdgeFunction, TIMEOUT } from "@/lib/invokeEdgeFunction";

interface StudyResultsProps {
  results: any;
  studyMode: string;
  onDeepen: (sectionTitle: string, sectionContent: any, outputStyle?: OutputStyle) => Promise<any>;
  isDeepening: boolean;
  deepeningSection: string | null;
  deepenResult: DeepenResult | null;
  outputStyle: OutputStyle;
  onBuildMessage?: () => void;
  /** What the preacher typed. Used to recover a real verse reference. */
  studyInput?: string;
  tabStates?: Record<string, TabState>;
  onRetryTab?: (tab: string) => void;
  onRefreshSections?: () => void | Promise<void>;
}

interface SectionProps {
  title: string;
  content: any;
  onDeepen: (title: string, content: any) => void;
  isDeepening: boolean;
  isDeepeningThis: boolean;
  deepenResult: DeepenResult | null;
}

function StudySection({ title, content, onDeepen, isDeepening, isDeepeningThis, deepenResult }: SectionProps) {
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
      // A follow-up question the user is sitting and waiting on.
      const { data, error } = await invokeEdgeFunction<any>(
        "study-engine",
        { action: "question", question: q, sectionTitle: title, sectionContext: content },
        TIMEOUT.INTERACTIVE,
      );
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      setQaHistory(prev => [...prev, { q, a: data.answer || "No response received." }]);
    } catch (e: any) {
      toast.error(displayError(e, "Failed to get answer"));
    } finally {
      setIsAsking(false);
    }
  };

  if (!content || (typeof content === "string" && !content.trim())) return null;

  // Detect a "scripture chain item" shape: { reference, contribution|note|summary|relevance|... }
  const isChainItem = (obj: any): boolean => {
    if (!obj || typeof obj !== "object" || Array.isArray(obj)) return false;
    const keys = Object.keys(obj);
    return keys.includes("reference") && keys.length <= 6;
  };

  const renderChainItem = (item: any, i: number): React.ReactNode => {
    const ref = item.reference;
    const note =
      item.contribution ||
      item.note ||
      item.summary ||
      item.relevance ||
      item.explanation ||
      item.connection ||
      item.verse_text ||
      item.text ||
      "";
    const role = item.progression_role || item.role || "";
    return (
      <div key={i} className="flex gap-3 rounded-xl border border-border/40 bg-muted/30 p-3">
        <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/15 text-[11px] font-semibold text-primary">
          {i + 1}
        </div>
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-semibold text-foreground">{ref}</span>
            {role && (
              <Badge variant="outline" className="h-5 border-primary/30 bg-primary/5 px-2 text-[10px] font-medium uppercase tracking-wider text-primary">
                {role}
              </Badge>
            )}
          </div>
          {note && <p className="text-sm leading-relaxed text-foreground/80">{note}</p>}
        </div>
      </div>
    );
  };

  const formatPrimitive = (v: any): string => {
    if (v === null || v === undefined) return "";
    if (typeof v === "string" || typeof v === "number" || typeof v === "boolean") return String(v);
    return "";
  };

  const renderValue = (v: any, depth = 0): React.ReactNode => {
    if (v === null || v === undefined || v === "") return null;
    if (typeof v === "string" || typeof v === "number" || typeof v === "boolean") {
      return <span className="text-sm text-foreground/85 whitespace-pre-wrap">{String(v)}</span>;
    }
    if (Array.isArray(v)) {
      if (v.length === 0) return <span className="text-sm text-muted-foreground italic">None</span>;
      // Array of chain items → render as scripture chain
      if (v.every(isChainItem)) {
        return <div className="space-y-2 mt-1 w-full">{v.map((it, i) => renderChainItem(it, i))}</div>;
      }
      // Array of primitives
      if (v.every((it) => typeof it !== "object" || it === null)) {
        return (
          <div className="space-y-1 w-full">
            {v.map((it, i) => (
              <p key={i} className="text-sm text-foreground/85 leading-relaxed">• {formatPrimitive(it)}</p>
            ))}
          </div>
        );
      }
      // Array of generic objects
      return (
        <div className="space-y-2 w-full">
          {v.map((it, i) => (
            <div key={i} className="bg-muted/40 rounded-xl p-3 space-y-1">
              {typeof it === "object" && it !== null
                ? Object.entries(it).map(([k, val]) => (
                    <div key={k} className="flex flex-col gap-0.5">
                      <span className="text-[10px] uppercase tracking-wider text-muted-foreground font-medium">
                        {k.replace(/_/g, " ")}
                      </span>
                      <div>{renderValue(val, depth + 1)}</div>
                    </div>
                  ))
                : <span className="text-sm text-foreground/85">{formatPrimitive(it)}</span>}
            </div>
          ))}
        </div>
      );
    }
    if (typeof v === "object") {
      return (
        <div className="space-y-1 w-full">
          {Object.entries(v).map(([k, val]) => (
            <div key={k} className="flex flex-col gap-0.5">
              <span className="text-[10px] uppercase tracking-wider text-muted-foreground font-medium">
                {k.replace(/_/g, " ")}
              </span>
              <div>{renderValue(val, depth + 1)}</div>
            </div>
          ))}
        </div>
      );
    }
    return null;
  };

  const renderContent = (data: any): React.ReactNode => {
    if (typeof data === "string") return <p className="text-sm text-foreground/85 leading-relaxed whitespace-pre-wrap">{data}</p>;
    if (Array.isArray(data)) {
      // Top-level array of chain items
      if (data.length > 0 && data.every(isChainItem)) {
        return <div className="space-y-2">{data.map((it, i) => renderChainItem(it, i))}</div>;
      }
      return (
        <div className="space-y-2">
          {data.map((item, i) => {
            if (typeof item === "string") return <p key={i} className="text-sm text-foreground/85 leading-relaxed">• {item}</p>;
            if (typeof item === "object" && item !== null) {
              return (
                <div key={i} className="bg-muted/40 rounded-xl p-3 space-y-2">
                  {Object.entries(item).map(([k, v]) => (
                    <div key={k} className="flex flex-col gap-1">
                      <span className="text-[10px] uppercase tracking-wider text-muted-foreground font-medium">
                        {k.replace(/_/g, " ")}
                      </span>
                      <div>{renderValue(v)}</div>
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
            <div key={k} className="flex flex-col gap-1">
              <span className="text-[10px] uppercase tracking-wider text-muted-foreground font-medium">
                {k.replace(/_/g, " ")}
              </span>
              <div>{renderValue(v)}</div>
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

          <div className="pt-2 flex gap-2 flex-wrap">
            <Button
              variant="ghost"
              size="sm"
              onClick={(e) => { e.stopPropagation(); onDeepen(title, content); }}
              disabled={isDeepening}
              className="text-xs text-accent hover:text-accent gap-1.5 rounded-xl h-7 px-2.5"
            >
              {isDeepeningThis && isDeepening ? (
                <><Loader2 className="h-3 w-3 animate-spin" /> Going deeper…</>
              ) : (
                <><ArrowDown className="h-3 w-3" /> Take Me Deeper</>
              )}
            </Button>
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

          {showQuestion && (
            <div className="mt-2 p-4 rounded-xl bg-muted/30 border border-border/50 space-y-3">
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

          {isDeepeningThis && deepenResult && (
            <div className="mt-3 p-4 rounded-xl bg-accent/5 border border-accent/20 space-y-3">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <BookOpen className="h-3.5 w-3.5 text-accent" />
                  <span className="text-xs font-semibold text-accent">Deeper Analysis</span>
                </div>
              </div>
              {deepenResult.deeper_analysis && <p className="text-sm text-foreground/85 leading-relaxed whitespace-pre-wrap">{deepenResult.deeper_analysis}</p>}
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
                <div className="space-y-1"><span className="text-[10px] uppercase tracking-wider text-muted-foreground font-medium">Theological Implications</span><p className="text-sm text-foreground/85 leading-relaxed">{deepenResult.theological_implications}</p></div>
              )}
              {deepenResult.practical_depth && (
                <div className="space-y-1"><span className="text-[10px] uppercase tracking-wider text-muted-foreground font-medium">Practical Depth</span><p className="text-sm text-foreground/85 leading-relaxed">{deepenResult.practical_depth}</p></div>
              )}
            </div>
          )}
        </CardContent>
      )}
    </Card>
  );
}

// ═══════════════════════════════════════════
// SECTION DISPLAY LABELS
// ═══════════════════════════════════════════

/** A study section as readable HTML for a note. */
function renderSectionAsText(label: string, data: unknown): string {
  const parts: string[] = [`<h3>${label}</h3>`];
  if (typeof data === "string") {
    parts.push(`<p>${data}</p>`);
  } else if (data && typeof data === "object") {
    for (const [key, value] of Object.entries(data as Record<string, unknown>)) {
      const heading = SECTION_DISPLAY_LABELS[key] ?? key.replace(/_/g, " ");
      if (typeof value === "string" && value.trim()) {
        parts.push(`<p><strong>${heading}:</strong> ${value}</p>`);
      } else if (Array.isArray(value) && value.length) {
        parts.push(`<p><strong>${heading}</strong></p>`);
        parts.push(`<ul>${value.map(v => `<li>${typeof v === "string" ? v : JSON.stringify(v)}</li>`).join("")}</ul>`);
      }
    }
  }
  return parts.join("\n");
}

const SECTION_DISPLAY_LABELS: Record<string, string> = {
  governing_truth: "Governing Truth",
  deepest_tension: "Deepest Tension",
  god_revealing: "What God Is Revealing Here",
  what_god_reveals: "What God Is Revealing",
  formation_purpose: "What This Text Is Producing",
  corruption_confronted: "What Is Being Confronted",
  spiritual_formation_arc: "Spiritual Formation Arc",
  highest_takeaway: "Highest Spiritual Takeaway",
  deeper_insight: "Deeper Insight",
  plain_explanation: "Plain Explanation",
  key_words: "Key Words",
  key_terms: "Key Terms",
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
  what_shallow_readings_miss: "What Shallow Readings Miss",
  overview: "Overview",
  grammatical_insights: "Grammatical Insights",
  translation_notes: "Translation Notes",
  word_connections: "Word Connections",
  original_language_reveals: "What the Original Language Reveals",
  primary_references: "Primary References",
  thematic_parallels: "Thematic Parallels",
  contrast_passages: "Contrast Passages",
  scripture_chain: "Scripture Chain",
  doctrinal_center: "Doctrinal Center",
  what_this_teaches_about_god: "What This Teaches About God",
  what_this_teaches_about_man: "What This Teaches About Man",
  doctrinal_connections: "Doctrinal Connections",
  common_doctrinal_errors: "Common Doctrinal Errors",
  apostolic_distinctives: "Central Revelation",
  central_revelation: "Central Revelation",
  formation_implications: "Formation Implications",
  preaching_angles: "Preaching Angles",
  primary_theme: "Primary Theme",
  theme_chains: "Theme Chains",
  related_topics: "Related Topics",
  suggested_deep_studies: "Suggested Deep Studies",
  message_directions: "Message Directions",
  what_this_produces: "What This Produces",
  context_governs_meaning: "Context Governs Meaning",
  governing_meaning: "Governing Meaning",
  rejected_meanings: "Rejected Meanings",
  why_context_narrows: "Why Context Narrows Meaning",
  common_misreadings: "Common Misreadings",
  passage_context: "Passage Context",
  chapter_flow: "Chapter Flow",
  book_purpose: "Book Purpose",
  argument_progression: "Argument Progression",
  audience_and_occasion: "Audience & Occasion",
  what_precedes: "What Precedes",
  what_follows: "What Follows",
};

const TAB_SKIP_KEYS = ["title", "error"];

// ═══════════════════════════════════════════
// MARKDOWN RENDERER — gold headings, scripture blockquotes, proper paragraph spacing
// ═══════════════════════════════════════════

// Strip ```json / ``` code fences and any leading/trailing whitespace.
function stripCodeFences(input: string): string {
  if (!input) return "";
  let s = input.trim();
  // Remove triple-backtick fenced blocks (```json ... ``` or ``` ... ```)
  s = s.replace(/```[a-zA-Z]*\n?/g, "").replace(/```/g, "");
  return s.trim();
}

// Heuristic: is this an ALL-CAPS heading line?
function isAllCapsHeading(line: string): boolean {
  const trimmed = line.trim();
  if (trimmed.length < 3 || trimmed.length > 80) return false;
  // Must contain at least one letter
  if (!/[A-Z]/.test(trimmed)) return false;
  // Letters present must be uppercase; allow numbers, spaces, punctuation
  const letters = trimmed.replace(/[^a-zA-Z]/g, "");
  if (letters.length < 3) return false;
  if (letters !== letters.toUpperCase()) return false;
  // Don't treat a sentence ending in . as a heading
  if (/[.!?]$/.test(trimmed) && trimmed.split(" ").length > 6) return false;
  return true;
}

// Heuristic: looks like a scripture quote line (starts with " or surrounded by ")
function isScriptureQuote(line: string): boolean {
  const trimmed = line.trim();
  if (trimmed.length < 8) return false;
  // Wrapped in straight or curly quotes
  if (/^["“][^"]*["”][^"]*$/.test(trimmed)) return true;
  if (/^["“]/.test(trimmed) && /["”]\s*[—-]?\s*\(?[A-Z][a-z]+\s+\d+:\d+/.test(trimmed)) return true;
  // Markdown blockquote
  if (/^>\s+/.test(trimmed)) return true;
  return false;
}

function markdownToHtml(plain: string): string {
  if (!plain) return "";
  const cleaned = stripCodeFences(plain);
  const escaped = cleaned.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const blocks = escaped.split(/\n{2,}/);

  const renderInline = (text: string) =>
    text
      .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
      .replace(/(^|[^*])\*([^*\n]+?)\*(?!\*)/g, "$1<em>$2</em>")
      .replace(/(^|[^_])_([^_\n]+?)_(?!_)/g, "$1<em>$2</em>");

  const html = blocks.map((raw) => {
    const block = raw.trim();
    if (!block) return "";
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(block)) return "<hr/>";

    // Markdown ## heading (single-line block)
    const headingMatch = block.match(/^(#{1,6})\s+(.*)$/);
    if (headingMatch && !block.includes("\n")) {
      const level = Math.min(6, headingMatch[1].length);
      return `<h${level}>${renderInline(headingMatch[2])}</h${level}>`;
    }

    // ALL-CAPS standalone line → treat as heading
    if (!block.includes("\n") && isAllCapsHeading(block)) {
      return `<h2>${renderInline(block)}</h2>`;
    }

    // Markdown blockquote block (every line starts with >)
    const lines = block.split(/\n/);
    if (lines.every((l) => /^>\s?/.test(l))) {
      const inner = lines.map((l) => renderInline(l.replace(/^>\s?/, ""))).join("<br/>");
      return `<blockquote>${inner}</blockquote>`;
    }

    // Single-line scripture quote → blockquote
    if (!block.includes("\n") && isScriptureQuote(block)) {
      const cleanedQuote = block.replace(/^>\s+/, "");
      return `<blockquote>${renderInline(cleanedQuote)}</blockquote>`;
    }

    const allBullets = lines.every((l) => /^\s*[-*]\s+/.test(l));
    if (allBullets && lines.length > 0) {
      const items = lines.map((l) => `<li>${renderInline(l.replace(/^\s*[-*]\s+/, ""))}</li>`).join("");
      return `<ul>${items}</ul>`;
    }
    const allNumbered = lines.every((l) => /^\s*\d+\.\s+/.test(l));
    if (allNumbered && lines.length > 0) {
      const items = lines.map((l) => `<li>${renderInline(l.replace(/^\s*\d+\.\s+/, ""))}</li>`).join("");
      return `<ol>${items}</ol>`;
    }

    const rendered = lines.map((l) => {
      const hm = l.match(/^(#{1,6})\s+(.*)$/);
      if (hm) {
        const lvl = Math.min(6, hm[1].length);
        return `</p><h${lvl}>${renderInline(hm[2])}</h${lvl}><p>`;
      }
      if (isAllCapsHeading(l)) {
        return `</p><h2>${renderInline(l.trim())}</h2><p>`;
      }
      return renderInline(l);
    }).join("<br/>");
    return `<p>${rendered}</p>`.replace(/<p><\/p>/g, "").replace(/<p>(<h\d>)/g, "$1").replace(/(<\/h\d>)<\/p>/g, "$1");
  });

  return html.filter(Boolean).join("");
}

function MarkdownProse({ text }: { text: string }) {
  return (
    <div
      className="max-w-none px-5 py-4 space-y-4
        [&>h1]:font-display [&>h1]:text-xl [&>h1]:font-semibold [&>h1]:text-accent [&>h1]:mt-6 [&>h1]:mb-2 [&>h1]:tracking-tight
        [&>h2]:font-display [&>h2]:text-lg [&>h2]:font-semibold [&>h2]:text-accent [&>h2]:mt-6 [&>h2]:mb-2 [&>h2]:tracking-tight
        [&>h3]:font-display [&>h3]:text-base [&>h3]:font-semibold [&>h3]:text-accent [&>h3]:mt-5 [&>h3]:mb-1.5
        [&>h4]:font-display [&>h4]:text-sm [&>h4]:font-semibold [&>h4]:text-accent [&>h4]:mt-4 [&>h4]:mb-1
        [&>h5]:text-sm [&>h5]:font-semibold [&>h5]:text-accent [&>h5]:mt-4 [&>h5]:mb-1
        [&>h6]:text-xs [&>h6]:uppercase [&>h6]:tracking-wider [&>h6]:font-semibold [&>h6]:text-accent/80 [&>h6]:mt-4 [&>h6]:mb-1
        [&>p]:text-[15px] [&>p]:leading-[1.75] [&>p]:text-foreground/85 [&>p]:my-3
        [&_strong]:text-foreground [&_strong]:font-semibold
        [&_em]:text-foreground/90 [&_em]:italic
        [&>hr]:border-0 [&>hr]:border-t [&>hr]:border-accent/20 [&>hr]:my-6
        [&>ul]:my-3 [&>ul]:pl-5 [&>ul]:space-y-1.5 [&>ul]:list-disc [&>ul]:marker:text-accent/60
        [&>ol]:my-3 [&>ol]:pl-5 [&>ol]:space-y-1.5 [&>ol]:list-decimal [&>ol]:marker:text-accent/60
        [&_li]:text-[15px] [&_li]:leading-relaxed [&_li]:text-foreground/85
        [&>blockquote]:border-l-2 [&>blockquote]:border-accent/60 [&>blockquote]:pl-4 [&>blockquote]:py-1
        [&>blockquote]:my-4 [&>blockquote]:italic [&>blockquote]:text-foreground/80
        [&>blockquote]:bg-accent/5 [&>blockquote]:rounded-r-md [&>blockquote]:text-[15px] [&>blockquote]:leading-relaxed"
      dangerouslySetInnerHTML={{ __html: markdownToHtml(text) }}
    />
  );
}

// Strips font/style declarations from injected HTML so it can't override
// the app's global typography.
function sanitizeHtml(html: string): string {
  return html
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
    .replace(/style="([^"]*)"/gi, (_match, styles: string) => {
      const cleaned = styles
        .split(';')
        .map((decl) => decl.trim())
        .filter((decl) => decl && !/^font-family\s*:/i.test(decl) && !/^font-size\s*:/i.test(decl) && !/^font\s*:/i.test(decl))
        .join('; ');
      return cleaned ? `style="${cleaned}"` : '';
    })
    .replace(/font-family\s*:[^;"']*/gi, '')
    .replace(/font-size\s*:[^;"']*/gi, '');
}

// Renders Claude-generated HTML for structured study tabs
// (greek_hebrew, cross_references, topical_chains).
// Styles align with the app's gold/accent prose system.
function HtmlProse({ html }: { html: string }) {
  return (
    <div
      style={{ fontFamily: 'inherit', fontSize: 'inherit' }}
      className="study-tab-content max-w-none px-5 py-4 space-y-4
        [&_h2]:font-display [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:text-accent [&_h2]:mt-6 [&_h2]:mb-2 [&_h2]:tracking-tight
        [&_h3]:font-display [&_h3]:text-base [&_h3]:font-semibold [&_h3]:text-accent [&_h3]:mt-5 [&_h3]:mb-1.5
        [&_h4]:font-display [&_h4]:text-sm [&_h4]:font-semibold [&_h4]:text-accent [&_h4]:mt-4 [&_h4]:mb-1
        [&_p]:text-[15px] [&_p]:leading-[1.75] [&_p]:text-foreground/85 [&_p]:my-2
        [&_strong]:text-foreground [&_strong]:font-semibold
        [&_em]:text-foreground/90 [&_em]:italic
        [&_.word-card]:rounded-lg [&_.word-card]:border [&_.word-card]:border-accent/20 [&_.word-card]:bg-card [&_.word-card]:p-4 [&_.word-card]:mb-3
        [&_.word-card_.original]:font-display [&_.word-card_.original]:text-xl [&_.word-card_.original]:text-accent [&_.word-card_.original]:mb-1
        [&_.word-card_.transliteration]:text-xs [&_.word-card_.transliteration]:uppercase [&_.word-card_.transliteration]:tracking-wider [&_.word-card_.transliteration]:text-foreground/60 [&_.word-card_.transliteration]:my-0
        [&_.word-card_.english]:text-sm [&_.word-card_.english]:font-semibold [&_.word-card_.english]:text-foreground [&_.word-card_.english]:mt-2
        [&_.word-card_.definition]:text-[14px] [&_.word-card_.definition]:text-foreground/85 [&_.word-card_.definition]:mt-1
        [&_.word-card_.significance]:text-[14px] [&_.word-card_.significance]:text-foreground/75 [&_.word-card_.significance]:italic [&_.word-card_.significance]:mt-2 [&_.word-card_.significance]:border-l-2 [&_.word-card_.significance]:border-accent/40 [&_.word-card_.significance]:pl-3
        [&_.ref-card]:rounded-lg [&_.ref-card]:border [&_.ref-card]:border-accent/20 [&_.ref-card]:bg-card [&_.ref-card]:p-4 [&_.ref-card]:mb-3
        [&_.ref-card_.verse]:font-display [&_.ref-card_.verse]:text-base [&_.ref-card_.verse]:text-accent [&_.ref-card_.verse]:mb-1
        [&_.ref-card_.text]:text-[15px] [&_.ref-card_.text]:text-foreground/90 [&_.ref-card_.text]:italic [&_.ref-card_.text]:my-2
        [&_.ref-card_.connection]:text-[14px] [&_.ref-card_.connection]:text-foreground/75 [&_.ref-card_.connection]:mt-2
        [&_.ref-card_.theme]:inline-block [&_.ref-card_.theme]:text-xs [&_.ref-card_.theme]:uppercase [&_.ref-card_.theme]:tracking-wider [&_.ref-card_.theme]:text-accent [&_.ref-card_.theme]:bg-accent/10 [&_.ref-card_.theme]:rounded-full [&_.ref-card_.theme]:px-2.5 [&_.ref-card_.theme]:py-0.5 [&_.ref-card_.theme]:mt-2
        [&_.chain]:rounded-lg [&_.chain]:border [&_.chain]:border-accent/20 [&_.chain]:bg-card [&_.chain]:p-5 [&_.chain]:mb-4
        [&_.chain_.theme]:font-display [&_.chain_.theme]:text-lg [&_.chain_.theme]:text-accent [&_.chain_.theme]:mb-3 [&_.chain_.theme]:mt-0
        [&_.chain-verse]:border-l-2 [&_.chain-verse]:border-accent/30 [&_.chain-verse]:pl-3 [&_.chain-verse]:py-1 [&_.chain-verse]:my-2
        [&_.chain-verse_h4]:text-sm [&_.chain-verse_h4]:font-semibold [&_.chain-verse_h4]:text-accent [&_.chain-verse_h4]:mt-0 [&_.chain-verse_h4]:mb-1
        [&_.chain-verse_.text]:text-[14px] [&_.chain-verse_.text]:text-foreground/85 [&_.chain-verse_.text]:italic [&_.chain-verse_.text]:my-1
        [&_.chain-verse_.connection]:text-[13px] [&_.chain-verse_.connection]:text-foreground/70 [&_.chain-verse_.connection]:my-1
        [&_.preaching-angle]:mt-3 [&_.preaching-angle]:p-3 [&_.preaching-angle]:rounded-md [&_.preaching-angle]:bg-accent/10 [&_.preaching-angle]:text-[14px] [&_.preaching-angle]:text-foreground/85 [&_.preaching-angle]:border [&_.preaching-angle]:border-accent/20"
      dangerouslySetInnerHTML={{ __html: sanitizeHtml(html) }}
    />
  );
}

// Friendly fallback when content can't be parsed/formatted
function UnformattedFallback({ onRetry }: { onRetry?: () => void }) {
  return (
    <Card className="border-border/50 bg-card m-2">
      <CardContent className="p-6 flex flex-col items-center gap-3 text-center">
        <div className="h-10 w-10 rounded-xl bg-muted flex items-center justify-center">
          <RefreshCw className="h-5 w-5 text-muted-foreground" />
        </div>
        <p className="text-sm font-medium text-foreground">This section couldn't be formatted.</p>
        {onRetry && (
          <Button size="sm" variant="outline" onClick={onRetry} className="rounded-xl gap-1.5 text-xs mt-1">
            <RefreshCw className="h-3 w-3" /> Tap retry to regenerate
          </Button>
        )}
      </CardContent>
    </Card>
  );
}

// Try to extract a usable text payload from any tab data shape.
function extractText(tabData: any): string {
  if (!tabData) return "";
  if (typeof tabData === "string") return stripCodeFences(tabData);
  if (typeof tabData?.text === "string") return stripCodeFences(tabData.text);
  if (typeof tabData?.content === "string") return stripCodeFences(tabData.content);
  if (typeof tabData?.markdown === "string") return stripCodeFences(tabData.markdown);
  if (typeof tabData?.body === "string") return stripCodeFences(tabData.body);
  return "";
}

// Aggressively normalize stored content into a structured object.
// Handles the exact stored shape: { text: "```json\n{...}\n```" }
// Returns one of:
//   - { words: [...] } / { references: [...] } / { chains: [...] }  (parsed)
//   - { _markdown: string }                                          (text-only fallback)
//   - the original content                                           (already structured)
//   - null                                                           (nothing usable)
function extractJson(content: any): any {
  if (content === null || content === undefined) return null;

  // Already structured with the shape we want
  if (typeof content === "object" && !Array.isArray(content)) {
    if (Array.isArray(content.words)) return content;
    if (Array.isArray(content.references)) return content;
    if (Array.isArray(content.chains)) return content;
  }

  // Pull a text payload from any of the common wrapper keys
  const rawText =
    typeof content === "string"
      ? content
      : typeof content?.text === "string"
        ? content.text
        : typeof content?.content === "string"
          ? content.content
          : typeof content?.markdown === "string"
            ? content.markdown
            : typeof content?.body === "string"
              ? content.body
              : "";

  if (rawText) {
    // Strip markdown code fences (```json ... ``` or ``` ... ```)
    const stripped = rawText
      .replace(/^\s*```json\s*\n?/m, "")
      .replace(/^\s*```\s*\n?/m, "")
      .replace(/\n?\s*```\s*$/m, "")
      .replace(/```[a-zA-Z]*\n?/g, "")
      .replace(/```/g, "")
      .trim();

    // Direct parse
    try {
      return JSON.parse(stripped);
    } catch {
      /* try regex extraction */
    }

    // Last-ditch: pull the first {...} block
    const match = stripped.match(/\{[\s\S]*\}/);
    if (match) {
      try {
        return JSON.parse(match[0]);
      } catch {
        /* unparseable */
      }
    }

    // Couldn't parse JSON — return the original text for markdown rendering
    return { _markdown: rawText };
  }

  // Object with no text payload — return as-is so callers can inspect
  return typeof content === "object" ? content : null;
}

// Try to parse an array out of a content payload that may be JSON in disguise.
function tryParseArrayFromText(text: string, key?: string): any[] | null {
  if (!text) return null;
  const parsed = extractJson(text);
  if (!parsed) return null;
  if (Array.isArray(parsed)) return parsed;
  if (key && Array.isArray(parsed?.[key])) return parsed[key];
  if (Array.isArray(parsed?.words)) return parsed.words;
  if (Array.isArray(parsed?.references)) return parsed.references;
  if (Array.isArray(parsed?.chains)) return parsed.chains;
  return null;
}

// ═══════════════════════════════════════════
// STRUCTURED RENDERERS FOR JSON TABS
// ═══════════════════════════════════════════

function GreekHebrewCards({ words }: { words: any[] }) {
  if (!words || words.length === 0) {
    return <p className="text-sm text-muted-foreground p-4">No word studies available.</p>;
  }
  return (
    <div className="space-y-3 p-1">
      {words.map((w, i) => (
        <Card key={i} className="border-border/50 bg-card overflow-hidden">
          <CardContent className="p-4 space-y-3">
            <div className="flex items-start justify-between gap-3 flex-wrap">
              <div className="space-y-1">
                <h4 className="text-sm font-semibold text-foreground capitalize">
                  {w.english || "Word"}
                </h4>
                {w.original && (
                  <p className="text-xl font-display text-accent leading-tight">{w.original}</p>
                )}
                {w.transliteration && (
                  <p className="text-xs text-muted-foreground italic">{w.transliteration}</p>
                )}
              </div>
              {w.strongs && (
                <Badge variant="outline" className="border-accent/30 bg-accent/5 text-accent text-[10px] font-mono">
                  {w.strongs}
                </Badge>
              )}
            </div>
            {w.definition && (
              <div>
                <span className="text-[10px] uppercase tracking-wider text-muted-foreground font-medium">Definition</span>
                <p className="text-sm text-foreground/85 leading-relaxed mt-0.5">{w.definition}</p>
              </div>
            )}
            {w.usage && (
              <div>
                <span className="text-[10px] uppercase tracking-wider text-muted-foreground font-medium">Usage in Context</span>
                <p className="text-sm text-foreground/80 leading-relaxed mt-0.5">{w.usage}</p>
              </div>
            )}
            {w.significance && (
              <div className="rounded-xl bg-accent/5 border border-accent/20 p-3">
                <span className="text-[10px] uppercase tracking-wider text-accent font-semibold">Significance</span>
                <p className="text-sm text-foreground/90 leading-relaxed mt-0.5">{w.significance}</p>
              </div>
            )}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

function CrossReferenceCards({ references }: { references: any[] }) {
  if (!references || references.length === 0) {
    return <p className="text-sm text-muted-foreground p-4">No cross references available.</p>;
  }
  return (
    <div className="space-y-3 p-1">
      {references.map((r, i) => (
        <Card key={i} className="border-border/50 bg-card overflow-hidden">
          <CardContent className="p-4 space-y-2">
            <div className="flex items-start justify-between gap-2 flex-wrap">
              <h4 className="text-sm font-semibold text-accent">{r.verse || r.reference || "Reference"}</h4>
              {r.theme && (
                <Badge variant="outline" className="border-primary/30 bg-primary/5 text-primary text-[10px] uppercase tracking-wider">
                  {r.theme}
                </Badge>
              )}
            </div>
            {(r.text || r.verse_text) && (
              <p className="text-sm text-foreground/85 italic leading-relaxed border-l-2 border-accent/30 pl-3">
                "{r.text || r.verse_text}"
              </p>
            )}
            {r.connection && (
              <div>
                <span className="text-[10px] uppercase tracking-wider text-muted-foreground font-medium">Connection</span>
                <p className="text-sm text-foreground/80 leading-relaxed mt-0.5">{r.connection}</p>
              </div>
            )}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

function TopicalChainCards({ chains }: { chains: any[] }) {
  if (!chains || chains.length === 0) {
    return <p className="text-sm text-muted-foreground p-4">No topical chains available.</p>;
  }
  return (
    <div className="space-y-4 p-1">
      {chains.map((chain, i) => (
        <Card key={i} className="border-border/50 bg-card overflow-hidden">
          <CardContent className="p-4 space-y-3">
            <h3 className="text-base font-display font-semibold text-foreground">
              {chain.theme || `Chain ${i + 1}`}
            </h3>
            {Array.isArray(chain.scriptures) && chain.scriptures.length > 0 && (
              <div className="space-y-2">
                {chain.scriptures.map((s: any, j: number) => (
                  <div key={j} className="flex gap-3 rounded-xl border border-border/40 bg-muted/30 p-3">
                    <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/15 text-[11px] font-semibold text-primary">
                      {j + 1}
                    </div>
                    <div className="min-w-0 flex-1 space-y-1">
                      <span className="text-sm font-semibold text-accent">{s.verse || s.reference}</span>
                      {(s.text || s.verse_text) && (
                        <p className="text-sm text-foreground/80 italic leading-relaxed">"{s.text || s.verse_text}"</p>
                      )}
                      {s.connection && (
                        <p className="text-xs text-muted-foreground leading-relaxed">{s.connection}</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
            {chain.preaching_angle && (
              <div className="rounded-xl bg-accent/5 border border-accent/20 p-3 mt-2">
                <div className="flex items-center gap-1.5 mb-1">
                  <Flame className="h-3 w-3 text-accent" />
                  <span className="text-[10px] uppercase tracking-wider text-accent font-semibold">Preaching Angle</span>
                </div>
                <p className="text-sm text-foreground/90 leading-relaxed">{chain.preaching_angle}</p>
              </div>
            )}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

// ═══════════════════════════════════════════
// TAB CONTENT RENDERER
// ═══════════════════════════════════════════

function TabContent({ tabId, tabData, tabStatus, onDeepen, isDeepening, deepeningSection, deepenResult, onRetry }: {
  tabId?: string;
  tabData: any;
  tabStatus?: "idle" | "loading" | "loaded" | "error";
  onDeepen: (title: string, content: any) => void;
  isDeepening: boolean;
  deepeningSection: string | null;
  deepenResult: DeepenResult | null;
  onRetry?: () => void;
}) {
  // Loading skeleton
  if (tabStatus === "loading") {
    return (
      <div className="space-y-4 p-4">
        <Skeleton className="h-5 w-48" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-5 w-36" />
        <Skeleton className="h-20 w-full" />
        <Skeleton className="h-5 w-40" />
        <Skeleton className="h-16 w-full" />
      </div>
    );
  }

  // Error state with retry
  if (tabStatus === "error" || tabData?.error) {
    return (
      <Card className="border-destructive/30 bg-destructive/5 m-2">
        <CardContent className="p-6 flex flex-col items-center gap-3 text-center">
          <div className="h-10 w-10 rounded-xl bg-destructive/10 flex items-center justify-center">
            <RefreshCw className="h-5 w-5 text-destructive" />
          </div>
          <p className="text-sm font-medium text-foreground">This section couldn't be generated</p>
          <p className="text-xs text-muted-foreground max-w-sm">{tabData?.error || "An error occurred during generation. This can happen with complex passages."}</p>
          {onRetry && (
            <Button size="sm" variant="outline" onClick={onRetry} className="rounded-xl gap-1.5 text-xs mt-1">
              <RefreshCw className="h-3 w-3" /> Try Again
            </Button>
          )}
        </CardContent>
      </Card>
    );
  }

  if (!tabData) return <p className="text-sm text-muted-foreground p-4">No data available for this tab.</p>;

  // ─── Markdown prose tabs (commentary + doctrinal) ───
  if (tabId === "commentary" || tabId === "doctrinal") {
    const text = extractText(tabData);
    if (text) return <MarkdownProse text={text} />;
    // No usable text → never show raw JSON; show friendly fallback
    if (typeof tabData === "object") return <UnformattedFallback onRetry={onRetry} />;
  }

  // ─── Greek / Hebrew ───
  if (tabId === "greek_hebrew") {
    if (tabData && typeof tabData === "object" && typeof (tabData as any).html === "string" && (tabData as any).html.trim()) {
      return <HtmlProse html={(tabData as any).html} />;
    }
    const parsed = extractJson(tabData);
    if (parsed?.words && Array.isArray(parsed.words) && parsed.words.length > 0) {
      return <GreekHebrewCards words={parsed.words} />;
    }
    if (parsed?._markdown) return <MarkdownProse text={parsed._markdown} />;
    const fallback = extractText(tabData);
    if (fallback) return <MarkdownProse text={fallback} />;
    return <UnformattedFallback onRetry={onRetry} />;
  }

  // ─── Cross References ───
  if (tabId === "cross_references") {
    if (tabData && typeof tabData === "object" && typeof (tabData as any).html === "string" && (tabData as any).html.trim()) {
      return <HtmlProse html={(tabData as any).html} />;
    }
    const parsed = extractJson(tabData);
    if (parsed?.references && Array.isArray(parsed.references) && parsed.references.length > 0) {
      return <CrossReferenceCards references={parsed.references} />;
    }
    if (parsed?._markdown) return <MarkdownProse text={parsed._markdown} />;
    const fallback = extractText(tabData);
    if (fallback) return <MarkdownProse text={fallback} />;
    return <UnformattedFallback onRetry={onRetry} />;
  }

  // ─── Topical Chains ───
  if (tabId === "topical_chains") {
    if (tabData && typeof tabData === "object" && typeof (tabData as any).html === "string" && (tabData as any).html.trim()) {
      return <HtmlProse html={(tabData as any).html} />;
    }
    const parsed = extractJson(tabData);
    if (parsed?.chains && Array.isArray(parsed.chains) && parsed.chains.length > 0) {
      return <TopicalChainCards chains={parsed.chains} />;
    }
    if (parsed?._markdown) return <MarkdownProse text={parsed._markdown} />;
    const fallback = extractText(tabData);
    if (fallback) return <MarkdownProse text={fallback} />;
    return <UnformattedFallback onRetry={onRetry} />;
  }


  // ─── Generic structured fallback (for any other tab) ───
  // Prefer text if available; never expose raw JSON.
  const fallbackText = extractText(tabData);
  if (fallbackText) return <MarkdownProse text={fallbackText} />;

  if (typeof tabData !== "object" || tabData === null) {
    return <UnformattedFallback onRetry={onRetry} />;
  }

  const keys = Object.keys(tabData).filter(k => !TAB_SKIP_KEYS.includes(k));
  if (keys.length === 0) return <UnformattedFallback onRetry={onRetry} />;

  return (
    <div className="space-y-3">
      {keys.map((key) => (
        <StudySection
          key={key}
          title={key}
          content={tabData[key]}
          onDeepen={onDeepen}
          isDeepening={isDeepening}
          isDeepeningThis={deepeningSection === key}
          deepenResult={deepeningSection === key ? deepenResult : null}
        />
      ))}
    </div>
  );
}

// ═══════════════════════════════════════════
// MAIN RESULTS RENDERER
// ═══════════════════════════════════════════

const LEGACY_SECTION_ORDER: Record<string, string[]> = {
  verse: ["verse_text", "plain_explanation", "big_picture_summary", "key_words", "immediate_context", "doctrinal_significance", "practical_meaning", "cross_references", "governing_truth", "deepest_tension", "god_revealing", "formation_purpose", "corruption_confronted", "spiritual_formation_arc", "highest_takeaway", "formation_goal", "deeper_insight", "suggested_message_directions"],
  word: ["verse_context", "original_language", "lexical_meaning", "range_of_meaning", "usage_in_verse", "theological_significance", "related_passages", "spiritual_application", "governing_truth", "deepest_tension", "formation_goal", "deeper_insight", "suggested_message_directions"],
  passage: ["passage_text", "passage_structure", "big_picture_summary", "flow_of_thought", "verse_by_verse", "major_themes", "doctrinal_movement", "practical_movement", "climax_point", "governing_truth", "deepest_tension", "formation_goal", "deeper_insight", "suggested_message_directions"],
  context: ["book_context", "chapter_context", "audience", "historical_setting", "argument_flow", "why_it_matters", "common_misreadings", "governing_truth", "deepest_tension", "formation_goal", "deeper_insight", "suggested_message_directions"],
  chain: ["passage_text", "overview", "chain_items", "full_progression", "why_order_matters", "practical_application", "governing_truth", "deepest_tension", "formation_goal", "deeper_insight", "suggested_message_directions"],
  theme: ["definition", "old_testament_development", "new_testament_development", "key_passages", "doctrinal_connections", "progressive_revelation", "practical_significance", "preaching_angles", "governing_truth", "deepest_tension", "formation_goal", "deeper_insight", "suggested_message_directions"],
  character: ["meaning_of_name", "key_references", "life_overview", "key_traits", "failures_and_struggles", "growth_and_development", "relationship_with_god", "doctrinal_significance", "practical_lessons", "governing_truth", "deepest_tension", "formation_goal", "deeper_insight", "suggested_message_directions"],
};

export default function StudyResults({ results, studyMode, onDeepen, isDeepening, deepeningSection, deepenResult, outputStyle, onBuildMessage, studyInput, tabStates, onRetryTab, onRefreshSections }: StudyResultsProps) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("commentary");
  const [addingNote, setAddingNote] = useState(false);
  const { notes: studyNotes, createNote, appendToNote } = useStudyNotesV2();

  const selectionContainerRef = useRef<HTMLDivElement>(null);
  const { selection, clear: clearSelection } = useContainerSelection(selectionContainerRef);
  const studyReference = (results?.tabs?.commentary?.passage_text?.reference)
    || (results?.tabs?.commentary?.verse_by_verse?.[0]?.reference)
    || results?.title
    || undefined;

  /**
   * A reference Verse Reference can actually open.
   *
   * studyReference is whatever the study called itself, and for a generated
   * study that is usually a title — "Jesus Christ Is the Fullness of God
   * Incarnate". Handing that to the reference desk produced "Could not parse
   * reference". So: take the first thing that looks like Book Chapter:Verse,
   * from the reference, the verse-by-verse list, or what was typed. If nothing
   * does, there is no verse to look up and the link does not appear.
   */
  const REF_PATTERN = /\b((?:[1-3]\s*)?[A-Z][a-z]+(?:\s+[A-Z][a-z]+)?)\s+(\d+):(\d+)(?:-\d+)?\b/;
  const lookupRef = (() => {
    const candidates = [
      results?.tabs?.commentary?.passage_text?.reference,
      results?.tabs?.commentary?.verse_by_verse?.[0]?.reference,
      studyInput,
    ].filter((v): v is string => typeof v === "string" && !!v.trim());
    for (const c of candidates) {
      const m = REF_PATTERN.exec(c);
      if (m) return `${m[1]} ${m[2]}:${m[3]}`;
    }
    return null;
  })();

  const handleDeepen = (sectionTitle: string, sectionContent: any) => {
    onDeepen(sectionTitle, sectionContent, outputStyle);
  };

  /**
   * Put the open section into this study's note.
   *
   * The note is identified by the study's own reference, so every section the
   * preacher adds lands in the same note instead of scattering one note per
   * tab across the workspace.
   */
  const addSectionToNote = useCallback(async (tab?: { id: string; label: string; data: unknown }) => {
    if (!tab?.data) { toast.error("That section has nothing in it yet."); return; }
    setAddingNote(true);
    try {
      const title = `Study — ${studyReference || "Untitled"}`;
      const body = renderSectionAsText(tab.label, tab.data);
      const existing = studyNotes.find(
        n => n.source_type === "study_engine" && n.source_reference === studyReference,
      );
      if (existing) {
        await appendToNote.mutateAsync({ id: existing.id, additionalContent: body });
        toast.success(`${tab.label} added to your study note.`);
      } else {
        await createNote.mutateAsync({
          title,
          content: body,
          source_type: "study_engine",
          source_reference: studyReference || undefined,
        });
        toast.success("Study note started.");
      }
    } finally {
      setAddingNote(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [studyNotes, studyReference]);

  // Save-to-Knowledge-Base removed deliberately. The knowledge base is the
  // Message Builder's voice-training corpus and is upload-only: study output is
  // not a message the preacher wrote and preached, so it must never become part
  // of what teaches the engine his voice. Studies are kept in study_notes_v2.
  // See the kb_entry_limit migration for the matching database-side limit.

  // Detect if results have the new 5-tab format
  const hasTabs = results?.tabs && typeof results.tabs === "object";

  // ═══ NEW 5-TAB LAYOUT ═══
  if (hasTabs) {
    const tabs = results.tabs;

    const TAB_CONFIG = [
      { id: "commentary", label: "Commentary", icon: BookOpenCheck, data: tabs.commentary },
      { id: "greek_hebrew", label: "Greek / Hebrew", icon: Languages, data: tabs.greek_hebrew },
      { id: "cross_references", label: "Cross References", icon: Link2, data: tabs.cross_references },
      { id: "doctrinal", label: "Doctrinal", icon: Shield, data: tabs.doctrinal },
      { id: "topical_chains", label: "Topical Chains", icon: GitBranch, data: tabs.topical_chains },
    ];

    return (
      <div className="mos-study-results w-full" ref={selectionContainerRef}>
        {selection && (
          <SelectionNotePopup
            selectedText={selection.text}
            position={selection.position}
            source="study_engine"
            sourceReference={studyReference}
            onClose={clearSelection}
          />
        )}

        {/* Tab navigation buttons */}
        <div className="mos-study-tabs flex gap-2 mb-6 overflow-x-auto">
          {TAB_CONFIG.map(tab => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setActiveTab(tab.id);
                // Safety net: if this tab is "loaded" but has no data,
                // trigger a re-fetch from the database.
                const status = tabStates?.[tab.id]?.status;
                if (status === "loaded" && (tab.data === undefined || tab.data === null) && onRefreshSections) {
                  onRefreshSections();
                }
              }}
              className={
                "flex items-center gap-2 px-4 py-3 " +
                "text-sm font-medium whitespace-nowrap " +
                "border-b-2 transition-colors " +
                (activeTab === tab.id
                  ? "border-accent text-accent"
                  : "border-transparent text-muted-foreground hover:text-foreground")
              }
            >
              <tab.icon className="h-4 w-4" />
              {tab.label}
            </button>
          ))}
        </div>

        {/* The "Look up <reference>" button is gone. It passed studyReference,
            which for a generated study is the TITLE — so it opened the desk on
            "Jesus Christ Is the Fullness of God Incarnate" and the desk
            answered, correctly, that it could not parse a reference.
            Looking a verse up lives in the Bible Reader, where a verse is. */}
        {/* One note per study, added to.
            Each section used to have nowhere to go but the clipboard. This puts
            the open section into a single note for this study — click it again
            on another tab and it appends rather than starting a second note. */}
        <div className="flex justify-end mb-3">
          <Button
            variant="outline"
            size="sm"
            onClick={() => addSectionToNote(TAB_CONFIG.find(t => t.id === activeTab))}
            disabled={addingNote}
            className="gap-1.5 text-xs"
          >
            {addingNote
              ? <><Loader2 className="h-3.5 w-3.5 animate-spin" /> Adding…</>
              : <><StickyNote className="h-3.5 w-3.5" /> Add to notes</>}
          </Button>
        </div>

        {/* Say what these sections are.
            "Cross References" here is written by the model; the same tab name in
            Verse Reference is a lookup in the cross_references table. Both are
            useful and they are not the same thing, so the page should not let
            one pass for the other. */}
        <p className="text-[11px] text-muted-foreground/60 leading-relaxed mb-3">
          Written for this study.
          {lookupRef && (
            <>
              {" "}For {lookupRef} looked up in your reference tables instead — Strong's,
              lexicon, cross references —{" "}
              <button
                type="button"
                onClick={() => {
                  // Stash the study so coming back lands on it rather than on
                  // an empty engine. The engine deliberately does not auto-load
                  // past results, so without this the way back is a dead end.
                  try {
                    sessionStorage.setItem("study_engine_return", JSON.stringify({
                      input: studyInput ?? "",
                      studyMode,
                      results,
                    }));
                  } catch { /* storage full or blocked — the link still works */ }
                  navigate(`/study?ref=${encodeURIComponent(lookupRef)}&back=study-engine`);
                }}
                className="text-accent/80 hover:underline"
              >
                open Verse Reference
              </button>.
            </>
          )}
        </p>

        {/* Active tab content — only one renders ever */}
        <div className="w-full">
          {(() => {
            const currentTab = TAB_CONFIG.find(t => t.id === activeTab);
            if (!currentTab) return null;
            return (
              <TabContent
                tabId={currentTab.id}
                tabData={currentTab.data}
                tabStatus={tabStates?.[currentTab.id]?.status}
                onDeepen={handleDeepen}
                isDeepening={isDeepening}
                deepeningSection={deepeningSection}
                deepenResult={deepenResult}
                onRetry={onRetryTab ? () => onRetryTab(currentTab.id) : undefined}
              />
            );
          })()}
        </div>
      </div>
    );
  }

  // ═══ LEGACY FLAT LAYOUT (backward compatibility) ═══
  const orderedKeys = LEGACY_SECTION_ORDER[studyMode] || [];
  const allKeys = Object.keys(results).filter(k => k !== "title" && k !== "tabs" && k !== "prior_analysis");
  const sortedKeys = [
    ...orderedKeys.filter(k => allKeys.includes(k)),
    ...allKeys.filter(k => !orderedKeys.includes(k)),
  ];
  const messageDirections = results.suggested_message_directions;
  const displayKeys = sortedKeys.filter(k => k !== "suggested_message_directions");

  return (
    <div className="mos-study-results space-y-3" ref={selectionContainerRef}>
      {selection && (
        <SelectionNotePopup
          selectedText={selection.text}
          position={selection.position}
          source="study_engine"
          sourceReference={studyReference}
          onClose={clearSelection}
        />
      )}
      {onBuildMessage && (
        <Card className="border-accent/40 bg-gradient-to-r from-accent/10 to-accent/5 hover:border-accent/60 transition-all cursor-pointer group" onClick={onBuildMessage}>
          <CardContent className="p-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-accent/20 flex items-center justify-center shrink-0 group-hover:bg-accent/30 transition-colors">
                <Flame className="h-5 w-5 text-accent" />
              </div>
              <div>
                <p className="text-sm font-semibold text-foreground group-hover:text-accent transition-colors">Build a Message from This Study</p>
                <p className="text-xs text-muted-foreground mt-0.5">Carry this revelation straight into the Message Builder</p>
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
        />
      ))}

      {messageDirections?.length > 0 && (
        <Card className="border-border/50 bg-card">
          <CardContent className="p-4 space-y-3">
            <h3 className="text-sm font-semibold text-foreground">Message Directions</h3>
            <div className="space-y-2">
              {messageDirections.map((dir: any, i: number) => (
                <div key={i} className="bg-muted/40 rounded-xl p-3 space-y-1">
                  <p className="text-sm font-medium text-foreground">{dir.direction}</p>
                  {dir.angle && <p className="text-xs text-muted-foreground">{dir.angle}</p>}
                  {dir.key_scripture && <Badge variant="outline" className="text-[10px]">{dir.key_scripture}</Badge>}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {onBuildMessage && (
        <Card className="border-accent/40 bg-gradient-to-r from-accent/10 to-accent/5 hover:border-accent/60 transition-all cursor-pointer group" onClick={onBuildMessage}>
          <CardContent className="p-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-accent/20 flex items-center justify-center shrink-0 group-hover:bg-accent/30 transition-colors">
                <Flame className="h-5 w-5 text-accent" />
              </div>
              <div>
                <p className="text-sm font-semibold text-foreground group-hover:text-accent transition-colors">Build a Message from This Study</p>
                <p className="text-xs text-muted-foreground mt-0.5">Take everything you've uncovered into the Message Builder</p>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 text-accent group-hover:translate-x-0.5 transition-transform" />
          </CardContent>
        </Card>
      )}
    </div>
  );
}
