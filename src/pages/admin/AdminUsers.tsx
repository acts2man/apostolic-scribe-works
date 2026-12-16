import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Loader2, Search, ShieldCheck } from "lucide-react";
import { useAdminUsers, PLAN_LABELS, PLAN_PRICES } from "@/hooks/useAdminStats";
import { useApiUsageByUser, type ApiUsageDays } from "@/hooks/useApiUsage";

const usd = (n: number) => (Math.abs(n) >= 1 ? `$${n.toFixed(2)}` : n !== 0 ? `$${n.toFixed(4)}` : "$0.00");

export default function AdminUsers() {
  const { data, isLoading, error } = useAdminUsers();
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const [days, setDays] = useState<ApiUsageDays>(30);
  const { data: usage } = useApiUsageByUser(days);
  const usageOf = useMemo(() => new Map((usage ?? []).map((u) => [u.user_id, u])), [usage]);

  const rows = useMemo(() => {
    const list = data ?? [];
    const needle = q.trim().toLowerCase();
    if (!needle) return list;
    return list.filter(
      (u) =>
        (u.display_name ?? "").toLowerCase().includes(needle) ||
        u.user_id.toLowerCase().includes(needle) ||
        (usageOf.get(u.user_id)?.email ?? "").toLowerCase().includes(needle)
    );
  }, [data, q, usageOf]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl text-accent">Users</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Every account on the platform, with what each has built.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
      <div className="relative w-full max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search name or id…"
          className="pl-9"
        />
      </div>
        <label className="text-xs text-muted-foreground flex items-center gap-2">API usage over
          <select value={days} onChange={(e) => setDays(Number(e.target.value) as ApiUsageDays)} className="border border-border rounded-md bg-background px-2 py-1 text-sm">
            <option value={7}>7 days</option><option value={30}>30 days</option><option value={90}>90 days</option><option value={365}>a year</option>
          </select>
        </label>
      </div>

      {isLoading && (
        <div className="flex items-center gap-2 text-sm text-muted-foreground py-12 justify-center">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading users…
        </div>
      )}

      {error && (
        <Card className="p-5 border-destructive/40">
          <p className="text-sm">Could not load users. Admin role may not be granted.</p>
        </Card>
      )}

      {!isLoading && !error && (
        <>
          <p className="text-xs text-muted-foreground">
            Showing {rows.length} of {data?.length ?? 0}. API cost is what the calls really cost; credits are what the member was charged. Click any row for the full breakdown.
          </p>
          <Card className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
                  <th className="px-4 py-3 font-medium">User</th>
                  <th className="px-4 py-3 font-medium">Plan</th>
                  <th className="px-4 py-3 font-medium">Joined</th>
                  <th className="px-4 py-3 font-medium text-right">Sermons</th>
                  <th className="px-4 py-3 font-medium text-right">KB entries</th>
                  <th className="px-4 py-3 font-medium text-right">Voice</th>
                  <th className="px-4 py-3 font-medium text-right">API cost</th>
                  <th className="px-4 py-3 font-medium text-right">Credits</th>
                  <th className="px-4 py-3 font-medium text-right">Margin</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((u) => (
                  <tr
                    key={u.user_id}
                    onClick={() => navigate(`/admin/users/${u.user_id}`)}
                    className="border-b border-border/50 last:border-0 cursor-pointer hover:bg-muted/50 transition-colors"
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <span className="font-medium">
                          {u.display_name || "(no name set)"}
                        </span>
                        {u.is_admin && (
                          <Badge variant="outline" className="gap-1 border-accent/50 text-accent">
                            <ShieldCheck className="h-3 w-3" /> admin
                          </Badge>
                        )}
                        {!u.onboarding_completed && (
                          <Badge variant="outline" className="text-muted-foreground">
                            onboarding
                          </Badge>
                        )}
                      </div>
                      <span className="block text-xs text-muted-foreground">{usageOf.get(u.user_id)?.email ?? ""}</span>
                      <span className="font-mono text-[11px] text-muted-foreground">
                        {u.user_id}
                      </span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      {u.plan ? (
                        <>
                          <span>{PLAN_LABELS[u.plan] ?? u.plan}</span>
                          <span className="text-muted-foreground text-xs ml-2 tabular-nums">
                            {PLAN_PRICES[u.plan] ? `$${PLAN_PRICES[u.plan].toFixed(2)}/mo` : "free"}
                          </span>
                        </>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-muted-foreground whitespace-nowrap">
                      {u.created_at ? new Date(u.created_at).toLocaleDateString() : "—"}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">{u.sermon_count}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{u.kb_count}</td>
                    <td className="px-4 py-3 text-right tabular-nums whitespace-nowrap">
                      {u.voice_confidence != null ? (
                        <span className={u.voice_confidence >= 70 ? "text-accent" : ""}>
                          {Math.round(u.voice_confidence)}%
                          <span className="text-muted-foreground text-xs ml-1">
                            ({u.voice_uploads ?? 0})
                          </span>
                        </span>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>
                    {(() => { const a = usageOf.get(u.user_id); return (<>
                      <td className="px-4 py-3 text-right tabular-nums">{a ? usd(a.cost_usd) : "$0.00"}<span className="block text-[11px] text-muted-foreground">{a ? `${a.calls} calls` : "no calls"}</span></td>
                      <td className="px-4 py-3 text-right tabular-nums">{a ? Math.round(a.credits_spent) : 0}</td>
                      <td className={`px-4 py-3 text-right tabular-nums ${a && a.margin_usd < 0 ? "text-destructive" : ""}`}>{a ? usd(a.margin_usd) : "$0.00"}</td>
                    </>); })()}
                  </tr>
                ))}
                {rows.length === 0 && (
                  <tr>
                    <td colSpan={9} className="px-4 py-8 text-center text-muted-foreground">
                      No users match that search.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </Card>
        </>
      )}
    </div>
  );
}
