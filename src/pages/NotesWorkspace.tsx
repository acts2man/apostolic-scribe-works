import { useAccess } from "@/hooks/useAccess";
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import * as AlertDialog from "@radix-ui/react-alert-dialog";
import { ArrowRight, FileText, Plus, Search, Trash2, X } from "lucide-react";
import { useStudyNotesV2, type StudyNoteV2, type StudyNoteSource } from "@/hooks/useStudyNotesV2";
import { useAuth } from "@/contexts/AuthContext";
import RichNoteEditor from "@/components/notes/RichNoteEditor";
import { NOTE_SOURCES, NOTE_SOURCE_KEYS, noteSource } from "@/components/notes/noteSources";
import LoadFailed from "@/components/LoadFailed";
import { BackButton } from "@/components/shared/BackButton";
import "@/styles/app/notes.css";

type Filter = "all" | StudyNoteSource;

/** A note the list can draw: its words worked out once, not on every keystroke in the search box. */
interface NoteCard {
  note: StudyNoteV2;
  source: StudyNoteSource;
  title: string;
  excerpt: string;
  /** Title, reference and body together, lower-cased, for the search box. */
  haystack: string;
  /** Whole days since the note was last touched. */
  days: number;
  when: string;
  group: string;
}

/** The words of a note without its markup. Parsed in an inert document, so nothing in a note can run or load. */
function plain(html: string | null): string {
  if (!html) return "";
  const spaced = html.replace(/<\/(p|li|h\d|blockquote|div)>|<br\s*\/?>/gi, "$& ");
  const text = new DOMParser().parseFromString(spaced, "text/html").body.textContent ?? "";
  return text.replace(/\s+/g, " ").trim();
}

/** A note saved without a title is stored as "Untitled Note"; it is still a note without one. */
const ownTitle = (n: StudyNoteV2) => { const t = n.title?.trim() ?? ""; return t === "Untitled Note" ? "" : t; };

function describe(note: StudyNoteV2, now: Date): NoteCard {
  const text = plain(note.content);
  const named = ownTitle(note);
  const first = (text.split(/[.!?]/)[0] || text).trim();
  // Its own title, or else its first sentence; the excerpt is whatever the title has not already said.
  const title = named || (first ? (first.length > 80 ? `${first.slice(0, 80)}…` : first) : "Untitled Note");
  const excerpt = named ? text : text.slice(Math.min((text.split(/[.!?]/)[0] || text).length, 80)).replace(/^[.!?…”’"'\s]+/, "");

  const d = new Date(note.updated_at);
  const midnight = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const days = Math.max(0, Math.round((midnight(now) - midnight(d)) / 86400000));
  const otherYear = d.getFullYear() !== now.getFullYear();
  const when = days === 0 ? "Today" : days === 1 ? "Yesterday"
    : d.toLocaleDateString("en-GB", { day: "numeric", month: "short", ...(otherYear ? { year: "numeric" } : {}) });
  const month = d.toLocaleDateString("en-GB", { month: "long" });
  const group = days <= 6 ? "This week"
    : !otherYear && d.getMonth() === now.getMonth() ? `Earlier in ${month}`
    : otherYear ? `${month} ${d.getFullYear()}` : month;

  return { note, source: noteSource(note.source_type), title, excerpt, days, when, group, haystack: `${title} ${note.source_reference ?? ""} ${text}`.toLowerCase() };
}

/** Where it came from and what it points back to. */
function Meta({ card }: { card: NoteCard }) {
  const { label, icon: Icon } = NOTE_SOURCES[card.source];
  return <span className="mx-nmeta"><Icon strokeWidth={1.8} />{label}{card.note.source_reference && <em>{card.note.source_reference}</em>}</span>;
}

export default function NotesWorkspace() {
  const access = useAccess();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { notes: studyNotes, isLoading: notesLoading, error: notesError, refetch, deleteNote } = useStudyNotesV2();

  const [editorOpen, setEditorOpen] = useState(false);
  const [activeNote, setActiveNote] = useState<StudyNoteV2 | null>(null);
  // Deleting asks first: the sheet names the note it is about to remove.
  const [pendingDelete, setPendingDelete] = useState<{ id: string; title: string } | null>(null);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");

  // `/notes?open=<id>`: the "Open" button on a "Saved to Notes" message lands here with that note open.
  const [searchParams, setSearchParams] = useSearchParams();
  const openId = searchParams.get("open");
  useEffect(() => {
    if (!openId || notesLoading) return;
    const target = studyNotes.find((n) => n.id === openId);
    if (target) { setActiveNote(target); setEditorOpen(true); }
    const next = new URLSearchParams(searchParams);
    next.delete("open");
    setSearchParams(next, { replace: true });
  }, [openId, notesLoading, studyNotes, searchParams, setSearchParams]);

  const cards = useMemo(() => { const now = new Date(); return studyNotes.map((n) => describe(n, now)); }, [studyNotes]);

  if (!user) {
    return (
      <div className="mx mx-main">
        <div className="mx-ecol mos-notes-col">
          <div className="mx-nempty mos-notes-signin">
            <div className="mx-em"><FileText strokeWidth={1.8} /></div>
            <h3>Sign in to access your workspace</h3>
            <div className="mx-row"><Link to="/auth" className="mx-btn">Sign In</Link></div>
          </div>
        </div>
      </div>
    );
  }

  const count = cards.length;
  const countOf = (k: StudyNoteSource) => cards.filter((c) => c.source === k).length;
  const q = query.trim().toLowerCase();
  const shown = cards.filter((c) => (filter === "all" || c.source === filter) && (!q || c.haystack.includes(q)));
  // With nothing narrowing the list, the note touched last is the one on the desk.
  const featured = filter === "all" && !q ? shown[0] : undefined;
  const rest = featured ? shown.slice(1) : shown;
  const groups: { name: string; cards: NoteCard[] }[] = [];
  for (const c of rest) {
    const last = groups[groups.length - 1];
    if (last && last.name === c.group) last.cards.push(c); else groups.push({ name: c.group, cards: [c] });
  }

  const handleNewNote = () => {
    setActiveNote(null);
    setEditorOpen(true);
  };

  const handleOpenNote = (note: StudyNoteV2) => {
    setActiveNote(note);
    setEditorOpen(true);
  };

  const askDelete = (c: NoteCard) => setPendingDelete({ id: c.note.id, title: c.title });
  const showEverything = () => { setFilter("all"); setQuery(""); };

  const newNoteButton = <button type="button" className="mx-btn" onClick={handleNewNote}><Plus strokeWidth={2} /> New note</button>;

  return (
    <div className="mx mx-main">
      <div className="mx-ecol mx-enter mos-notes-col">
        <div>
          <BackButton className="mos-notes-back" />
          <p className="mx-eyebrow">Your collection</p>
          <h1 className="mx-v">Everything worth <em>coming back to</em></h1>
          <p className="mx-lede">
            What you’ve written down and highlighted, from the Bible Reader, the Study Engine and
            Verse Reference. Messages live in My Sermons — this page is only notes.
          </p>
          <div className="mx-nhead">
            <div className="mx-ncount"><strong>{notesLoading || notesError ? "—" : count}</strong><span>{count === 1 ? "Note" : "Notes"}</span></div>
            {newNoteButton}
          </div>
        </div>

        {notesLoading ? (
          <div className="mos-notes-wait" aria-busy="true" aria-label="Loading your notes"><i /><i /><i /></div>
        ) : notesError ? (
          // A failed read must not look like an empty workspace.
          <div className="mos-notes-failed"><LoadFailed what="your notes" error={notesError} variant="inline" onRetry={() => { void refetch(); }} /></div>
        ) : count === 0 ? (
          <div className="mx-nempty">
            <div className="mx-em"><FileText strokeWidth={1.8} /></div>
            <h3>Your workspace is quiet</h3>
            <p>Highlight something in the Bible Reader or the Study Engine, or write a fresh note here.</p>
            <div className="mx-row">
              <button type="button" className="mx-btn mx-ghost" onClick={() => navigate("/bible")}>Open Bible Reader</button>
              {access.study && <button type="button" className="mx-btn mx-ghost" onClick={() => navigate("/study-engine")}>Open Study Engine</button>}
              {newNoteButton}
            </div>
          </div>
        ) : (
          <>
            <div>
              <div className="mx-nfind">
                <Search strokeWidth={2} />
                <input className="mx-field" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Find a note, a verse, a word…" autoComplete="off" aria-label="Find a note" />
              </div>
              <div className="mx-nfilter" role="group" aria-label="Where the note came from">
                <button type="button" className="mx-chip" aria-pressed={filter === "all"} onClick={() => setFilter("all")}>All <b>{count}</b></button>
                {NOTE_SOURCE_KEYS.filter(countOf).map((k) => (
                  <button key={k} type="button" className="mx-chip" aria-pressed={filter === k} onClick={() => setFilter(k)}>{NOTE_SOURCES[k].label} <b>{countOf(k)}</b></button>
                ))}
              </div>
            </div>

            <div>
              {shown.length === 0 ? (
                <div className="mx-nempty">
                  <h3 style={{ marginTop: 0 }}>Nothing under that</h3>
                  <p>
                    {q
                      ? `No note mentions “${query.trim()}”${filter === "all" ? "" : ` from ${filter === "manual" ? "the ones written here" : `the ${NOTE_SOURCES[filter].label}`}`}.`
                      : "No notes from there yet."}
                  </p>
                  <div className="mx-row"><button type="button" className="mx-btn mx-ghost" onClick={showEverything}>Show every note</button></div>
                </div>
              ) : (
                <>
                  {featured && (
                    <div className="mx-nfeat">
                      <button type="button" className="mx-open" onClick={() => handleOpenNote(featured.note)}>
                        <span className="mx-lb">Pick up where you left off · {featured.when.toLowerCase()}</span>
                        <span className="mx-tt">{featured.title}</span>
                        {featured.excerpt && <span className="mx-ex">{featured.excerpt}</span>}
                        <span className="mx-ft"><Meta card={featured} /><span className="mx-go">Keep writing <ArrowRight strokeWidth={2} /></span></span>
                      </button>
                      <button type="button" className="mx-del" onClick={() => askDelete(featured)} aria-label="Delete note"><Trash2 strokeWidth={1.8} /></button>
                    </div>
                  )}
                  {groups.map((g) => (
                    <section key={g.name} aria-label={g.name}>
                      <p className="mx-label mx-ngroup">{g.name}</p>
                      <div className="mx-ngrid">
                        {g.cards.map((c) => (
                          <div key={c.note.id} className="mx-nrow">
                            <button type="button" className="mx-open" onClick={() => handleOpenNote(c.note)}>
                              <Meta card={c} />
                              <span className="mx-tt">{c.title}</span>
                              {c.excerpt && <span className="mx-ex">{c.excerpt}</span>}
                            </button>
                            <span className="mx-when">{c.when}</span>
                            <button type="button" className="mx-del" onClick={() => askDelete(c)} aria-label="Delete note"><Trash2 strokeWidth={1.8} /></button>
                          </div>
                        ))}
                      </div>
                    </section>
                  ))}
                </>
              )}
            </div>
          </>
        )}
      </div>

      <RichNoteEditor
        open={editorOpen}
        onClose={() => { setEditorOpen(false); setActiveNote(null); }}
        note={activeNote}
      />

      <AlertDialog.Root open={!!pendingDelete} onOpenChange={(o) => !o && setPendingDelete(null)}>
        <AlertDialog.Portal>
          <AlertDialog.Overlay className="mx-scrim mx-enter" onClick={() => setPendingDelete(null)} />
          <AlertDialog.Content className="mx mx-sheet mx-enter mos-notes-sheet">
            <span className="mx-grip" />
            <div className="mx-sheet-head">
              <div>
                <p className="mx-label">Delete note</p>
                <AlertDialog.Title asChild><h3>Delete “{pendingDelete?.title}”?</h3></AlertDialog.Title>
              </div>
              {/* A plain button, so the focus the sheet opens with lands on "Keep it". */}
              <button type="button" className="mx-x" aria-label="Close" onClick={() => setPendingDelete(null)}><X strokeWidth={2} /></button>
            </div>
            <AlertDialog.Description className="mx-lede">This removes the note for good. It cannot be undone.</AlertDialog.Description>
            <div className="mx-two">
              <AlertDialog.Cancel className="mx-btn mx-ghost">Keep it</AlertDialog.Cancel>
              <AlertDialog.Action
                className="mx-btn mx-danger"
                onClick={() => {
                  if (pendingDelete) deleteNote.mutate(pendingDelete.id);
                  setPendingDelete(null);
                }}
              >
                Delete
              </AlertDialog.Action>
            </div>
          </AlertDialog.Content>
        </AlertDialog.Portal>
      </AlertDialog.Root>
    </div>
  );
}
