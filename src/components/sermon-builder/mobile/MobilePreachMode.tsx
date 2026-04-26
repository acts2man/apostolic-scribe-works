import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import type { DraftSection } from "@/components/sermon-builder/workspace/DraftCanvas";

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

  return (
    <div
      className="fixed inset-0 z-[80] bg-background text-foreground flex flex-col"
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
    >
      {/* Top bar — clean, light */}
      <header
        className="shrink-0 flex items-center justify-between px-4 py-3 border-b border-border/30 bg-card/60 backdrop-blur-sm"
        style={{ paddingTop: "calc(env(safe-area-inset-top) + 12px)" }}
      >
        <button
          onClick={onClose}
          className="text-sm font-medium text-foreground/80 px-2 py-1 -ml-2 active:opacity-60"
          aria-label="Back"
        >
          ← Back
        </button>
        <p className="flex-1 min-w-0 text-sm font-semibold text-foreground text-center truncate px-2">
          {current?.label || title || "Message"}
        </p>
        <span className="w-12 text-right text-[11px] text-muted-foreground tabular-nums">
          {total > 0 ? `${safeIndex + 1}/${total}` : ""}
        </span>
      </header>

      {/* Section content — full width, light reading view */}
      <div className="flex-1 overflow-y-auto">
        <article
          className="pt-6 pb-32"
          style={{ paddingLeft: 16, paddingRight: 16, maxWidth: "100%" }}
        >
          {!current ? (
            <p className="text-center text-muted-foreground text-base mt-16">
              No content to preach yet.
            </p>
          ) : (
            <>
              {/* Section label — small gold caps with 8px gap below */}
              <p
                className="text-[11px] font-bold tracking-[0.2em] uppercase text-accent"
                style={{ marginBottom: 8 }}
              >
                {current.label}
              </p>

              {/* Content — large readable text, markdown rendered */}
              {current.contentHtml ? (
                <div
                  className="text-foreground prose prose-base max-w-none
                    prose-headings:font-bold prose-headings:text-foreground prose-headings:tracking-tight
                    prose-h1:text-3xl prose-h1:mt-0 prose-h1:mb-4
                    prose-h2:text-2xl prose-h2:mt-5 prose-h2:mb-3
                    prose-h3:text-lg prose-h3:mt-4 prose-h3:mb-2
                    prose-p:my-3 prose-p:leading-[1.55]
                    prose-strong:text-foreground prose-em:text-foreground/90
                    prose-hr:border-border/40 prose-hr:my-5"
                  style={{ fontSize: "20px", lineHeight: 1.55 }}
                  dangerouslySetInnerHTML={{ __html: current.contentHtml }}
                />
              ) : (
                <div
                  className="text-foreground prose prose-base max-w-none
                    prose-headings:font-bold prose-headings:text-foreground prose-headings:tracking-tight
                    prose-h1:text-3xl prose-h1:mt-0 prose-h1:mb-4
                    prose-h2:text-2xl prose-h2:mt-5 prose-h2:mb-3
                    prose-h3:text-lg prose-h3:mt-4 prose-h3:mb-2
                    prose-p:my-3 prose-p:leading-[1.55]
                    prose-strong:text-foreground prose-em:text-foreground/90
                    prose-hr:border-border/40 prose-hr:my-5"
                  style={{ fontSize: "20px", lineHeight: 1.55 }}
                >
                  <ReactMarkdown>{current.content}</ReactMarkdown>
                </div>
              )}
            </>
          )}
        </article>
      </div>

      {/* Bottom navigation — clean light bar */}
      <div
        className="shrink-0 border-t border-border/30 bg-card/60 backdrop-blur-sm px-4 py-3"
        style={{ paddingBottom: "calc(env(safe-area-inset-bottom) + 12px)" }}
      >
        <div className="flex items-center justify-between gap-3">
          <button
            onClick={goPrev}
            disabled={safeIndex === 0}
            className="p-3 rounded-full bg-muted/60 text-foreground disabled:opacity-30 active:scale-95 transition-transform"
            aria-label="Previous section"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>

          <div className="flex items-center gap-1.5">
            {visible.map((s, i) => (
              <span
                key={s.id}
                className={cn(
                  "rounded-full transition-all",
                  i === safeIndex
                    ? "w-2.5 h-2.5 bg-accent"
                    : "w-1.5 h-1.5 bg-muted-foreground/40"
                )}
              />
            ))}
          </div>

          <button
            onClick={goNext}
            disabled={safeIndex >= total - 1}
            className="p-3 rounded-full bg-muted/60 text-foreground disabled:opacity-30 active:scale-95 transition-transform"
            aria-label="Next section"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>
      </div>
    </div>
  );
}
