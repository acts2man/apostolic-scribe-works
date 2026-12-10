import { useState } from "react";
import {
  FileText, Plus, Loader2, Sparkles, ChevronRight, StickyNote, Trash2,
  BookOpen, Zap, BookMarked, PenLine,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSermons } from "@/hooks/useSermons";
import { useStudyNotesV2, type StudyNoteV2, type StudyNoteSource } from "@/hooks/useStudyNotesV2";
import { useAuth } from "@/contexts/AuthContext";
import { Link, useNavigate } from "react-router-dom";
import RichNoteEditor from "@/components/notes/RichNoteEditor";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { BackButton } from "@/components/shared/BackButton";

const SOURCE_META: Record<StudyNoteSource, { label: string; icon: React.ComponentType<{ className?: string }>; tagClass: string }> = {
  bible_reader: { label: "Bible Reader", icon: BookOpen, tagClass: "bg-blue-500/10 text-blue-700 border-blue-500/30" },
  study_engine: { label: "Study Engine", icon: Zap, tagClass: "bg-amber-500/10 text-amber-700 border-amber-500/30" },
  study_tools: { label: "Study Tools", icon: BookMarked, tagClass: "bg-emerald-500/10 text-emerald-700 border-emerald-500/30" },
  manual: { label: "Manual", icon: PenLine, tagClass: "bg-accent/10 text-accent border-accent/30" },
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
  const { sermons, isLoading: sermonsLoading } = useSermons();
  const { notes: studyNotes, isLoading: notesLoading, deleteNote } = useStudyNotesV2();

  const [editorOpen, setEditorOpen] = useState(false);
  const [activeNote, setActiveNote] = useState<StudyNoteV2 | null>(null);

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

  const sermonDrafts = sermons.filter((s) => s.status !== "complete").slice(0, 9);
  const recentStudyNotes = studyNotes.slice(0, 18);

  const everythingEmpty =
    !sermonsLoading && !notesLoading &&
    sermonDrafts.length === 0 && recentStudyNotes.length === 0;

  const handleOpenSermonInPreach = async (sermonId: string) => {
    try {
      const { data: row, error } = await supabase
        .from("sermons")
        .select("id, title, content")
        .eq("id", sermonId)
        .eq("user_id", user!.id)
        .maybeSingle();
      if (error || !row) {
        toast.error("Could not open sermon");
        return;
      }
      const content = (row.content as Record<string, any>) || {};
      const manuscript = content.manuscript || {};
      const sections = Array.isArray(manuscript.sections) ? manuscript.sections : [];
      const data = {
        title: manuscript.title || row.title || content.title || "Untitled Message",
        anchorStatement: manuscript.anchorStatement ?? content.anchorStatement ?? "",
        sections,
        mode: "preach",
        sermonId: row.id,
      };
      sessionStorage.setItem("manuscript_workspace_data", JSON.stringify(data));
      navigate("/manuscript");
    } catch {
      toast.error("Could not open sermon");
    }
  };

  const handleNewNote = () => {
    setActiveNote(null);
    setEditorOpen(true);
  };

  const handleOpenNote = (note: StudyNoteV2) => {
    setActiveNote(note);
    setEditorOpen(true);
  };

  return (
    <div className="mos-collection mos-notes max-w-[1200px] mx-auto space-y-8">
      <BackButton className="mb-2" />
      {/* Header */}
      <div className="mos-page-heading">
        <div>
        <p className="mos-eyebrow">Your collection</p>
        <h1 className="font-display text-2xl md:text-3xl font-bold text-foreground flex items-center gap-3">
          <FileText className="h-7 w-7 text-accent" /> Notes & Workspace
        </h1>
        <p className="text-muted-foreground mt-1.5 text-sm max-w-xl">
          Your ministry notes, outlines, and drafts — gathered from across the system.
        </p>
        </div>
        <Button onClick={handleNewNote} className="gap-2"><Plus className="h-4 w-4" />New note</Button>
      </div>

      {everythingEmpty ? (
        <div className="bg-white rounded-2xl border border-accent/15 p-12 text-center shadow-sm">
          <FileText className="h-10 w-10 text-muted-foreground/30 mx-auto mb-3" />
          <h3 className="font-display text-lg font-semibold text-charcoal-black mb-1">
            Your workspace is quiet
          </h3>
          <p className="text-sm text-muted-foreground max-w-sm mx-auto">
            Start a sermon, take a note in the Bible Reader or Study Engine, or write a fresh note here.
          </p>
          <div className="flex items-center justify-center gap-2 mt-6 flex-wrap">
            <Button variant="outline" onClick={() => navigate("/sermons")}>
              Start a Sermon
            </Button>
            <Button variant="outline" onClick={() => navigate("/bible")}>
              Open Bible Reader
            </Button>
            <Button onClick={handleNewNote} className="bg-accent text-accent-foreground hover:bg-accent/90">
              <Plus className="h-4 w-4 mr-1" /> New Note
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
                    onClick={() => handleOpenSermonInPreach(sermon.id)}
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
                        {new Date(sermon.updated_at).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                      </span>
                      <span className="opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-0.5 text-accent">
                        Open in Preach <ChevronRight className="h-3 w-3" />
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </Section>

          {/* STUDY NOTES (unified) */}
          <Section
            icon={<StickyNote className="h-4 w-4 text-accent" />}
            title="Study Notes"
            subtitle="Notes and highlights from Bible Reader, Study Engine, and Study Tools"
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
                      className="group relative text-left bg-white rounded-xl border border-accent/15 hover:border-accent/40 hover:shadow-md transition-all"
                    >
                      <button
                        onClick={() => handleOpenNote(note)}
                        className="w-full text-left p-4"
                      >
                        <div className="flex items-start justify-between gap-2 mb-2">
                          <h4 className="font-display font-semibold text-sm text-foreground line-clamp-2 group-hover:text-accent transition-colors">
                            {note.title?.trim() || firstLineFrom(note.content)}
                          </h4>
                          <span
                            className={cn(
                              "text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full border shrink-0 inline-flex items-center gap-1",
                              meta.tagClass,
                            )}
                          >
                            <Icon className="h-2.5 w-2.5" />
                            {meta.label}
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
                        onClick={(e) => { e.stopPropagation(); deleteNote.mutate(note.id); }}
                        className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity p-1 rounded-md text-muted-foreground/40 hover:text-destructive hover:bg-destructive/5"
                        title="Delete note"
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
        {action}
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
