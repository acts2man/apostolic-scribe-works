import { useState } from "react";
import { X, BookOpen, ZoomIn, ZoomOut, Maximize2, Minimize2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { GeneratedSermon } from "@/hooks/useSermonGeneration";
import type { DraftSection } from "@/components/sermon-builder/workspace/DraftCanvas";
import SECTION_ICONS from "@/components/icons/SectionIcons";

interface PreachingModeProps {
  sermon: GeneratedSermon;
  onClose: () => void;
  draftSections?: DraftSection[];
  title?: string;
  anchorStatement?: string;
}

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

export default function PreachingMode({ sermon, onClose, draftSections, title: overrideTitle, anchorStatement: overrideAnchor }: PreachingModeProps) {
  const [fontSize, setFontSize] = useState(1.25); // rem multiplier
  const [isFullscreen, setIsFullscreen] = useState(false);

  const displayTitle = overrideTitle || sermon.title || sermon.titles?.[0] || "Untitled Message";
  const displayAnchor = overrideAnchor || sermon.anchorStatement || "";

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

  // ── UNIFIED RENDERING: If draftSections provided, render from them (respecting order, suppression) ──
  if (draftSections && draftSections.length > 0) {
    const visibleSections = draftSections.filter(s => s.visible && !s.suppressed && s.content.trim());

    return (
      <div className="fixed inset-0 z-50 bg-[hsl(var(--background))] overflow-auto">
        {/* Top bar */}
        <div className="sticky top-0 z-10 bg-[hsl(var(--background))]/95 backdrop-blur-md border-b border-border/15 px-6 py-2.5 flex items-center justify-between">
          <span className="font-display text-xs font-semibold text-muted-foreground/70 flex items-center gap-2 uppercase tracking-[0.15em]">
            <BookOpen className="h-3.5 w-3.5 text-accent/70" /> Preaching Manuscript
          </span>
          <div className="flex items-center gap-1.5">
            <Button variant="ghost" size="sm" onClick={zoomOut} className="h-7 w-7 p-0 text-muted-foreground hover:text-foreground">
              <ZoomOut className="h-3.5 w-3.5" />
            </Button>
            <span className="text-[10px] text-muted-foreground/60 w-10 text-center font-mono">{Math.round(fontSize * 100)}%</span>
            <Button variant="ghost" size="sm" onClick={zoomIn} className="h-7 w-7 p-0 text-muted-foreground hover:text-foreground">
              <ZoomIn className="h-3.5 w-3.5" />
            </Button>
            <div className="w-px h-4 bg-border/20 mx-1" />
            <Button variant="ghost" size="sm" onClick={toggleFullscreen} className="h-7 w-7 p-0 text-muted-foreground hover:text-foreground">
              {isFullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
            </Button>
            <Button variant="ghost" size="sm" onClick={onClose} className="h-7 w-7 p-0 text-muted-foreground hover:text-foreground ml-1">
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Manuscript page */}
        <div className="max-w-[680px] mx-auto px-8 md:px-12 py-12 md:py-16">
          <div
            className="space-y-10"
            style={{ fontSize: `${fontSize}rem`, lineHeight: "2" }}
          >
            {/* Title */}
            <div className="text-center space-y-4 pb-8 border-b border-border/15">
              <h1
                className="font-display font-bold text-foreground tracking-tight"
                style={{ fontSize: `${fontSize * 2}rem`, lineHeight: "1.2" }}
              >
                {displayTitle}
              </h1>
              {displayAnchor && (
                <p className="text-accent italic font-medium" style={{ fontSize: `${fontSize * 0.9}rem` }}>
                  "{displayAnchor}"
                </p>
              )}
            </div>

            {/* Sections — rendered in draft order, only visible ones */}
            {visibleSections.map((section, idx) => {
              const heading = SECTION_HEADINGS[section.id] || section.label;
              const isAltar = section.id === "altarCall";
              const isScripture = section.id === "scripture";

              return (
                <div
                  key={section.id}
                  className={cn(
                    "space-y-3",
                    isAltar && "border-t border-accent/20 pt-8",
                    idx > 0 && !isAltar && "pt-2"
                  )}
                >
                  <h2
                    className={cn(
                      "font-display font-bold tracking-tight",
                      isAltar ? "text-accent" : "text-foreground"
                    )}
                    style={{ fontSize: `${fontSize * 1.35}rem`, lineHeight: "1.3" }}
                  >
                    {heading}
                  </h2>
                  <div
                    className={cn(
                      "text-foreground/90 whitespace-pre-line",
                      isScripture && "italic text-accent/80"
                    )}
                  >
                    {section.content}
                  </div>
                </div>
              );
            })}

            <div className="h-32" />
          </div>
        </div>
      </div>
    );
  }

  // ── FALLBACK: Legacy rendering from raw sermon object (for SermonOutput usage) ──
  const isNew = !!sermon.scriptureText;

  // Build sections from sermon data for legacy path
  const legacySections: { id: string; heading: string; content: string; isScripture?: boolean; isAltar?: boolean }[] = [];

  if (isNew) {
    if (sermon.scriptureText) {
      legacySections.push({
        id: "scripture",
        heading: "Scripture",
        content: [sermon.scriptureText, sermon.supportingScripture].filter(Boolean).join("\n"),
        isScripture: true,
      });
    }
    if (sermon.openingConnection) legacySections.push({ id: "opening", heading: "Opening", content: sermon.openingConnection });
    if (sermon.context) legacySections.push({ id: "context", heading: "Setting", content: sermon.context });
    if (sermon.tension) legacySections.push({ id: "tension", heading: "Tension", content: sermon.tension });
    if (sermon.revelation1) legacySections.push({ id: "rev1", heading: sermon.revelation1.heading, content: sermon.revelation1.content });
    if (sermon.revelation2) legacySections.push({ id: "rev2", heading: sermon.revelation2.heading, content: sermon.revelation2.content });
    if (sermon.revelation3) legacySections.push({ id: "rev3", heading: sermon.revelation3.heading, content: sermon.revelation3.content });
    if (sermon.application) legacySections.push({ id: "application", heading: "Application", content: sermon.application });
    if (sermon.propheticBuild) legacySections.push({ id: "prophetic", heading: "Prophetic Build", content: sermon.propheticBuild });
    if (sermon.altarCall) legacySections.push({ id: "altar", heading: "Altar Call", content: sermon.altarCall, isAltar: true });
  } else {
    // Legacy format
    if (sermon.hook) legacySections.push({ id: "hook", heading: "Opening", content: sermon.hook });
    sermon.points?.forEach((pt, i) => legacySections.push({ id: `pt${i}`, heading: pt.title, content: pt.sub }));
    if (sermon.application) legacySections.push({ id: "app", heading: "Application", content: sermon.application });
    if (sermon.closing) legacySections.push({ id: "close", heading: "Closing & Altar Call", content: sermon.closing, isAltar: true });
  }

  return (
    <div className="fixed inset-0 z-50 bg-[hsl(var(--background))] overflow-auto">
      <div className="sticky top-0 z-10 bg-[hsl(var(--background))]/95 backdrop-blur-md border-b border-border/15 px-6 py-2.5 flex items-center justify-between">
        <span className="font-display text-xs font-semibold text-muted-foreground/70 flex items-center gap-2 uppercase tracking-[0.15em]">
          <BookOpen className="h-3.5 w-3.5 text-accent/70" /> Preaching Manuscript
        </span>
        <div className="flex items-center gap-1.5">
          <Button variant="ghost" size="sm" onClick={zoomOut} className="h-7 w-7 p-0 text-muted-foreground hover:text-foreground">
            <ZoomOut className="h-3.5 w-3.5" />
          </Button>
          <span className="text-[10px] text-muted-foreground/60 w-10 text-center font-mono">{Math.round(fontSize * 100)}%</span>
          <Button variant="ghost" size="sm" onClick={zoomIn} className="h-7 w-7 p-0 text-muted-foreground hover:text-foreground">
            <ZoomIn className="h-3.5 w-3.5" />
          </Button>
          <div className="w-px h-4 bg-border/20 mx-1" />
          <Button variant="ghost" size="sm" onClick={toggleFullscreen} className="h-7 w-7 p-0 text-muted-foreground hover:text-foreground">
            {isFullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
          </Button>
          <Button variant="ghost" size="sm" onClick={onClose} className="h-7 w-7 p-0 text-muted-foreground hover:text-foreground ml-1">
            <X className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="max-w-[680px] mx-auto px-8 md:px-12 py-12 md:py-16">
        <div className="space-y-10" style={{ fontSize: `${fontSize}rem`, lineHeight: "2" }}>
          {/* Title */}
          <div className="text-center space-y-4 pb-8 border-b border-border/15">
            <h1
              className="font-display font-bold text-foreground tracking-tight"
              style={{ fontSize: `${fontSize * 2}rem`, lineHeight: "1.2" }}
            >
              {displayTitle}
            </h1>
            {displayAnchor && (
              <p className="text-accent italic font-medium" style={{ fontSize: `${fontSize * 0.9}rem` }}>
                "{displayAnchor}"
              </p>
            )}
            {isNew && sermon.bigIdea && (
              <p className="text-accent italic font-medium" style={{ fontSize: `${fontSize * 0.9}rem` }}>
                "{sermon.bigIdea}"
              </p>
            )}
          </div>

          {legacySections.map((section, idx) => (
            <div
              key={section.id}
              className={cn(
                "space-y-3",
                section.isAltar && "border-t border-accent/20 pt-8",
                idx > 0 && !section.isAltar && "pt-2"
              )}
            >
              <h2
                className={cn(
                  "font-display font-bold tracking-tight",
                  section.isAltar ? "text-accent" : "text-foreground"
                )}
                style={{ fontSize: `${fontSize * 1.35}rem`, lineHeight: "1.3" }}
              >
                {section.heading}
              </h2>
              <div
                className={cn(
                  "text-foreground/90 whitespace-pre-line",
                  section.isScripture && "italic text-accent/80"
                )}
              >
                {section.content}
              </div>
            </div>
          ))}

          <div className="h-32" />
        </div>
      </div>
    </div>
  );
}
