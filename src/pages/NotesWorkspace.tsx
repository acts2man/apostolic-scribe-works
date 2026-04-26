import { useState } from "react";
import {
  FileText,
  Plus,
  Loader2,
  Trash2,
  Sparkles,
  BookMarked,
  Highlighter,
  StickyNote,
  ChevronRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useNotes, type NoteRow } from "@/hooks/useNotes";
import { useSermons } from "@/hooks/useSermons";
import { useStudyNotes } from "@/hooks/useStudyNotes";
import { useAuth } from "@/contexts/AuthContext";
import { Link, useNavigate } from "react-router-dom";
import { cn } from "@/lib/utils";
import MicButton from "@/components/ui/MicButton";
import NoteEditor from "@/components/notes/NoteEditor";

const HIGHLIGHT_COLOR_CLASS: Record<string, string> = {
  gold: "bg-accent/15 text-accent border-accent/30",
  blue: "bg-blue-500/10 text-blue-700 border-blue-500/30",
  green: "bg-emerald-500/10 text-emerald-700 border-emerald-500/30",
  red: "bg-red-500/10 text-red-700 border-red-500/30",
};

export default function NotesWorkspace() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { notes, isLoading: notesLoading, addNote, deleteNote } = useNotes();
  const { sermons, isLoading: sermonsLoading } = useSermons();
  const { notes: studyNotes, loading: studyLoading, deleteNote: deleteStudyNote } = useStudyNotes();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newContent, setNewContent] = useState("");
  const [newScripture, setNewScripture] = useState("");
  const [activeNote, setActiveNote] = useState<NoteRow | null>(null);

  if (!user) {
    return (
      <div className="max-w-[1200px] mx-auto text-center space-y-4 mt-20">
        <FileText className="h-12 w-12 text-muted-foreground mx-auto" />
        <h2 className="font-display text-2xl font-bold text-foreground">
          Sign in to access your workspace
        </h2>
        <Link to="/auth">
          <Button className="bg-accent text-accent-foreground">Sign In</Button>
        </Link>
      </div>
    );
  }

  if (activeNote) {
    return <NoteEditor note={activeNote} onClose={() => setActiveNote(null)} />;
  }

  const handleSave = async () => {
    if (!newTitle.trim()) return;
    const created = await addNote.mutateAsync({
      title: newTitle,
      content: newContent || undefined,
      scripture_ref: newScripture || undefined,
    });
    setNewTitle("");
    setNewContent("");
    setNewScripture("");
    setDialogOpen(false);
    if (created) {
      setActiveNote(created as unknown as NoteRow);
    }
  };

  // Sermon drafts = anything not "complete"
  const sermonDrafts = sermons.filter((s) => s.status !== "complete").slice(0, 6);
  const recentNotes = notes.slice(0, 12);
  const recentStudyNotes = studyNotes.slice(0, 12);

  const everythingEmpty =
    !notesLoading &&
    !sermonsLoading &&
    !studyLoading &&
    sermonDrafts.length === 0 &&
    recentNotes.length === 0 &&
    recentStudyNotes.length === 0;

  return (
    <div className="max-w-[1200px] mx-auto space-y-10">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl md:text-3xl font-bold text-foreground flex items-center gap-3">
            <FileText className="h-7 w-7 text-accent" /> Notes & Workspace
          </h1>
          <p className="text-muted-foreground mt-1.5 text-sm max-w-xl">
            Everything you're working on — sermon drafts, study highlights, and your own notes — gathered in one place.
          </p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button className="bg-accent text-accent-foreground hover:bg-accent/90 shrink-0">
              <Plus className="h-4 w-4 mr-1" /> New Note
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle className="font-display">New Note</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <label className="text-[11px] font-medium uppercase tracking-[0.12em] text-accent/70 mb-1.5 block">
                  Title
                </label>
                <Input value={newTitle} onChange={(e) => setNewTitle(e.target.value)} placeholder="Note title" className="h-11" />
              </div>
              <div>
                <label className="text-[11px] font-medium uppercase tracking-[0.12em] text-accent/70 mb-1.5 block">
                  Scripture Reference (optional)
                </label>
                <Input
                  value={newScripture}
                  onChange={(e) => setNewScripture(e.target.value)}
                  placeholder="e.g., Acts 2:38"
                  className="h-11"
                />
              </div>
              <div>
                <label className="text-[11px] font-medium uppercase tracking-[0.12em] text-accent/70 mb-1.5 block">
                  Content
                </label>
                <div className="relative">
                  <Textarea
                    value={newContent}
                    onChange={(e) => setNewContent(e.target.value)}
                    placeholder="Write your notes…"
                    rows={6}
                    className="pr-10"
                  />
                  <MicButton
                    onTranscript={(t) => setNewContent((prev) => (prev ? prev + " " + t : t))}
                    className="absolute right-2 top-2"
                    size="sm"
                  />
                </div>
              </div>
              <Button
                onClick={handleSave}
                disabled={addNote.isPending}
                className="w-full bg-accent text-accent-foreground"
              >
                {addNote.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : null}
                Create & Open
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {everythingEmpty ? (
        <div className="bg-white rounded-2xl border border-accent/15 p-12 text-center shadow-sm">
          <FileText className="h-10 w-10 text-muted-foreground/30 mx-auto mb-3" />
          <h3 className="font-display text-lg font-semibold text-charcoal-black mb-1">
            Your workspace is quiet
          </h3>
          <p className="text-sm text-muted-foreground max-w-sm mx-auto">
            Start a sermon, highlight a verse in the Bible Reader, or create a note — and everything will gather here.
          </p>
          <div className="flex items-center justify-center gap-2 mt-6">
            <Button variant="outline" onClick={() => navigate("/sermons")}>
              Start a Sermon
            </Button>
            <Button variant="outline" onClick={() => navigate("/bible")}>
              Open Bible Reader
            </Button>
          </div>
        </div>
      ) : (
        <>
          {/* SERMON DRAFTS */}
          <Section
            icon={<Sparkles className="h-4 w-4 text-accent" />}
            title="Sermon Drafts"
            subtitle="Messages you're still building"
            count={sermonDrafts.length}
            loading={sermonsLoading}
            emptyHint="No drafts in progress."
          >
            {sermonDrafts.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {sermonDrafts.map((sermon) => (
                  <button
                    key={sermon.id}
                    onClick={() => navigate("/sermons")}
                    className="text-left bg-white rounded-xl border border-accent/15 p-4 hover:border-accent/40 hover:shadow-md transition-all group"
                  >
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <h4 className="font-display font-semibold text-sm text-foreground line-clamp-2 group-hover:text-accent transition-colors">
                        {sermon.title}
                      </h4>
                      <span className="text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full bg-accent/10 text-accent border border-accent/20 shrink-0">
                        {sermon.prep_stage || "draft"}
                      </span>
                    </div>
                    {sermon.scripture && (
                      <p className="text-[11px] text-accent/70 mb-2">{sermon.scripture}</p>
                    )}
                    {sermon.topic && (
                      <p className="text-xs text-muted-foreground line-clamp-2 mb-3">{sermon.topic}</p>
                    )}
                    <div className="flex items-center justify-between text-[10px] text-muted-foreground">
                      <span>
                        {new Date(sermon.updated_at).toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                        })}
                      </span>
                      <span className="opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-0.5 text-accent">
                        Open <ChevronRight className="h-3 w-3" />
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </Section>

          {/* MY NOTES */}
          <Section
            icon={<StickyNote className="h-4 w-4 text-accent" />}
            title="My Notes"
            subtitle="Outlines, drafts, and your own writing"
            count={recentNotes.length}
            loading={notesLoading}
            emptyHint="No notes yet — click 'New Note' to create one."
          >
            {recentNotes.length > 0 && (
              <div className="space-y-2">
                {recentNotes.map((note) => (
                  <div
                    key={note.id}
                    className="group bg-white rounded-xl border border-accent/15 hover:border-accent/40 hover:shadow-md transition-all"
                  >
                    <button
                      onClick={() => setActiveNote(note)}
                      className="w-full text-left px-4 py-3 flex items-center gap-4"
                    >
                      <div className="flex-1 min-w-0">
                        <h4 className="font-semibold text-sm text-foreground truncate group-hover:text-accent transition-colors">
                          {note.title}
                        </h4>
                        {note.content && (
                          <p className="text-xs text-muted-foreground line-clamp-1 mt-0.5">{note.content}</p>
                        )}
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        {note.scripture_ref && (
                          <span className="text-[10px] px-2 py-0.5 rounded-full border border-accent/20 text-accent/70">
                            {note.scripture_ref}
                          </span>
                        )}
                        <span className="text-[10px] text-muted-foreground hidden md:inline">
                          {new Date(note.updated_at).toLocaleDateString("en-US", {
                            month: "short",
                            day: "numeric",
                          })}
                        </span>
                        <Trash2
                          role="button"
                          tabIndex={0}
                          onClick={(e) => {
                            e.stopPropagation();
                            deleteNote.mutate(note.id);
                          }}
                          className="h-3.5 w-3.5 text-muted-foreground/40 hover:text-destructive opacity-0 group-hover:opacity-100 transition-all cursor-pointer"
                        />
                      </div>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </Section>

          {/* STUDY HIGHLIGHTS & NOTES */}
          <Section
            icon={<Highlighter className="h-4 w-4 text-accent" />}
            title="Study Highlights & Notes"
            subtitle="Captured from the Bible Reader and Study Engine"
            count={recentStudyNotes.length}
            loading={studyLoading}
            emptyHint="Highlight a verse or save a note while studying — it'll appear here."
          >
            {recentStudyNotes.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {recentStudyNotes.map((sn) => {
                  const colorCls = HIGHLIGHT_COLOR_CLASS[sn.highlight_color] || HIGHLIGHT_COLOR_CLASS.gold;
                  return (
                    <div
                      key={sn.id}
                      className="group bg-white rounded-xl border border-accent/15 p-4 hover:border-accent/40 hover:shadow-md transition-all"
                    >
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <div className="flex items-center gap-2">
                          {sn.note_type === "highlight" ? (
                            <Highlighter className="h-3.5 w-3.5 text-accent shrink-0" />
                          ) : (
                            <BookMarked className="h-3.5 w-3.5 text-accent shrink-0" />
                          )}
                          {sn.source_verse && (
                            <span className="text-[11px] font-medium text-accent">{sn.source_verse}</span>
                          )}
                        </div>
                        <Trash2
                          role="button"
                          tabIndex={0}
                          onClick={() => deleteStudyNote(sn.id)}
                          className="h-3.5 w-3.5 text-muted-foreground/40 hover:text-destructive opacity-0 group-hover:opacity-100 transition-all cursor-pointer shrink-0"
                        />
                      </div>
                      {sn.highlighted_text && (
                        <p
                          className={cn(
                            "text-xs italic px-2 py-1.5 rounded-md border mb-2 line-clamp-2",
                            colorCls
                          )}
                        >
                          "{sn.highlighted_text}"
                        </p>
                      )}
                      {sn.content && (
                        <p className="text-xs text-foreground/80 leading-relaxed line-clamp-3">{sn.content}</p>
                      )}
                      <div className="flex items-center justify-between mt-2 text-[10px] text-muted-foreground">
                        <span className="capitalize">{sn.source_study_mode || sn.note_type}</span>
                        <span>
                          {new Date(sn.created_at).toLocaleDateString("en-US", {
                            month: "short",
                            day: "numeric",
                          })}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Section>
        </>
      )}
    </div>
  );
}

interface SectionProps {
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  count: number;
  loading: boolean;
  emptyHint: string;
  children?: React.ReactNode;
}

function Section({ icon, title, subtitle, count, loading, emptyHint, children }: SectionProps) {
  return (
    <section className="space-y-3">
      <div className="flex items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-lg md:text-xl font-bold text-foreground flex items-center gap-2">
            {icon}
            {title}
            {!loading && count > 0 && (
              <span className="text-[11px] font-sans font-medium text-muted-foreground bg-muted px-2 py-0.5 rounded-full">
                {count}
              </span>
            )}
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">{subtitle}</p>
        </div>
      </div>
      {loading ? (
        <div className="flex items-center gap-2 text-muted-foreground text-sm py-6">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading…
        </div>
      ) : count === 0 ? (
        <div className="bg-muted/30 rounded-xl border border-dashed border-accent/20 px-4 py-5 text-xs text-muted-foreground">
          {emptyHint}
        </div>
      ) : (
        children
      )}
    </section>
  );
}
