import { useState } from "react";
import { StickyNote, Trash2, Pencil, X, ArrowRight } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import type { StudyNote, HighlightColor } from "@/hooks/useStudyNotes";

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

  const mark = (note.highlight_color as HighlightColor) || "gold";

  return (
    <div className="mos-enote" data-mk={COLOR_LABEL[mark] ? mark : "gold"}>
      <i />
      <div>
        {/* Highlighted text */}
        {note.highlighted_text && (
          <blockquote>
            “{note.highlighted_text.slice(0, 80)}{note.highlighted_text.length > 80 ? "…" : ""}”
          </blockquote>
        )}

        {/* Note content or highlight-only label */}
        {editing ? (
          <>
            <textarea
              className="mx-field"
              value={editContent}
              onChange={(e) => setEditContent(e.target.value)}
              autoFocus
            />
            <div className="mos-enote-edit">
              <button type="button" className="mx-btn mx-ghost" onClick={() => setEditing(false)}>Cancel</button>
              <button type="button" className="mx-btn" onClick={handleSave}>Save</button>
            </div>
          </>
        ) : note.content ? (
          <p>{note.content}</p>
        ) : (
          <p className="mx-label">{COLOR_LABEL[mark] || "Highlight"}</p>
        )}

        {/* Meta */}
        <div className="mos-enote-meta">
          {timeAgo}
          {note.source_verse && <b>{note.source_verse}</b>}
          <span />
          {note.note_type === "note" && (
            <button type="button" onClick={() => setEditing(true)} aria-label="Edit note" title="Edit"><Pencil /></button>
          )}
          <button type="button" onClick={() => onDelete(note.id)} aria-label="Delete" title="Delete"><Trash2 /></button>
        </div>
      </div>
    </div>
  );
}

export default function StudyNotesPanel({ open, onClose, notes: allNotes, onUpdate, onDelete, onBuildMessage }: StudyNotesPanelProps) {
  const [mark, setMark] = useState<HighlightColor | null>(null);
  if (!open) return null;

  const notes = mark ? allNotes.filter(n => (n.highlight_color || "gold") === mark) : allNotes;
  const highlights = notes.filter(n => n.note_type === "highlight");
  const userNotes = notes.filter(n => n.note_type === "note");

  return (
    <div className="mx mos-enotes">
      {/* Header */}
      <div className="mos-enotes-head">
        <span className="mx-mark"><StickyNote /></span>
        <strong>My highlights{allNotes.length > 0 ? ` · ${allNotes.length}` : ""}</strong>
        <button type="button" className="mx-x" onClick={onClose} aria-label="Close My highlights"><X /></button>
      </div>

      <p className="mos-enotes-intro">
        Lines you marked while studying, from all your studies. They stay here, in the Study Engine.
        To keep a passage on your Notes page, select it and press Add to Notes.
      </p>

      {allNotes.length > 0 && (
        <div className="mx-markbar" role="group" aria-label="Show only">
          {(Object.keys(COLOR_LABEL) as HighlightColor[]).map((c) => (
            <button
              key={c}
              type="button"
              className="mx-chip mx-sm"
              data-mk={c}
              aria-pressed={mark === c}
              onClick={() => setMark(mark === c ? null : c)}
            >
              {COLOR_LABEL[c]} {allNotes.filter(n => (n.highlight_color || "gold") === c).length}
            </button>
          ))}
        </div>
      )}

      {/* Build Message button */}
      {notes.length > 0 && onBuildMessage && (
        <div className="mos-enotes-build">
          <button type="button" className="mx-btn mx-wide" onClick={onBuildMessage}>
            Build a message from these <ArrowRight />
          </button>
        </div>
      )}

      <ScrollArea className="flex-1">
        <div className="mos-enotes-in">
          {notes.length === 0 && (
            <p className="mos-e-none">{allNotes.length === 0 ? "Select a line in a study and pick Revelation, Doctrine, Application or Conviction. It will show here." : "Nothing with that mark yet."}</p>
          )}

          {/* Notes section */}
          {userNotes.length > 0 && (
            <>
              <p className="mx-label">With your comments ({userNotes.length})</p>
              {userNotes.map(n => (
                <NoteEntry key={n.id} note={n} onUpdate={onUpdate} onDelete={onDelete} />
              ))}
            </>
          )}

          {/* Highlights section */}
          {highlights.length > 0 && (
            <>
              <p className="mx-label">Highlights ({highlights.length})</p>
              {highlights.map(n => (
                <NoteEntry key={n.id} note={n} onUpdate={onUpdate} onDelete={onDelete} />
              ))}
            </>
          )}
        </div>
      </ScrollArea>
    </div>
  );
}
