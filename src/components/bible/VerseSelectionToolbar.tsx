import { Highlighter, StickyNote, Copy, Share2, BookOpen } from "lucide-react";
import { cn } from "@/lib/utils";
import type { SelectionPosition } from "@/components/notes/SelectionNotePopup";

interface Props {
  position: SelectionPosition;
  onHighlight: () => void;
  onAddNote: () => void;
  onCopy: () => void;
  onShare: () => void;
  onStudy: () => void;
}

/**
 * Floating context toolbar shown above a Bible text selection.
 * YouVersion-style pill of quick actions.
 */
export function VerseSelectionToolbar({
  position, onHighlight, onAddNote, onCopy, onShare, onStudy,
}: Props) {
  return (
    <div
      className="fixed z-[60] animate-in fade-in zoom-in-95 duration-150"
      style={{ top: position.top, left: position.left }}
    >
      <div className="flex items-center gap-0.5 rounded-full bg-popover border border-border shadow-elevated px-1 py-1">
        <ToolbarButton onClick={onHighlight} label="Highlight">
          <Highlighter className="h-4 w-4 text-yellow-500" />
        </ToolbarButton>
        <ToolbarButton onClick={onAddNote} label="Add Note">
          <StickyNote className="h-4 w-4 text-accent" />
        </ToolbarButton>
        <ToolbarButton onClick={onCopy} label="Copy">
          <Copy className="h-4 w-4 text-muted-foreground" />
        </ToolbarButton>
        <ToolbarButton onClick={onShare} label="Share">
          <Share2 className="h-4 w-4 text-muted-foreground" />
        </ToolbarButton>
        <div className="w-px h-5 bg-border mx-0.5" />
        <ToolbarButton onClick={onStudy} label="Study This" wide>
          <BookOpen className="h-4 w-4 text-accent" />
          <span className="text-[11px] font-semibold text-foreground pr-1.5">Study</span>
        </ToolbarButton>
      </div>
    </div>
  );
}

function ToolbarButton({
  onClick, label, children, wide,
}: { onClick: () => void; label: string; children: React.ReactNode; wide?: boolean }) {
  return (
    <button
      onClick={onClick}
      title={label}
      aria-label={label}
      className={cn(
        "flex items-center gap-1 rounded-full hover:bg-muted transition-colors",
        wide ? "px-2 h-8" : "h-8 w-8 justify-center"
      )}
    >
      {children}
    </button>
  );
}
