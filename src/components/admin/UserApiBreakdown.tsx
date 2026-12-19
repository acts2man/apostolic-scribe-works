import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Loader2 } from "lucide-react";
import { useUserApiBreakdown, type ApiUsageDays } from "@/hooks/useApiUsage";
import { CREDIT_USD } from "@/data/plans";

const usd = (n: number) => (Math.abs(n) >= 1 ? `$${n.toFixed(2)}` : n !== 0 ? `$${n.toFixed(4)}` : "$0.00");
const num = (n: number) => Math.round(n).toLocaleString();
const RANGES: [ApiUsageDays, string][] = [[7, "7 days"], [30, "30 days"], [90, "90 days"], [365, "A year"]];

const unitText = (u: number | null, kind: string | null) =>
  u == null ? "" : kind?.startsWith("audio") ? `${Math.round(u)} s audio${kind.endsWith("est") ? " (est.)" : ""}` : kind === "characters" ? `${num(u)} chars` : `${num(u)} tokens`;

/** Everything one member cost in API calls, set against the credits they were charged. */
export function UserApiBreakdown({ userId }: { userId: string }) {
  const [days, setDays] = useState<ApiUsageDays>(30);
  const { data, isLoading, error } = useUserApiBreakdown(userId, days);

  const totalCost = data?.by_feature.reduce((s, f) => s + Number(f.cost_usd), 0) ?? 0;
  const totalCredits = data?.by_feature.reduce((s, f) => s + Number(f.credits), 0) ?? 0;
  const value = totalCredits * CREDIT_USD;

  return (
    <Card className="p-5 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-serif text-lg">API usage and margin</h3>
          <p className="text-xs text-muted-foreground mt-1">
            Every call made for this member: what it really cost, set against the credits they were charged (1 credit is up to half a cent).
          </p>
        </div>
        <div className="flex gap-1">
          {RANGES.map(([d, label]) => (
            <button key={d} type="button" onClick={() => setDays(d)}
              className={`px-3 py-1 rounded-md text-xs border ${days === d ? "bg-accent text-accent-foreground border-accent" : "border-border text-muted-foreground hover:bg-muted/50"}`}>
              {label}
            </button>
          ))}
        </div>
      </div>

      {isLoading && <div className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /> Loading…</div>}
      {error && <p className="text-sm text-destructive">Could not load usage. {(error as Error).message}</p>}

      {data && (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {[
              ["Real API cost", usd(totalCost)],
              ["Credits charged", `${num(totalCredits)} (${usd(value)})`],
              ["Margin", usd(value - totalCost)],
              ["Calls", num(data.by_function.reduce((s, f) => s + Number(f.calls), 0))],
            ].map(([k, v]) => (
              <div key={k} className="rounded-lg border border-border/60 p-3">
                <p className="text-[11px] uppercase tracking-wide text-muted-foreground">{k}</p>
                <p className="text-lg tabular-nums mt-1">{v}</p>
              </div>
            ))}
          </div>

          <section>
            <h4 className="text-xs uppercase tracking-wide text-muted-foreground mb-2">By feature: credits against cost</h4>
            {data.by_feature.length === 0 ? <p className="text-sm text-muted-foreground">Nothing in this period.</p> : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead><tr className="border-b border-border text-left text-xs text-muted-foreground">
                    <th className="py-2 pr-4 font-medium">Feature</th><th className="py-2 pr-4 font-medium text-right">Calls</th>
                    <th className="py-2 pr-4 font-medium text-right">Credits</th><th className="py-2 pr-4 font-medium text-right">Worth</th>
                    <th className="py-2 pr-4 font-medium text-right">Real cost</th><th className="py-2 font-medium text-right">Margin</th>
                  </tr></thead>
                  <tbody>
                    {data.by_feature.map((f) => (
                      <tr key={f.feature} className="border-b border-border/50 last:border-0">
                        <td className="py-2 pr-4 font-mono text-xs">{f.feature}</td>
                        <td className="py-2 pr-4 text-right tabular-nums">{num(f.calls)}</td>
                        <td className="py-2 pr-4 text-right tabular-nums">{num(f.credits)}</td>
                        <td className="py-2 pr-4 text-right tabular-nums">{usd(Number(f.credit_value_usd))}</td>
                        <td className="py-2 pr-4 text-right tabular-nums">{usd(Number(f.cost_usd))}</td>
                        <td className={`py-2 text-right tabular-nums ${Number(f.margin_usd) < 0 ? "text-destructive" : ""}`}>{usd(Number(f.margin_usd))}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="grid md:grid-cols-2 gap-6">
            <div>
              <h4 className="text-xs uppercase tracking-wide text-muted-foreground mb-2">By model</h4>
              {data.by_model.map((m) => (
                <div key={`${m.provider}-${m.model}`} className="flex items-baseline justify-between gap-3 py-1 text-sm border-b border-border/40 last:border-0">
                  <span><span className="font-mono text-xs">{m.model}</span> <span className="text-xs text-muted-foreground">{m.provider} · {num(m.calls)} calls · {num(Number(m.input_tokens) + Number(m.cache_read_tokens) + Number(m.cache_write_tokens))} in / {num(m.output_tokens)} out</span></span>
                  <span className="tabular-nums">{usd(Number(m.cost_usd))}</span>
                </div>
              ))}
            </div>
            <div>
              <h4 className="text-xs uppercase tracking-wide text-muted-foreground mb-2">By function</h4>
              {data.by_function.map((f) => (
                <div key={f.function_name} className="flex items-baseline justify-between gap-3 py-1 text-sm border-b border-border/40 last:border-0">
                  <span><span className="font-mono text-xs">{f.function_name}</span> <span className="text-xs text-muted-foreground">{num(f.calls)} calls</span></span>
                  <span className="tabular-nums">{usd(Number(f.cost_usd))}</span>
                </div>
              ))}
            </div>
          </section>

          <section>
            <h4 className="text-xs uppercase tracking-wide text-muted-foreground mb-2">Latest calls (up to 100)</h4>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead><tr className="border-b border-border text-left text-xs text-muted-foreground">
                  <th className="py-2 pr-3 font-medium">When</th><th className="py-2 pr-3 font-medium">Feature · function</th>
                  <th className="py-2 pr-3 font-medium">Step</th><th className="py-2 pr-3 font-medium">Model</th>
                  <th className="py-2 pr-3 font-medium text-right">Size</th><th className="py-2 font-medium text-right">Cost</th>
                </tr></thead>
                <tbody>
                  {data.recent.map((c, i) => (
                    <tr key={i} className="border-b border-border/50 last:border-0">
                      <td className="py-2 pr-3 whitespace-nowrap text-xs text-muted-foreground">{new Date(c.created_at).toLocaleString()}</td>
                      <td className="py-2 pr-3 text-xs"><span className="font-mono">{c.feature ?? "—"}</span> <span className="text-muted-foreground">· {c.function_name}</span></td>
                      <td className="py-2 pr-3 font-mono text-xs text-muted-foreground">{c.label ?? c.operation ?? "—"}</td>
                      <td className="py-2 pr-3 font-mono text-xs">{c.model}</td>
                      <td className="py-2 pr-3 text-right tabular-nums text-xs">
                        {c.units != null ? unitText(c.units, c.units_kind) : `${num(Number(c.input_tokens) + Number(c.cache_read_tokens) + Number(c.cache_write_tokens))} in / ${num(c.output_tokens)} out`}
                      </td>
                      <td className="py-2 text-right tabular-nums">{usd(Number(c.cost_usd))}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </Card>
  );
}
