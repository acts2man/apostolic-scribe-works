import { useState } from "react";
import {
  FileText, Plus, Loader2, ChevronRight, StickyNote, Trash2,
  BookOpen, Zap, BookMarked, PenLine,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useStudyNotesV2, type StudyNoteV2, type StudyNoteSource } from "@/hooks/useStudyNotesV2";
import { useAuth } from "@/contexts/AuthContext";
import { Link, useNavigate } from "react-router-dom";
import RichNoteEditor from "@/components/notes/RichNoteEditor";
import { BackButton } from "@/components/shared/BackButton";

// Where a note came from. These used to be blue / amber / emerald pills on a
// warm off-white page, which read as status colour coding when they are only
// provenance. The icon and the label carry the difference now; the colour is
// the one accent used everywhere else.
const SOURCE_META: Record<StudyNoteSource, { label: string; icon: React.ComponentType<{ className?: string }> }> = {
  bible_reader: { label: "Bible Reader", icon: BookOpen },
  study_engine: { label: "Study Engine", icon: Zap },
  study_tools: { label: "Verse Reference", icon: BookMarked },
  manual: { label: "Written here", icon: PenLine },
};

function firstLineFrom(content: string | null, fallback = "Untitled Note"): string {
  if (!content) return fallback;
  const stripped = content.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
  if (!stripped) return fallback;
  const firstLine = stripped.split(/[.!?]/)[0] || stripped;
  return firstLine.length > 80 ? `${firstLine.slice(0, 80)}…` : firstLine;
}

export default function NotesWorkspace() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { notes: studyNotes, isLoading: notesLoading, deleteNote } = useStudyNotesV2();

  const [editorOpen, setEditorOpen] = useState(false);
  const [activeNote, setActiveNote] = useState<StudyNoteV2 | null>(null);
  // Nothing on this page could be deleted without hunting for a hover-only
  // icon, and the one that existed deleted on the first click.
  const [pendingDelete, setPendingDelete] = useState<{ id: string; title: string } | null>(null);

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

  const recentStudyNotes = studyNotes.slice(0, 18);

  const everythingEmpty = !notesLoading && recentStudyNotes.length === 0;

  const handleNewNote = () => {
    setActiveNote(null);
    setEditorOpen(true);
  };

  const handleOpenNote = (note: StudyNoteV2) => {
    setActiveNote(note);
    setEditorOpen(true);
  };

  return (
    <div className="mos-ui mos-collection mos-notes max-w-[1200px] mx-auto space-y-8">
      <BackButton className="mb-2" />
      <section className="mos-ui-hero">
        <p className="mos-eyebrow">Your collection</p>
        <h2>Everything worth <em>coming back to</em></h2>
        <p className="mos-ui-hero-lede">
          What you've written down and highlighted, from the Bible Reader, the Study Engine and
          Verse Reference. Messages live in My Sermons — this page is only notes.
        </p>
        <div className="mos-ui-stats">
          <div className="mos-ui-stats-item">
            <strong>{notesLoading ? "—" : studyNotes.length}</strong>
            <span>Notes</span>
          </div>
        </div>
        <div className="flex flex-wrap gap-3 mt-7">
          <Button onClick={handleNewNote} className="gap-2"><Plus className="h-4 w-4" />New note</Button>
        </div>
      </section>

      {everythingEmpty ? (
        <div className="mos-ui-empty">
          <div className="mos-engine-emblem"><FileText /></div>
          <h3>Your workspace is quiet</h3>
          <p>Highlight something in the Bible Reader or the Study Engine, or write a fresh note here.</p>
          <div className="mos-ui-empty-actions">
            <Button variant="outline" onClick={() => navigate("/bible")}>Open Bible Reader</Button>
            <Button variant="outline" onClick={() => navigate("/study-engine")}>Open Study Engine</Button>
            <Button onClick={handleNewNote} className="gap-2"><Plus className="h-4 w-4" /> New note</Button>
          </div>
        </div>
      ) : (
        <>
          {/* STUDY NOTES (unified) */}
          <Section
            icon={<StickyNote className="h-4 w-4 text-accent" />}
            title="Study Notes"
            subtitle="Notes and highlights from the Bible Reader, the Study Engine, and Verse Reference"
            count={recentStudyNotes.length}
            loading={notesLoading}
            emptyHint="No notes yet — highlight text anywhere in the system or click '+ New Note'."
            action={
              <Button
                size="sm"
                onClick={handleNewNote}
                className="bg-accent text-accent-foreground hover:bg-accent/90 h-8 text-xs gap-1.5"
              >
                <Plus className="h-3.5 w-3.5" /> New Note
              </Button>
            }
          >
            {recentStudyNotes.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {recentStudyNotes.map((note) => {
                  const meta = SOURCE_META[note.source_type] || SOURCE_META.manual;
                  const Icon = meta.icon;
                  return (
                    <div
                      key={note.id}
                      className="mos-ui-card mos-note-card group relative text-left !p-0"
                    >
                      <button
                        onClick={() => handleOpenNote(note)}
                        className="w-full text-left p-5"
                      >
                        <div className="flex items-start justify-between gap-2 mb-2">
                          <h4 className="font-display font-semibold text-sm text-foreground line-clamp-2 group-hover:text-accent transition-colors">
                            {note.title?.trim() || firstLineFrom(note.content)}
                          </h4>
                          <span className="mos-ui-rank shrink-0">
                            <Icon /> {meta.label}
                          </span>
                        </div>
                        {note.source_reference && (
                          <p className="text-[11px] text-accent/70 mb-2">{note.source_reference}</p>
                        )}
                        {note.content && (
                          <p className="text-xs text-muted-foreground line-clamp-3 mb-3">
                            {note.content.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim()}
                          </p>
                        )}
                        <div className="flex items-center justify-between text-[10px] text-muted-foreground">
                          <span>
                            {new Date(note.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                          </span>
                          <span className="opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-0.5 text-accent">
                            Open <ChevronRight className="h-3 w-3" />
                          </span>
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setPendingDelete({ id: note.id, title: note.title?.trim() || firstLineFrom(note.content) });
                        }}
                        className="mos-note-del"
                        aria-label="Delete note"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </Section>
        </>
      )}

      <RichNoteEditor
        open={editorOpen}
        onClose={() => { setEditorOpen(false); setActiveNote(null); }}
        note={activeNote}
      />

      <AlertDialog open={!!pendingDelete} onOpenChange={(o) => !o && setPendingDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete “{pendingDelete?.title}”?</AlertDialogTitle>
            <AlertDialogDescription>
              This removes the note for good. It cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep it</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => {
                if (pendingDelete) deleteNote.mutate(pendingDelete.id);
                setPendingDelete(null);
              }}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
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
  action?: React.ReactNode;
  children?: React.ReactNode;
}

function Section({ icon, title, subtitle, count, loading, emptyHint, action, children }: SectionProps) {
  return (
    <section>
      <div className="mos-ui-head">
        <div className="mos-ui-head-text">
          <p className="mos-eyebrow flex items-center gap-2">
            {icon}{title}
            {!loading && count > 0 && <span className="mos-ui-chip">{count}</span>}
          </p>
          <p>{subtitle}</p>
        </div>
        <span className="mos-ui-head-rule" />
        {action}
      </div>
      {loading ? (
        <div className="flex items-center gap-2 text-muted-foreground text-sm py-6">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading…
        </div>
      ) : count === 0 ? (
        <div className="rounded-xl border border-dashed border-accent/25 bg-[#faf9f4] px-5 py-6 text-sm text-muted-foreground">
          {emptyHint}
        </div>
      ) : (
        children
      )}
    </section>
  );
}
