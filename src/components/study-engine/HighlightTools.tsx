import { useState, useEffect, useRef, useCallback } from "react";
import { Highlighter, StickyNote, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import MicButton from "@/components/ui/MicButton";
import type { HighlightColor } from "@/hooks/useStudyNotes";

const COLORS: { id: HighlightColor; label: string; bg: string; ring: string }[] = [
  { id: "gold", label: "Revelation", bg: "bg-amber-400/20", ring: "ring-amber-400/50" },
  { id: "blue", label: "Doctrine", bg: "bg-blue-400/20", ring: "ring-blue-400/50" },
  { id: "green", label: "Application", bg: "bg-emerald-400/20", ring: "ring-emerald-400/50" },
  { id: "red", label: "Conviction", bg: "bg-red-400/20", ring: "ring-red-400/50" },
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
      className="fixed z-50 animate-in fade-in zoom-in-95 duration-150"
      style={{ left: position.x, top: position.y - 8, transform: "translate(-50%, -100%)" }}
    >
      <div className="bg-card border border-border/60 rounded-xl shadow-elevated p-2.5 space-y-2 min-w-[180px]">
        {/* Color Choices */}
        <div className="flex items-center gap-1.5">
          {COLORS.map((c) => (
            <button
              key={c.id}
              onClick={() => onHighlight(c.id)}
              title={c.label}
              className={`h-6 w-6 rounded-lg ${c.bg} ring-1 ${c.ring} hover:scale-110 transition-transform`}
            />
          ))}
        </div>

        <div className="flex gap-1.5">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onAddNote("gold")}
            className="flex-1 text-[10px] h-7 rounded-lg gap-1 text-muted-foreground hover:text-foreground"
          >
            <StickyNote className="h-3 w-3" /> Add Note
          </Button>
        </div>
      </div>
      {/* Arrow */}
      <div className="flex justify-center">
        <div className="w-2.5 h-2.5 bg-card border-r border-b border-border/60 rotate-45 -mt-[5px]" />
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

const COLOR_BG: Record<HighlightColor, string> = {
  gold: "bg-amber-400/10 border-amber-400/20",
  blue: "bg-blue-400/10 border-blue-400/20",
  green: "bg-emerald-400/10 border-emerald-400/20",
  red: "bg-red-400/10 border-red-400/20",
};

export function NoteInput({ highlightedText, highlightColor, onSave, onCancel }: NoteInputProps) {
  const [content, setContent] = useState("");
  const [color, setColor] = useState(highlightColor);

  return (
    <div className="animate-in slide-in-from-top-2 fade-in duration-200 border border-border/40 rounded-xl bg-card p-4 space-y-3 shadow-card">
      {/* Quoted text */}
      {highlightedText && (
        <div className={`text-xs italic text-foreground/60 p-2.5 rounded-lg border ${COLOR_BG[color]}`}>
          "{highlightedText.slice(0, 120)}{highlightedText.length > 120 ? "…" : ""}"
        </div>
      )}

      {/* Color selector */}
      <div className="flex items-center gap-1.5">
        {COLORS.map((c) => (
          <button
            key={c.id}
            onClick={() => setColor(c.id)}
            className={`h-5 w-5 rounded-md ${c.bg} ring-1 ${c.ring} transition-transform ${color === c.id ? "scale-125 ring-2" : "hover:scale-110"}`}
          />
        ))}
        <span className="text-[10px] text-muted-foreground/50 ml-1">{COLORS.find(c => c.id === color)?.label}</span>
      </div>

      <div className="relative">
        <Textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="What are you seeing?"
          className="min-h-[70px] text-sm resize-none border-border/40 rounded-xl pr-10"
          autoFocus
        />
        <MicButton
          onTranscript={(t) => setContent(prev => prev ? prev + " " + t : t)}
          className="absolute right-2 top-2"
          size="sm"
        />
      </div>

      <div className="flex justify-end gap-2">
        <Button variant="ghost" size="sm" onClick={onCancel} className="text-xs h-7 rounded-lg">Cancel</Button>
        <Button
          size="sm"
          onClick={() => { if (content.trim()) onSave(content.trim(), color); }}
          disabled={!content.trim()}
          className="text-xs h-7 rounded-lg bg-accent hover:bg-accent/90 text-accent-foreground"
        >
          Save Note
        </Button>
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
