import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ChevronDown, ChevronRight, Eye, Loader2, RefreshCw } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";

type Row = {
  id: string; actor_user_id: string; actor_email: string | null; target_user_id: string; target_email: string | null;
  started_at: string; ended_at: string | null; pages_viewed: { path: string; at: string }[] | null;
  ip_address: string | null; user_agent: string | null;
};

// Matches the server: a session nobody closed stops working 12 hours after it started.
const OPEN_WINDOW_MS = 12 * 60 * 60 * 1000;

const when = (s: string) => new Date(s).toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
function duration(ms: number) {
  const m = Math.max(0, Math.round(ms / 60_000));
  if (m < 1) return "under a minute";
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  return `${h} h ${m % 60} min`;
}

/**
 * Every time an admin viewed the app as a member: who, whom, when, for how long,
 * and the pages they opened (paths only). Written only by the View As server
 * functions; the browser cannot add, change or remove a row.
 */
export default function AdminViewAsLog() {
  const [open, setOpen] = useState<string | null>(null);
  const { data, isLoading, error, refetch, isFetching } = useQuery({
    queryKey: ["admin-view-as-log"],
    queryFn: async () => {
      const { data, error } = await (supabase.from("impersonation_log" as any) as any)
        .select("*").order("started_at", { ascending: false }).limit(300);
      if (error) throw error;
      return (data ?? []) as Row[];
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl">View As log</h1>
          <p className="text-sm text-muted-foreground">Every time an admin looked at the app as a member, and what they opened. View As is read-only.</p>
        </div>
        <Button size="sm" variant="outline" onClick={() => refetch()} disabled={isFetching}>
          {isFetching ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
        </Button>
      </div>

      {isLoading && <p className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /> Loading…</p>}
      {error && <Card className="p-4 border-destructive/40 text-sm">Could not load the log: {(error as Error).message}</Card>}
      {!isLoading && !error && (data ?? []).length === 0 && (
        <Card className="p-6 text-sm text-muted-foreground flex items-center gap-2"><Eye className="h-4 w-4" /> Nobody has used View As yet.</Card>
      )}

      <div className="space-y-2">
        {(data ?? []).map((r) => {
          const started = new Date(r.started_at).getTime();
          const active = !r.ended_at && Date.now() - started < OPEN_WINDOW_MS;
          const end = r.ended_at ? new Date(r.ended_at).getTime() : active ? Date.now() : started + OPEN_WINDOW_MS;
          const pages = r.pages_viewed ?? [];
          const isOpen = open === r.id;
          return (
            <Card key={r.id} className="p-0 overflow-hidden">
              <button type="button" className="w-full text-left p-4 flex flex-wrap items-center gap-x-4 gap-y-1 hover:bg-muted/40"
                onClick={() => setOpen(isOpen ? null : r.id)} aria-expanded={isOpen}>
                {isOpen ? <ChevronDown className="h-4 w-4 text-muted-foreground" /> : <ChevronRight className="h-4 w-4 text-muted-foreground" />}
                <span className="text-sm"><span className="text-muted-foreground">Admin</span> {r.actor_email ?? r.actor_user_id}</span>
                <span className="text-sm"><span className="text-muted-foreground">viewed</span> {r.target_email ?? r.target_user_id}</span>
                <span className="text-xs text-muted-foreground ml-auto">{when(r.started_at)} → {r.ended_at ? when(r.ended_at) : active ? "now" : "expired"}</span>
                {active ? <Badge className="bg-accent text-accent-foreground">Active</Badge> : <Badge variant="outline">{duration(end - started)}</Badge>}
                <Badge variant="outline" className="text-muted-foreground">{pages.length} page{pages.length === 1 ? "" : "s"}</Badge>
              </button>
              {isOpen && (
                <div className="border-t border-border px-4 py-3 space-y-3">
                  {pages.length === 0 ? <p className="text-sm text-muted-foreground">No pages recorded.</p> : (
                    <ol className="space-y-1">
                      {pages.map((p, i) => (
                        <li key={i} className="flex gap-3 text-sm"><span className="text-xs text-muted-foreground tabular-nums w-28 shrink-0">{when(p.at)}</span><code className="text-xs">{p.path}</code></li>
                      ))}
                    </ol>
                  )}
                  <p className="text-xs text-muted-foreground">{[r.ip_address && `IP ${r.ip_address}`, r.user_agent].filter(Boolean).join(" · ")}</p>
                </div>
              )}
            </Card>
          );
        })}
      </div>
    </div>
  );
}
