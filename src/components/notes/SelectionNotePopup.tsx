import { useEffect, useRef, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { Check, FileText, Loader2, Plus, X } from "lucide-react";
import { useStudyNotesV2, type StudyNoteSource } from "@/hooks/useStudyNotesV2";
import { cleanContentForNotes } from "@/lib/cleanContentForNotes";
import { useNavigate } from "react-router-dom";
import { toastSavedToNotes } from "@/lib/savedToNotes";
import "@/styles/app/notes.css";

export interface SelectionPosition { top: number; left: number; }

interface SelectionPopupProps {
  selectedText: string;
  position: SelectionPosition;
  source: StudyNoteSource;
  sourceReference?: string;
  sourceStudyId?: string;
  onClose: () => void;
}

/**
 * Floating "📝 Add to Notes" button shown near a text selection.
 * Opens a modal where the user picks an existing note OR creates a new one.
 */
export function SelectionNotePopup({
  selectedText,
  position,
  source,
  sourceReference,
  sourceStudyId,
  onClose,
}: SelectionPopupProps) {
  const [open, setOpen] = useState(false);
  const popupRef = useRef<HTMLDivElement>(null);

  // Close popup if user clicks outside (but not when modal is open).
  // The host's `onClose` is usually a new function on every render; reading it
  // through a ref keeps this one listener in place, so a host that re-renders
  // on the same mousedown cannot take the listener away before it has run.
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  useEffect(() => {
    if (open) return;
    const handler = (e: MouseEvent) => {
      if (popupRef.current && !popupRef.current.contains(e.target as Node)) {
        onCloseRef.current();
      }
    };
    const id = setTimeout(() => document.addEventListener("mousedown", handler), 0);
    return () => {
      clearTimeout(id);
      document.removeEventListener("mousedown", handler);
    };
  }, [open]);

  return (
    <>
      <div
        ref={popupRef}
        className="mos-notes-pop animate-in fade-in zoom-in-95"
        data-note-pill=""
        style={{ top: position.top, left: position.left }}
      >
        {/* Pressing the pill must not let go of the selection it was raised for. */}
        <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => setOpen(true)}>
          <FileText strokeWidth={1.8} /> Add to Notes
        </button>
      </div>

      <AddToNotesModal
        open={open}
        onOpenChange={(o) => {
          setOpen(o);
          if (!o) onClose();
        }}
        selectedText={selectedText}
        source={source}
        sourceReference={sourceReference}
        sourceStudyId={sourceStudyId}
      />
    </>
  );
}

// ─────────────────────────────────────────────
// Modal (split out so the popup stays small)
// ─────────────────────────────────────────────

export interface AddToNotesModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  selectedText: string;
  source: StudyNoteSource;
  sourceReference?: string;
  sourceStudyId?: string;
}

export function AddToNotesModal({
  open, onOpenChange, selectedText: rawSelectedText, source, sourceReference, sourceStudyId,
}: AddToNotesModalProps) {
  const { notes, createNote, appendToNote } = useStudyNotesV2();
  const navigate = useNavigate();
  const [mode, setMode] = useState<"new" | "existing">("new");
  const [newTitle, setNewTitle] = useState("");
  const [newBody, setNewBody] = useState("");
  const [selectedExistingId, setSelectedExistingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Strip markdown so chat / system content reads cleanly inside notes.
  const selectedText = cleanContentForNotes(rawSelectedText);

  useEffect(() => {
    if (!open) return;
    setMode("new");
    setNewTitle(sourceReference ? `Notes on ${sourceReference}` : "");
    setNewBody(`> ${selectedText}\n\n`);
    setSelectedExistingId(null);
  }, [open, selectedText, sourceReference]);

  const recentNotes = notes.slice(0, 8);

  const handleSave = async () => {
    setSaving(true);
    try {
      if (mode === "existing" && selectedExistingId) {
        const block = `> ${selectedText}${sourceReference ? `\n— ${sourceReference}` : ""}\n`;
        await appendToNote.mutateAsync({ id: selectedExistingId, additionalContent: block });
        const target = notes.find((n) => n.id === selectedExistingId);
        toastSavedToNotes(navigate, { id: selectedExistingId, title: target?.title || "Untitled Note" });
      } else {
        const userBody = cleanContentForNotes(newBody);
        const html = `<blockquote><p>${escapeHtml(selectedText)}</p></blockquote>${
          userBody.trim() && userBody.trim() !== `> ${selectedText}`
            ? `<p>${escapeHtml(userBody).replace(/\n/g, "<br/>")}</p>`
            : ""
        }`;
        const title = newTitle.trim() || (sourceReference ? `Notes on ${sourceReference}` : "Untitled Note");
        const created = await createNote.mutateAsync({
          title,
          content: html,
          source_type: source,
          source_reference: sourceReference,
          source_study_id: sourceStudyId,
        });
        toastSavedToNotes(navigate, { id: created?.id, title });
      }
      onOpenChange(false);
    } catch {
      // toast handled in hook
    } finally {
      setSaving(false);
    }
  };

  // A sheet in the design's language: it rises from the bottom on a phone and
  // sits in the middle of a wider screen. Rendered in a portal, so it carries
  // the design root itself.
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="mx-scrim mx-enter mos-notes-add-scrim" />
        <Dialog.Content
          className="mx mx-sheet mx-enter mos-notes-sheet mos-notes-add"
          aria-describedby={undefined}
          // Focus rests on the sheet itself: not on its close button, and not in a field (which would raise a phone's keyboard).
          onOpenAutoFocus={(e) => { e.preventDefault(); (e.currentTarget as HTMLElement).focus(); }}
        >
          <span className="mx-grip" />
          <div className="mx-sheet-head">
            <div>
              <p className="mx-label">{sourceReference ? `Note on ${sourceReference}` : "Add to Notes"}</p>
              <Dialog.Title asChild><h3>What do you want to keep?</h3></Dialog.Title>
            </div>
            <Dialog.Close className="mx-x" aria-label="Close"><X strokeWidth={2} /></Dialog.Close>
          </div>

          {/* Selected text preview */}
          <p className="mos-notes-quote">“{selectedText}”</p>

          {/* Mode tabs */}
          <div className="mx-seg" role="group" aria-label="Where to keep it">
            <button type="button" aria-pressed={mode === "new"} onClick={() => setMode("new")}>
              <Plus strokeWidth={2} /> Create new note
            </button>
            <button type="button" aria-pressed={mode === "existing"} onClick={() => setMode("existing")} disabled={recentNotes.length === 0}>
              Add to existing
            </button>
          </div>

          {mode === "new" ? (
            <>
              <label className="mos-notes-f">
                <span className="mx-label">Title</span>
                <input className="mx-field" value={newTitle} onChange={(e) => setNewTitle(e.target.value)} placeholder="Note title" />
              </label>
              <label className="mos-notes-f">
                <span className="mx-label">Your thoughts (optional)</span>
                <textarea className="mx-field" value={newBody} onChange={(e) => setNewBody(e.target.value)} rows={5} />
              </label>
            </>
          ) : (
            <div className="mos-notes-picks">
              {recentNotes.map((n) => (
                <button key={n.id} type="button" className="mos-notes-pick" aria-pressed={selectedExistingId === n.id} onClick={() => setSelectedExistingId(n.id)}>
                  <span>
                    <strong>{n.title || "Untitled Note"}</strong>
                    {n.source_reference && <em>{n.source_reference}</em>}
                  </span>
                  {selectedExistingId === n.id && <Check strokeWidth={2} />}
                </button>
              ))}
            </div>
          )}

          <div className="mx-row">
            <button type="button" className="mx-btn mx-wide" onClick={handleSave} disabled={saving || (mode === "existing" && !selectedExistingId)}>
              {saving ? <Loader2 className="mos-notes-spin" strokeWidth={2} /> : null}
              Save to Notes
            </button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function escapeHtml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

// ─────────────────────────────────────────────
// Hook: text selection tracker (for any container)
// ─────────────────────────────────────────────

export interface CapturedSelection {
  text: string;
  position: SelectionPosition;
}

export function useContainerSelection(containerRef: React.RefObject<HTMLElement>) {
  const [selection, setSelection] = useState<CapturedSelection | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const handleMouseUp = (e: Event) => {
      // Letting go of the "Add to Notes" pill is a press on the pill, not a new
      // selection. Where a host clears the browser's selection on mousedown (the
      // Study Engine's highlight bar does), re-reading it here took the pill and
      // the sheet it had just opened away again.
      if (e.target instanceof Element && e.target.closest("[data-note-pill]")) return;
      // small delay so browser finalizes the selection
      setTimeout(() => {
        const sel = window.getSelection();
        if (!sel || sel.isCollapsed) { setSelection(null); return; }
        const text = sel.toString().trim();
        if (text.length < 4) { setSelection(null); return; }

        const range = sel.getRangeAt(0);
        // Confirm selection lies within our container
        if (!container.contains(range.commonAncestorContainer)) { setSelection(null); return; }

        const rect = range.getBoundingClientRect();
        setSelection({
          text,
          position: {
            top: Math.max(rect.top + window.scrollY - 44, 8),
            left: Math.min(rect.left + rect.width / 2 - 70 + window.scrollX, window.innerWidth - 180),
          },
        });
      }, 10);
    };

    container.addEventListener("mouseup", handleMouseUp);
    container.addEventListener("touchend", handleMouseUp);
    return () => {
      container.removeEventListener("mouseup", handleMouseUp);
      container.removeEventListener("touchend", handleMouseUp);
    };
  }, [containerRef]);

  const clear = () => {
    setSelection(null);
    window.getSelection()?.removeAllRanges();
  };

  return { selection, clear };
}
