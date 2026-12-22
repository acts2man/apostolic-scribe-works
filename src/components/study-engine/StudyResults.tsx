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
 *
 * 2026-12-13 — restyled to the approved app design. The five patterns above are
 * untouched: the tab row is still one row of buttons, only the active tab
 * renders, the page still scrolls (no nested scroll, no fixed heights) and
 * injected HTML still goes through sanitizeHtml. What changed is the class names
 * (the design's `mx-…`), and the study's heading and actions now sit above the
 * tab row here, because two of the actions belong to the open tab.
 */
import { safeHtml } from "@/lib/safeHtml";
import { useState, useCallback, useRef } from "react";
import { SelectionNotePopup, useContainerSelection } from "@/components/notes/SelectionNotePopup";
import { ChevronDown, ChevronUp, Loader2, MessageCircleQuestion, ArrowRight, RefreshCw, Flame, StickyNote, X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { toastSavedToNotes } from "@/lib/savedToNotes";
import { useStudyNotesV2 } from "@/hooks/useStudyNotesV2";
import { DeepenResult, OutputStyle, TabState } from "@/hooks/useStudyEngine";
import { useAuth } from "@/contexts/AuthContext";
import { TextSizeControl, useStudyTextScale, STUDY_SCALES, zoomOf } from "@/components/TextSizeControl";
import { toast } from "sonner";
import { displayError } from "@/lib/edgeFunctionError";
import { invokeEdgeFunction, TIMEOUT } from "@/lib/invokeEdgeFunction";
import { Hint } from "@/components/ui/hint";
import { HINTS } from "@/lib/hints";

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
  /** The study's heading and the actions that sit under it. */
  head?: StudyHead;
  /** The one-sentence truth the study was written around (from the prior analysis), shown over the commentary. */
  governingTruth?: string;
  /** Rendered between the heading and the tab row. */
  children?: React.ReactNode;
  /**
   * Show the floating "Add to Notes" pill on a selection. The Study Engine turns it
   * off because its own highlight bar carries Add to Notes (two bars overlapped).
   */
  selectionPill?: boolean;
}

export interface StudyHead {
  /** The kind of study, e.g. "Verse study". */
  eyebrow: string;
  title: string;
  onSave: () => void;
  onNewStudy: () => void;
  /** Open the study assistant (shown where it is not already docked beside the study). */
  onAsk?: () => void;
  /** Open My highlights, the panel of marked lines. */
  onHighlights?: () => void;
  highlightCount?: number;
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
      <div key={i} className="mos-engine-step">
        <i>{i + 1}</i>
        <div>
          <strong>{ref}</strong>
          {role && <span className="mx-tl-tag">{role}</span>}
          {note && <p className="mos-e-prose">{note}</p>}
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
      return <span className="mos-e-prose">{String(v)}</span>;
    }
    if (Array.isArray(v)) {
      if (v.length === 0) return <span className="mos-e-prose">None</span>;
      // Array of chain items → render as scripture chain
      if (v.every(isChainItem)) {
        return <div>{v.map((it, i) => renderChainItem(it, i))}</div>;
      }
      // Array of primitives
      if (v.every((it) => typeof it !== "object" || it === null)) {
        return (
          <ul className="mos-e-list">
            {v.map((it, i) => (
              <li key={i}>{formatPrimitive(it)}</li>
            ))}
          </ul>
        );
      }
      // Array of generic objects
      return (
        <div>
          {v.map((it, i) => (
            <div key={i} className="mos-e-well mos-engine-kv">
              {typeof it === "object" && it !== null
                ? Object.entries(it).map(([k, val]) => (
                    <div key={k}>
                      <span className="mx-label">{k.replace(/_/g, " ")}</span>
                      <div>{renderValue(val, depth + 1)}</div>
                    </div>
                  ))
                : <span className="mos-e-prose">{formatPrimitive(it)}</span>}
            </div>
          ))}
        </div>
      );
    }
    if (typeof v === "object") {
      return (
        <div className="mos-engine-kv">
          {Object.entries(v).map(([k, val]) => (
            <div key={k}>
              <span className="mx-label">{k.replace(/_/g, " ")}</span>
              <div>{renderValue(val, depth + 1)}</div>
            </div>
          ))}
        </div>
      );
    }
    return null;
  };

  const renderContent = (data: any): React.ReactNode => {
    if (typeof data === "string") return <p className="mos-e-prose">{data}</p>;
    if (Array.isArray(data)) {
      // Top-level array of chain items
      if (data.length > 0 && data.every(isChainItem)) {
        return <div>{data.map((it, i) => renderChainItem(it, i))}</div>;
      }
      return (
        <div>
          {data.map((item, i) => {
            if (typeof item === "string") return <p key={i} className="mos-e-prose">• {item}</p>;
            if (typeof item === "object" && item !== null) {
              return (
                <div key={i} className="mos-e-well mos-engine-kv">
                  {Object.entries(item).map(([k, v]) => (
                    <div key={k}>
                      <span className="mx-label">{k.replace(/_/g, " ")}</span>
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
        <div className="mos-engine-kv">
          {Object.entries(data).map(([k, v]) => (
            <div key={k}>
              <span className="mx-label">{k.replace(/_/g, " ")}</span>
              <div>{renderValue(v)}</div>
            </div>
          ))}
        </div>
      );
    }
    return null;
  };

  return (
    <div className="mx-esec mos-engine-sec">
      <button type="button" className="mos-engine-sechead" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
        <h3>{SECTION_DISPLAY_LABELS[title] || title.replace(/_/g, " ")}</h3>
        {expanded ? <ChevronUp /> : <ChevronDown />}
      </button>

      {expanded && (
        <>
          {renderContent(content)}

          <div className="mx-foot">
            <button
              type="button"
              className="mx-link"
              onClick={(e) => { e.stopPropagation(); onDeepen(title, content); }}
              disabled={isDeepening}
            >
              {isDeepeningThis && isDeepening ? (
                <><Loader2 className="animate-spin" /> Going deeper…</>
              ) : (
                <>Take me deeper <ArrowRight /></>
              )}
            </button>
            <button
              type="button"
              className="mx-quiet"
              onClick={(e) => { e.stopPropagation(); setShowQuestion(!showQuestion); }}
            >
              {showQuestion ? <X /> : <MessageCircleQuestion />}
              {showQuestion ? "Close" : "Ask a question"}
            </button>
          </div>

          {showQuestion && (
            <div className="mos-engine-qa">
              {qaHistory.map((qa, i) => (
                <div key={i}>
                  <p><b>Q</b>{qa.q}</p>
                  <p className="mos-e-prose" style={{ marginTop: 6 }}><b>A</b>{qa.a}</p>
                </div>
              ))}
              <div className="mx-ask">
                <textarea
                  className="mx-field"
                  value={questionText}
                  onChange={(e) => setQuestionText(e.target.value)}
                  placeholder="Ask about this section…"
                  rows={2}
                  aria-label="Ask about this section"
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      if (!questionText.trim() || isAsking) return;
                      handleAskQuestion();
                    }
                  }}
                />
                <button
                  type="button"
                  className="mx-btn"
                  disabled={!questionText.trim() || isAsking}
                  onClick={handleAskQuestion}
                  aria-label="Ask"
                >
                  {isAsking ? <Loader2 className="animate-spin" /> : <ArrowRight />}
                </button>
              </div>
            </div>
          )}

          {isDeepeningThis && deepenResult && (
            <div className="mx-deeper mos-engine-kv">
              <span className="mx-label">Deeper Analysis</span>
              {deepenResult.deeper_analysis && <p className="mos-e-prose">{deepenResult.deeper_analysis}</p>}
              {deepenResult.additional_references?.length ? (
                <div>
                  <span className="mx-label">Additional References</span>
                  {deepenResult.additional_references.map((ref, i) => (
                    <p key={i} className="mos-e-prose">• <strong>{ref.reference}</strong> — {ref.connection}</p>
                  ))}
                </div>
              ) : null}
              {deepenResult.original_language_notes?.length ? (
                <div>
                  <span className="mx-label">Original Language</span>
                  {deepenResult.original_language_notes.map((note, i) => (
                    <p key={i} className="mos-e-prose">• <em>{note.term}</em> — {note.insight}</p>
                  ))}
                </div>
              ) : null}
              {deepenResult.theological_implications && (
                <div><span className="mx-label">Theological Implications</span><p className="mos-e-prose">{deepenResult.theological_implications}</p></div>
              )}
              {deepenResult.practical_depth && (
                <div><span className="mx-label">Practical Depth</span><p className="mos-e-prose">{deepenResult.practical_depth}</p></div>
              )}
            </div>
          )}
        </>
      )}
    </div>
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

/** The hover / tap note on each section tab. */
const STUDY_TAB_HINTS: Record<string, { title: string; text: string }> = {
  commentary: HINTS.studyCommentary,
  greek_hebrew: HINTS.studyGreekHebrew,
  cross_references: HINTS.studyCrossRefs,
  doctrinal: HINTS.studyDoctrinal,
  topical_chains: HINTS.studyTopical,
};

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
      className="mos-study-prose"
      dangerouslySetInnerHTML={{ __html: safeHtml(markdownToHtml(text)) }}
    />
  );
}

// Strips font/style declarations from injected HTML so it can't override
// the app's global typography. This is about looks only: safeHtml makes it safe.
function stripTypography(html: string): string {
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
// Styled in src/styles/app/engine.css (.mos-study-html): word cards, reference rows and chains.
function HtmlProse({ html }: { html: string }) {
  return (
    <div
      style={{ fontFamily: 'inherit', fontSize: 'inherit' }}
      className="mos-study-html"
      dangerouslySetInnerHTML={{ __html: safeHtml(stripTypography(html)) }}
    />
  );
}

// Friendly fallback when content can't be parsed/formatted
function UnformattedFallback({ onRetry }: { onRetry?: () => void }) {
  return (
    <div className="mos-engine-retry">
      <strong>This section couldn't be formatted.</strong>
      {onRetry && (
        <button type="button" className="mx-btn mx-ghost" onClick={onRetry}>
          <RefreshCw /> Tap retry to regenerate
        </button>
      )}
    </div>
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
    return <p className="mos-e-none">No word studies available.</p>;
  }
  return (
    <div className="mx-gk">
      {words.map((w, i) => (
        <div key={i} className="mx-gkc">
          <p className="mx-label">“{w.english || "Word"}”</p>
          {w.original && <p className="mx-g">{w.original}</p>}
          {w.transliteration && <span className="mx-tr">{w.transliteration}</span>}
          {w.definition && <p>{w.definition}</p>}
          {w.usage && <p><b className="mx-label">Usage in context</b><br />{w.usage}</p>}
          {w.significance && <p><b className="mx-label">Significance</b><br />{w.significance}</p>}
          {w.strongs && <span className="mx-tagp">Strong’s {w.strongs}</span>}
        </div>
      ))}
    </div>
  );
}

function CrossReferenceCards({ references }: { references: any[] }) {
  if (!references || references.length === 0) {
    return <p className="mos-e-none">No cross references available.</p>;
  }
  return (
    <div style={{ marginTop: 22 }}>
      {references.map((r, i) => (
        <div key={i} className="mx-xr">
          <strong>{r.verse || r.reference || "Reference"}</strong>
          {(r.text || r.verse_text) && <span className="mx-q">{r.text || r.verse_text}</span>}
          {r.connection && <small>{r.connection}</small>}
          {r.theme && <span className="mx-tagp">{r.theme}</span>}
        </div>
      ))}
    </div>
  );
}

function TopicalChainCards({ chains }: { chains: any[] }) {
  if (!chains || chains.length === 0) {
    return <p className="mos-e-none">No topical chains available.</p>;
  }
  return (
    <div>
      {chains.map((chain, i) => (
        <div key={i} className="mos-engine-chainset">
          <div className="mx-gov">
            <p className="mx-label">Topical chain</p>
            <p className="mx-t">{chain.theme || `Chain ${i + 1}`}</p>
          </div>
          {Array.isArray(chain.scriptures) && chain.scriptures.length > 0 && (
            <div className="mx-chain">
              {chain.scriptures.map((s: any, j: number) => (
                <div key={j} className="mx-cn">
                  <i />
                  <div>
                    <strong>{s.verse || s.reference}</strong>
                    {(s.text || s.verse_text) && <p className="mx-q">{s.text || s.verse_text}</p>}
                    {s.connection && <small>{s.connection}</small>}
                  </div>
                </div>
              ))}
            </div>
          )}
          {chain.preaching_angle && (
            <div className="mos-e-well is-gold">
              <span className="mx-label">Preaching Angle</span>
              {chain.preaching_angle}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

// ═══════════════════════════════════════════
// TAB CONTENT RENDERER
// ═══════════════════════════════════════════

function TabContent({ tabId, tabData, tabStatus, onDeepen, isDeepening, deepeningSection, deepenResult, onRetry, governingTruth }: {
  tabId?: string;
  tabData: any;
  tabStatus?: "idle" | "loading" | "loaded" | "error";
  onDeepen: (title: string, content: any) => void;
  isDeepening: boolean;
  deepeningSection: string | null;
  deepenResult: DeepenResult | null;
  onRetry?: () => void;
  governingTruth?: string;
}) {
  // Loading skeleton
  if (tabStatus === "loading") {
    return (
      <div className="mos-engine-skel" aria-label="Loading this section">
        <i /><i /><i /><i />
      </div>
    );
  }

  // Error state with retry
  if (tabStatus === "error" || tabData?.error) {
    return (
      <div className="mos-engine-retry is-bad" role="alert">
        <strong>This section couldn't be generated</strong>
        <p>{tabData?.error || "An error occurred during generation. This can happen with complex passages."}</p>
        {onRetry && (
          <button type="button" className="mx-btn mx-ghost" onClick={onRetry}>
            <RefreshCw /> Try Again
          </button>
        )}
      </div>
    );
  }

  if (!tabData) return <p className="mos-e-none">No data available for this tab.</p>;

  // ─── Markdown prose tabs (commentary + doctrinal) ───
  if (tabId === "commentary" || tabId === "doctrinal") {
    const text = extractText(tabData);
    if (text) {
      return (
        <>
          {tabId === "commentary" && governingTruth && (
            <div className="mx-gov">
              <p className="mx-label">Governing truth</p>
              <p className="mx-t">{governingTruth}</p>
            </div>
          )}
          <MarkdownProse text={text} />
        </>
      );
    }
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
    <div>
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

export default function StudyResults({ results, studyMode, onDeepen, isDeepening, deepeningSection, deepenResult, outputStyle, onBuildMessage, studyInput, tabStates, onRetryTab, onRefreshSections, head, governingTruth, children, selectionPill = true }: StudyResultsProps) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("commentary");
  const [addingNote, setAddingNote] = useState(false);
  // Bigger letters for weaker eyes (owner, 2026-12-20). The study's text is set at many
  // fixed sizes, so the written sections are zoomed as a whole and reflow to the width.
  const [textScale, setTextScale] = useStudyTextScale();
  const zoomStyle = zoomOf(textScale);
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
        toastSavedToNotes(navigate, { id: existing.id, title: existing.title, headline: `${tab.label} added to Notes` });
      } else {
        const created = await createNote.mutateAsync({
          title,
          content: body,
          source_type: "study_engine",
          source_reference: studyReference || undefined,
        });
        toastSavedToNotes(navigate, { id: created?.id, title, headline: `${tab.label} added to Notes` });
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

  /**
   * Open Verse Reference on the verse this study is about.
   *
   * Stash the study first so coming back lands on it rather than on an empty
   * engine. The engine deliberately does not auto-load past results, so without
   * this the way back is a dead end.
   */
  const openReference = () => {
    if (!lookupRef) return;
    try {
      sessionStorage.setItem("study_engine_return", JSON.stringify({
        input: studyInput ?? "",
        studyMode,
        results,
      }));
    } catch { /* storage full or blocked — the link still works */ }
    navigate(`/study?ref=${encodeURIComponent(lookupRef)}&back=study-engine`);
  };

  /** The study's heading. `noteAction` is the "Add to notes" button, which belongs to the open tab. */
  const heading = (noteAction?: React.ReactNode) => head && (
    <>
      <p className="mx-eyebrow">{head.eyebrow}</p>
      <h1 className={head.title.length > 26 ? "mx-etitle is-long" : "mx-etitle"}>{head.title}</h1>
      <div className="mx-eacts">
        {onBuildMessage && (
          <button type="button" className="mx-btn" onClick={onBuildMessage}>
            Build message <ArrowRight />
          </button>
        )}
        {noteAction}
        {head.onHighlights && (
          <button
            type="button"
            className="mx-btn mx-ghost"
            onClick={head.onHighlights}
            title="Lines you marked Revelation, Doctrine, Application or Conviction"
          >
            My highlights{head.highlightCount ? ` · ${head.highlightCount}` : ""}
          </button>
        )}
        <button type="button" className="mx-btn mx-ghost" onClick={head.onSave}>Save</button>
        {hasTabs && lookupRef && (
          <button type="button" className="mx-btn mx-ghost" onClick={openReference}>Verse Reference</button>
        )}
        <button type="button" className="mx-btn mx-ghost" onClick={head.onNewStudy}>New study</button>
        <TextSizeControl steps={STUDY_SCALES} baseline={1} value={textScale} onChange={setTextScale} label="Text size of the study" />
        {head.onAsk && (
          <button type="button" className="mx-btn mx-ghost mos-engine-askbtn" onClick={head.onAsk}>
            <Flame /> Ask about this study
          </button>
        )}
      </div>
    </>
  );

  // ═══ NEW 5-TAB LAYOUT ═══
  if (hasTabs) {
    const tabs = results.tabs;

    const TAB_CONFIG = [
      { id: "commentary", label: "Commentary", data: tabs.commentary },
      { id: "greek_hebrew", label: "Greek / Hebrew", data: tabs.greek_hebrew },
      { id: "cross_references", label: "Cross References", data: tabs.cross_references },
      { id: "doctrinal", label: "Doctrinal", data: tabs.doctrinal },
      { id: "topical_chains", label: "Topical Chains", data: tabs.topical_chains },
    ];

    return (
      <div className="mos-engine-results" ref={selectionContainerRef}>
        {selectionPill && selection && (
          <SelectionNotePopup
            selectedText={selection.text}
            position={selection.position}
            source="study_engine"
            sourceReference={studyReference}
            onClose={clearSelection}
          />
        )}

        {/* One note per study, added to.
            Each section used to have nowhere to go but the clipboard. This puts
            the open section into a single note for this study — click it again
            on another tab and it appends rather than starting a second note. */}
        {heading(
          <button
            type="button"
            className="mx-btn mx-ghost"
            onClick={() => addSectionToNote(TAB_CONFIG.find(t => t.id === activeTab))}
            disabled={addingNote}
            title="Add the open section to this study's note on your Notes page"
          >
            {addingNote
              ? <><Loader2 className="animate-spin" /> Adding…</>
              : <><StickyNote /> Add to notes</>}
          </button>,
        )}

        {children}

        {/* Tab navigation buttons */}
        <div className="mx-etabs" role="group" aria-label="Study sections">
          {TAB_CONFIG.map(tab => (
            <Hint key={tab.id} {...STUDY_TAB_HINTS[tab.id]} side="bottom">
            <button
              type="button"
              aria-pressed={activeTab === tab.id}
              onClick={() => {
                setActiveTab(tab.id);
                // Safety net: if this tab is "loaded" but has no data,
                // trigger a re-fetch from the database.
                const status = tabStates?.[tab.id]?.status;
                if (status === "loaded" && (tab.data === undefined || tab.data === null) && onRefreshSections) {
                  onRefreshSections();
                }
              }}
            >
              {tab.label}
            </button>
            </Hint>
          ))}
        </div>

        {/* The "Look up <reference>" button is gone. It passed studyReference,
            which for a generated study is the TITLE — so it opened the desk on
            "Jesus Christ Is the Fullness of God Incarnate" and the desk
            answered, correctly, that it could not parse a reference.
            Looking a verse up lives in the Bible Reader, where a verse is. */}

        {/* Say what these sections are.
            "Cross References" here is written by the model; the same tab name in
            Verse Reference is a lookup in the cross_references table. Both are
            useful and they are not the same thing, so the page should not let
            one pass for the other. */}
        <p className="mx-vnote mos-engine-written">
          Written for this study.
          {lookupRef && (
            <>
              {" "}For the plain lookups on {lookupRef} — Strong's, lexicon,
              cross references —{" "}
              <button type="button" onClick={openReference}>open Verse Reference</button>.
            </>
          )}
        </p>

        {/* Active tab content — only one renders ever */}
        <div className="mos-study-zoom" style={zoomStyle}>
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
                governingTruth={governingTruth}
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

  const buildCard = (sub: string) => onBuildMessage && (
    <button type="button" className="mx-tool mos-engine-build" onClick={onBuildMessage}>
      <span className="mx-ic"><Flame /></span>
      <div>
        <strong>Build a Message from This Study</strong>
        <small>{sub}</small>
      </div>
      <ArrowRight />
    </button>
  );

  return (
    <div className="mos-engine-results" ref={selectionContainerRef}>
      {selectionPill && selection && (
        <SelectionNotePopup
          selectedText={selection.text}
          position={selection.position}
          source="study_engine"
          sourceReference={studyReference}
          onClose={clearSelection}
        />
      )}

      {heading()}

      {children}

      {buildCard("Carry this revelation straight into the Message Builder")}

      <div className="mos-study-zoom" style={zoomStyle}>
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
        <div className="mx-esec">
          <h3>Message Directions</h3>
          {messageDirections.map((dir: any, i: number) => (
            <div key={i} className="mos-e-well">
              <strong>{dir.direction}</strong>
              {dir.angle && <p className="mos-e-prose" style={{ marginTop: 4, fontSize: 14 }}>{dir.angle}</p>}
              {dir.key_scripture && <span className="mx-tagp" style={{ display: "inline-block", marginTop: 8 }}>{dir.key_scripture}</span>}
            </div>
          ))}
        </div>
      )}
      </div>

      {buildCard("Take everything you've uncovered into the Message Builder")}
    </div>
  );
}
