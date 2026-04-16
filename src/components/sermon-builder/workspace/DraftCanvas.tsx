import { useState, useCallback, useRef, useEffect } from "react";
import { GripVertical, Plus, Trash2, ChevronDown, ChevronUp, Edit3, Check, X, EyeOff, MessageSquare, FileText, Maximize2, Minimize2, ArrowLeft, ArrowRight } from "lucide-react";
import SECTION_ICONS from "@/components/icons/SectionIcons";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import type { GeneratedSermon } from "@/hooks/useSermonGeneration";

export interface DraftSection {
  id: string;
  label: string;
  icon: string;
  content: string;
  visible: boolean;
  suppressed?: boolean;
}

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

export function initSectionsFromSermon(
  sermon: GeneratedSermon | null,
  previousSections?: DraftSection[],
): DraftSection[] {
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
  onAskCoach?: (sectionId: string, instruction: string) => void;
}

export default function DraftCanvas({ sermon, title, onTitleChange, sections, onSectionsChange, anchorStatement, onAnchorChange, onAskCoach }: Props) {
  const [editingSection, setEditingSection] = useState<string | null>(null);
  const [focusedSection, setFocusedSection] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState(false);
  const [titleDraft, setTitleDraft] = useState(title);

  const updateSection = useCallback((id: string, content: string) => {
    onSectionsChange(sections.map(s => s.id === id ? { ...s, content } : s));
  }, [sections, onSectionsChange]);

  const suppressSection = useCallback((id: string) => {
    const section = sections.find(s => s.id === id);
    onSectionsChange(sections.map(s => s.id === id ? { ...s, visible: false, suppressed: true, content: "" } : s));
    toast(`${section?.label || "Section"} removed`, { description: "It won't return on rebuild" });
    if (focusedSection === id) setFocusedSection(null);
  }, [sections, onSectionsChange, focusedSection]);

  const restoreSection = useCallback((id: string) => {
    const section = sections.find(s => s.id === id);
    onSectionsChange(sections.map(s => s.id === id ? { ...s, visible: true, suppressed: false } : s));
    toast.success(`${section?.label || "Section"} restored`);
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

  const focusedIdx = focusedSection ? visibleSections.findIndex(s => s.id === focusedSection) : -1;
  const canGoPrev = focusedIdx > 0;
  const canGoNext = focusedIdx >= 0 && focusedIdx < visibleSections.length - 1;

  const goToSection = useCallback((dir: -1 | 1) => {
    if (focusedIdx < 0) return;
    const nextIdx = focusedIdx + dir;
    if (nextIdx >= 0 && nextIdx < visibleSections.length) {
      setFocusedSection(visibleSections[nextIdx].id);
    }
  }, [focusedIdx, visibleSections]);

  // Keyboard shortcut: Escape to exit focus
  useEffect(() => {
    if (!focusedSection) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") setFocusedSection(null);
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [focusedSection]);

  return (
    <div className="flex flex-col h-full bg-gradient-to-b from-card/40 to-background/80">
      {/* Header */}
      <div className="px-5 py-3.5 border-b border-border/15 bg-card/50 backdrop-blur-sm shrink-0">
        <div className="flex items-center justify-between mb-1.5">
          <div className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-accent/60" />
            <span className="text-[10px] font-semibold uppercase tracking-[0.15em] text-muted-foreground">Message Draft</span>
          </div>
          {visibleSections.length < sections.length && (
            <span className="text-[10px] text-muted-foreground/70 bg-muted/20 px-2 py-0.5 rounded-md">
              {visibleSections.length} of {sections.length} sections
            </span>
          )}
        </div>

        {editingTitle ? (
          <div className="flex items-center gap-2">
            <Input
              value={titleDraft}
              onChange={e => setTitleDraft(e.target.value)}
              className="text-lg font-bold bg-transparent border-accent/30 text-foreground h-10 rounded-lg"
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
            <h2 className="text-lg font-bold text-foreground truncate tracking-tight">{title || "Untitled Message"}</h2>
            <Edit3 className="h-3.5 w-3.5 text-muted-foreground/40 opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
          </button>
        )}

        {anchorStatement && anchorStatement.trim() && (
          <p className="text-[13px] text-accent/70 italic mt-2 border-l-2 border-accent/25 pl-3 leading-relaxed">
            "{anchorStatement}"
          </p>
        )}
      </div>

      {/* Sections */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3 relative">
        {!hasContent && (
          <div className="flex flex-col items-center justify-center h-full text-center py-16 space-y-4">
            <div className="relative">
              <div className="h-14 w-14 rounded-2xl bg-gradient-to-br from-accent/10 to-accent/5 flex items-center justify-center shadow-sm">
                <Edit3 className="h-6 w-6 text-accent/40" />
              </div>
              <div className="absolute -bottom-1 -right-1 h-4 w-4 rounded-full bg-muted/30 animate-pulse" />
            </div>
            <div className="space-y-1.5">
              <p className="text-sm font-medium text-foreground tracking-tight">Your message canvas is ready</p>
              <p className="text-[13px] text-muted-foreground max-w-[260px] leading-relaxed">
                Start a conversation with the Voice Coach. Content will flow here as you build together.
              </p>
            </div>
          </div>
        )}

        {visibleSections.map((section, idx) => {
          const isFocused = focusedSection === section.id;
          const isHiddenByFocus = focusedSection !== null && !isFocused;

          return (
            <div
              key={section.id}
              className={cn(
                "transition-all duration-300 ease-in-out",
                isHiddenByFocus && "opacity-0 h-0 overflow-hidden m-0 p-0 pointer-events-none",
                isFocused && "flex-1 flex flex-col"
              )}
            >
              <SectionBlock
                section={section}
                isEditing={editingSection === section.id || isFocused}
                isFocused={isFocused}
                onStartEdit={() => setEditingSection(section.id)}
                onStopEdit={() => { if (!isFocused) setEditingSection(null); }}
                onContentChange={(content) => updateSection(section.id, content)}
                onMoveUp={() => moveSection(section.id, -1)}
                onMoveDown={() => moveSection(section.id, 1)}
                onSuppress={() => suppressSection(section.id)}
                onAskCoach={onAskCoach ? (instruction) => onAskCoach(section.id, instruction) : undefined}
                onFocus={() => setFocusedSection(section.id)}
                onExitFocus={() => setFocusedSection(null)}
                onPrev={canGoPrev ? () => goToSection(-1) : undefined}
                onNext={canGoNext ? () => goToSection(1) : undefined}
                isFirst={idx === 0}
                isLast={idx === visibleSections.length - 1}
              />
            </div>
          );
        })}

        {/* Hidden/suppressed sections */}
        {hiddenSections.length > 0 && hasContent && !focusedSection && (
          <div className="pt-3">
            <p className="text-[10px] text-muted-foreground/60 uppercase tracking-wider mb-2.5 font-medium">Available Sections</p>
            <div className="flex flex-wrap gap-1.5">
              {hiddenSections.map(s => (
                <button
                  key={s.id}
                  onClick={() => restoreSection(s.id)}
                  className={cn(
                    "text-[11px] px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition-all border",
                    s.suppressed
                      ? "bg-muted/10 border-border/10 text-muted-foreground/60 hover:bg-accent/8 hover:text-accent hover:border-accent/15"
                      : "bg-muted/15 border-border/10 text-muted-foreground hover:bg-accent/8 hover:text-accent hover:border-accent/15"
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
  isEditing: boolean;
  isFocused: boolean;
  onStartEdit: () => void;
  onStopEdit: () => void;
  onContentChange: (content: string) => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onSuppress: () => void;
  onAskCoach?: (instruction: string) => void;
  onFocus: () => void;
  onExitFocus: () => void;
  onPrev?: () => void;
  onNext?: () => void;
  isFirst: boolean;
  isLast: boolean;
}

function SectionBlock({ section, isEditing, isFocused, onStartEdit, onStopEdit, onContentChange, onMoveUp, onMoveDown, onSuppress, onAskCoach, onFocus, onExitFocus, onPrev, onNext, isFirst, isLast }: SectionBlockProps) {
  const [showCoachMenu, setShowCoachMenu] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (isFocused && textareaRef.current) {
      textareaRef.current.focus();
    }
  }, [isFocused]);

  const coachActions = [
    "Make this stronger",
    "Rewrite this section",
    "Slow this down",
    "Make this more direct",
    "Build this out further",
    "Add more revelation here",
  ];

  return (
    <div className={cn(
      "group rounded-xl border transition-all duration-300 ease-in-out",
      isFocused
        ? "border-accent/25 bg-card/60 shadow-lg flex flex-col flex-1"
        : "border-border/15 bg-card/40 hover:border-accent/10 hover:shadow-sm"
    )}>
      {/* Section header */}
      <div className={cn(
        "flex items-center justify-between px-4 border-b",
        isFocused ? "py-3 border-accent/15 bg-accent/5" : "py-2.5 border-border/8"
      )}>
        <div className="flex items-center gap-2.5">
          {!isFocused && <GripVertical className="h-3.5 w-3.5 text-muted-foreground/30 cursor-grab" />}
          {(() => { const SIcon = SECTION_ICONS[section.id as keyof typeof SECTION_ICONS]; return SIcon ? <SIcon className={cn("h-4 w-4", isFocused ? "text-accent" : "text-accent/70")} /> : <span className="text-sm">{section.icon}</span>; })()}
          <span className={cn(
            "font-semibold uppercase tracking-wider",
            isFocused ? "text-xs text-accent" : "text-[11px] text-muted-foreground/80"
          )}>{section.label}</span>
          {isFocused && (
            <span className="text-[9px] uppercase tracking-widest text-accent/50 bg-accent/8 px-2 py-0.5 rounded-md font-medium ml-2">Focus Mode</span>
          )}
        </div>
        <div className="flex items-center gap-0.5">
          {isFocused ? (
            <>
              {onPrev && (
                <button onClick={onPrev} className="p-1.5 hover:bg-accent/10 rounded-lg transition-colors" title="Previous section">
                  <ArrowLeft className="h-3.5 w-3.5 text-accent/60" />
                </button>
              )}
              {onNext && (
                <button onClick={onNext} className="p-1.5 hover:bg-accent/10 rounded-lg transition-colors" title="Next section">
                  <ArrowRight className="h-3.5 w-3.5 text-accent/60" />
                </button>
              )}
              {onAskCoach && (
                <button onClick={() => setShowCoachMenu(!showCoachMenu)} className="p-1.5 hover:bg-accent/10 rounded-lg transition-colors" title="Ask coach">
                  <MessageSquare className="h-3.5 w-3.5 text-accent/60" />
                </button>
              )}
              <button onClick={onExitFocus} className="p-1.5 hover:bg-accent/10 rounded-lg transition-colors ml-1" title="Exit focus (Esc)">
                <Minimize2 className="h-3.5 w-3.5 text-accent/60" />
              </button>
            </>
          ) : (
            <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
              <button onClick={onFocus} className="p-1.5 hover:bg-accent/10 rounded-lg transition-colors" title="Expand section">
                <Maximize2 className="h-3 w-3 text-accent/60" />
              </button>
              {onAskCoach && (
                <button onClick={() => setShowCoachMenu(!showCoachMenu)} className="p-1.5 hover:bg-accent/10 rounded-lg transition-colors" title="Ask coach about this section">
                  <MessageSquare className="h-3 w-3 text-accent/60" />
                </button>
              )}
              {!isFirst && (
                <button onClick={onMoveUp} className="p-1.5 hover:bg-muted/40 rounded-lg" title="Move up">
                  <ChevronUp className="h-3 w-3 text-muted-foreground" />
                </button>
              )}
              {!isLast && (
                <button onClick={onMoveDown} className="p-1.5 hover:bg-muted/40 rounded-lg" title="Move down">
                  <ChevronDown className="h-3 w-3 text-muted-foreground" />
                </button>
              )}
              <button onClick={onSuppress} className="p-1.5 hover:bg-destructive/10 rounded-lg" title="Remove section">
                <EyeOff className="h-3 w-3 text-muted-foreground hover:text-destructive" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Coach action menu */}
      {showCoachMenu && onAskCoach && (
        <div className="px-4 py-2 border-b border-border/8 bg-accent/3">
          <p className="text-[9px] text-accent/60 uppercase tracking-wider font-medium mb-1.5">Ask the Coach</p>
          <div className="flex flex-wrap gap-1">
            {coachActions.map((action, i) => (
              <button
                key={i}
                onClick={() => { onAskCoach(action); setShowCoachMenu(false); }}
                className="text-[10px] px-2.5 py-1 rounded-lg bg-accent/8 text-accent/80 hover:bg-accent/15 transition-colors"
              >
                {action}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Section content */}
      {isFocused ? (
        <div className="flex-1 p-4 flex flex-col">
          <Textarea
            ref={textareaRef}
            value={section.content}
            onChange={e => onContentChange(e.target.value)}
            className="flex-1 text-sm bg-transparent border-none focus:ring-0 resize-none leading-relaxed placeholder:text-muted-foreground/30"
            placeholder={`Write your ${section.label.toLowerCase()} here…`}
          />
        </div>
      ) : isEditing ? (
        <div className="p-3">
          <Textarea
            value={section.content}
            onChange={e => onContentChange(e.target.value)}
            className="min-h-[120px] text-[13px] bg-transparent border-none focus:ring-0 resize-none leading-relaxed"
            autoFocus
            onBlur={onStopEdit}
          />
        </div>
      ) : (
        <button
          onClick={onStartEdit}
          className="w-full text-left px-4 py-3 min-h-[52px] group/content"
        >
          {section.content ? (
            <p className="text-[13px] text-foreground/85 leading-relaxed whitespace-pre-line line-clamp-8">
              {section.content}
            </p>
          ) : (
            <p className="text-[12px] text-muted-foreground/40 italic flex items-center gap-2">
              <Edit3 className="h-3 w-3" /> Click to add content or send from the coach…
            </p>
          )}
        </button>
      )}
    </div>
  );
}
