import { useState } from "react";
import { FileText, Plus, Loader2, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useNotes } from "@/hooks/useNotes";
import { useAuth } from "@/contexts/AuthContext";
import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";
import MicButton from "@/components/ui/MicButton";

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
          <h1 className="font-display text-2xl md:text-3xl font-bold text-foreground flex items-center gap-3">
            <FileText className="h-7 w-7 text-accent" /> Notes & Workspace
          </h1>
          <p className="text-muted-foreground mt-1 text-sm">Your ministry notes, outlines, and drafts.</p>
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
                <label className="text-[11px] font-medium uppercase tracking-[0.12em] text-accent/70 mb-1.5 block">Title</label>
                <Input value={newTitle} onChange={e => setNewTitle(e.target.value)} placeholder="Note title" className="h-11" />
              </div>
              <div>
                <label className="text-[11px] font-medium uppercase tracking-[0.12em] text-accent/70 mb-1.5 block">Scripture Reference (optional)</label>
                <Input value={newScripture} onChange={e => setNewScripture(e.target.value)} placeholder="e.g., Acts 2:38" className="h-11" />
              </div>
              <div>
                <label className="text-[11px] font-medium uppercase tracking-[0.12em] text-accent/70 mb-1.5 block">Content</label>
                <div className="relative">
                  <Textarea value={newContent} onChange={e => setNewContent(e.target.value)} placeholder="Write your notes..." rows={6} className="pr-10" />
                  <MicButton
                    onTranscript={(t) => setNewContent(prev => prev ? prev + " " + t : t)}
                    className="absolute right-2 top-2"
                    size="sm"
                  />
                </div>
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
        <div className="bg-white rounded-2xl border border-accent/15 p-12 text-center shadow-sm">
          <FileText className="h-10 w-10 text-muted-foreground/30 mx-auto mb-3" />
          <h3 className="font-display text-lg font-semibold text-charcoal-black mb-1">No notes yet</h3>
          <p className="text-sm text-muted-foreground">Create your first note to get started.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {notes.map((note, i) => {
            const isGold = i % 2 !== 0;
            return (
              <div key={note.id}
                className={cn(
                  "relative overflow-hidden rounded-[1.75rem] border p-6 transition-all duration-300 hover:-translate-y-0.5 group",
                  isGold
                    ? "luxury-gradient border-charcoal-black/85 text-charcoal-black"
                    : "bg-charcoal-black border-accent/28 text-warm-white"
                )}
                style={{
                  boxShadow: isGold
                    ? "0 22px 52px -30px hsl(var(--charcoal-black) / 0.35), inset 0 1px 0 hsl(var(--warm-white) / 0.35)"
                    : "0 22px 52px -30px hsl(var(--gold) / 0.4), inset 0 1px 0 hsl(var(--warm-white) / 0.04)",
                }}
              >
                <div className="pointer-events-none absolute inset-0" style={{ background: isGold ? "linear-gradient(180deg, hsl(var(--warm-white) / 0.18) 0%, transparent 100%)" : "linear-gradient(180deg, transparent 0%, hsl(var(--gold) / 0.06) 100%)" }} />
                <div className="relative flex items-start justify-between">
                  <div className="flex-1">
                    <h3 className="font-semibold text-sm">{note.title}</h3>
                    {note.content && (
                      <p className={cn("text-sm mt-1.5 line-clamp-2 leading-relaxed", isGold ? "text-charcoal-black/65" : "text-warm-white/55")}>{note.content}</p>
                    )}
                    <div className="flex items-center gap-2 mt-3">
                      {note.scripture_ref && (
                        <span className={cn("text-[10px] px-2 py-0.5 rounded-full border", isGold ? "border-charcoal-black/15 text-charcoal-black/60" : "border-accent/20 text-accent/70")}>{note.scripture_ref}</span>
                      )}
                      <span className={cn("text-[10px]", isGold ? "text-charcoal-black/40" : "text-warm-white/35")}>
                        {new Date(note.updated_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                      </span>
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    className={cn("opacity-0 group-hover:opacity-100 transition-opacity shrink-0", isGold ? "text-charcoal-black/30 hover:text-destructive" : "text-warm-white/30 hover:text-destructive")}
                    onClick={() => deleteNote.mutate(note.id)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
