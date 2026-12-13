import { useState, useEffect, useRef, useCallback } from "react";
import { StickyNote } from "lucide-react";
import MicButton from "@/components/ui/MicButton";
import type { HighlightColor } from "@/hooks/useStudyNotes";

/** The four marks a line of a study can carry. */
const COLORS: { id: HighlightColor; label: string }[] = [
  { id: "gold", label: "Revelation" },
  { id: "blue", label: "Doctrine" },
  { id: "green", label: "Application" },
  { id: "red", label: "Conviction" },
];

interface HighlightPopupProps {
  selectedText: string;
  position: { x: number; y: number };
  onHighlight: (color: HighlightColor) => void;
  onAddNote: (color: HighlightColor) => void;
  onClose: () => void;
}

export function HighlightPopup({ selectedText, position, onHighlight, onAddNote, onClose }: HighlightPopupProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose();
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [onClose]);

  return (
    <div
      ref={ref}
      className="mx mos-hl"
      style={{ left: position.x, top: position.y - 8, transform: "translate(-50%, -100%)" }}
      role="dialog"
      aria-label="Mark this"
    >
      <div className="mos-hl-box">
        <div className="mx-markbar">
          {COLORS.map((c) => (
            <button key={c.id} type="button" className="mx-chip mx-sm" data-mk={c.id} onClick={() => onHighlight(c.id)} title={c.label}>
              {c.label}
            </button>
          ))}
        </div>
        <button type="button" className="mx-quiet" onClick={() => onAddNote("gold")}>
          <StickyNote /> Add Note
        </button>
      </div>
    </div>
  );
}

/* ─── Note Input Panel ─── */
interface NoteInputProps {
  highlightedText: string;
  highlightColor: HighlightColor;
  onSave: (content: string, color: HighlightColor) => void;
  onCancel: () => void;
}

export function NoteInput({ highlightedText, highlightColor, onSave, onCancel }: NoteInputProps) {
  const [content, setContent] = useState("");
  const [color, setColor] = useState(highlightColor);

  return (
    <div className="mos-hl-note" data-mk={color}>
      {/* Quoted text */}
      {highlightedText && (
        <blockquote>
          “{highlightedText.slice(0, 120)}{highlightedText.length > 120 ? "…" : ""}”
        </blockquote>
      )}

      {/* Which mark */}
      <div className="mx-markbar" role="group" aria-label="Mark">
        {COLORS.map((c) => (
          <button key={c.id} type="button" className="mx-chip mx-sm" data-mk={c.id} aria-pressed={color === c.id} onClick={() => setColor(c.id)}>
            {c.label}
          </button>
        ))}
      </div>

      <div className="mos-hl-field">
        <textarea
          className="mx-field"
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="What are you seeing?"
          autoFocus
        />
        <MicButton
          onTranscript={(t) => setContent(prev => prev ? prev + " " + t : t)}
          size="sm"
        />
      </div>

      <div className="mos-hl-acts">
        <button type="button" className="mx-btn mx-ghost" onClick={onCancel}>Cancel</button>
        <button
          type="button"
          className="mx-btn"
          onClick={() => { if (content.trim()) onSave(content.trim(), color); }}
          disabled={!content.trim()}
        >
          Save Note
        </button>
      </div>
    </div>
  );
}

/* ─── useTextSelection hook ─── */
export function useTextSelection(containerRef: React.RefObject<HTMLElement | null>) {
  const [selection, setSelection] = useState<{ text: string; position: { x: number; y: number } } | null>(null);

  const handleMouseUp = useCallback(() => {
    const sel = window.getSelection();
    if (!sel || sel.isCollapsed || !sel.toString().trim()) {
      // Don't clear immediately — let popup click handlers fire first
      return;
    }

    const text = sel.toString().trim();
    if (text.length < 3) return;

    const range = sel.getRangeAt(0);
    const rect = range.getBoundingClientRect();

    setSelection({
      text,
      position: { x: rect.left + rect.width / 2, y: rect.top },
    });
  }, []);

  const clearSelection = useCallback(() => {
    setSelection(null);
    window.getSelection()?.removeAllRanges();
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    el.addEventListener("mouseup", handleMouseUp);
    return () => el.removeEventListener("mouseup", handleMouseUp);
  }, [containerRef, handleMouseUp]);

  return { selection, clearSelection };
}
