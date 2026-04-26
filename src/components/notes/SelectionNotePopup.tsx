import { useEffect, useRef, useState } from "react";
import { StickyNote, Plus, Loader2, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useStudyNotesV2, type StudyNoteSource } from "@/hooks/useStudyNotesV2";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { cleanContentForNotes } from "@/lib/cleanContentForNotes";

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

  // Close popup if user clicks outside (but not when modal is open)
  useEffect(() => {
    if (open) return;
    const handler = (e: MouseEvent) => {
      if (popupRef.current && !popupRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    const id = setTimeout(() => document.addEventListener("mousedown", handler), 0);
    return () => {
      clearTimeout(id);
      document.removeEventListener("mousedown", handler);
    };
  }, [onClose, open]);

  return (
    <>
      <div
        ref={popupRef}
        className="fixed z-[60] animate-in fade-in zoom-in-95"
        style={{ top: position.top, left: position.left }}
      >
        <Button
          size="sm"
          onClick={() => setOpen(true)}
          className="h-8 gap-1.5 px-3 text-xs bg-primary text-primary-foreground hover:bg-primary/90 shadow-lg"
        >
          <StickyNote className="h-3.5 w-3.5 text-accent" /> Add to Notes
        </Button>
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
      } else {
        const userBody = cleanContentForNotes(newBody);
        const html = `<blockquote><p>${escapeHtml(selectedText)}</p></blockquote>${
          userBody.trim() && userBody.trim() !== `> ${selectedText}`
            ? `<p>${escapeHtml(userBody).replace(/\n/g, "<br/>")}</p>`
            : ""
        }`;
        await createNote.mutateAsync({
          title: newTitle.trim() || (sourceReference ? `Notes on ${sourceReference}` : "Untitled Note"),
          content: html,
          source_type: source,
          source_reference: sourceReference,
          source_study_id: sourceStudyId,
        });
      }
      toast.success("Added to Notes", {
        icon: <Check className="h-4 w-4 text-accent" />,
      });
      onOpenChange(false);
    } catch {
      // toast handled in hook
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-display flex items-center gap-2 text-base">
            <StickyNote className="h-4 w-4 text-accent" /> Add to Notes
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Selected text preview */}
          <div className="rounded-lg border border-accent/30 bg-accent/5 px-3 py-2.5">
            <p className="text-[10px] uppercase tracking-wider text-accent/70 font-medium mb-1">
              Selected text {sourceReference ? `· ${sourceReference}` : ""}
            </p>
            <p className="text-sm italic text-foreground/85 line-clamp-4">"{selectedText}"</p>
          </div>

          {/* Mode tabs */}
          <div className="flex gap-1.5 rounded-lg bg-muted p-1">
            <button
              onClick={() => setMode("new")}
              className={cn(
                "flex-1 text-xs font-medium px-3 py-1.5 rounded-md transition-colors",
                mode === "new" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
              )}
            >
              <Plus className="h-3 w-3 inline mr-1" /> Create new note
            </button>
            <button
              onClick={() => setMode("existing")}
              disabled={recentNotes.length === 0}
              className={cn(
                "flex-1 text-xs font-medium px-3 py-1.5 rounded-md transition-colors",
                mode === "existing" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
                recentNotes.length === 0 && "opacity-50 cursor-not-allowed"
              )}
            >
              Add to existing
            </button>
          </div>

          {mode === "new" ? (
            <div className="space-y-3">
              <div>
                <label className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground mb-1 block">
                  Title
                </label>
                <Input value={newTitle} onChange={(e) => setNewTitle(e.target.value)} placeholder="Note title" className="h-9" />
              </div>
              <div>
                <label className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground mb-1 block">
                  Your thoughts (optional)
                </label>
                <Textarea
                  value={newBody}
                  onChange={(e) => setNewBody(e.target.value)}
                  rows={5}
                  className="text-sm"
                />
              </div>
            </div>
          ) : (
            <div className="max-h-[260px] overflow-y-auto space-y-1.5 pr-1">
              {recentNotes.map((n) => (
                <button
                  key={n.id}
                  onClick={() => setSelectedExistingId(n.id)}
                  className={cn(
                    "w-full text-left rounded-lg border px-3 py-2 transition-all",
                    selectedExistingId === n.id
                      ? "border-accent bg-accent/5 shadow-sm"
                      : "border-border hover:border-accent/40 hover:bg-muted/40"
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium text-foreground truncate">
                      {n.title || "Untitled Note"}
                    </span>
                    {selectedExistingId === n.id && <Check className="h-3.5 w-3.5 text-accent shrink-0" />}
                  </div>
                  {n.source_reference && (
                    <span className="text-[10px] text-accent/70">{n.source_reference}</span>
                  )}
                </button>
              ))}
            </div>
          )}

          <Button
            onClick={handleSave}
            disabled={saving || (mode === "existing" && !selectedExistingId)}
            className="w-full bg-accent text-accent-foreground hover:bg-accent/90"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin mr-1.5" /> : null}
            Save Note
          </Button>
        </div>
      </DialogContent>
    </Dialog>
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

    const handleMouseUp = () => {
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
