import { Highlighter, StickyNote, Copy, Share2, Flame } from "lucide-react";
import type { SelectionPosition } from "@/components/notes/SelectionNotePopup";

interface Props {
  /** Where the selection is on screen. The bar docks at the foot of the page now, so this is not used to place it. */
  position?: SelectionPosition;
  /** The verse the selection starts in, e.g. "15:5". */
  label?: string | null;
  onHighlight: () => void;
  onAddNote: () => void;
  onCopy: () => void;
  onShare: () => void;
  onStudy: () => void;
}

/**
 * The action bar for a text selection in the Reader: Highlight, Note, Copy,
 * Share, Study. It docks at the foot of the reading column, clear of the
 * system's own selection menu.
 */
export function VerseSelectionToolbar({ label, onHighlight, onAddNote, onCopy, onShare, onStudy }: Props) {
  return (
    // mousedown is swallowed so pressing a button does not drop the selection it acts on
    <div className="mx-selbar" onMouseDown={(e) => e.preventDefault()}>
      <div role="toolbar" aria-label="Selected text">
        {label && <span className="mx-ref">{label}</span>}
        <button type="button" onClick={onHighlight} title="Highlight" aria-label="Highlight"><Highlighter />Highlight</button>
        <button type="button" onClick={onAddNote} title="Add Note" aria-label="Add Note"><StickyNote />Note</button>
        <button type="button" onClick={onCopy} title="Copy" aria-label="Copy"><Copy />Copy</button>
        <button type="button" onClick={onShare} title="Share" aria-label="Share"><Share2 />Share</button>
        <button type="button" className="mx-go" onClick={onStudy} title="Study This" aria-label="Study This"><Flame />Study</button>
      </div>
    </div>
  );
}
