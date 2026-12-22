import { useEffect, useLayoutEffect, useRef, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { ArrowLeft, FileText, Loader2, Send } from "lucide-react";
import NoteRichText, { type NoteRichTextHandle } from "@/components/notes/NoteRichText";
import { NOTE_SOURCES, noteSource } from "@/components/notes/noteSources";
import { useStudyNotesV2, type StudyNoteV2, type StudyNoteSource } from "@/hooks/useStudyNotesV2";
import { useSermons } from "@/hooks/useSermons";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import "@/styles/app/notes.css";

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
  const [savingState, setSavingState] = useState<"idle" | "saving" | "saved" | "failed">("idle");
  const autoSaveRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastSavedHtml = useRef<string>("");
  const lastSavedTitle = useRef<string>("");

  // Initialize when opened.
  useEffect(() => {
    if (!open) return;
    activeIdRef.current = note?.id ?? null;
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

  // One save at a time, in order. Two at once on a slow connection would each find no id yet and
  // make the same note twice.
  const activeIdRef = useRef<string | null>(null);
  const saves = useRef<Promise<void>>(Promise.resolve());
  const retryRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [retry, setRetry] = useState(0);
  const persist = (nextTitle: string, nextHtml: string) => {
    const run = saves.current.catch(() => {}).then(async () => {
      const stored = nextTitle.trim() || "Untitled Note";
      if (activeIdRef.current) {
        await updateNote.mutateAsync({ id: activeIdRef.current, title: stored, content: nextHtml });
      } else {
        const created = await createNote.mutateAsync({
          title: stored,
          content: nextHtml,
          source_type: sourceType,
          source_reference: sourceReference || undefined,
          source_study_id: sourceStudyId || undefined,
        });
        activeIdRef.current = created.id;
        setActiveId(created.id);
      }
      lastSavedHtml.current = nextHtml;
      lastSavedTitle.current = nextTitle;
    });
    saves.current = run;
    return run;
  };

  // Debounced autosave on content/title edits (skips the initial seed via the refs).
  useEffect(() => {
    if (!open) return;
    if (html === lastSavedHtml.current && title === lastSavedTitle.current) {
      // Nothing is waiting to be written (the note has only just been opened, or
      // an edit was taken back before it was saved): do not leave "Saving…" up.
      setSavingState((s) => (s === "saving" ? "idle" : s));
      return;
    }
    if (autoSaveRef.current) clearTimeout(autoSaveRef.current);
    setSavingState("saving");
    autoSaveRef.current = setTimeout(async () => {
      if (!activeIdRef.current && !plain(html) && !title.trim()) {
        setSavingState("idle");
        return;
      }
      try {
        await persist(title, html);
        setSavingState("saved");
      } catch {
        // Say so, and keep trying: nothing here is written anywhere else yet.
        setSavingState("failed");
        retryRef.current = setTimeout(() => setRetry((n) => n + 1), 5000);
      }
    }, 900);
    return () => {
      if (autoSaveRef.current) clearTimeout(autoSaveRef.current);
      if (retryRef.current) clearTimeout(retryRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [html, title, open, retry]);

  // Leaving the site with writing that has not reached the server: let the browser ask first.
  useEffect(() => {
    if (!open || savingState !== "failed") return;
    const ask = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ""; };
    window.addEventListener("beforeunload", ask);
    return () => window.removeEventListener("beforeunload", ask);
  }, [open, savingState]);

  const handleClose = async () => {
    if (autoSaveRef.current) clearTimeout(autoSaveRef.current);
    const changed = html !== lastSavedHtml.current || title !== lastSavedTitle.current;
    if (changed && (activeIdRef.current || title.trim() || plain(html))) {
      try {
        await persist(title, html);
      } catch {
        // Closing now would throw the writing away. Stay on the page and keep trying.
        setSavingState("failed");
        setRetry((n) => n + 1);
        toast.error("Your note has not been saved yet. It is still here: check your connection, then press Done again.", { id: "note-save" });
        return;
      }
    }
    onClose();
  };

  // The title grows with what is typed into it, the way a heading on a page does.
  const titleRef = useRef<HTMLTextAreaElement>(null);
  const bodyRef = useRef<NoteRichTextHandle>(null);
  const fitTitle = () => {
    const t = titleRef.current;
    if (t) { t.style.height = "auto"; t.style.height = `${t.scrollHeight}px`; }
  };
  useLayoutEffect(() => {
    if (!open) return;
    fitTitle();
    // The sheet is not laid out yet on the frame the page opens in.
    const id = requestAnimationFrame(fitTitle);
    // …and a title set before its typeface has arrived wraps differently once it has.
    void document.fonts?.ready.then(fitTitle);
    window.addEventListener("resize", fitTitle);
    return () => { cancelAnimationFrame(id); window.removeEventListener("resize", fitTitle); };
  }, [open, title]);

  const source = NOTE_SOURCES[noteSource(sourceType)];
  const SourceIcon = source.icon;

  // A page, not a dialog you type into: a bar across the top, the formatting
  // controls as their own full-width row, and the writing itself on a sheet.
  return (
    <Dialog.Root open={open} onOpenChange={(o) => { if (!o) handleClose(); }}>
      <Dialog.Portal>
        <Dialog.Content
          className="mx mx-npage mx-enter mos-notes-page"
          aria-describedby={undefined}
          onOpenAutoFocus={(e) => {
            // A new note starts in its title.
            if (!note) { e.preventDefault(); titleRef.current?.focus({ preventScroll: true }); }
          }}
        >
          <Dialog.Title className="sr-only">{activeId ? "Note" : "New note"}</Dialog.Title>
          <div className="mx-nbar">
            <button type="button" className="mx-bk" onClick={handleClose}><ArrowLeft strokeWidth={2} /> Notes</button>
            <span className="mx-chipk"><FileText strokeWidth={1.8} /><span>{activeId ? "Note" : "New note"}</span></span>
            {sourceReference && <span className="mx-src">· {source.label} · {sourceReference}</span>}
            <span className="mx-sp" />
            <span className="mx-sv" role="status">
              {savingState === "saving" && "Saving…"}
              {savingState === "saved" && "Saved"}
              {savingState === "failed" && "Not saved yet. Trying again…"}
            </span>
            {/* A note is often where a message starts. This hands it to the
                builder as a draft instead of making you copy it across. */}
            <button
              type="button"
              className="mx-snd"
              onClick={sendToMessages}
              disabled={sending || (!title.trim() && !plain(html))}
              title="Start a message from this note"
              aria-label="Send to my messages"
            >
              {sending ? <Loader2 className="mos-notes-spin" strokeWidth={1.8} /> : <Send strokeWidth={1.8} />}
              <span>Send to my messages</span>
            </button>
            <button type="button" className="mx-btn mx-lamp mx-sm" onClick={handleClose}>Done</button>
          </div>

          <NoteRichText ref={bodyRef} value={html} onChange={setHtml} placeholder="Pour out your thoughts…">
            {sourceReference && <span className="mx-nmeta"><SourceIcon strokeWidth={1.8} />{source.label}<em>{sourceReference}</em></span>}
            <textarea
              ref={titleRef}
              className="mx-ntitle"
              rows={1}
              value={title}
              // A title is one line: a pasted line break becomes a space, and Enter moves on to the writing.
              onChange={(e) => setTitle(e.target.value.replace(/\s*[\r\n]+\s*/g, " "))}
              onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); bodyRef.current?.focus(); } }}
              placeholder="Note title…"
              autoComplete="off"
              aria-label="Note title"
            />
          </NoteRichText>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
