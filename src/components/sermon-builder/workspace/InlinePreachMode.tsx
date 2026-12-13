import { useState, useRef, useEffect, useCallback } from "react";
import {
  BookOpen, Maximize, Minimize,
  ChevronUp, ChevronDown, List, X, Check
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { DraftSection } from "./DraftCanvas";
import { sanitizeSectionHtml } from "./SectionRichEditor";
import "@/styles/app/preach.css";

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
    <div className="mx mos-preach-inline">
      {/* ── Toolbar ── */}
      <div className="mos-preach-ibar">
        <span className="mx-label"><BookOpen /> Preach</span>
        <span className="mx-sp" />

        {/* Center: current section + progress */}
        <span className="mos-preach-prog">
          <span>{activeIdx + 1}/{visibleSections.length}</span>
          <i><b style={{ width: `${progress}%` }} /></i>
          <em>{currentHeading}</em>
        </span>
        <span className="mx-sp" />

        {/* Section nav toggle */}
        <button type="button" className="mos-preach-ib" onClick={() => setNavOpen(o => !o)} aria-pressed={navOpen} aria-label="Sections" title="Sections (N)">
          <List />
        </button>
        <i className="mx-sep" />

        {/* Prev / Next */}
        <button type="button" className="mos-preach-ib" onClick={jumpPrev} disabled={activeIdx === 0} aria-label="Previous section" title="Previous section">
          <ChevronUp />
        </button>
        <button type="button" className="mos-preach-ib" onClick={jumpNext} disabled={activeIdx >= visibleSections.length - 1} aria-label="Next section" title="Next section">
          <ChevronDown />
        </button>
        <i className="mx-sep" />

        <button type="button" className="mos-preach-ib" onClick={zoomOut} aria-label="Smaller text" title="Smaller text">A−</button>
        <span className="mx-zm">{Math.round(fontSize * 100)}%</span>
        <button type="button" className="mos-preach-ib" onClick={zoomIn} aria-label="Larger text" title="Larger text">A+</button>
        <i className="mx-sep" />
        <button
          type="button"
          className="mos-preach-ib"
          onClick={toggleFullscreen}
          aria-label={isFullscreen ? "Exit full screen" : "Full screen"}
          title={isFullscreen ? "Exit full screen" : "Full screen"}
        >
          {isFullscreen ? <Minimize /> : <Maximize />}
        </button>
      </div>

      {/* ── Floating Section Navigator Panel ── */}
      {navOpen && (
        <div className="mos-preach-nav">
          <header>
            <span>Sections</span>
            <button type="button" className="mos-preach-ib" onClick={() => setNavOpen(false)} aria-label="Close">
              <X />
            </button>
          </header>
          <div className="mos-preach-navlist">
            {visibleSections.map((section, idx) => {
              const heading = SECTION_HEADINGS[section.id] || section.label;
              const isActive = idx === activeIdx;
              const isDone = completedSections.has(idx);

              return (
                <div
                  key={section.id}
                  role="button"
                  tabIndex={0}
                  className="mos-preach-navrow"
                  data-on={isActive}
                  data-done={isDone}
                  onClick={() => jumpTo(idx)}
                  onKeyDown={(e) => { if (e.key === "Enter") jumpTo(idx); }}
                >
                  {/* Progress dot */}
                  <i />
                  <span>{heading}</span>

                  {/* Mark complete */}
                  <button
                    type="button"
                    className="mos-preach-done"
                    aria-pressed={isDone}
                    aria-label={isDone ? "Mark not done" : "Mark done"}
                    onClick={(e) => { e.stopPropagation(); toggleCompleted(idx); }}
                  >
                    <Check />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ── Manuscript ── */}
      <div className="mos-preach-iscroll" ref={scrollRef}>
        <div className="mos-preach-ipage" style={{ ["--mos-preach-zoom" as string]: fontSize / 1.15 }}>
          <div className="mx-nbody mx-pdoc mos-preach-doc mos-preach-static">
            {/* Title */}
            <h1>{title || "Untitled Message"}</h1>
            {anchorStatement && <blockquote>"{anchorStatement}"</blockquote>}

            {visibleSections.length === 0 && (
              <p className="mos-preach-empty">No content yet — build your message first.</p>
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
                  className="mos-preach-sec"
                  data-on={isActive}
                >
                  <h2 className={cn(isAltar && "mos-preach-altar")}>{heading}</h2>
                  {section.contentHtml ? (
                    <div
                      className={cn("preach-rich-content mos-preach-rich", isScripture && "mos-preach-scr")}
                      dangerouslySetInnerHTML={{ __html: sanitizeSectionHtml(section.contentHtml) }}
                    />
                  ) : (
                    <p className={cn("mos-preach-plain", isScripture && "mos-preach-scr")}>
                      {section.content}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* ── Floating vertical progress rail (left edge) ── */}
      {visibleSections.length > 1 && (
        <div className="mos-preach-rail">
          {visibleSections.map((_, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => jumpTo(idx)}
              data-on={idx === activeIdx}
              data-done={completedSections.has(idx)}
              aria-label={SECTION_HEADINGS[visibleSections[idx].id] || visibleSections[idx].label}
              title={SECTION_HEADINGS[visibleSections[idx].id] || visibleSections[idx].label}
            />
          ))}
        </div>
      )}
    </div>
  );
}
