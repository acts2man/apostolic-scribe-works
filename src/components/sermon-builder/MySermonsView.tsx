import { useMemo, useState } from "react";
import { ScrollText, Trash2, PenTool, Plus, Search, Calendar, BookOpen, LogIn, Check, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useSermons, type SermonRow } from "@/hooks/useSermons";
import LoadFailed from "@/components/LoadFailed";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import SermonStatusBadge from "./SermonStatusBadge";

interface MySermonsViewProps {
  onLoadSermon: (sermon: SermonRow) => void;
}

function SkeletonRow() {
  return (
    <div className="mos-ui-row">
      <div className="mos-ui-row-mark skeleton-shimmer" />
      <div className="mos-ui-row-body space-y-2.5">
        <div className="h-4 w-1/2 rounded skeleton-shimmer" />
        <div className="h-3 w-3/4 rounded skeleton-shimmer" />
        <div className="h-3 w-1/3 rounded skeleton-shimmer" />
      </div>
    </div>
  );
}

export default function MySermonsView({ onLoadSermon }: MySermonsViewProps) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { sermons, isLoading, error, refetch, deleteSermon, updateSermon } = useSermons();
  const [query, setQuery] = useState("");
  const [pendingDelete, setPendingDelete] = useState<SermonRow | null>(null);
  const [tab, setTab] = useState<"building" | "finished">("building");

  const completed = sermons.filter(s => s.status === "complete").length;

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

  if (!user) {
    return (
      <div className="mos-ui mos-ui-empty">
        <div className="mos-engine-emblem"><ScrollText /></div>
        <h3>Sign in to see your messages</h3>
        <p>Your drafts and finished messages are saved to your account and will appear here.</p>
        <div className="mos-ui-empty-actions">
          <Button onClick={() => navigate("/auth")} className="gap-2"><LogIn className="h-4 w-4" /> Sign in</Button>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return <div className="mos-ui mos-ui-rows">{[1, 2, 3].map(i => <SkeletonRow key={i} />)}</div>;
  }

  // Checked before the empty state on purpose: a failed load previously fell
  // through to "No sermons yet", which reads as lost work.
  if (error) return <LoadFailed what="your sermons" error={error} onRetry={() => refetch()} />;

  if (sermons.length === 0) {
    return (
      <div className="mos-ui mos-ui-empty">
        <div className="mos-engine-emblem"><PenTool /></div>
        <h3>Every message begins somewhere.</h3>
        <p>Bring a scripture, a thought, or the burden on your heart, and the builder will work it with you.</p>
        <div className="mos-ui-empty-actions">
          <Button onClick={() => navigate("/sermons")} className="gap-2"><Plus className="h-4 w-4" /> Begin your first message</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="mos-ui space-y-5">
      <div className="mos-ui-bar">
        <div>
          <p className="mos-eyebrow">Your messages</p>
          <div className="mos-ui-bar-facts">
            <span><b>{sermons.length}</b>in all</span>
            <span><b>{completed}</b>finished</span>
            <span><b>{sermons.length - completed}</b>still building</span>
          </div>
        </div>
        <Button onClick={() => navigate("/sermons")} className="gap-2 shrink-0">
          <Plus className="h-4 w-4" /> New message
        </Button>
      </div>

      <div className="mos-ui-toolbar">
        {/* Nothing ever set a message to "complete", so every message you had
            ever written stayed in one undifferentiated list — and Notes showed
            them all as drafts. Finishing one now moves it out of the way. */}
        <div className="mos-ui-segment">
          <button type="button" data-on={tab === "building"} onClick={() => setTab("building")}>
            Still building ({sermons.length - completed})
          </button>
          <button type="button" data-on={tab === "finished"} onClick={() => setTab("finished")}>
            Finished ({completed})
          </button>
        </div>
        <div className="mos-ui-search">
          <Search />
          <input
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Search by title, topic, or scripture…"
            aria-label="Search your messages"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="mos-ui-empty">
          <div className="mos-engine-emblem">{query ? <Search /> : <Check />}</div>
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
        <div className="mos-ui-rows">
          {filtered.map(sermon => (
            <div key={sermon.id} className="mos-ui-row">
              <span className="mos-ui-row-mark"><ScrollText /></span>

              <button
                type="button"
                className="mos-ui-row-body text-left"
                onClick={() => onLoadSermon(sermon)}
              >
                <h4>{sermon.title}</h4>
                {sermon.topic && <p className="mos-ui-row-excerpt">{sermon.topic}</p>}
                <div className="mos-ui-meta">
                  {sermon.scripture && <span><BookOpen />{sermon.scripture}</span>}
                  <span><Calendar />{new Date(sermon.updated_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</span>
                </div>
              </button>

              <div className="mos-ui-row-actions">
                <SermonStatusBadge status={sermon.status} />
                <Button variant="outline" size="sm" onClick={() => onLoadSermon(sermon)}>Open</Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="gap-1.5"
                  disabled={updateSermon.isPending}
                  onClick={() => updateSermon.mutate({
                    id: sermon.id,
                    status: sermon.status === "complete" ? "draft" : "complete",
                  })}
                >
                  {sermon.status === "complete"
                    ? <><RotateCcw className="h-3.5 w-3.5" /> Reopen</>
                    : <><Check className="h-3.5 w-3.5" /> Finish</>}
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-9 w-9 text-muted-foreground hover:text-destructive"
                  onClick={() => setPendingDelete(sermon)}
                  aria-label={`Delete ${sermon.title}`}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Deleting used to fire straight from the row's trash icon with no
          confirmation — one stray tap destroyed a finished message. */}
      <AlertDialog open={!!pendingDelete} onOpenChange={open => !open && setPendingDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete “{pendingDelete?.title}”?</AlertDialogTitle>
            <AlertDialogDescription>
              This removes the message and its sections for good. It cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep it</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => {
                if (pendingDelete) deleteSermon.mutate(pendingDelete.id);
                setPendingDelete(null);
              }}
            >
              Delete message
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
