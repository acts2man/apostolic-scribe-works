import { useState } from "react";
import {
  StickyNote, Highlighter, Trash2, Pencil, Check, X, ChevronRight, MessageSquare
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import type { StudyNote, HighlightColor } from "@/hooks/useStudyNotes";

const COLOR_DOT: Record<HighlightColor, string> = {
  gold: "bg-amber-400",
  blue: "bg-blue-400",
  green: "bg-emerald-400",
  red: "bg-red-400",
};

const COLOR_LABEL: Record<HighlightColor, string> = {
  gold: "Revelation",
  blue: "Doctrine",
  green: "Application",
  red: "Conviction",
};

interface StudyNotesPanelProps {
  open: boolean;
  onClose: () => void;
  notes: StudyNote[];
  onUpdate: (id: string, content: string) => void;
  onDelete: (id: string) => void;
  onBuildMessage?: () => void;
}

function NoteEntry({ note, onUpdate, onDelete }: { note: StudyNote; onUpdate: (id: string, content: string) => void; onDelete: (id: string) => void }) {
  const [editing, setEditing] = useState(false);
  const [editContent, setEditContent] = useState(note.content);

  const handleSave = () => {
    onUpdate(note.id, editContent);
    setEditing(false);
  };

  const timeAgo = (() => {
    const diff = Date.now() - new Date(note.created_at).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return "just now";
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    return `${Math.floor(hrs / 24)}d ago`;
  })();

  return (
    <div className="group p-3 rounded-xl hover:bg-muted/30 transition-colors">
      <div className="flex items-start gap-2">
        <div className={`h-2.5 w-2.5 rounded-full mt-1.5 shrink-0 ${COLOR_DOT[note.highlight_color as HighlightColor] || COLOR_DOT.gold}`} />
        <div className="flex-1 min-w-0">
          {/* Highlighted text */}
          {note.highlighted_text && (
            <p className="text-[11px] italic text-foreground/50 leading-relaxed truncate mb-1">
              "{note.highlighted_text.slice(0, 80)}{note.highlighted_text.length > 80 ? "…" : ""}"
            </p>
          )}

          {/* Note content or highlight-only label */}
          {editing ? (
            <div className="space-y-2">
              <Textarea
                value={editContent}
                onChange={(e) => setEditContent(e.target.value)}
                className="min-h-[50px] text-xs resize-none rounded-lg border-border/40"
                autoFocus
              />
              <div className="flex gap-1.5 justify-end">
                <Button variant="ghost" size="sm" onClick={() => setEditing(false)} className="h-6 w-6 p-0 rounded-md">
                  <X className="h-3 w-3" />
                </Button>
                <Button size="sm" onClick={handleSave} className="h-6 w-6 p-0 rounded-md bg-accent text-accent-foreground">
                  <Check className="h-3 w-3" />
                </Button>
              </div>
            </div>
          ) : (
            <>
              {note.content ? (
                <p className="text-xs text-foreground/80 leading-relaxed">{note.content}</p>
              ) : (
                <span className="text-[10px] text-muted-foreground/50">{COLOR_LABEL[note.highlight_color as HighlightColor] || "Highlight"}</span>
              )}
            </>
          )}

          {/* Meta */}
          <div className="flex items-center justify-between mt-1.5">
            <div className="flex items-center gap-2">
              <span className="text-[10px] text-muted-foreground/40">{timeAgo}</span>
              {note.source_verse && (
                <span className="text-[10px] text-accent/60">{note.source_verse}</span>
              )}
            </div>
            {/* Actions - show on hover */}
            <div className="flex gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
              {note.note_type === "note" && (
                <Button variant="ghost" size="sm" onClick={() => setEditing(true)} className="h-5 w-5 p-0 rounded-md">
                  <Pencil className="h-2.5 w-2.5 text-muted-foreground" />
                </Button>
              )}
              <Button variant="ghost" size="sm" onClick={() => onDelete(note.id)} className="h-5 w-5 p-0 rounded-md hover:text-destructive">
                <Trash2 className="h-2.5 w-2.5 text-muted-foreground" />
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function StudyNotesPanel({ open, onClose, notes, onUpdate, onDelete, onBuildMessage }: StudyNotesPanelProps) {
  if (!open) return null;

  const highlights = notes.filter(n => n.note_type === "highlight");
  const userNotes = notes.filter(n => n.note_type === "note");

  return (
    <div className="w-80 border-l border-border/50 bg-card flex flex-col h-full animate-in slide-in-from-right-4 duration-200">
      {/* Header */}
      <div className="flex items-center justify-between px-5 pt-5 pb-3">
        <div className="flex items-center gap-2">
          <div className="h-7 w-7 rounded-lg bg-accent/10 flex items-center justify-center">
            <StickyNote className="h-3.5 w-3.5 text-accent" />
          </div>
          <h3 className="text-sm font-semibold text-foreground">My Notes</h3>
          {notes.length > 0 && (
            <span className="text-[10px] text-muted-foreground/50 bg-muted/50 px-1.5 py-0.5 rounded-md">{notes.length}</span>
          )}
        </div>
        <Button variant="ghost" size="sm" onClick={onClose} className="h-7 w-7 p-0 rounded-lg">
          <X className="h-3.5 w-3.5" />
        </Button>
      </div>

      <Separator className="bg-border/30" />

      {/* Build Message button */}
      {notes.length > 0 && onBuildMessage && (
        <div className="px-4 py-3 border-b border-border/30">
          <Button
            size="sm"
            onClick={onBuildMessage}
            className="w-full rounded-xl gap-1.5 text-xs bg-accent hover:bg-accent/90 text-accent-foreground"
          >
            <MessageSquare className="h-3 w-3" /> Build Message From Notes
          </Button>
        </div>
      )}

      <ScrollArea className="flex-1">
        <div className="p-3 space-y-4">
          {notes.length === 0 && (
            <div className="text-center py-8">
              <Highlighter className="h-8 w-8 text-muted-foreground/20 mx-auto mb-3" />
              <p className="text-xs text-muted-foreground/50">Highlight text or add notes while studying</p>
            </div>
          )}

          {/* Notes section */}
          {userNotes.length > 0 && (
            <div>
              <p className="text-[10px] uppercase tracking-wider text-muted-foreground/40 font-medium px-2 mb-1.5">
                Notes ({userNotes.length})
              </p>
              <div className="space-y-0.5">
                {userNotes.map(n => (
                  <NoteEntry key={n.id} note={n} onUpdate={onUpdate} onDelete={onDelete} />
                ))}
              </div>
            </div>
          )}

          {/* Highlights section */}
          {highlights.length > 0 && (
            <div>
              <p className="text-[10px] uppercase tracking-wider text-muted-foreground/40 font-medium px-2 mb-1.5">
                Highlights ({highlights.length})
              </p>
              <div className="space-y-0.5">
                {highlights.map(n => (
                  <NoteEntry key={n.id} note={n} onUpdate={onUpdate} onDelete={onDelete} />
                ))}
              </div>
            </div>
          )}
        </div>
      </ScrollArea>
    </div>
  );
}
