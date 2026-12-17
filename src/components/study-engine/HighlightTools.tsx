import { useState, useEffect, useRef, useCallback } from "react";
import { FileText, MessageSquarePlus } from "lucide-react";
import MicButton from "@/components/ui/MicButton";
import type { HighlightColor } from "@/hooks/useStudyNotes";

/**
 * The four marks a line of a study can carry. A mark is a label and a colour:
 * it files the line under My highlights (the panel in the Study Engine), where
 * marks can be read back and filtered by kind. It does not put anything on the
 * Notes page; "Add to Notes" does that.
 */
export const MARKS: { id: HighlightColor; label: string; hint: string }[] = [
  { id: "gold", label: "Revelation", hint: "Something God opened to you: a truth you had not seen before." },
  { id: "blue", label: "Doctrine", hint: "A teaching the Word establishes, to hold and to teach." },
  { id: "green", label: "Application", hint: "Something to live or do: where this meets everyday life." },
  { id: "red", label: "Conviction", hint: "Something that searched you: a place to pray, repent or change." },
];
const COLORS = MARKS;

interface HighlightPopupProps {
  selectedText: string;
  position: { x: number; y: number };
  onHighlight: (color: HighlightColor) => void;
  onAddNote: (color: HighlightColor) => void;
  /** Opens the Add to Notes sheet for the selection (the Notes page). */
  onAddToNotes?: () => void;
  onClose: () => void;
}

const DEFAULT_HINT = "Mark it, and it is kept in My highlights. Add to Notes puts it on your Notes page.";

export function HighlightPopup({ selectedText, position, onHighlight, onAddNote, onAddToNotes, onClose }: HighlightPopupProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [hint, setHint] = useState<string>(DEFAULT_HINT);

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
        <div className="mx-markbar" onMouseLeave={() => setHint(DEFAULT_HINT)}>
          {COLORS.map((c) => (
            <button
              key={c.id}
              type="button"
              className="mx-chip mx-sm"
              data-mk={c.id}
              onClick={() => onHighlight(c.id)}
              onMouseEnter={() => setHint(`${c.label}: ${c.hint}`)}
              onFocus={() => setHint(`${c.label}: ${c.hint}`)}
              title={`${c.label}: ${c.hint}`}
            >
              {c.label}
            </button>
          ))}
        </div>
        <p className="mos-hl-hint" aria-live="polite">{hint}</p>
        <div className="mos-hl-row">
          <button
            type="button"
            className="mx-quiet"
            onClick={() => onAddNote("gold")}
            title="Mark it and write what you see. Kept in My highlights."
          >
            <MessageSquarePlus /> Mark with a comment
          </button>
          {onAddToNotes && (
            <button
              type="button"
              className="mos-hl-tonotes"
              onMouseDown={(e) => e.preventDefault()}
              onClick={onAddToNotes}
              title="Keep this passage on your Notes page"
            >
              <FileText /> Add to Notes
            </button>
          )}
        </div>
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
          <button key={c.id} type="button" className="mx-chip mx-sm" data-mk={c.id} aria-pressed={color === c.id} onClick={() => setColor(c.id)} title={`${c.label}: ${c.hint}`}>
            {c.label}
          </button>
        ))}
      </div>

      <p className="mos-hl-hint">{MARKS.find((m) => m.id === color)?.label}: {MARKS.find((m) => m.id === color)?.hint} Kept in My highlights.</p>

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
          Save to My highlights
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
