import { useState, useCallback, useEffect } from "react";
import { GripVertical, Plus, ChevronDown, ChevronUp, Edit3, Check, X, EyeOff, MessageSquare, FileText, Pencil } from "lucide-react";
import SECTION_ICONS from "@/components/icons/SectionIcons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import type { GeneratedSermon } from "@/hooks/useSermonGeneration";
import SectionRichEditor from "./SectionRichEditor";

export interface DraftSection {
  id: string;
  label: string;
  icon: string;
  /** Plain-text representation. Always derived from contentHtml when present.
   *  Used by AI engines, regenerate prompts, and any read-only plain view. */
  content: string;
  /** Rich HTML representation. THIS IS THE DURABLE FORMATTING SOURCE OF TRUTH.
   *  Bold/italic/underline/highlight/headings/lists round-trip via this field. */
  contentHtml?: string;
  visible: boolean;
  suppressed?: boolean;
}

const ALL_SECTIONS: Omit<DraftSection, "content">[] = [
  { id: "scripture", label: "Scripture", icon: "📖", visible: true },
  { id: "opening", label: "Opening", icon: "🚪", visible: true },
  { id: "context", label: "Context", icon: "🌍", visible: true },
  { id: "tension", label: "Tension", icon: "⚡", visible: true },
  { id: "revelation", label: "Revelation", icon: "💡", visible: true },
  { id: "application", label: "Deep Application", icon: "💬", visible: true },
  { id: "propheticBuild", label: "Prophetic Build", icon: "🔥", visible: true },
  { id: "altarCall", label: "Altar Call", icon: "🙏", visible: true },
  { id: "apostolicInsight", label: "Apostolic Insight", icon: "✝", visible: true },
  { id: "extraNotes", label: "Extra Notes", icon: "📝", visible: true },
];

/** Convert plain text + light markdown into safe HTML for first-render.
 *  Supports: ## / ### headings, **bold**, *italic*, _italic_, --- divider,
 *  - / * bullet lists. Escapes all other HTML. */
function plainToHtml(plain: string): string {
  if (!plain) return "";
  // Escape HTML first
  const escaped = plain.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

  // Split on blank lines into logical blocks
  const blocks = escaped.split(/\n{2,}/);

  const renderInline = (text: string) =>
    text
      // Bold first so **x** wins over *x*
      .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
      // Italic with *...* (avoid matching the inner of already-converted bold via negative lookaround-lite)
      .replace(/(^|[^*])\*([^*\n]+?)\*(?!\*)/g, "$1<em>$2</em>")
      // Italic with _..._
      .replace(/(^|[^_])_([^_\n]+?)_(?!_)/g, "$1<em>$2</em>");

  const html = blocks.map((raw) => {
    const block = raw.trim();
    if (!block) return "";

    // Horizontal rule: a line that is just --- or *** or ___
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(block)) {
      return "<hr/>";
    }

    // Heading lines (start of block): ## or ###
    const headingMatch = block.match(/^(#{2,6})\s+(.*)$/);
    if (headingMatch && !block.includes("\n")) {
      const level = Math.min(6, headingMatch[1].length);
      return `<h${level}>${renderInline(headingMatch[2])}</h${level}>`;
    }

    // Unordered list: all non-empty lines start with - or *
    const lines = block.split(/\n/);
    const allBullets = lines.every((l) => /^\s*[-*]\s+/.test(l));
    if (allBullets && lines.length > 0) {
      const items = lines.map((l) => `<li>${renderInline(l.replace(/^\s*[-*]\s+/, ""))}</li>`).join("");
      return `<ul>${items}</ul>`;
    }

    // Ordered list: all non-empty lines start with "1. " etc.
    const allNumbered = lines.every((l) => /^\s*\d+\.\s+/.test(l));
    if (allNumbered && lines.length > 0) {
      const items = lines.map((l) => `<li>${renderInline(l.replace(/^\s*\d+\.\s+/, ""))}</li>`).join("");
      return `<ol>${items}</ol>`;
    }

    // Mixed block: each line becomes a <br/>-separated paragraph.
    // If a line is a heading, promote it; otherwise inline-format.
    const rendered = lines.map((l) => {
      const hm = l.match(/^(#{2,6})\s+(.*)$/);
      if (hm) {
        const lvl = Math.min(6, hm[1].length);
        return `</p><h${lvl}>${renderInline(hm[2])}</h${lvl}><p>`;
      }
      return renderInline(l);
    }).join("<br/>");
    // Collapse empty <p></p> that can appear when a heading sits at block start/end
    return `<p>${rendered}</p>`.replace(/<p><\/p>/g, "").replace(/<p>(<h\d>)/g, "$1").replace(/(<\/h\d>)<\/p>/g, "$1");
  });

  return html.filter(Boolean).join("");
}

export function initSectionsFromSermon(
  sermon: GeneratedSermon | null,
  previousSections?: DraftSection[],
): DraftSection[] {
  const suppressedIds = new Set(
    (previousSections || []).filter(s => s.suppressed).map(s => s.id)
  );

  // Preserve user order if we have previous sections
  const orderedTemplate = previousSections && previousSections.length > 0
    ? previousSections.map(s => ALL_SECTIONS.find(a => a.id === s.id) || s)
    : ALL_SECTIONS;

  if (!sermon) {
    return orderedTemplate.map(s => ({
      ...s,
      content: "",
      contentHtml: "",
      visible: !suppressedIds.has(s.id),
      suppressed: suppressedIds.has(s.id),
    }));
  }

  const revelationContent = [
    sermon.revelation1 && `**${sermon.revelation1.heading}**\n${sermon.revelation1.content}`,
    sermon.revelation2 && `**${sermon.revelation2.heading}**\n${sermon.revelation2.content}`,
    sermon.revelation3 && `**${sermon.revelation3.heading}**\n${sermon.revelation3.content}`,
  ].filter(Boolean).join("\n\n");

  const apostolicContent = sermon.apostolicInsight
    ? [
        sermon.apostolicInsight.doctrinalConnections?.join("\n• "),
        sermon.apostolicInsight.emphasisPoints?.join(", "),
        sermon.apostolicInsight.preachingDirection,
      ].filter(Boolean).join("\n\n")
    : "";

  const contentMap: Record<string, string> = {
    scripture: [sermon.scriptureText, sermon.supportingScripture].filter(Boolean).join("\n"),
    opening: sermon.openingConnection || "",
    context: sermon.context || "",
    tension: sermon.tension || "",
    revelation: revelationContent,
    application: sermon.application || "",
    propheticBuild: sermon.propheticBuild || "",
    altarCall: sermon.altarCall || "",
    apostolicInsight: apostolicContent,
    extraNotes: "",
  };

  return orderedTemplate.map(s => {
    const content = contentMap[s.id] || "";
    const wasSuppressed = suppressedIds.has(s.id);
    return {
      ...s,
      content: wasSuppressed ? "" : content,
      contentHtml: wasSuppressed ? "" : plainToHtml(content),
      visible: wasSuppressed ? false : content.trim().length > 0,
      suppressed: wasSuppressed,
    };
  });
}

interface Props {
  sermon: GeneratedSermon | null;
  title: string;
  onTitleChange: (t: string) => void;
  sections: DraftSection[];
  onSectionsChange: (sections: DraftSection[]) => void;
  anchorStatement?: string;
  onAnchorChange?: (a: string) => void;
  onAskCoach?: (sectionId: string, instruction: string) => void;
  /** Pencil-button entry point: opens the Message Assistant with an auto-prompt for the targeted section. */
  onAskAssistant?: (sectionId: string) => void;
  /** When set, the matching section card shows an active-edit highlight. */
  activeEditSectionId?: string | null;
}

export default function DraftCanvas({ sermon, title, onTitleChange, sections, onSectionsChange, anchorStatement, onAnchorChange, onAskCoach, onAskAssistant, activeEditSectionId }: Props) {
  const [editingTitle, setEditingTitle] = useState(false);
  const [titleDraft, setTitleDraft] = useState(title);

  useEffect(() => { setTitleDraft(title); }, [title]);

  const updateSection = useCallback((id: string, html: string, plain: string) => {
    onSectionsChange(sections.map(s => s.id === id ? { ...s, contentHtml: html, content: plain } : s));
  }, [sections, onSectionsChange]);

  const suppressSection = useCallback((id: string) => {
    const section = sections.find(s => s.id === id);
    onSectionsChange(sections.map(s => s.id === id ? { ...s, visible: false, suppressed: true, content: "", contentHtml: "" } : s));
    toast(`${section?.label || "Section"} removed`, { description: "It won't return on rebuild" });
  }, [sections, onSectionsChange]);

  const restoreSection = useCallback((id: string) => {
    const section = sections.find(s => s.id === id);
    // Re-seed from the original sermon if this section was emptied during suppression.
    let reseededContent = section?.content || "";
    let reseededHtml = section?.contentHtml || "";
    const needsReseed = !reseededHtml.trim() && !reseededContent.trim() && sermon;
    if (needsReseed) {
      const revelationContent = [
        sermon.revelation1 && `**${sermon.revelation1.heading}**\n${sermon.revelation1.content}`,
        sermon.revelation2 && `**${sermon.revelation2.heading}**\n${sermon.revelation2.content}`,
        sermon.revelation3 && `**${sermon.revelation3.heading}**\n${sermon.revelation3.content}`,
      ].filter(Boolean).join("\n\n");
      const apostolicContent = sermon.apostolicInsight
        ? [
            sermon.apostolicInsight.doctrinalConnections?.join("\n• "),
            sermon.apostolicInsight.emphasisPoints?.join(", "),
            sermon.apostolicInsight.preachingDirection,
          ].filter(Boolean).join("\n\n")
        : "";
      const map: Record<string, string> = {
        scripture: [sermon.scriptureText, sermon.supportingScripture].filter(Boolean).join("\n"),
        opening: sermon.openingConnection || "",
        context: sermon.context || "",
        tension: sermon.tension || "",
        revelation: revelationContent,
        application: sermon.application || "",
        propheticBuild: sermon.propheticBuild || "",
        altarCall: sermon.altarCall || "",
        apostolicInsight: apostolicContent,
        extraNotes: "",
      };
      reseededContent = map[id] || "";
      reseededHtml = plainToHtml(reseededContent);
    }
    onSectionsChange(sections.map(s => s.id === id ? { ...s, visible: true, suppressed: false, content: reseededContent, contentHtml: reseededHtml } : s));
    toast.success(`${section?.label || "Section"} restored`);
  }, [sections, onSectionsChange, sermon]);

  const moveSection = useCallback((id: string, dir: -1 | 1) => {
    const idx = sections.findIndex(s => s.id === id);
    if (idx < 0) return;
    const newIdx = idx + dir;
    if (newIdx < 0 || newIdx >= sections.length) return;
    const next = [...sections];
    [next[idx], next[newIdx]] = [next[newIdx], next[idx]];
    onSectionsChange(next);
  }, [sections, onSectionsChange]);

  const visibleSections = sections.filter(s => s.visible);
  const hiddenSections = sections.filter(s => !s.visible);
  const hasContent = sections.some(s => (s.contentHtml || s.content).trim().length > 0);

  return (
    <div className="flex flex-col h-full bg-gradient-to-b from-card/20 to-background/60">
      {/* Document header — manuscript style */}
      <div className="px-6 py-4 border-b border-border/10 bg-card/30 backdrop-blur-sm shrink-0">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <FileText className="h-3.5 w-3.5 text-accent/50" />
            <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground/60">Sermon Manuscript</span>
          </div>
          {visibleSections.length < sections.length && (
            <span className="text-[10px] text-muted-foreground/50 bg-muted/15 px-2.5 py-0.5 rounded-md font-medium">
              {visibleSections.length}/{sections.length} sections
            </span>
          )}
        </div>

        {editingTitle ? (
          <div className="flex items-center gap-2">
            <Input
              value={titleDraft}
              onChange={e => setTitleDraft(e.target.value)}
              className="text-xl font-display font-bold bg-transparent border-accent/20 text-foreground h-11 rounded-lg tracking-tight"
              autoFocus
              onKeyDown={e => {
                if (e.key === "Enter") { onTitleChange(titleDraft); setEditingTitle(false); }
                if (e.key === "Escape") { setTitleDraft(title); setEditingTitle(false); }
              }}
            />
            <Button size="icon" variant="ghost" onClick={() => { onTitleChange(titleDraft); setEditingTitle(false); }} className="h-8 w-8">
              <Check className="h-3.5 w-3.5 text-accent" />
            </Button>
            <Button size="icon" variant="ghost" onClick={() => { setTitleDraft(title); setEditingTitle(false); }} className="h-8 w-8">
              <X className="h-3.5 w-3.5 text-muted-foreground" />
            </Button>
          </div>
        ) : (
          <button onClick={() => { setTitleDraft(title); setEditingTitle(true); }} className="group flex items-center gap-2 text-left w-full">
            <h1 className="text-xl font-display font-bold text-foreground truncate tracking-tight">{title || "Untitled Message"}</h1>
            <Edit3 className="h-3.5 w-3.5 text-muted-foreground/30 opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
          </button>
        )}

        {anchorStatement && anchorStatement.trim() && (
          <p className="text-sm text-accent/60 italic mt-2.5 border-l-2 border-accent/20 pl-3.5 leading-relaxed font-display">
            "{anchorStatement}"
          </p>
        )}
      </div>

      {/* Manuscript body */}
      <div className="flex-1 overflow-y-auto px-6 py-6 space-y-4 relative" data-manuscript-scroller>
        {!hasContent && (
          <div className="flex flex-col items-center justify-center h-full text-center py-20 space-y-5">
            <div className="relative">
              <div className="h-16 w-16 rounded-2xl bg-gradient-to-br from-accent/8 to-accent/3 flex items-center justify-center">
                <Edit3 className="h-7 w-7 text-accent/30" />
              </div>
            </div>
            <div className="space-y-2">
              <p className="text-sm font-display font-semibold text-foreground/80 tracking-tight">Your manuscript is ready</p>
              <p className="text-[13px] text-muted-foreground/60 max-w-[280px] leading-relaxed">
                Start a conversation with the Voice Coach. Content will flow here as you build together.
              </p>
            </div>
          </div>
        )}

        {visibleSections.map((section, idx) => (
          <div key={section.id} className="transition-all duration-300 ease-in-out">
            <SectionBlock
              section={section}
              onContentChange={(html, plain) => updateSection(section.id, html, plain)}
              onMoveUp={() => moveSection(section.id, -1)}
              onMoveDown={() => moveSection(section.id, 1)}
              onSuppress={() => suppressSection(section.id)}
              onAskCoach={onAskCoach ? (instruction) => onAskCoach(section.id, instruction) : undefined}
              onAskAssistant={onAskAssistant ? () => onAskAssistant(section.id) : undefined}
              isActive={activeEditSectionId === section.id}
              isFirst={idx === 0}
              isLast={idx === visibleSections.length - 1}
            />
          </div>
        ))}

        {/* Hidden/suppressed sections */}
        {hiddenSections.length > 0 && hasContent && (
          <div className="pt-6 border-t border-border/8 mt-4">
            <p className="text-[10px] text-muted-foreground/50 uppercase tracking-[0.2em] mb-3 font-semibold">Available Sections</p>
            <div className="flex flex-wrap gap-1.5">
              {hiddenSections.map(s => (
                <button
                  key={s.id}
                  onClick={() => restoreSection(s.id)}
                  className={cn(
                    "text-[11px] px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition-all border",
                    s.suppressed
                      ? "bg-muted/5 border-border/8 text-muted-foreground/50 hover:bg-accent/5 hover:text-accent hover:border-accent/15"
                      : "bg-muted/10 border-border/8 text-muted-foreground/60 hover:bg-accent/5 hover:text-accent hover:border-accent/15"
                  )}
                >
                  <Plus className="h-3 w-3" /> {s.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/* ── Section Block Component ── */

interface SectionBlockProps {
  section: DraftSection;
  onContentChange: (html: string, plain: string) => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onSuppress: () => void;
  onAskCoach?: (instruction: string) => void;
  onAskAssistant?: () => void;
  isActive?: boolean;
  isFirst: boolean;
  isLast: boolean;
}

function SectionBlock({ section, onContentChange, onMoveUp, onMoveDown, onSuppress, onAskCoach, onAskAssistant, isActive, isFirst, isLast }: SectionBlockProps) {
  const [showCoachMenu, setShowCoachMenu] = useState(false);

  const coachActions = [
    "Make this stronger",
    "Rewrite this section",
    "Slow this down",
    "Make this more direct",
    "Build this out further",
    "Add more revelation here",
  ];

  // Editor seed: prefer durable HTML; fall back to plain text converted to HTML.
  const seedHtml = section.contentHtml || (section.content ? plainToHtml(section.content) : "");

  return (
    <div className={cn(
      "group rounded-xl border bg-card/25 transition-all duration-300 ease-in-out",
      isActive
        ? "border-accent/60 bg-accent/5 shadow-[0_0_0_1px_hsl(var(--accent)/0.3)]"
        : "border-border/10 hover:border-border/20 hover:bg-card/35"
    )}>
      {/* Section header — manuscript style */}
      <div className="flex items-center justify-between px-5 py-2.5 border-b border-border/5">
        <div className="flex items-center gap-2.5">
          <GripVertical className="h-3 w-3 text-muted-foreground/20 cursor-grab" />
          {(() => { const SIcon = SECTION_ICONS[section.id as keyof typeof SECTION_ICONS]; return SIcon ? <SIcon className="h-3.5 w-3.5 text-accent/50" /> : null; })()}
          <span className="font-display font-semibold uppercase tracking-[0.15em] text-[10px] text-muted-foreground/60">{section.label}</span>
        </div>
        <div className="flex items-center gap-0.5">
          {onAskAssistant && (
            <button
              onClick={onAskAssistant}
              className={cn(
                "p-1.5 rounded-lg transition-colors mr-0.5",
                isActive ? "bg-accent/15 text-accent" : "text-accent/60 hover:bg-accent/10 hover:text-accent opacity-60 group-hover:opacity-100"
              )}
              title="Edit with Assistant"
            >
              <Pencil className="h-3 w-3" />
            </button>
          )}
          <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
            {onAskCoach && (
              <button onClick={() => setShowCoachMenu(!showCoachMenu)} className="p-1.5 hover:bg-accent/8 rounded-lg transition-colors" title="Ask coach about this section">
                <MessageSquare className="h-3 w-3 text-accent/50" />
              </button>
            )}
            {!isFirst && (
              <button onClick={onMoveUp} className="p-1.5 hover:bg-muted/30 rounded-lg" title="Move up">
                <ChevronUp className="h-3 w-3 text-muted-foreground/50" />
              </button>
            )}
            {!isLast && (
              <button onClick={onMoveDown} className="p-1.5 hover:bg-muted/30 rounded-lg" title="Move down">
                <ChevronDown className="h-3 w-3 text-muted-foreground/50" />
              </button>
            )}
            <button onClick={onSuppress} className="p-1.5 hover:bg-destructive/8 rounded-lg" title="Remove section">
              <EyeOff className="h-3 w-3 text-muted-foreground/40 hover:text-destructive/70" />
            </button>
          </div>
        </div>
      </div>

      {/* Coach action menu */}
      {showCoachMenu && onAskCoach && (
        <div className="px-5 py-2.5 border-b border-border/5 bg-accent/2">
          <p className="text-[9px] text-accent/40 uppercase tracking-[0.2em] font-semibold mb-2">Ask the Coach</p>
          <div className="flex flex-wrap gap-1">
            {coachActions.map((action, i) => (
              <button
                key={i}
                onClick={() => { onAskCoach(action); setShowCoachMenu(false); }}
                className="text-[10px] px-2.5 py-1 rounded-lg bg-accent/5 text-accent/70 hover:bg-accent/10 transition-colors"
              >
                {action}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Section content — rich editor (bold/italic/underline/highlight/headings/lists) */}
      <div className="px-5 py-4">
        <SectionRichEditor
          contentHtml={seedHtml}
          placeholder={`Write your ${section.label.toLowerCase()} here…`}
          onChange={onContentChange}
        />
      </div>
    </div>
  );
}
