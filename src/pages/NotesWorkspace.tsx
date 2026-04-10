import { useState } from "react";
import { FileText, Plus, FolderOpen, Tag, Loader2, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useNotes } from "@/hooks/useNotes";
import { useAuth } from "@/contexts/AuthContext";
import { Link } from "react-router-dom";

export default function NotesWorkspace() {
  const { user } = useAuth();
  const { notes, isLoading, addNote, deleteNote } = useNotes();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newContent, setNewContent] = useState("");
  const [newScripture, setNewScripture] = useState("");

  if (!user) {
    return (
      <div className="max-w-[1200px] mx-auto text-center space-y-4 mt-20">
        <FileText className="h-12 w-12 text-muted-foreground mx-auto" />
        <h2 className="font-display text-2xl font-bold text-foreground">Sign in to access your notes</h2>
        <Link to="/auth">
          <Button className="bg-accent text-accent-foreground">Sign In</Button>
        </Link>
      </div>
    );
  }

  const handleSave = async () => {
    if (!newTitle.trim()) return;
    await addNote.mutateAsync({
      title: newTitle,
      content: newContent || undefined,
      scripture_ref: newScripture || undefined,
    });
    setNewTitle("");
    setNewContent("");
    setNewScripture("");
    setDialogOpen(false);
  };

  return (
    <div className="max-w-[1200px] mx-auto space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold text-foreground flex items-center gap-3">
            <FileText className="h-7 w-7 text-accent" /> Notes & Workspace
          </h1>
          <p className="text-muted-foreground mt-1">Your ministry notes, outlines, and drafts.</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button className="bg-accent text-accent-foreground hover:bg-accent/90">
              <Plus className="h-4 w-4 mr-1" /> New Note
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle className="font-display">New Note</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium text-foreground mb-1.5 block">Title</label>
                <Input value={newTitle} onChange={e => setNewTitle(e.target.value)} placeholder="Note title" className="h-11" />
              </div>
              <div>
                <label className="text-sm font-medium text-foreground mb-1.5 block">Scripture Reference (optional)</label>
                <Input value={newScripture} onChange={e => setNewScripture(e.target.value)} placeholder="e.g., Acts 2:38" className="h-11" />
              </div>
              <div>
                <label className="text-sm font-medium text-foreground mb-1.5 block">Content</label>
                <Textarea value={newContent} onChange={e => setNewContent(e.target.value)} placeholder="Write your notes..." rows={6} />
              </div>
              <Button onClick={handleSave} disabled={addNote.isPending} className="w-full bg-accent text-accent-foreground">
                {addNote.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : null}
                Save Note
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-6 w-6 animate-spin text-accent" />
        </div>
      ) : notes.length === 0 ? (
        <div className="glass-card p-10 text-center">
          <FileText className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
          <h3 className="font-display text-lg font-semibold text-foreground mb-1">No notes yet</h3>
          <p className="text-sm text-muted-foreground">Create your first note to get started.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {notes.map((note) => (
            <div key={note.id} className="glass-card p-5 hover:shadow-md transition-shadow group">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <h3 className="font-semibold text-foreground">{note.title}</h3>
                  {note.content && (
                    <p className="text-sm text-muted-foreground mt-1 line-clamp-2">{note.content}</p>
                  )}
                  <div className="flex items-center gap-2 mt-3">
                    {note.scripture_ref && (
                      <span className="text-xs bg-accent/10 text-accent px-2 py-0.5 rounded-full">{note.scripture_ref}</span>
                    )}
                    <span className="text-xs text-muted-foreground">
                      {new Date(note.updated_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                    </span>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  className="opacity-0 group-hover:opacity-100 transition-opacity text-destructive"
                  onClick={() => deleteNote.mutate(note.id)}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
