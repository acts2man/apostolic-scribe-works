import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { AlertTriangle, Loader2, RefreshCw } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";

type Row = {
  id: number; created_at: string; source: "client" | "server"; where_: string | null;
  message: string; stack: string | null; context: Record<string, unknown>; user_id: string | null; user_agent: string | null;
};

/**
 * Errors from the browser (crashes, failed calls) and from the edge functions
 * (a tool that threw or answered 5xx), newest first, grouped by message.
 * Written by report-error and _shared/report.ts; kept 90 days.
 */
export default function AdminErrors() {
  const [source, setSource] = useState<"all" | "client" | "server">("all");
  const [open, setOpen] = useState<string | null>(null);
  const { data, isLoading, error, refetch, isFetching } = useQuery({
    queryKey: ["admin-errors", source],
    queryFn: async () => {
      let q = (supabase.from("app_errors" as any) as any).select("*").order("created_at", { ascending: false }).limit(500);
      if (source !== "all") q = q.eq("source", source);
      const { data, error } = await q;
      if (error) throw error;
      return (data ?? []) as Row[];
    },
  });

  const groups = useMemo(() => {
    const m = new Map<string, { key: string; first: Row; count: number; users: Set<string> }>();
    for (const r of data ?? []) {
      const key = `${r.source}|${r.where_ ?? ""}|${r.message.slice(0, 200)}`;
      const g = m.get(key) ?? { key, first: r, count: 0, users: new Set<string>() };
      g.count++; if (r.user_id) g.users.add(r.user_id);
      m.set(key, g);
    }
    return [...m.values()];
  }, [data]);

  const day = (data ?? []).filter((r) => Date.now() - new Date(r.created_at).getTime() < 86_400_000).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl">Errors</h1>
          <p className="text-sm text-muted-foreground">What went wrong for members, from their browsers and from the server. {day} in the last 24 hours.</p>
        </div>
        <div className="flex gap-2">
          {(["all", "client", "server"] as const).map((s) => (
            <Button key={s} size="sm" variant={source === s ? "default" : "outline"} onClick={() => setSource(s)}>
              {s === "all" ? "All" : s === "client" ? "Browser" : "Server"}
            </Button>
          ))}
          <Button size="sm" variant="outline" onClick={() => refetch()} disabled={isFetching}>
            {isFetching ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
          </Button>
        </div>
      </div>

      {isLoading && <p className="text-sm text-muted-foreground">Loading…</p>}
      {error && <p className="text-sm text-destructive">Could not load errors: {(error as Error).message}</p>}
      {!isLoading && !error && groups.length === 0 && (
        <Card className="p-8 text-center text-sm text-muted-foreground">No errors recorded. Good.</Card>
      )}

      <div className="space-y-2">
        {groups.map((g) => (
          <Card key={g.key} className="p-4">
            <button type="button" className="w-full text-left" onClick={() => setOpen(open === g.key ? null : g.key)}>
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <AlertTriangle className="h-4 w-4 text-destructive" />
                <Badge variant="outline">{g.first.source === "client" ? "Browser" : "Server"}</Badge>
                <span className="text-xs text-muted-foreground">{g.first.where_}</span>
                <span className="ml-auto text-xs text-muted-foreground">
                  {g.count}× · {g.users.size} {g.users.size === 1 ? "person" : "people"} · last {new Date(g.first.created_at).toLocaleString()}
                </span>
              </div>
              <p className="text-sm font-medium break-words">{g.first.message}</p>
            </button>
            {open === g.key && (
              <pre className="mt-3 max-h-80 overflow-auto rounded-md bg-muted p-3 text-[11px] whitespace-pre-wrap break-words">
                {[g.first.stack, JSON.stringify(g.first.context, null, 2), g.first.user_agent].filter(Boolean).join("\n\n")}
              </pre>
            )}
          </Card>
        ))}
      </div>
    </div>
  );
}
