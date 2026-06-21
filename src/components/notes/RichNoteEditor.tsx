import { useEffect, useRef, useState } from "react";
import { Loader2, Save, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import RichTextField from "@/components/ui/RichTextField";
import { useStudyNotesV2, type StudyNoteV2, type StudyNoteSource } from "@/hooks/useStudyNotesV2";

interface RichNoteEditorProps {
  open: boolean;
  onClose: () => void;
  /** When provided → editing mode. When null → blank new-note mode. */
  note?: StudyNoteV2 | null;
  /** Pre-fill for a brand new note (e.g. selection from Study Engine) */
  initial?: {
    title?: string;
    content?: string;
    source_type?: StudyNoteSource;
    source_reference?: string;
    source_study_id?: string;
  };
}

const SOURCE_LABEL: Record<StudyNoteSource, string> = {
  bible_reader: "Bible Reader",
  study_engine: "Study Engine",
  study_tools: "Study Tools",
  manual: "Manual",
};

const plain = (html: string) => html.replace(/<[^>]+>/g, "").trim();

export default function RichNoteEditor({ open, onClose, note, initial }: RichNoteEditorProps) {
  const { createNote, updateNote } = useStudyNotesV2();

  const [title, setTitle] = useState("");
  const [html, setHtml] = useState("");
  const [activeId, setActiveId] = useState<string | null>(null);
  const [sourceType, setSourceType] = useState<StudyNoteSource>("manual");
  const [sourceReference, setSourceReference] = useState<string | null>(null);
  const [sourceStudyId, setSourceStudyId] = useState<string | null>(null);
  const [savingState, setSavingState] = useState<"idle" | "saving" | "saved">("idle");
  const autoSaveRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastSavedHtml = useRef<string>("");
  const lastSavedTitle = useRef<string>("");

  // Initialize when opened.
  useEffect(() => {
    if (!open) return;
    if (note) {
      setActiveId(note.id);
      setTitle(note.title || "");
      setSourceType(note.source_type);
      setSourceReference(note.source_reference);
      setSourceStudyId(note.source_study_id);
      const initialHtml = note.content || "";
      setHtml(initialHtml);
      lastSavedHtml.current = initialHtml;
      lastSavedTitle.current = note.title || "";
    } else {
      setActiveId(null);
      setTitle(initial?.title || "");
      setSourceType(initial?.source_type || "manual");
      setSourceReference(initial?.source_reference || null);
      setSourceStudyId(initial?.source_study_id || null);
      const initialHtml = initial?.content ? `<p>${initial.content.replace(/\n/g, "<br/>")}</p>` : "";
      setHtml(initialHtml);
      lastSavedHtml.current = initialHtml;
      lastSavedTitle.current = initial?.title || "";
    }
    setSavingState("idle");
  }, [open, note, initial]);

  // Debounced autosave on content/title edits (skips the initial seed via the refs).
  useEffect(() => {
    if (!open) return;
    if (html === lastSavedHtml.current && title === lastSavedTitle.current) return;
    if (autoSaveRef.current) clearTimeout(autoSaveRef.current);
    setSavingState("saving");
    autoSaveRef.current = setTimeout(async () => {
      const trimmedTitle = title.trim() || "Untitled Note";
      if (!activeId && !plain(html) && !title.trim()) {
        setSavingState("idle");
        return;
      }
      try {
        if (activeId) {
          await updateNote.mutateAsync({ id: activeId, title: trimmedTitle, content: html });
        } else {
          const created = await createNote.mutateAsync({
            title: trimmedTitle,
            content: html,
            source_type: sourceType,
            source_reference: sourceReference || undefined,
            source_study_id: sourceStudyId || undefined,
          });
          setActiveId(created.id);
        }
        lastSavedHtml.current = html;
        lastSavedTitle.current = title;
        setSavingState("saved");
      } catch {
        setSavingState("idle");
      }
    }, 900);
    return () => {
      if (autoSaveRef.current) clearTimeout(autoSaveRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [html, title, open, activeId]);

  const handleClose = async () => {
    if (autoSaveRef.current) clearTimeout(autoSaveRef.current);
    const changed = html !== lastSavedHtml.current || title !== lastSavedTitle.current;
    if (changed) {
      try {
        if (activeId) {
          await updateNote.mutateAsync({ id: activeId, title: title.trim() || "Untitled Note", content: html });
        } else if (title.trim() || plain(html)) {
          await createNote.mutateAsync({
            title: title.trim() || "Untitled Note",
            content: html,
            source_type: sourceType,
            source_reference: sourceReference || undefined,
            source_study_id: sourceStudyId || undefined,
          });
        }
      } catch {}
    }
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) handleClose(); }}>
      <DialogContent className="max-w-3xl p-0 overflow-hidden">
        <div className="flex items-center justify-between gap-2 px-5 py-3 border-b border-border bg-primary text-primary-foreground">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-[11px] uppercase tracking-[0.18em] font-medium text-accent">
              {activeId ? "Editing Note" : "New Note"}
            </span>
            {sourceReference && (
              <span className="text-[11px] text-primary-foreground/70 truncate">
                · {SOURCE_LABEL[sourceType]} · {sourceReference}
              </span>
            )}
          </div>
          <div className="flex items-center gap-3">
            <span className="text-[11px] text-primary-foreground/60 italic min-w-[60px] text-right">
              {savingState === "saving" && "Saving…"}
              {savingState === "saved" && "Saved"}
            </span>
            <Button
              variant="ghost"
              size="icon"
              onClick={handleClose}
              className="h-7 w-7 text-primary-foreground/70 hover:text-primary-foreground hover:bg-primary-foreground/10"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>

        <div className="px-6 pt-5 pb-2">
          <Input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Note title…"
            className="text-xl font-display font-bold border-0 px-0 focus-visible:ring-0 h-auto py-1 placeholder:text-muted-foreground/40"
          />
        </div>

        <div className="px-6 pb-6 max-h-[60vh] overflow-y-auto">
          <RichTextField
            value={html}
            onChange={setHtml}
            placeholder="Pour out your thoughts…"
            editorClassName="min-h-[300px]"
          />
        </div>

        <div className="flex items-center justify-between gap-2 px-5 py-3 border-t border-border bg-muted/30">
          <span className="text-[11px] text-muted-foreground">
            {sourceReference
              ? <>Linked to <span className="text-accent">{sourceReference}</span></>
              : "Auto-saving as you type"}
          </span>
          <Button onClick={handleClose} className="bg-accent text-accent-foreground hover:bg-accent/90 h-8 text-xs gap-1.5">
            {savingState === "saving" ? <Loader2 className="h-3 w-3 animate-spin" /> : <Save className="h-3 w-3" />}
            Done
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
