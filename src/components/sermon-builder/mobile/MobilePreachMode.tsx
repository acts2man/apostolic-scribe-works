import { useEffect, useRef, useState } from "react";
import { X, ChevronLeft, ChevronRight } from "lucide-react";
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
  const [showChrome, setShowChrome] = useState(true);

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

  // Lock scroll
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
      className="fixed inset-0 z-[80] bg-black text-white flex flex-col"
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
      onClick={() => setShowChrome((s) => !s)}
    >
      {/* Top chrome */}
      <div
        className={cn(
          "absolute top-0 left-0 right-0 z-10 px-4 transition-opacity duration-200",
          showChrome ? "opacity-100" : "opacity-0 pointer-events-none"
        )}
        style={{ paddingTop: "calc(env(safe-area-inset-top) + 12px)" }}
      >
        <div className="flex items-center justify-between">
          <p className="text-xs font-bold tracking-[0.2em] uppercase text-amber-400 truncate">
            {current?.label || title || "Message"}
          </p>
          <button
            onClick={(e) => {
              e.stopPropagation();
              onClose();
            }}
            className="p-2 -mr-2 rounded-full text-white/80 hover:text-white"
            aria-label="Close preach mode"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Section content */}
      <div className="flex-1 overflow-y-auto px-6 py-20 flex">
        <div className="max-w-2xl w-full mx-auto self-center">
          {!current ? (
            <p className="text-center text-white/60 text-lg">
              No content to preach yet.
            </p>
          ) : current.contentHtml ? (
            <div
              className="text-white"
              style={{ fontSize: "24px", lineHeight: 1.55, fontWeight: 400 }}
              dangerouslySetInnerHTML={{ __html: current.contentHtml }}
            />
          ) : (
            <div
              className="text-white whitespace-pre-wrap"
              style={{ fontSize: "24px", lineHeight: 1.55, fontWeight: 400 }}
            >
              {current.content}
            </div>
          )}
        </div>
      </div>

      {/* Bottom chrome — progress dots + tap-area arrows */}
      <div
        className={cn(
          "absolute bottom-0 left-0 right-0 z-10 px-4 transition-opacity duration-200",
          showChrome ? "opacity-100" : "opacity-0 pointer-events-none"
        )}
        style={{ paddingBottom: "calc(env(safe-area-inset-bottom) + 16px)" }}
      >
        <div className="flex items-center justify-between gap-3">
          <button
            onClick={(e) => {
              e.stopPropagation();
              goPrev();
            }}
            disabled={safeIndex === 0}
            className="p-3 rounded-full bg-white/10 disabled:opacity-30"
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
                  i === safeIndex ? "w-2.5 h-2.5 bg-amber-400" : "w-1.5 h-1.5 bg-white/40"
                )}
              />
            ))}
          </div>

          <button
            onClick={(e) => {
              e.stopPropagation();
              goNext();
            }}
            disabled={safeIndex >= total - 1}
            className="p-3 rounded-full bg-white/10 disabled:opacity-30"
            aria-label="Next section"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>
      </div>
    </div>
  );
}
