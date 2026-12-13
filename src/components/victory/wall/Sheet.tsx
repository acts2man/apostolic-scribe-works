import { useEffect, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { isNight } from "@/lib/victoryWall";

/**
 * Sheets and the watch are drawn on <body>, not inside the page: index.css animates
 * every `main > *` with a transform that persists, and a transformed ancestor would
 * make `position: fixed` relative to the page instead of the screen.
 */
export function Layer({ children }: { children: ReactNode }) {
  return createPortal(
    <div className="mx vic-app mos-wall-portal" data-time={isNight(new Date()) ? "night" : "day"}>{children}</div>,
    document.body,
  );
}

/** The design's sheet: rises from the bottom on a phone, a centred dialog from 960px. */
export function Sheet({ label, eyebrow, title, onClose, children, michael = false }: {
  label: string; eyebrow?: string; title?: ReactNode; onClose: () => void; children: ReactNode; michael?: boolean;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = prev; };
  }, [onClose]);
  return (
    <Layer>
      <div className={`vic-scrim vic-enter${michael ? " vic-light" : ""}`} onClick={onClose} />
      <div className={`vic-sheet vic-enter${michael ? " vic-michael" : ""}`} role="dialog" aria-modal="true" aria-label={label}>
        <span className="vic-grip" />
        {(eyebrow || title) && (
          <div className="vic-sheet-head">
            <div>{eyebrow && <p className="vic-label">{eyebrow}</p>}{title && <h3>{title}</h3>}</div>
            <button type="button" className="vic-x" onClick={onClose} aria-label="Close"><X /></button>
          </div>
        )}
        {children}
      </div>
    </Layer>
  );
}

/** Renders "**bold**" spans from the plain-word sentences in victoryWall.ts. */
export function Rich({ text }: { text: string }) {
  return <>{text.split(/(\*\*[^*]+\*\*)/g).map((p, i) => (p.startsWith("**") ? <b key={i}>{p.slice(2, -2)}</b> : <span key={i}>{p}</span>))}</>;
}
