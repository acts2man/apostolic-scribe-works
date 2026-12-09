import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Loader2, Search, ShieldCheck } from "lucide-react";
import { useAdminUsers, PLAN_LABELS, PLAN_PRICES } from "@/hooks/useAdminStats";

export default function AdminUsers() {
  const { data, isLoading, error } = useAdminUsers();
  const navigate = useNavigate();
  const [q, setQ] = useState("");

  const rows = useMemo(() => {
    const list = data ?? [];
    const needle = q.trim().toLowerCase();
    if (!needle) return list;
    return list.filter(
      (u) =>
        (u.display_name ?? "").toLowerCase().includes(needle) ||
        u.user_id.toLowerCase().includes(needle)
    );
  }, [data, q]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl text-accent">Users</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Every account on the platform, with what each has built.
        </p>
      </div>

      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search name or id…"
          className="pl-9"
        />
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
            Showing {rows.length} of {data?.length ?? 0}. Email addresses live in Supabase Auth,
            which the browser cannot read — accounts are identified by name and id. Click any row for full detail.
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
                  </tr>
                ))}
                {rows.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-muted-foreground">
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
