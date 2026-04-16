import { useState, useRef, useEffect, useCallback } from "react";
import {
  BookOpen, ZoomIn, ZoomOut, Maximize2, Minimize2,
  ChevronUp, ChevronDown, List, X, Check
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { DraftSection } from "./DraftCanvas";
import { sanitizeSectionHtml } from "./SectionRichEditor";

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
  const [navOpen, setNavOpen] = useState(false);
  const [activeIdx, setActiveIdx] = useState(0);
  const [completedSections, setCompletedSections] = useState<Set<number>>(new Set());

  const scrollRef = useRef<HTMLDivElement>(null);
  const sectionRefs = useRef<Map<number, HTMLDivElement>>(new Map());

  const visibleSections = sections.filter(s => s.visible && !s.suppressed && (s.contentHtml?.trim() || s.content?.trim()));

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

  // ── Scroll-based active section tracking ──
  useEffect(() => {
    const container = scrollRef.current;
    if (!container) return;

    const onScroll = () => {
      const containerTop = container.getBoundingClientRect().top;
      let closest = 0;
      let closestDist = Infinity;

      sectionRefs.current.forEach((el, idx) => {
        const dist = Math.abs(el.getBoundingClientRect().top - containerTop - 80);
        if (dist < closestDist) {
          closestDist = dist;
          closest = idx;
        }
      });
      setActiveIdx(closest);
    };

    container.addEventListener("scroll", onScroll, { passive: true });
    return () => container.removeEventListener("scroll", onScroll);
  }, [visibleSections.length]);

  // ── Jump to section ──
  const jumpTo = useCallback((idx: number) => {
    const el = sectionRefs.current.get(idx);
    if (el && scrollRef.current) {
      const containerTop = scrollRef.current.getBoundingClientRect().top;
      const elTop = el.getBoundingClientRect().top;
      const offset = scrollRef.current.scrollTop + (elTop - containerTop) - 60;
      scrollRef.current.scrollTo({ top: offset, behavior: "smooth" });
    }
    setNavOpen(false);
  }, []);

  const jumpNext = useCallback(() => {
    if (activeIdx < visibleSections.length - 1) jumpTo(activeIdx + 1);
  }, [activeIdx, visibleSections.length, jumpTo]);

  const jumpPrev = useCallback(() => {
    if (activeIdx > 0) jumpTo(activeIdx - 1);
  }, [activeIdx, jumpTo]);

  const toggleCompleted = useCallback((idx: number) => {
    setCompletedSections(prev => {
      const next = new Set(prev);
      next.has(idx) ? next.delete(idx) : next.add(idx);
      return next;
    });
  }, []);

  // ── Keyboard shortcuts ──
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowDown" || e.key === "j") { e.preventDefault(); jumpNext(); }
      if (e.key === "ArrowUp" || e.key === "k") { e.preventDefault(); jumpPrev(); }
      if (e.key === "Escape") setNavOpen(false);
      if (e.key === "n" || e.key === "N") setNavOpen(o => !o);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [jumpNext, jumpPrev]);

  const progress = visibleSections.length > 0
    ? Math.round(((activeIdx + 1) / visibleSections.length) * 100)
    : 0;

  const currentHeading = visibleSections[activeIdx]
    ? SECTION_HEADINGS[visibleSections[activeIdx].id] || visibleSections[activeIdx].label
    : "";

  return (
    <div className="flex flex-col h-full bg-[hsl(var(--background))] relative">
      {/* ── Toolbar ── */}
      <div className="flex items-center justify-between px-5 py-2 border-b border-border/10 bg-card/20 shrink-0">
        <span className="font-display text-[10px] font-semibold text-muted-foreground/60 flex items-center gap-2 uppercase tracking-[0.15em]">
          <BookOpen className="h-3.5 w-3.5 text-accent/60" /> Preach
        </span>

        {/* Center: current section + progress */}
        <div className="hidden md:flex items-center gap-3">
          <span className="text-[10px] text-muted-foreground/40 font-mono">{activeIdx + 1}/{visibleSections.length}</span>
          <div className="w-20 h-1 bg-border/15 rounded-full overflow-hidden">
            <div
              className="h-full bg-accent/50 rounded-full transition-all duration-500"
              style={{ width: `${progress}%` }}
            />
          </div>
          <span className="text-[10px] text-accent/70 font-display font-medium truncate max-w-[140px]">
            {currentHeading}
          </span>
        </div>

        <div className="flex items-center gap-1">
          {/* Section nav toggle */}
          <Button
            variant="ghost" size="sm"
            onClick={() => setNavOpen(o => !o)}
            className={cn(
              "h-7 w-7 p-0 text-muted-foreground hover:text-foreground",
              navOpen && "text-accent"
            )}
          >
            <List className="h-3.5 w-3.5" />
          </Button>

          <div className="w-px h-4 bg-border/15 mx-0.5" />

          {/* Prev / Next */}
          <Button variant="ghost" size="sm" onClick={jumpPrev} disabled={activeIdx === 0}
            className="h-7 w-7 p-0 text-muted-foreground hover:text-foreground disabled:opacity-20">
            <ChevronUp className="h-3.5 w-3.5" />
          </Button>
          <Button variant="ghost" size="sm" onClick={jumpNext} disabled={activeIdx >= visibleSections.length - 1}
            className="h-7 w-7 p-0 text-muted-foreground hover:text-foreground disabled:opacity-20">
            <ChevronDown className="h-3.5 w-3.5" />
          </Button>

          <div className="w-px h-4 bg-border/15 mx-0.5" />

          <Button variant="ghost" size="sm" onClick={zoomOut} className="h-7 w-7 p-0 text-muted-foreground hover:text-foreground">
            <ZoomOut className="h-3.5 w-3.5" />
          </Button>
          <span className="text-[10px] text-muted-foreground/50 w-9 text-center font-mono">{Math.round(fontSize * 100)}%</span>
          <Button variant="ghost" size="sm" onClick={zoomIn} className="h-7 w-7 p-0 text-muted-foreground hover:text-foreground">
            <ZoomIn className="h-3.5 w-3.5" />
          </Button>
          <div className="w-px h-4 bg-border/15 mx-0.5" />
          <Button variant="ghost" size="sm" onClick={toggleFullscreen} className="h-7 w-7 p-0 text-muted-foreground hover:text-foreground">
            {isFullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
          </Button>
        </div>
      </div>

      {/* ── Floating Section Navigator Panel ── */}
      {navOpen && (
        <div className="absolute top-12 right-4 z-30 w-64 bg-card/95 backdrop-blur-xl border border-border/20 rounded-xl shadow-2xl overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200">
          <div className="flex items-center justify-between px-4 py-2.5 border-b border-border/10">
            <span className="text-[10px] font-display font-semibold text-muted-foreground/60 uppercase tracking-[0.15em]">
              Sections
            </span>
            <Button variant="ghost" size="sm" onClick={() => setNavOpen(false)} className="h-6 w-6 p-0 text-muted-foreground/40 hover:text-foreground">
              <X className="h-3 w-3" />
            </Button>
          </div>
          <div className="py-1 max-h-[320px] overflow-y-auto">
            {visibleSections.map((section, idx) => {
              const heading = SECTION_HEADINGS[section.id] || section.label;
              const isActive = idx === activeIdx;
              const isDone = completedSections.has(idx);

              return (
                <button
                  key={section.id}
                  onClick={() => jumpTo(idx)}
                  className={cn(
                    "w-full flex items-center gap-2.5 px-4 py-2 text-left text-sm transition-colors",
                    isActive
                      ? "bg-accent/10 text-accent"
                      : "text-muted-foreground hover:bg-card hover:text-foreground",
                    isDone && !isActive && "text-muted-foreground/40"
                  )}
                >
                  {/* Progress dot */}
                  <span className={cn(
                    "shrink-0 w-1.5 h-1.5 rounded-full transition-colors",
                    isActive ? "bg-accent" : isDone ? "bg-accent/30" : "bg-border/30"
                  )} />

                  <span className={cn(
                    "truncate font-display text-xs font-medium",
                    isDone && !isActive && "line-through"
                  )}>
                    {heading}
                  </span>

                  {/* Mark complete */}
                  <button
                    onClick={(e) => { e.stopPropagation(); toggleCompleted(idx); }}
                    className={cn(
                      "ml-auto shrink-0 h-5 w-5 rounded-md flex items-center justify-center transition-colors",
                      isDone
                        ? "bg-accent/20 text-accent"
                        : "bg-transparent text-muted-foreground/20 hover:text-muted-foreground/50"
                    )}
                  >
                    <Check className="h-3 w-3" />
                  </button>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* ── Manuscript ── */}
      <div className="flex-1 overflow-y-auto" ref={scrollRef}>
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
              const isActive = idx === activeIdx;

              return (
                <div
                  key={section.id}
                  ref={(el) => { if (el) sectionRefs.current.set(idx, el); else sectionRefs.current.delete(idx); }}
                  className={cn(
                    "space-y-2 transition-opacity duration-300",
                    isAltar && "border-t border-accent/20 pt-6",
                    idx > 0 && !isAltar && "pt-1",
                    !isActive && "opacity-70"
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
                  {section.contentHtml ? (
                    <div
                      className={cn(
                        "preach-rich-content text-foreground/85 [&_p]:my-3 [&_strong]:text-foreground [&_h2]:text-foreground [&_h2]:font-display [&_h2]:font-bold [&_h2]:mt-4 [&_h2]:mb-2 [&_h3]:font-semibold [&_h3]:mt-3 [&_h3]:mb-1.5 [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:list-decimal [&_ol]:pl-6 [&_li]:my-1 [&_mark]:bg-accent/20 [&_mark]:text-foreground [&_mark]:px-0.5 [&_mark]:rounded-sm [&_u]:underline",
                        isScripture && "italic text-accent/80"
                      )}
                      dangerouslySetInnerHTML={{ __html: sanitizeSectionHtml(section.contentHtml) }}
                    />
                  ) : (
                    <div className={cn(
                      "text-foreground/85 whitespace-pre-line",
                      isScripture && "italic text-accent/80"
                    )}>
                      {section.content}
                    </div>
                  )}
                </div>
              );
            })}

            <div className="h-24" />
          </div>
        </div>
      </div>

      {/* ── Floating vertical progress rail (left edge) ── */}
      {visibleSections.length > 1 && (
        <div className="absolute left-2 top-1/2 -translate-y-1/2 hidden md:flex flex-col items-center gap-1.5 z-20">
          {visibleSections.map((_, idx) => (
            <button
              key={idx}
              onClick={() => jumpTo(idx)}
              className={cn(
                "w-1.5 rounded-full transition-all duration-300",
                idx === activeIdx
                  ? "h-5 bg-accent"
                  : completedSections.has(idx)
                    ? "h-2 bg-accent/30"
                    : "h-2 bg-border/20 hover:bg-border/40"
              )}
              title={SECTION_HEADINGS[visibleSections[idx].id] || visibleSections[idx].label}
            />
          ))}
        </div>
      )}
    </div>
  );
}
