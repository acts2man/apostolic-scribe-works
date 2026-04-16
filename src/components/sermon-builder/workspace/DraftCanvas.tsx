import { useState, useCallback } from "react";
import { GripVertical, Plus, Trash2, ChevronDown, ChevronUp, Edit3, Check, X, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type { GeneratedSermon } from "@/hooks/useSermonGeneration";

export interface DraftSection {
  id: string;
  label: string;
  icon: string;
  content: string;
  visible: boolean;
  /** If true, section was explicitly suppressed by user and should NOT reappear on rebuild */
  suppressed?: boolean;
}

/**
 * All possible sections — but none are mandatory.
 * The architecture proposes these; the user decides which to keep.
 */
const ALL_SECTIONS: Omit<DraftSection, "content">[] = [
  { id: "scripture", label: "Scripture", icon: "📖", visible: true },
  { id: "context", label: "Context / Story World", icon: "🌍", visible: true },
  { id: "tension", label: "Tension", icon: "⚡", visible: true },
  { id: "revelation", label: "Revelation", icon: "💡", visible: true },
  { id: "application", label: "Deep Application", icon: "💬", visible: true },
  { id: "propheticBuild", label: "Prophetic Build", icon: "🔥", visible: true },
  { id: "altarCall", label: "Altar Call", icon: "🙏", visible: true },
  { id: "apostolicInsight", label: "Apostolic Insight", icon: "✝", visible: true },
  { id: "extraNotes", label: "Extra Notes", icon: "📝", visible: true },
];

/**
 * Initialize sections from a generated sermon.
 * Sections without content start hidden — architecture suggests, user decides.
 * Sections previously suppressed by the user stay suppressed.
 */
export function initSectionsFromSermon(
  sermon: GeneratedSermon | null,
  previousSections?: DraftSection[],
): DraftSection[] {
  // Build suppression set from previous user actions
  const suppressedIds = new Set(
    (previousSections || []).filter(s => s.suppressed).map(s => s.id)
  );

  if (!sermon) {
    return ALL_SECTIONS.map(s => ({
      ...s,
      content: "",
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
    context: sermon.context || "",
    tension: sermon.tension || "",
    revelation: revelationContent,
    application: sermon.application || "",
    propheticBuild: sermon.propheticBuild || "",
    altarCall: sermon.altarCall || "",
    apostolicInsight: apostolicContent,
    extraNotes: "",
  };

  return ALL_SECTIONS.map(s => {
    const content = contentMap[s.id] || "";
    const wasSuppressed = suppressedIds.has(s.id);
    // If suppressed by user, stay hidden regardless of content
    // If not suppressed, show only if there's content (flexible architecture)
    return {
      ...s,
      content: wasSuppressed ? "" : content,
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
}

export default function DraftCanvas({ sermon, title, onTitleChange, sections, onSectionsChange, anchorStatement, onAnchorChange }: Props) {
  const [editingSection, setEditingSection] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState(false);
  const [titleDraft, setTitleDraft] = useState(title);

  const updateSection = useCallback((id: string, content: string) => {
    onSectionsChange(sections.map(s => s.id === id ? { ...s, content } : s));
  }, [sections, onSectionsChange]);

  /** User explicitly suppresses a section — it won't come back on rebuild */
  const suppressSection = useCallback((id: string) => {
    onSectionsChange(sections.map(s => s.id === id ? { ...s, visible: false, suppressed: true, content: "" } : s));
  }, [sections, onSectionsChange]);

  /** User restores a previously hidden/suppressed section */
  const restoreSection = useCallback((id: string) => {
    onSectionsChange(sections.map(s => s.id === id ? { ...s, visible: true, suppressed: false } : s));
  }, [sections, onSectionsChange]);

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
  const hasContent = sections.some(s => s.content.trim().length > 0);

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="px-5 py-4 border-b border-border/20 bg-card/40">
        <div className="flex items-center justify-between mb-1">
          <span className="text-[10px] font-medium uppercase tracking-[0.15em] text-muted-foreground">Message Draft</span>
          {visibleSections.length < sections.length && (
            <span className="text-[10px] text-muted-foreground">{visibleSections.length} of {sections.length} sections active</span>
          )}
        </div>
        {/* Editable Title */}
        {editingTitle ? (
          <div className="flex items-center gap-2">
            <Input
              value={titleDraft}
              onChange={e => setTitleDraft(e.target.value)}
              className="text-lg font-bold bg-transparent border-accent/30 text-foreground h-10"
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
            <h2 className="text-lg font-bold text-foreground truncate">{title || "Untitled Message"}</h2>
            <Edit3 className="h-3.5 w-3.5 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
          </button>
        )}

        {/* Anchor statement — only show if provided and not empty */}
        {anchorStatement && anchorStatement.trim() && (
          <p className="text-sm text-accent/80 italic mt-1.5 border-l-2 border-accent/30 pl-3">
            "{anchorStatement}"
          </p>
        )}
      </div>

      {/* Sections */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
        {!hasContent && (
          <div className="flex flex-col items-center justify-center h-full text-center py-16 space-y-3">
            <div className="h-12 w-12 rounded-full bg-accent/10 flex items-center justify-center">
              <Edit3 className="h-5 w-5 text-accent/50" />
            </div>
            <p className="text-sm text-muted-foreground max-w-xs">
              Start a conversation with the Voice Coach on the left. Content will flow into these sections as you build.
            </p>
            <p className="text-xs text-muted-foreground/60 max-w-xs">
              Sections are flexible — add, remove, or reorder them as your message takes shape.
            </p>
          </div>
        )}

        {visibleSections.map(section => (
          <div key={section.id} className="group rounded-xl border border-border/20 bg-card/30 hover:border-accent/15 transition-colors">
            {/* Section header */}
            <div className="flex items-center justify-between px-4 py-2.5 border-b border-border/10">
              <div className="flex items-center gap-2">
                <GripVertical className="h-3.5 w-3.5 text-muted-foreground/40 cursor-grab" />
                <span className="text-sm">{section.icon}</span>
                <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">{section.label}</span>
              </div>
              <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                <button onClick={() => moveSection(section.id, -1)} className="p-1 hover:bg-muted/40 rounded" title="Move up">
                  <ChevronUp className="h-3 w-3 text-muted-foreground" />
                </button>
                <button onClick={() => moveSection(section.id, 1)} className="p-1 hover:bg-muted/40 rounded" title="Move down">
                  <ChevronDown className="h-3 w-3 text-muted-foreground" />
                </button>
                <button onClick={() => suppressSection(section.id)} className="p-1 hover:bg-muted/40 rounded" title="Remove section">
                  <EyeOff className="h-3 w-3 text-muted-foreground" />
                </button>
              </div>
            </div>

            {/* Section content */}
            {editingSection === section.id ? (
              <div className="p-3">
                <Textarea
                  value={section.content}
                  onChange={e => updateSection(section.id, e.target.value)}
                  className="min-h-[120px] text-sm bg-transparent border-none focus:ring-0 resize-none"
                  autoFocus
                  onBlur={() => setEditingSection(null)}
                />
              </div>
            ) : (
              <button
                onClick={() => setEditingSection(section.id)}
                className="w-full text-left px-4 py-3 min-h-[60px]"
              >
                {section.content ? (
                  <p className="text-sm text-foreground/90 leading-relaxed whitespace-pre-line line-clamp-6">
                    {section.content}
                  </p>
                ) : (
                  <p className="text-xs text-muted-foreground/50 italic">Click to add content or send from the coach…</p>
                )}
              </button>
            )}
          </div>
        ))}

        {/* Show hidden/suppressed sections */}
        {hiddenSections.length > 0 && (
          <div className="pt-2">
            <p className="text-[10px] text-muted-foreground uppercase tracking-wider mb-2">
              {hiddenSections.some(s => s.suppressed) ? "Removed Sections" : "Available Sections"}
            </p>
            <div className="flex flex-wrap gap-1.5">
              {hiddenSections.map(s => (
                <button
                  key={s.id}
                  onClick={() => restoreSection(s.id)}
                  className={cn(
                    "text-[11px] px-2.5 py-1 rounded-full flex items-center gap-1 transition-colors",
                    s.suppressed
                      ? "bg-destructive/10 text-muted-foreground hover:bg-accent/10 hover:text-accent"
                      : "bg-muted/20 text-muted-foreground hover:bg-accent/10 hover:text-accent"
                  )}
                >
                  <Plus className="h-3 w-3" /> {s.label}
                  {s.suppressed && <span className="text-[9px] opacity-60">(removed)</span>}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
