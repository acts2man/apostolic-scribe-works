import { safeHtml } from "@/lib/safeHtml";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import ReactMarkdown from "react-markdown";
import { ArrowLeft, ChevronLeft, ChevronRight } from "lucide-react";
import type { DraftSection } from "@/components/sermon-builder/workspace/DraftCanvas";
import "@/styles/app/preach.css";

interface MobilePreachModeProps {
  title: string;
  sections: DraftSection[];
  onClose: () => void;
}

export default function MobilePreachMode({
  title,
  sections,
  onClose,
}: MobilePreachModeProps) {
  const visible = sections.filter(
    (s) => s.visible && !s.suppressed && (s.content || s.contentHtml)
  );

  const [index, setIndex] = useState(0);

  const total = visible.length;
  const safeIndex = total === 0 ? 0 : Math.min(index, total - 1);
  const current = visible[safeIndex];

  // Touch swipe handling
  const startX = useRef<number | null>(null);
  const startY = useRef<number | null>(null);

  const goPrev = () => setIndex((i) => Math.max(0, i - 1));
  const goNext = () => setIndex((i) => Math.min(total - 1, i + 1));

  const onTouchStart = (e: React.TouchEvent) => {
    startX.current = e.touches[0].clientX;
    startY.current = e.touches[0].clientY;
  };
  const onTouchEnd = (e: React.TouchEvent) => {
    if (startX.current == null || startY.current == null) return;
    const dx = e.changedTouches[0].clientX - startX.current;
    const dy = e.changedTouches[0].clientY - startY.current;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) {
      if (dx < 0) goNext();
      else goPrev();
    }
    startX.current = null;
    startY.current = null;
  };

  // Lock scroll on body
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  // Keyboard navigation
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") goNext();
      else if (e.key === "ArrowLeft") goPrev();
      else if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [total]);

  // A full-screen layer, placed on <body> so it covers the whole window wherever it is rendered.
  return createPortal(
    <div
      className="mx mx-npage mx-rpage mx-enter mos-preach"
      role="dialog"
      aria-modal="true"
      aria-label="Read section by section"
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
    >
      {/* Bar: back · the section you are on · where you are */}
      <div className="mx-nbar">
        <button type="button" className="mx-bk" onClick={onClose} aria-label="Back">
          <ArrowLeft strokeWidth={2} />
          <span>Back</span>
        </button>
        <span className="mx-sp" />
        <span className="mx-ttl">{current?.label || title || "Message"}</span>
        <span className="mx-sp" />
        <span className="mx-sv">{total > 0 ? `${safeIndex + 1}/${total}` : ""}</span>
      </div>

      {/* The section. Keyed by position so each one opens at its top. */}
      <div className="mx-nscroll" key={safeIndex}>
        <div className="mx-nsheet">
          {!current ? (
            <p className="mos-preach-empty">No content to preach yet.</p>
          ) : current.contentHtml ? (
            <div
              className="mx-nbody mx-rbody"
              dangerouslySetInnerHTML={{ __html: safeHtml(current.contentHtml) }}
            />
          ) : (
            <div className="mx-nbody mx-rbody">
              <ReactMarkdown>{current.content}</ReactMarkdown>
            </div>
          )}
        </div>
      </div>

      {/* Previous / Next (swipe and the arrow keys do the same) */}
      <div className="mx-rnav">
        <button
          type="button"
          className="mx-btn mx-ghost"
          onClick={goPrev}
          disabled={safeIndex === 0}
          aria-label="Previous section"
        >
          <ChevronLeft strokeWidth={2} /> Previous
        </button>
        <button
          type="button"
          className="mx-btn"
          onClick={goNext}
          disabled={safeIndex >= total - 1}
          aria-label="Next section"
        >
          Next <ChevronRight strokeWidth={2} />
        </button>
      </div>
    </div>,
    document.body,
  );
}
