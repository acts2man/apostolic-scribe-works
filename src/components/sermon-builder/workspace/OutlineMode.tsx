import { useCallback } from "react";
import { GripVertical, Plus, EyeOff, ChevronUp, ChevronDown, Layers } from "lucide-react";
import SECTION_ICONS from "@/components/icons/SectionIcons";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import type { DraftSection } from "./DraftCanvas";

interface Props {
  title: string;
  anchorStatement?: string;
  sections: DraftSection[];
  onSectionsChange: (sections: DraftSection[]) => void;
}

export default function OutlineMode({ title, anchorStatement, sections, onSectionsChange }: Props) {
  const visibleSections = sections.filter(s => s.visible && !s.suppressed);
  const hiddenSections = sections.filter(s => !s.visible || s.suppressed);

  const moveSection = useCallback((id: string, dir: -1 | 1) => {
    const idx = sections.findIndex(s => s.id === id);
    if (idx < 0) return;
    const newIdx = idx + dir;
    if (newIdx < 0 || newIdx >= sections.length) return;
    const next = [...sections];
    [next[idx], next[newIdx]] = [next[newIdx], next[idx]];
    onSectionsChange(next);
  }, [sections, onSectionsChange]);

  const suppressSection = useCallback((id: string) => {
    const section = sections.find(s => s.id === id);
    onSectionsChange(sections.map(s => s.id === id ? { ...s, visible: false, suppressed: true, content: "" } : s));
    toast(`${section?.label || "Section"} removed`);
  }, [sections, onSectionsChange]);

  const restoreSection = useCallback((id: string) => {
    const section = sections.find(s => s.id === id);
    onSectionsChange(sections.map(s => s.id === id ? { ...s, visible: true, suppressed: false } : s));
    toast.success(`${section?.label || "Section"} restored`);
  }, [sections, onSectionsChange]);

  const hasContent = sections.some(s => (s.contentHtml?.trim() || s.content?.trim() || "").length > 0);

  return (
    <div className="flex flex-col h-full bg-gradient-to-b from-card/20 to-background/60">
      {/* Header */}
      <div className="px-6 py-4 border-b border-border/10 bg-card/30 backdrop-blur-sm shrink-0">
        <div className="flex items-center gap-2 mb-2">
          <Layers className="h-3.5 w-3.5 text-accent/50" />
          <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground/60">Message Outline</span>
        </div>
        <h1 className="text-xl font-display font-bold text-foreground tracking-tight">{title || "Untitled Message"}</h1>
        {anchorStatement && (
          <p className="text-sm text-accent/60 italic mt-2 border-l-2 border-accent/20 pl-3 leading-relaxed font-display">
            "{anchorStatement}"
          </p>
        )}
      </div>

      {/* Outline blocks */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-2">
        {!hasContent && (
          <div className="flex flex-col items-center justify-center h-full text-center py-20 space-y-4">
            <div className="h-14 w-14 rounded-2xl bg-accent/5 flex items-center justify-center">
              <Layers className="h-6 w-6 text-accent/30" />
            </div>
            <p className="text-sm font-display font-semibold text-foreground/80">No sections yet</p>
            <p className="text-[13px] text-muted-foreground/60 max-w-[260px]">
              Start with the Voice Coach to build your message structure.
            </p>
          </div>
        )}

        {visibleSections.map((section, idx) => {
          const SIcon = SECTION_ICONS[section.id as keyof typeof SECTION_ICONS];
          // Format-aware: strip HTML for summary/word-count so rich formatting (bold, lists, headings)
          // doesn't show as raw markup or inflate the word count.
          const plain = section.contentHtml
            ? new DOMParser().parseFromString(section.contentHtml, "text/html").body.textContent?.trim() || ""
            : (section.content || "").trim();
          const wordCount = plain ? plain.split(/\s+/).filter(Boolean).length : 0;
          const summary = plain
            ? plain.substring(0, 120).replace(/\s+/g, " ") + (plain.length > 120 ? "…" : "")
            : "";

          return (
            <div
              key={section.id}
              className="group rounded-xl border border-border/10 bg-card/30 hover:border-border/25 hover:bg-card/45 transition-all"
            >
              <div className="flex items-start gap-3 px-4 py-3">
                {/* Drag handle + icon */}
                <div className="flex flex-col items-center gap-1 pt-0.5 shrink-0">
                  <GripVertical className="h-3.5 w-3.5 text-muted-foreground/20 cursor-grab" />
                  {SIcon && <SIcon className="h-4 w-4 text-accent/50" />}
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-display font-semibold text-foreground/90 uppercase tracking-wide">
                      {section.label}
                    </span>
                    {wordCount > 0 && (
                      <span className="text-[9px] text-muted-foreground/40 bg-muted/10 px-1.5 py-0.5 rounded font-mono">
                        {wordCount}w
                      </span>
                    )}
                  </div>
                  {summary ? (
                    <p className="text-[12px] text-muted-foreground/60 mt-1 leading-relaxed line-clamp-2">
                      {summary}
                    </p>
                  ) : (
                    <p className="text-[11px] text-muted-foreground/30 italic mt-1">Empty — build from Voice Coach</p>
                  )}
                </div>

                {/* Controls */}
                <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                  {idx > 0 && (
                    <button onClick={() => moveSection(section.id, -1)} className="p-1.5 hover:bg-muted/30 rounded-lg" title="Move up">
                      <ChevronUp className="h-3 w-3 text-muted-foreground/50" />
                    </button>
                  )}
                  {idx < visibleSections.length - 1 && (
                    <button onClick={() => moveSection(section.id, 1)} className="p-1.5 hover:bg-muted/30 rounded-lg" title="Move down">
                      <ChevronDown className="h-3 w-3 text-muted-foreground/50" />
                    </button>
                  )}
                  <button onClick={() => suppressSection(section.id)} className="p-1.5 hover:bg-destructive/8 rounded-lg" title="Remove">
                    <EyeOff className="h-3 w-3 text-muted-foreground/40 hover:text-destructive/70" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}

        {/* Hidden sections */}
        {hiddenSections.length > 0 && hasContent && (
          <div className="pt-4 border-t border-border/8 mt-2">
            <p className="text-[10px] text-muted-foreground/50 uppercase tracking-[0.2em] mb-2 font-semibold">Available</p>
            <div className="flex flex-wrap gap-1.5">
              {hiddenSections.map(s => (
                <button
                  key={s.id}
                  onClick={() => restoreSection(s.id)}
                  className="text-[11px] px-3 py-1.5 rounded-lg flex items-center gap-1.5 bg-muted/5 border border-border/8 text-muted-foreground/50 hover:bg-accent/5 hover:text-accent hover:border-accent/15 transition-all"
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
