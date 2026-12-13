import { useEffect, useRef, useState } from "react";
import { ArrowLeft, FileText, Loader2, Save, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import RichTextField from "@/components/ui/RichTextField";
import { useStudyNotesV2, type StudyNoteV2, type StudyNoteSource } from "@/hooks/useStudyNotesV2";
import { useSermons } from "@/hooks/useSermons";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";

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
  study_tools: "Verse Reference",
  manual: "Manual",
};

const plain = (html: string) => html.replace(/<[^>]+>/g, "").trim();
const firstLine = (text: string) => {
  const t = text.split(/[.!?]/)[0]?.trim() ?? "";
  return t.length > 70 ? `${t.slice(0, 70)}…` : t;
};

export default function RichNoteEditor({ open, onClose, note, initial }: RichNoteEditorProps) {
  const { createNote, updateNote } = useStudyNotesV2();
  const { saveSermon } = useSermons();
  const navigate = useNavigate();
  const [sending, setSending] = useState(false);

  /**
   * Hand this note to the Message Builder as a draft.
   *
   * The note stays where it is — this copies it, rather than moving it, so a
   * study note is not lost to the sermon list the moment you decide to preach
   * from it. The body goes in as the opening section, which is where a note
   * usually belongs when it becomes a message.
   */
  const sendToMessages = async () => {
    const text = html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
    const name = title.trim() || firstLine(text) || "Untitled Message";
    setSending(true);
    try {
      const row = await saveSermon.mutateAsync({
        title: name,
        content: {
          title: name,
          sections: [{ heading: "Opening", content: html || `<p>${text}</p>` }],
          fromNote: true,
        } as never,
      });
      toast.success("Started a message from this note.");
      onClose();
      navigate(`/sermons?view=drafts&open=${(row as { id: string }).id}`);
    } catch {
      // saveSermon surfaces its own toast.
    } finally {
      setSending(false);
    }
  };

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

  // A document page, laid out like the Preach editor: a bar across the top, the
  // formatting controls as their own full-width row, and the writing itself on a
  // sheet. It was a centred modal, then a full-screen one that still carried the
  // editor inside a bordered box in the middle of the page — which still read as
  // a dialog you were typing into rather than a page you were writing on.
  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) handleClose(); }}>
      <DialogContent
        className="mos-note-page max-w-none w-screen h-screen sm:rounded-none border-0 p-0 gap-0 translate-x-0 translate-y-0 left-0 top-0 flex flex-col"
      >
        <div className="mos-note-bar">
          <div className="flex items-center gap-2.5 min-w-0">
            <Button variant="ghost" size="sm" onClick={handleClose} className="gap-1.5 -ml-2 text-primary-foreground/80 hover:text-primary-foreground hover:bg-primary-foreground/10">
              <ArrowLeft className="h-4 w-4" /> Notes
            </Button>
            <span className="mos-note-bar-sep" />
            <span className="mos-note-bar-chip">
              <FileText className="h-3 w-3" /> {activeId ? "Note" : "New note"}
            </span>
            {sourceReference && (
              <span className="text-[11px] text-primary-foreground/60 truncate">
                · {SOURCE_LABEL[sourceType]} · {sourceReference}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2.5">
            <span className="text-[11px] text-primary-foreground/60 italic min-w-[60px] text-right">
              {savingState === "saving" && "Saving…"}
              {savingState === "saved" && "Saved"}
            </span>
            {/* A note is often where a message starts. This hands it to the
                builder as a draft instead of making you copy it across. */}
            <Button
              variant="ghost"
              size="sm"
              onClick={sendToMessages}
              disabled={sending || (!title.trim() && !plain(html))}
              className="gap-1.5 text-primary-foreground/80 hover:text-primary-foreground hover:bg-primary-foreground/10"
              title="Start a message from this note"
            >
              {sending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
              <span className="hidden md:inline">Send to my messages</span>
            </Button>
            <Button onClick={handleClose} size="sm" className="gap-1.5">
              <Save className="h-3.5 w-3.5" /> Done
            </Button>
          </div>
        </div>

        <RichTextField
          bare
          value={html}
          onChange={setHtml}
          placeholder="Pour out your thoughts…"
          className="flex-1 min-h-0 flex flex-col"
          toolbarClassName="mos-note-tools"
          contentClassName="mos-note-scroll"
          sheetClassName="mos-note-sheet"
          editorClassName="mos-note-body"
        >
          <Input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Note title…"
            className="mos-note-title border-0 px-0 focus-visible:ring-0 h-auto py-1 placeholder:text-muted-foreground/35"
          />
        </RichTextField>
      </DialogContent>
    </Dialog>
  );
}
