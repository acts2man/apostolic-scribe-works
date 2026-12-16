import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { LifeBuoy, Loader2, RefreshCw, Search } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/contexts/AuthContext";
import { CATEGORY_LABEL, when, type Ticket, type TicketCategory } from "@/hooks/useSupport";
import { AI_STATE_LABEL, useAdminSeen, useAdminTickets } from "@/hooks/useAiDeveloper";

type View = "work" | "resolved" | "archived" | "all";
const VIEWS: [View, string][] = [["work", "Needs work"], ["resolved", "Resolved"], ["archived", "Archived"], ["all", "All"]];

export const ADMIN_STATUS: Record<string, string> = {
  open: "Open", in_progress: "In progress", waiting_on_user: "Waiting on member", resolved: "Resolved", closed: "Closed",
};

const statusTone = (s: string) =>
  s === "open" ? "bg-amber-500/15 text-amber-300 border-amber-500/30"
  : s === "in_progress" ? "bg-sky-500/15 text-sky-300 border-sky-500/30"
  : s === "waiting_on_user" ? "bg-violet-500/15 text-violet-300 border-violet-500/30"
  : "bg-emerald-500/15 text-emerald-300 border-emerald-500/30";

const aiTone = (s: string) =>
  s === "needs_owner" || s === "drafted" ? "bg-accent/20 text-accent border-accent/40"
  : s === "failed" ? "bg-red-500/15 text-red-300 border-red-500/30"
  : "bg-muted text-muted-foreground border-border";

/**
 * Admin → Support: every member's help request. Opens on the ones that still need work
 * (open, in progress, waiting on the member); resolved and archived are one click away.
 */
export default function AdminSupport() {
  const { user } = useAuth();
  const { data, isLoading, error, refetch, isFetching } = useAdminTickets();
  const { data: seen } = useAdminSeen(user?.id);
  const [view, setView] = useState<View>("work");
  const [cat, setCat] = useState<TicketCategory | "all">("all");
  const [q, setQ] = useState("");

  const rows = useMemo(() => {
    const term = q.trim().toLowerCase();
    return (data ?? []).filter((t) => {
      if (view === "archived" ? !t.archived_at : view !== "all" && t.archived_at) return false;
      if (view === "work" && !["open", "in_progress", "waiting_on_user"].includes(t.status)) return false;
      if (view === "resolved" && !["resolved", "closed"].includes(t.status)) return false;
      if (cat !== "all" && t.category !== cat) return false;
      if (term && !`${t.ticket_number} ${t.subject} ${t.description} ${t.reporter_name} ${t.reporter_email}`.toLowerCase().includes(term)) return false;
      return true;
    });
  }, [data, view, cat, q]);

  const isNew = (t: Ticket) => !seen?.[t.id] || new Date(t.last_reporter_message_at) > new Date(seen[t.id]);
  const counts = useMemo(() => {
    const live = (data ?? []).filter((t) => !t.archived_at);
    return {
      work: live.filter((t) => ["open", "in_progress", "waiting_on_user"].includes(t.status)).length,
      needsYou: live.filter((t) => ["needs_owner", "drafted"].includes(t.ai_state)).length,
    };
  }, [data]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl flex items-center gap-2"><LifeBuoy className="h-5 w-5 text-accent" />Support</h1>
          <p className="text-sm text-muted-foreground">
            Members' help requests. {counts.work} need work{counts.needsYou ? `, ${counts.needsYou} with an AI Developer draft or fix waiting for you` : ""}.{" "}
            <Link to="/admin/ai-developer" className="text-accent hover:underline">AI Developer →</Link>
          </p>
        </div>
        <Button size="sm" variant="outline" onClick={() => refetch()} disabled={isFetching}>
          {isFetching ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
        </Button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {VIEWS.map(([v, label]) => (
          <Button key={v} size="sm" variant={view === v ? "default" : "outline"} onClick={() => setView(v)}>{label}</Button>
        ))}
        <select className="h-9 rounded-md border border-border bg-background px-2 text-sm" value={cat} onChange={(e) => setCat(e.target.value as TicketCategory | "all")}>
          <option value="all">Every type</option>
          {(Object.keys(CATEGORY_LABEL) as TicketCategory[]).map((c) => <option key={c} value={c}>{CATEGORY_LABEL[c]}</option>)}
        </select>
        <div className="relative ml-auto w-full sm:w-64">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input className="pl-8 h-9" placeholder="Search tickets" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
      </div>

      {error ? (
        <Card className="p-6 text-sm text-red-300">Could not load tickets: {(error as Error).message}</Card>
      ) : isLoading ? (
        <Card className="p-6 text-sm text-muted-foreground"><Loader2 className="inline h-4 w-4 animate-spin mr-2" />Loading…</Card>
      ) : rows.length === 0 ? (
        <Card className="p-6 text-sm text-muted-foreground">Nothing here.</Card>
      ) : (
        <Card className="divide-y divide-border overflow-hidden">
          {rows.map((t) => (
            <Link key={t.id} to={`/admin/support/${t.id}`} className="flex flex-col gap-1.5 px-4 py-3 hover:bg-muted/40 sm:flex-row sm:items-center sm:gap-4">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  {isNew(t) && !["resolved", "closed"].includes(t.status) && <span className="h-2 w-2 shrink-0 rounded-full bg-accent" aria-label="New from the member" />}
                  <span className="truncate font-medium">{t.subject}</span>
                </div>
                <p className="truncate text-xs text-muted-foreground">
                  {t.ticket_number} · {t.reporter_name ?? t.reporter_email} · {CATEGORY_LABEL[t.category]} · {when(t.last_reporter_message_at)}
                </p>
              </div>
              <div className="flex shrink-0 flex-wrap gap-1.5">
                {t.priority !== "normal" && <Badge variant="outline" className={t.priority === "urgent" || t.priority === "high" ? "border-red-500/40 text-red-300" : ""}>{t.priority}</Badge>}
                <Badge variant="outline" className={aiTone(t.ai_state)}>AI: {AI_STATE_LABEL[t.ai_state] ?? t.ai_state}</Badge>
                <Badge variant="outline" className={statusTone(t.status)}>{ADMIN_STATUS[t.status]}</Badge>
              </div>
            </Link>
          ))}
        </Card>
      )}
    </div>
  );
}
