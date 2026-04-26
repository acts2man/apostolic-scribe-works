import { useEffect, useRef, useState } from "react";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Underline from "@tiptap/extension-underline";
import Placeholder from "@tiptap/extension-placeholder";
import {
  Bold, Italic, Underline as UnderlineIcon, Strikethrough,
  Heading1, Heading2, Heading3, List, ListOrdered, Loader2, Save, X,
  AlignLeft, AlignCenter, AlignRight, Minus,
} from "lucide-react";
import TextAlign from "@tiptap/extension-text-align";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { useStudyNotesV2, type StudyNoteV2, type StudyNoteSource } from "@/hooks/useStudyNotesV2";
import MicButton from "@/components/ui/MicButton";
import { cn } from "@/lib/utils";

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

export default function RichNoteEditor({ open, onClose, note, initial }: RichNoteEditorProps) {
  const { createNote, updateNote } = useStudyNotesV2();

  const [title, setTitle] = useState("");
  const [activeId, setActiveId] = useState<string | null>(null);
  const [sourceType, setSourceType] = useState<StudyNoteSource>("manual");
  const [sourceReference, setSourceReference] = useState<string | null>(null);
  const [sourceStudyId, setSourceStudyId] = useState<string | null>(null);
  const [savingState, setSavingState] = useState<"idle" | "saving" | "saved">("idle");
  const autoSaveRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastSavedHtml = useRef<string>("");

  const editor = useEditor({
    extensions: [
      StarterKit.configure({ heading: { levels: [1, 2, 3] }, bulletList: {}, orderedList: {} }),
      Underline,
      TextAlign.configure({ types: ["heading", "paragraph"] }),
      Placeholder.configure({ placeholder: "Pour out your thoughts…" }),
    ],
    content: "",
    editorProps: {
      attributes: {
        class: "prose prose-sm max-w-none focus:outline-none min-h-[360px] text-foreground",
      },
    },
  });

  // Initialize when opened
  useEffect(() => {
    if (!open || !editor) return;
    if (note) {
      setActiveId(note.id);
      setTitle(note.title || "");
      setSourceType(note.source_type);
      setSourceReference(note.source_reference);
      setSourceStudyId(note.source_study_id);
      const html = note.content || "";
      editor.commands.setContent(html, { emitUpdate: false });
      lastSavedHtml.current = html;
    } else {
      setActiveId(null);
      setTitle(initial?.title || "");
      setSourceType(initial?.source_type || "manual");
      setSourceReference(initial?.source_reference || null);
      setSourceStudyId(initial?.source_study_id || null);
      const html = initial?.content
        ? `<p>${initial.content.replace(/\n/g, "<br/>")}</p>`
        : "";
      editor.commands.setContent(html, { emitUpdate: false });
      lastSavedHtml.current = html;
    }
    setSavingState("idle");
  }, [open, note, initial, editor]);

  const triggerAutoSave = () => {
    if (autoSaveRef.current) clearTimeout(autoSaveRef.current);
    if (!editor) return;
    setSavingState("saving");
    autoSaveRef.current = setTimeout(async () => {
      const html = editor.getHTML();
      const trimmedTitle = title.trim() || "Untitled Note";

      // Don't persist a totally empty new note
      if (!activeId && !html.replace(/<[^>]+>/g, "").trim() && !title.trim()) {
        setSavingState("idle");
        return;
      }

      try {
        if (activeId) {
          await updateNote.mutateAsync({
            id: activeId,
            title: trimmedTitle,
            content: html,
          });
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
        setSavingState("saved");
      } catch {
        setSavingState("idle");
      }
    }, 900);
  };

  // Auto-save on edits
  useEffect(() => {
    if (!editor) return;
    const handler = () => triggerAutoSave();
    editor.on("update", handler);
    return () => {
      editor.off("update", handler);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editor, activeId, title]);

  // Auto-save on title change (debounced)
  useEffect(() => {
    if (!open) return;
    triggerAutoSave();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [title]);

  const handleClose = async () => {
    if (autoSaveRef.current) clearTimeout(autoSaveRef.current);
    if (editor) {
      const html = editor.getHTML();
      if (html !== lastSavedHtml.current || (!activeId && (title.trim() || html.replace(/<[^>]+>/g, "").trim()))) {
        try {
          if (activeId) {
            await updateNote.mutateAsync({ id: activeId, title: title.trim() || "Untitled Note", content: html });
          } else if (title.trim() || html.replace(/<[^>]+>/g, "").trim()) {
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
    }
    onClose();
  };

  if (!editor) return null;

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

        {/* Toolbar — rich, horizontally scrollable on mobile, wraps on desktop */}
        <div className="px-3 md:px-6 pb-2 flex items-center gap-1 flex-nowrap md:flex-wrap overflow-x-auto md:overflow-visible scrollbar-hide border-b border-border md:border-b-0 bg-background">
          <ToolbarBtn active={editor.isActive("bold")} onClick={() => editor.chain().focus().toggleBold().run()} label="Bold">
            <Bold className="h-3.5 w-3.5" />
          </ToolbarBtn>
          <ToolbarBtn active={editor.isActive("italic")} onClick={() => editor.chain().focus().toggleItalic().run()} label="Italic">
            <Italic className="h-3.5 w-3.5" />
          </ToolbarBtn>
          <ToolbarBtn active={editor.isActive("underline")} onClick={() => editor.chain().focus().toggleUnderline().run()} label="Underline">
            <UnderlineIcon className="h-3.5 w-3.5" />
          </ToolbarBtn>
          <ToolbarBtn active={editor.isActive("strike")} onClick={() => editor.chain().focus().toggleStrike().run()} label="Strikethrough">
            <Strikethrough className="h-3.5 w-3.5" />
          </ToolbarBtn>
          <div className="w-px h-4 bg-border mx-1 shrink-0" />
          <ToolbarBtn active={editor.isActive("heading", { level: 1 })} onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()} label="Heading 1">
            <Heading1 className="h-3.5 w-3.5" />
          </ToolbarBtn>
          <ToolbarBtn active={editor.isActive("heading", { level: 2 })} onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()} label="Heading 2">
            <Heading2 className="h-3.5 w-3.5" />
          </ToolbarBtn>
          <ToolbarBtn active={editor.isActive("heading", { level: 3 })} onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()} label="Heading 3">
            <Heading3 className="h-3.5 w-3.5" />
          </ToolbarBtn>
          <div className="w-px h-4 bg-border mx-1 shrink-0" />
          <ToolbarBtn active={editor.isActive("bulletList")} onClick={() => editor.chain().focus().toggleBulletList().run()} label="Bullet list">
            <List className="h-3.5 w-3.5" />
          </ToolbarBtn>
          <ToolbarBtn active={editor.isActive("orderedList")} onClick={() => editor.chain().focus().toggleOrderedList().run()} label="Ordered list">
            <ListOrdered className="h-3.5 w-3.5" />
          </ToolbarBtn>
          <div className="w-px h-4 bg-border mx-1 shrink-0" />
          <ToolbarBtn active={editor.isActive({ textAlign: "left" })} onClick={() => editor.chain().focus().setTextAlign("left").run()} label="Align left">
            <AlignLeft className="h-3.5 w-3.5" />
          </ToolbarBtn>
          <ToolbarBtn active={editor.isActive({ textAlign: "center" })} onClick={() => editor.chain().focus().setTextAlign("center").run()} label="Align center">
            <AlignCenter className="h-3.5 w-3.5" />
          </ToolbarBtn>
          <ToolbarBtn active={editor.isActive({ textAlign: "right" })} onClick={() => editor.chain().focus().setTextAlign("right").run()} label="Align right">
            <AlignRight className="h-3.5 w-3.5" />
          </ToolbarBtn>
          <div className="w-px h-4 bg-border mx-1 shrink-0" />
          <ToolbarBtn active={false} onClick={() => editor.chain().focus().setHorizontalRule().run()} label="Section break">
            <Minus className="h-3.5 w-3.5" />
          </ToolbarBtn>
          <div className="flex items-center shrink-0 ml-1">
            <MicButton
              onTranscript={(text) => editor.chain().focus().insertContent(text + " ").run()}
              size="sm"
              className="shrink-0"
            />
          </div>
        </div>

        <div className="px-6 pb-6 max-h-[55vh] overflow-y-auto">
          <EditorContent editor={editor} />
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

function ToolbarBtn({
  active, onClick, label, children,
}: { active: boolean; onClick: () => void; label: string; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={label}
      className={cn(
        "h-7 w-7 inline-flex items-center justify-center rounded-md transition-colors",
        active ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground",
      )}
    >
      {children}
    </button>
  );
}
