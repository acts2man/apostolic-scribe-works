import { useEffect, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

interface BuilderSheetProps {
  open: boolean;
  onClose: () => void;
  /** What a screen reader calls the sheet. */
  label: string;
  /** Small line above the title. */
  eyebrow?: ReactNode;
  title: ReactNode;
  /** The serif number beside the title (a section's place in the message). */
  n?: string;
  children?: ReactNode;
  /**
   * Keep the contents mounted while the sheet is closed. The Message Assistant
   * needs this on a phone: its thread, its edit memory and a recording in
   * progress all live in the panel, and would be lost if it unmounted.
   */
  keepMounted?: boolean;
  className?: string;
}

/** Sheets that are open, oldest first. Only the last one answers the keyboard. */
const openSheets: symbol[] = [];

const FOCUSABLE =
  'button:not([disabled]), [href], input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"]), [contenteditable="true"]';

/**
 * The design's sheet: it rises from the bottom on a phone and sits centred on a
 * wider screen. Rendered in a portal, outside the page's `.mx` root (the page
 * root carries an entrance animation, which would otherwise pin a fixed sheet to
 * the page instead of the screen), so the wrapper carries `mx` itself.
 */
export default function BuilderSheet({
  open, onClose, label, eyebrow, title, n, children, keepMounted = false, className,
}: BuilderSheetProps) {
  const sheetRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    const id = Symbol("sheet");
    openSheets.push(id);
    const returnTo = document.activeElement as HTMLElement | null;
    const sheet = sheetRef.current;
    sheet?.focus({ preventScroll: true });

    const onKey = (e: KeyboardEvent) => {
      if (openSheets[openSheets.length - 1] !== id || !sheet) return;
      if (e.key === "Escape") {
        // A recording in progress owns Escape (it discards the take).
        if (sheet.querySelector('[aria-label="Discard recording"]')) return;
        e.stopPropagation();
        onCloseRef.current();
        return;
      }
      if (e.key !== "Tab") return;
      const items = Array.from(sheet.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((el) => el.offsetParent !== null);
      if (items.length === 0) { e.preventDefault(); return; }
      const first = items[0], last = items[items.length - 1];
      const active = document.activeElement as HTMLElement | null;
      if (e.shiftKey && (active === first || active === sheet)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && active === last) { e.preventDefault(); first.focus(); }
      else if (active && !sheet.contains(active)) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      const at = openSheets.indexOf(id);
      if (at >= 0) openSheets.splice(at, 1);
      if (returnTo && document.contains(returnTo)) returnTo.focus({ preventScroll: true });
    };
  }, [open]);

  if (!open && !keepMounted) return null;
  if (typeof document === "undefined") return null;

  return createPortal(
    <div className="mx mos-builder-layer" hidden={!open}>
      <button type="button" className="mx-scrim mx-enter" aria-label="Close" tabIndex={-1} onClick={onClose} />
      <div ref={sheetRef} className={cn("mx-sheet mx-enter", className)} role="dialog" aria-modal="true" aria-label={label} tabIndex={-1}>
        <span className="mx-grip" />
        <div className="mx-sheet-head">
          {n && <span className="mx-n">{n}</span>}
          <div>
            {eyebrow && <p className="mx-label">{eyebrow}</p>}
            <h3>{title}</h3>
          </div>
          <button type="button" className="mx-x" aria-label="Close" onClick={onClose}><X strokeWidth={2} /></button>
        </div>
        {children}
      </div>
    </div>,
    document.body,
  );
}
