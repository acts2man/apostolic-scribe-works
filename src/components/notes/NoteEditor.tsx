import { useAccess } from "@/hooks/useAccess";
import { useEffect, useState } from "react";
import { ArrowLeft, BookOpen, Loader2, Save, Sparkles, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useNotes, type NoteRow } from "@/hooks/useNotes";
import MicButton from "@/components/ui/MicButton";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";

interface NoteEditorProps {
  note: NoteRow;
  onClose: () => void;
}

export default function NoteEditor({ note, onClose }: NoteEditorProps) {
  const { preach: canPreach } = useAccess();
  const { updateNote, deleteNote } = useNotes();
  const navigate = useNavigate();

  const [title, setTitle] = useState(note.title);
  const [content, setContent] = useState(note.content || "");
  const [scriptureRef, setScriptureRef] = useState(note.scripture_ref || "");
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setTitle(note.title);
    setContent(note.content || "");
    setScriptureRef(note.scripture_ref || "");
    setDirty(false);
  }, [note.id]);

  const handleSave = async () => {
    setSaving(true);
    try {
      await updateNote.mutateAsync({
        id: note.id,
        title: title.trim() || "Untitled Note",
        content,
        scripture_ref: scriptureRef,
      });
      setDirty(false);
      toast.success("Note saved");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm("Delete this note? This cannot be undone.")) return;
    await deleteNote.mutateAsync(note.id);
    onClose();
  };

  const handleConvertToSermon = () => {
    sessionStorage.setItem(
      "noteToSermon",
      JSON.stringify({
        title,
        content,
        scripture: scriptureRef,
      })
    );
    navigate("/sermons");
  };

  return (
    <div className="max-w-[1000px] mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <Button
          variant="ghost"
          onClick={onClose}
          className="text-muted-foreground hover:text-foreground -ml-2"
        >
          <ArrowLeft className="h-4 w-4 mr-1.5" /> Back to Notes
        </Button>
        <div className="flex items-center gap-2">
          {dirty && (
            <span className="text-[11px] text-muted-foreground italic mr-1">Unsaved changes</span>
          )}
          {canPreach && <Button
            variant="outline"
            size="sm"
            onClick={handleConvertToSermon}
            className="border-accent/30 text-accent hover:bg-accent/10"
          >
            <Sparkles className="h-3.5 w-3.5 mr-1.5" /> Use in Message Builder
          </Button>}
          <Button
            variant="ghost"
            size="sm"
            onClick={handleDelete}
            className="text-muted-foreground hover:text-destructive"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
          <Button
            onClick={handleSave}
            disabled={saving || !dirty}
            className="bg-accent text-accent-foreground hover:bg-accent/90"
          >
            {saving ? (
              <Loader2 className="h-4 w-4 animate-spin mr-1.5" />
            ) : (
              <Save className="h-4 w-4 mr-1.5" />
            )}
            Save
          </Button>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-accent/15 shadow-sm overflow-hidden">
        <div className="px-8 py-6 border-b border-accent/10 space-y-4">
          <Input
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              setDirty(true);
            }}
            placeholder="Note title…"
            className="text-2xl md:text-3xl font-display font-bold border-0 px-0 focus-visible:ring-0 h-auto py-1 text-foreground placeholder:text-muted-foreground/40"
          />
          <div className="flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-accent shrink-0" />
            <Input
              value={scriptureRef}
              onChange={(e) => {
                setScriptureRef(e.target.value);
                setDirty(true);
              }}
              placeholder="Scripture reference (e.g. Acts 2:38)"
              className="border-0 px-0 focus-visible:ring-0 h-8 text-sm text-muted-foreground placeholder:text-muted-foreground/40"
            />
          </div>
        </div>
        <div className="px-8 py-6 relative">
          <Textarea
            value={content}
            onChange={(e) => {
              setContent(e.target.value);
              setDirty(true);
            }}
            placeholder="Pour out your study, your outline, your thoughts…"
            className="min-h-[480px] border-0 px-0 focus-visible:ring-0 resize-none text-base leading-relaxed text-foreground placeholder:text-muted-foreground/40"
          />
          <MicButton
            onTranscript={(t) => {
              setContent((prev) => (prev ? prev + " " + t : t));
              setDirty(true);
            }}
            className="absolute right-6 top-6"
            size="sm"
          />
        </div>
        <div className="px-8 py-3 bg-muted/30 border-t border-accent/10 flex items-center justify-between text-[11px] text-muted-foreground">
          <span>
            Created{" "}
            {new Date(note.created_at).toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
              year: "numeric",
            })}
          </span>
          <span>
            Last updated{" "}
            {new Date(note.updated_at).toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
              year: "numeric",
            })}
          </span>
        </div>
      </div>
    </div>
  );
}
