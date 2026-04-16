import { useState } from "react";
import { BookOpen, ZoomIn, ZoomOut, Maximize2, Minimize2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { DraftSection } from "./DraftCanvas";
import SECTION_ICONS from "@/components/icons/SectionIcons";

const SECTION_HEADINGS: Record<string, string> = {
  scripture: "Scripture",
  context: "Setting",
  tension: "Tension",
  revelation: "Revelation",
  application: "Application",
  propheticBuild: "Prophetic Build",
  altarCall: "Altar Call",
  apostolicInsight: "Apostolic Insight",
  extraNotes: "Notes",
};

interface Props {
  title: string;
  anchorStatement?: string;
  sections: DraftSection[];
}

export default function InlinePreachMode({ title, anchorStatement, sections }: Props) {
  const [fontSize, setFontSize] = useState(1.15);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const visibleSections = sections.filter(s => s.visible && !s.suppressed && s.content.trim());

  const zoomIn = () => setFontSize(prev => Math.min(prev + 0.15, 2.5));
  const zoomOut = () => setFontSize(prev => Math.max(prev - 0.15, 0.85));

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
      setIsFullscreen(true);
    } else {
      document.exitFullscreen?.().catch(() => {});
      setIsFullscreen(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-[hsl(var(--background))]">
      {/* Toolbar */}
      <div className="flex items-center justify-between px-5 py-2 border-b border-border/10 bg-card/20 shrink-0">
        <span className="font-display text-[10px] font-semibold text-muted-foreground/60 flex items-center gap-2 uppercase tracking-[0.15em]">
          <BookOpen className="h-3.5 w-3.5 text-accent/60" /> Preach
        </span>
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="sm" onClick={zoomOut} className="h-7 w-7 p-0 text-muted-foreground hover:text-foreground">
            <ZoomOut className="h-3.5 w-3.5" />
          </Button>
          <span className="text-[10px] text-muted-foreground/50 w-9 text-center font-mono">{Math.round(fontSize * 100)}%</span>
          <Button variant="ghost" size="sm" onClick={zoomIn} className="h-7 w-7 p-0 text-muted-foreground hover:text-foreground">
            <ZoomIn className="h-3.5 w-3.5" />
          </Button>
          <div className="w-px h-4 bg-border/15 mx-1" />
          <Button variant="ghost" size="sm" onClick={toggleFullscreen} className="h-7 w-7 p-0 text-muted-foreground hover:text-foreground">
            {isFullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
          </Button>
        </div>
      </div>

      {/* Manuscript */}
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-[640px] mx-auto px-8 md:px-10 py-10 md:py-14">
          <div className="space-y-8" style={{ fontSize: `${fontSize}rem`, lineHeight: "2" }}>
            {/* Title */}
            <div className="text-center space-y-3 pb-6 border-b border-border/12">
              <h1
                className="font-display font-bold text-foreground tracking-tight"
                style={{ fontSize: `${fontSize * 1.8}rem`, lineHeight: "1.2" }}
              >
                {title || "Untitled Message"}
              </h1>
              {anchorStatement && (
                <p className="text-accent italic font-medium" style={{ fontSize: `${fontSize * 0.85}rem` }}>
                  "{anchorStatement}"
                </p>
              )}
            </div>

            {visibleSections.length === 0 && (
              <div className="text-center py-16">
                <p className="text-sm text-muted-foreground/50">No content yet — build your message first.</p>
              </div>
            )}

            {visibleSections.map((section, idx) => {
              const heading = SECTION_HEADINGS[section.id] || section.label;
              const isAltar = section.id === "altarCall";
              const isScripture = section.id === "scripture";

              return (
                <div
                  key={section.id}
                  className={cn(
                    "space-y-2",
                    isAltar && "border-t border-accent/20 pt-6",
                    idx > 0 && !isAltar && "pt-1"
                  )}
                >
                  <h2
                    className={cn(
                      "font-display font-bold tracking-tight",
                      isAltar ? "text-accent" : "text-foreground"
                    )}
                    style={{ fontSize: `${fontSize * 1.25}rem`, lineHeight: "1.3" }}
                  >
                    {heading}
                  </h2>
                  <div className={cn(
                    "text-foreground/85 whitespace-pre-line",
                    isScripture && "italic text-accent/80"
                  )}>
                    {section.content}
                  </div>
                </div>
              );
            })}

            <div className="h-24" />
          </div>
        </div>
      </div>
    </div>
  );
}
