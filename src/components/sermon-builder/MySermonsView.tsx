import { useMemo, useState } from "react";
import { Check, LogIn, PenLine, Plus, Search, Trash2, Undo2 } from "lucide-react";
import { useSermons, type SermonRow } from "@/hooks/useSermons";
import { dismissSermonJob } from "@/hooks/useSermonGeneration";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import { displayError } from "@/lib/edgeFunctionError";
import { MxConfirm } from "@/components/voice/MxSheet";
import SermonStatusBadge from "./SermonStatusBadge";
import "@/styles/app/sermons.css";

interface MySermonsViewProps {
  onLoadSermon: (sermon: SermonRow) => void;
}

/** When a message was last touched, in the words a person would use. */
function when(iso: string) {
  const d = new Date(iso), now = new Date();
  const days = Math.round((new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime() - new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()) / 86400000);
  if (days <= 0) return "today";
  if (days === 1) return "yesterday";
  return d.toLocaleDateString(undefined, { day: "numeric", month: "short", ...(d.getFullYear() !== now.getFullYear() ? { year: "numeric" } : {}) });
}

export default function MySermonsView({ onLoadSermon }: MySermonsViewProps) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { sermons, isLoading, error, refetch, deleteSermon, updateSermon } = useSermons();
  const [query, setQuery] = useState("");
  const [pendingDelete, setPendingDelete] = useState<SermonRow | null>(null);
  const [tab, setTab] = useState<"building" | "finished">("building");

  const completed = sermons.filter(s => s.status === "complete").length;
  const building = sermons.length - completed;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const inTab = sermons.filter(s =>
      tab === "finished" ? s.status === "complete" : s.status !== "complete",
    );
    if (!q) return inTab;
    return inTab.filter(s =>
      [s.title, s.topic, s.scripture].filter(Boolean).some(v => String(v).toLowerCase().includes(q)),
    );
  }, [sermons, query, tab]);

  let body;
  if (!user) {
    body = (
      <div className="mx-nempty">
        <div className="mx-em"><LogIn /></div>
        <h3>Sign in to see your messages</h3>
        <p>Your drafts and finished messages are saved to your account and will appear here.</p>
        <div className="mx-row"><button type="button" className="mx-btn" onClick={() => navigate("/auth")}><LogIn /> Sign in</button></div>
      </div>
    );
  } else if (isLoading) {
    body = (
      <div className="mx-sgrid mos-sermons-wait" aria-busy="true" aria-label="Loading your messages">
        <div className="mx-skel" /><div className="mx-skel" /><div className="mx-skel" />
      </div>
    );
  } else if (error) {
    // Checked before the empty state on purpose: a failed load previously fell
    // through to "No sermons yet", which reads as lost work.
    const detail = displayError(error, "");
    body = (
      <div className="mx-nempty" role="alert">
        <div className="mx-em mos-sermons-bang">!</div>
        <h3>Couldn’t load your sermons</h3>
        <p>Nothing has been lost. The list could not be fetched just now.{detail ? ` (${detail})` : ""}</p>
        <div className="mx-row"><button type="button" className="mx-btn mx-ghost" onClick={() => refetch()}>Try again</button></div>
      </div>
    );
  } else if (sermons.length === 0) {
    body = (
      <div className="mx-nempty">
        <div className="mx-em"><PenLine /></div>
        <h3>Every message begins somewhere.</h3>
        <p>Bring a scripture, a thought, or the burden on your heart, and the builder will work it with you.</p>
        <div className="mx-row"><button type="button" className="mx-btn" onClick={() => navigate("/sermons")}><Plus /> Begin your first message</button></div>
      </div>
    );
  } else {
    body = (
      <>
        <div className="mx-sledger">
          <div className="mx-fs">
            <div className="mx-f"><strong>{sermons.length}</strong><span>in all</span></div>
            <div className="mx-f"><strong>{building}</strong><span>still building</span></div>
            <div className="mx-f"><strong>{completed}</strong><span>finished</span></div>
          </div>
          <div className="mx-bar" aria-hidden="true"><i style={{ width: `${Math.round((completed / sermons.length) * 100)}%` }} /></div>
          <button type="button" className="mx-btn mx-lamp" onClick={() => navigate("/sermons")}><Plus /> New message</button>
        </div>

        <div className="mx-stools">
          {/* Nothing ever set a message to "complete", so every message you had
              ever written stayed in one undifferentiated list — and Notes showed
              them all as drafts. Finishing one now moves it out of the way. */}
          <div className="mx-seg" role="group" aria-label="Which messages">
            <button type="button" aria-pressed={tab === "building"} onClick={() => setTab("building")}>Still building ({building})</button>
            <button type="button" aria-pressed={tab === "finished"} onClick={() => setTab("finished")}>Finished ({completed})</button>
          </div>
          <div className="mx-nfind">
            <Search />
            <input
              className="mx-field"
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="Search by title, topic, or scripture…"
              autoComplete="off"
              aria-label="Search your messages"
            />
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="mx-nempty">
            <div className="mx-em">{query ? <Search /> : <Check />}</div>
            <h3>
              {query
                ? `Nothing matches “${query}”`
                : tab === "finished" ? "Nothing finished yet" : "Nothing in progress"}
            </h3>
            <p>
              {query
                ? "Try a different title, topic, or scripture reference."
                : tab === "finished"
                  ? "Mark a message finished once you have preached it, and it will rest here."
                  : "Every message you have is finished. Start a new one when the next burden comes."}
            </p>
          </div>
        ) : (
          <div className="mx-sgrid">
            {filtered.map(sermon => {
              const finished = sermon.status === "complete";
              return (
                <div key={sermon.id} className="mx-srow">
                  <button type="button" className="mx-open" onClick={() => onLoadSermon(sermon)}>
                    <span className="mx-top">
                      <SermonStatusBadge status={sermon.status} />
                      <span className="mx-when">{when(sermon.updated_at)}</span>
                    </span>
                    <span className="mx-tt">{sermon.title}</span>
                    {sermon.topic && <span className="mx-ex">{sermon.topic}</span>}
                    {sermon.scripture && <span className="mx-ref">{sermon.scripture}</span>}
                  </button>
                  <div className="mx-acts">
                    <button type="button" className="mx-btn mx-sm" onClick={() => onLoadSermon(sermon)}>Open</button>
                    <button
                      type="button"
                      className="mx-btn mx-ghost mx-sm"
                      disabled={updateSermon.isPending}
                      onClick={() => updateSermon.mutate({
                        id: sermon.id,
                        status: finished ? "draft" : "complete",
                      })}
                    >
                      {finished ? <><Undo2 /> Reopen</> : <><Check /> Finish</>}
                    </button>
                    <span className="mx-sp" />
                    <button type="button" className="mx-ib44" onClick={() => setPendingDelete(sermon)} aria-label={`Delete ${sermon.title}`}>
                      <Trash2 />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </>
    );
  }

  // The page that hosts this view (pages/SermonBuilder.tsx) draws the page frame and
  // the "My Sermons" heading; this is everything under it.
  return (
    <div className="mx mos-sermons">
      {body}

      {/* Deleting used to fire straight from the row's trash icon with no
          confirmation — one stray tap destroyed a finished message. */}
      <MxConfirm
        open={!!pendingDelete}
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => {
          if (pendingDelete) {
            deleteSermon.mutate(pendingDelete.id);
            dismissSermonJob((pendingDelete.content as { jobId?: string } | null)?.jobId);
          }
          setPendingDelete(null);
        }}
        eyebrow="Delete message"
        title={<>Delete “{pendingDelete?.title}”?</>}
        body="This removes the message and its sections for good. It cannot be undone."
        cancelLabel="Keep it"
        confirmLabel="Delete message"
      />
    </div>
  );
}
