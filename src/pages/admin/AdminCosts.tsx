import { useMemo, useState } from "react";
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Cell,
} from "recharts";
import { Card } from "@/components/ui/card";
import { Loader2, DollarSign, Zap, Clock, Database } from "lucide-react";
import { useUsageEvents, type RangeDays, type UsageEvent } from "@/hooks/useAdminStats";

const RANGES: { label: string; days: RangeDays }[] = [
  { label: "24h", days: 1 },
  { label: "7 days", days: 7 },
  { label: "30 days", days: 30 },
  { label: "90 days", days: 90 },
];

const GOLD = "hsl(43 56% 52%)";

const usd = (n: number) =>
  n >= 1 ? `$${n.toFixed(2)}` : n > 0 ? `$${n.toFixed(4)}` : "$0.00";
/** Aggregates read better rounded to cents than to four decimals. */
const usdCoarse = (n: number) => (n >= 0.01 ? `$${n.toFixed(2)}` : usd(n));
const num = (n: number) => n.toLocaleString();

function group(events: UsageEvent[], key: (e: UsageEvent) => string) {
  const m = new Map<string, { name: string; cost: number; calls: number; tokens: number }>();
  for (const e of events) {
    const name = key(e) || "unattributed";
    const row = m.get(name) ?? { name, cost: 0, calls: 0, tokens: 0 };
    row.cost += Number(e.cost_usd ?? 0);
    row.calls += 1;
    row.tokens += (e.input_tokens ?? 0) + (e.output_tokens ?? 0);
    m.set(name, row);
  }
  return [...m.values()].sort((a, b) => b.cost - a.cost);
}

function Tile({
  icon: Icon, label, value, sub,
}: { icon: React.ElementType; label: string; value: string; sub?: string }) {
  return (
    <Card className="p-4">
      <div className="flex items-center gap-2 text-muted-foreground mb-2">
        <Icon className="h-4 w-4 text-accent" />
        <span className="text-xs uppercase tracking-wide">{label}</span>
      </div>
      <p className="text-2xl font-semibold tabular-nums">{value}</p>
      {sub && <p className="text-xs text-muted-foreground mt-1">{sub}</p>}
    </Card>
  );
}

function Breakdown({
  title, rows, emptyNote,
}: {
  title: string;
  rows: { name: string; cost: number; calls: number; tokens: number }[];
  emptyNote: string;
}) {
  const max = Math.max(...rows.map((r) => r.cost), 0.000001);
  return (
    <Card className="p-5">
      <h3 className="font-serif text-lg mb-4">{title}</h3>
      {rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">{emptyNote}</p>
      ) : (
        <div className="space-y-3">
          {rows.slice(0, 12).map((r) => (
            <div key={r.name}>
              <div className="flex items-baseline justify-between gap-3 text-sm mb-1">
                <span className="truncate font-mono text-xs">{r.name}</span>
                <span className="shrink-0 tabular-nums">
                  {usd(r.cost)}
                  <span className="text-muted-foreground ml-2 text-xs">
                    {num(r.calls)} {r.calls === 1 ? "call" : "calls"}
                  </span>
                </span>
              </div>
              <div className="h-1.5 rounded-full bg-muted overflow-hidden">
                <div
                  className="h-full rounded-full bg-accent"
                  style={{ width: `${Math.max(2, (r.cost / max) * 100)}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}

export default function AdminCosts() {
  const [days, setDays] = useState<RangeDays>(30);
  const { data, isLoading, error } = useUsageEvents(days);
  const events = data ?? [];

  const totals = useMemo(() => {
    let cost = 0, inTok = 0, outTok = 0, cacheRead = 0, dur = 0, timed = 0;
    for (const e of events) {
      cost += Number(e.cost_usd ?? 0);
      inTok += e.input_tokens ?? 0;
      outTok += e.output_tokens ?? 0;
      cacheRead += e.cache_read_tokens ?? 0;
      if (e.duration_ms) { dur += e.duration_ms; timed += 1; }
    }
    return {
      cost, inTok, outTok, cacheRead,
      calls: events.length,
      avgSec: timed ? dur / timed / 1000 : 0,
      perDay: cost / days,
    };
  }, [events, days]);

  const byDay = useMemo(() => {
    const m = new Map<string, number>();
    for (const e of events) {
      const d = e.created_at.slice(0, 10);
      m.set(d, (m.get(d) ?? 0) + Number(e.cost_usd ?? 0));
    }
    return [...m.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, cost]) => ({
        date: date.slice(5),
        cost: Number(cost.toFixed(4)),
      }));
  }, [events]);

  const byModel = useMemo(() => group(events, (e) => e.model ?? ""), [events]);
  const byFunction = useMemo(() => group(events, (e) => e.function_name ?? ""), [events]);
  const byLabel = useMemo(() => group(events, (e) => e.label ?? ""), [events]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl text-accent">API Costs</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Actual spend per Claude and OpenAI call, priced from the tokens each call reported.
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

      {isLoading && (
        <div className="flex items-center gap-2 text-sm text-muted-foreground py-12 justify-center">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading usage…
        </div>
      )}

      {error && (
        <Card className="p-5 border-destructive/40">
          <p className="text-sm">
            Could not read <span className="font-mono">ai_usage_events</span>. If the table has
            not been created yet, apply the migration
            <span className="font-mono"> 20261209000000_ai_usage_events.sql</span> and reload.
          </p>
        </Card>
      )}

      {!isLoading && !error && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Tile
              icon={DollarSign}
              label="Total spend"
              value={usd(totals.cost)}
              sub={`${usdCoarse(totals.perDay)} / day average`}
            />
            <Tile
              icon={Zap}
              label="Calls"
              value={num(totals.calls)}
              sub={totals.calls ? `${usd(totals.cost / totals.calls)} per call` : "no calls yet"}
            />
            <Tile
              icon={Database}
              label="Tokens"
              value={num(totals.inTok + totals.outTok)}
              sub={`${num(totals.inTok)} in · ${num(totals.outTok)} out`}
            />
            <Tile
              icon={Clock}
              label="Avg duration"
              value={totals.avgSec ? `${totals.avgSec.toFixed(1)}s` : "—"}
              sub={totals.cacheRead ? `${num(totals.cacheRead)} cached tokens read` : undefined}
            />
          </div>

          {totals.calls === 0 ? (
            <Card className="p-8 text-center">
              <p className="font-serif text-lg mb-2">No usage recorded yet</p>
              <p className="text-sm text-muted-foreground max-w-xl mx-auto">
                Cost tracking starts the moment the instrumented edge functions are deployed.
                Generate a message or run a study, then come back — each call will appear here
                with its model, token counts and price.
              </p>
            </Card>
          ) : (
            <>
              <Card className="p-5">
                <h3 className="font-serif text-lg mb-4">Spend per day</h3>
                <div className="h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={byDay}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                      <XAxis
                        dataKey="date"
                        tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
                        stroke="hsl(var(--border))"
                      />
                      <YAxis
                        tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
                        stroke="hsl(var(--border))"
                        tickFormatter={(v) => `$${v}`}
                        width={56}
                      />
                      <Tooltip
                        contentStyle={{
                          background: "hsl(var(--card))",
                          border: "1px solid hsl(var(--border))",
                          borderRadius: 6,
                          fontSize: 12,
                        }}
                        formatter={(v: number) => [usd(v), "spend"]}
                      />
                      <Bar dataKey="cost" radius={[3, 3, 0, 0]}>
                        {byDay.map((d) => (
                          <Cell key={d.date} fill={GOLD} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </Card>

              <div className="grid gap-4 lg:grid-cols-2">
                <Breakdown title="By model" rows={byModel} emptyNote="No model attribution yet." />
                <Breakdown
                  title="By edge function"
                  rows={byFunction}
                  emptyNote="No function attribution yet."
                />
              </div>

              <Breakdown
                title="By step"
                rows={byLabel}
                emptyNote="Steps are labelled inside multi-call pipelines such as the study engine."
              />
            </>
          )}
        </>
      )}
    </div>
  );
}
