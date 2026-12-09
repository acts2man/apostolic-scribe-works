import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid, Legend,
} from "recharts";
import { Card } from "@/components/ui/card";
import { Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useUsageEvents, type RangeDays } from "@/hooks/useAdminStats";

const RANGES: { label: string; days: RangeDays }[] = [
  { label: "7 days", days: 7 },
  { label: "30 days", days: 30 },
  { label: "90 days", days: 90 },
];

const GOLD = "hsl(43 56% 52%)";
const MUTED = "hsl(220 6% 50%)";
const RED = "hsl(0 72% 51%)";

type Job = { status: string; job_type: string; created_at: string; error_message: string | null };

function useJobs(days: RangeDays) {
  return useQuery({
    queryKey: ["admin-jobs", days],
    queryFn: async (): Promise<Job[]> => {
      const since = new Date(Date.now() - days * 86400000).toISOString();
      const { data, error } = await supabase
        .from("ai_jobs" as any)
        .select("status, job_type, created_at, error_message")
        .gte("created_at", since)
        .order("created_at", { ascending: false })
        .limit(5000);
      if (error) throw error;
      return (data ?? []) as unknown as Job[];
    },
    staleTime: 60_000,
  });
}

export default function AdminAnalytics() {
  const [days, setDays] = useState<RangeDays>(30);
  const { data: jobs, isLoading } = useJobs(days);
  const { data: usage } = useUsageEvents(days);
  const list = jobs ?? [];

  const byDay = useMemo(() => {
    const m = new Map<string, { date: string; completed: number; failed: number; calls: number }>();
    const get = (d: string) =>
      m.get(d) ?? { date: d, completed: 0, failed: 0, calls: 0 };
    for (const j of list) {
      const d = j.created_at.slice(0, 10);
      const row = get(d);
      if (j.status === "failed") row.failed += 1;
      else if (j.status === "completed") row.completed += 1;
      m.set(d, row);
    }
    for (const e of usage ?? []) {
      const d = e.created_at.slice(0, 10);
      const row = get(d);
      row.calls += 1;
      m.set(d, row);
    }
    return [...m.values()]
      .sort((a, b) => a.date.localeCompare(b.date))
      .map((r) => ({ ...r, date: r.date.slice(5) }));
  }, [list, usage]);

  const byType = useMemo(() => {
    const m = new Map<string, { type: string; total: number; failed: number }>();
    for (const j of list) {
      const row = m.get(j.job_type) ?? { type: j.job_type, total: 0, failed: 0 };
      row.total += 1;
      if (j.status === "failed") row.failed += 1;
      m.set(j.job_type, row);
    }
    return [...m.values()].sort((a, b) => b.total - a.total);
  }, [list]);

  const topErrors = useMemo(() => {
    const m = new Map<string, number>();
    for (const j of list) {
      if (j.status !== "failed" || !j.error_message) continue;
      const key = j.error_message.slice(0, 120);
      m.set(key, (m.get(key) ?? 0) + 1);
    }
    return [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8);
  }, [list]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl text-accent">Analytics</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Generation volume and job outcomes across the platform.
          </p>
        </div>
        <div className="flex gap-1 rounded-md border border-border bg-card p-1">
          {RANGES.map((r) => (
            <button
              key={r.days}
              onClick={() => setDays(r.days)}
              className={`px-3 py-1.5 text-xs rounded transition-colors ${
                days === r.days
                  ? "bg-accent/15 text-accent font-medium"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <div className="flex items-center gap-2 text-sm text-muted-foreground py-12 justify-center">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading…
        </div>
      ) : (
        <>
          <Card className="p-5">
            <h3 className="font-serif text-lg mb-4">Activity per day</h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={byDay}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                  <XAxis
                    dataKey="date"
                    tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
                    stroke="hsl(var(--border))"
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
                    stroke="hsl(var(--border))"
                    width={40}
                    allowDecimals={false}
                  />
                  <Tooltip
                    contentStyle={{
                      background: "hsl(var(--card))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: 6,
                      fontSize: 12,
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Line type="monotone" dataKey="completed" name="Completed" stroke={GOLD} strokeWidth={2} dot={false} />
                  <Line type="monotone" dataKey="failed" name="Failed" stroke={RED} strokeWidth={2} dot={false} />
                  <Line type="monotone" dataKey="calls" name="AI calls" stroke={MUTED} strokeWidth={1.5} strokeDasharray="4 3" dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <div className="grid gap-4 lg:grid-cols-2">
            <Card className="p-5">
              <h3 className="font-serif text-lg mb-4">By job type</h3>
              {byType.length === 0 ? (
                <p className="text-sm text-muted-foreground">No jobs in this window.</p>
              ) : (
                <div className="space-y-3">
                  {byType.map((t) => {
                    const rate = t.total ? Math.round((t.failed / t.total) * 100) : 0;
                    return (
                      <div key={t.type} className="flex items-baseline justify-between gap-3 text-sm">
                        <span className="font-mono text-xs truncate">{t.type}</span>
                        <span className="shrink-0 tabular-nums">
                          {t.total}
                          <span
                            className={`ml-2 text-xs ${rate > 10 ? "text-destructive" : "text-muted-foreground"}`}
                          >
                            {rate}% failed
                          </span>
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </Card>

            <Card className="p-5">
              <h3 className="font-serif text-lg mb-4">Most common failures</h3>
              {topErrors.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No failures recorded in this window.
                </p>
              ) : (
                <div className="space-y-3">
                  {topErrors.map(([msg, n]) => (
                    <div key={msg} className="text-sm">
                      <div className="flex items-baseline justify-between gap-3">
                        <span className="text-xs text-muted-foreground">{msg}</span>
                        <span className="shrink-0 tabular-nums text-destructive">×{n}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
