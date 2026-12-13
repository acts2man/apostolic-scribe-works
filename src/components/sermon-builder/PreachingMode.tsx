import { useState } from "react";
import { createPortal } from "react-dom";
import { X, BookOpen, Maximize, Minimize } from "lucide-react";
import { cn } from "@/lib/utils";
import type { GeneratedSermon } from "@/hooks/useSermonGeneration";
import type { DraftSection } from "@/components/sermon-builder/workspace/DraftCanvas";
import "@/styles/app/preach.css";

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

  // One list of what to show, whichever shape the message arrived in.
  type Block = { id: string; heading: string; content: string; isScripture?: boolean; isAltar?: boolean };
  let blocks: Block[];
  let bigIdea = "";

  if (draftSections && draftSections.length > 0) {
    // ── UNIFIED RENDERING: draft sections, respecting their order and suppression ──
    blocks = draftSections
      .filter(s => s.visible && !s.suppressed && s.content.trim())
      .map(section => ({
        id: section.id,
        heading: SECTION_HEADINGS[section.id] || section.label,
        content: section.content,
        isScripture: section.id === "scripture",
        isAltar: section.id === "altarCall",
      }));
  } else {
    // ── FALLBACK: Legacy rendering from raw sermon object (for SermonOutput usage) ──
    const isNew = !!sermon.scriptureText;
    blocks = [];

    if (isNew) {
      if (sermon.scriptureText) {
        blocks.push({
          id: "scripture",
          heading: "Scripture",
          content: [sermon.scriptureText, sermon.supportingScripture].filter(Boolean).join("\n"),
          isScripture: true,
        });
      }
      if (sermon.openingConnection) blocks.push({ id: "opening", heading: "Opening", content: sermon.openingConnection });
      if (sermon.context) blocks.push({ id: "context", heading: "Setting", content: sermon.context });
      if (sermon.tension) blocks.push({ id: "tension", heading: "Tension", content: sermon.tension });
      if (sermon.revelation1) blocks.push({ id: "rev1", heading: sermon.revelation1.heading, content: sermon.revelation1.content });
      if (sermon.revelation2) blocks.push({ id: "rev2", heading: sermon.revelation2.heading, content: sermon.revelation2.content });
      if (sermon.revelation3) blocks.push({ id: "rev3", heading: sermon.revelation3.heading, content: sermon.revelation3.content });
      if (sermon.application) blocks.push({ id: "application", heading: "Application", content: sermon.application });
      if (sermon.propheticBuild) blocks.push({ id: "prophetic", heading: "Prophetic Build", content: sermon.propheticBuild });
      if (sermon.altarCall) blocks.push({ id: "altar", heading: "Altar Call", content: sermon.altarCall, isAltar: true });
      if (sermon.bigIdea) bigIdea = sermon.bigIdea;
    } else {
      // Legacy format
      if (sermon.hook) blocks.push({ id: "hook", heading: "Opening", content: sermon.hook });
      sermon.points?.forEach((pt, i) => blocks.push({ id: `pt${i}`, heading: pt.title, content: pt.sub }));
      if (sermon.application) blocks.push({ id: "app", heading: "Application", content: sermon.application });
      if (sermon.closing) blocks.push({ id: "close", heading: "Closing & Altar Call", content: sermon.closing, isAltar: true });
    }
  }

  // A full-screen layer, placed on <body> so it covers the whole window wherever it is rendered.
  return createPortal(
    <div className="mx mx-npage mx-ppage mx-enter mos-preach mos-preach-read" role="dialog" aria-modal="true" aria-label="Preaching manuscript">
      {/* Bar: what this is · text size · full screen · close */}
      <div className="mx-nbar">
        <span className="mx-chipk">
          <BookOpen />
          <span className="mos-preach-long">Preaching manuscript</span>
          <span className="mos-preach-short">Manuscript</span>
        </span>
        <span className="mx-sp" />
        <button type="button" className="mx-ib" onClick={zoomOut} disabled={fontSize <= 0.85} aria-label="Smaller text" title="Smaller text">A−</button>
        <span className="mx-zm">{Math.round(fontSize * 100)}%</span>
        <button type="button" className="mx-ib" onClick={zoomIn} disabled={fontSize >= 2.5} aria-label="Larger text" title="Larger text">A+</button>
        <button
          type="button"
          className="mx-ib"
          onClick={toggleFullscreen}
          aria-label={isFullscreen ? "Exit full screen" : "Full screen"}
          title={isFullscreen ? "Exit full screen" : "Full screen"}
        >
          {isFullscreen ? <Minimize /> : <Maximize />}
        </button>
        <button type="button" className="mx-ib" onClick={onClose} aria-label="Close" title="Close">
          <X strokeWidth={2} />
        </button>
      </div>

      {/* The manuscript, as a page */}
      <div className="mx-nscroll">
        {/* 1.25 is the size it opens at (shown as 125%), which is the design's reading size. */}
        <div className="mx-nsheet" style={{ ["--mos-preach-zoom" as string]: fontSize / 1.25 }}>
          <div className="mx-nbody mx-pdoc mos-preach-doc mos-preach-static">
            <h1>{displayTitle}</h1>
            {displayAnchor && <blockquote>"{displayAnchor}"</blockquote>}
            {bigIdea && <blockquote>"{bigIdea}"</blockquote>}

            {blocks.map(block => (
              <section key={block.id}>
                <h2 className={cn(block.isAltar && "mos-preach-altar")}>{block.heading}</h2>
                <p className={cn("mos-preach-plain", block.isScripture && "mos-preach-scr")}>{block.content}</p>
              </section>
            ))}
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
