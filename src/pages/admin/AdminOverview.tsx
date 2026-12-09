import { Link } from "react-router-dom";
import { Card } from "@/components/ui/card";
import {
  Users, BookOpen, FileText, Mic, AlertTriangle, DollarSign,
  Loader2, ArrowRight, Activity,
} from "lucide-react";
import { usePlatformCounts, useUsageEvents } from "@/hooks/useAdminStats";
import { useAuth } from "@/contexts/AuthContext";

function Tile({
  icon: Icon, label, value, sub, to,
}: {
  icon: React.ElementType; label: string; value: string | number;
  sub?: string; to?: string;
}) {
  const body = (
    <Card className="p-4 h-full transition-colors hover:border-accent/40">
      <div className="flex items-center gap-2 text-muted-foreground mb-2">
        <Icon className="h-4 w-4 text-accent" />
        <span className="text-xs uppercase tracking-wide">{label}</span>
      </div>
      <p className="text-2xl font-semibold tabular-nums">{value}</p>
      {sub && <p className="text-xs text-muted-foreground mt-1">{sub}</p>}
    </Card>
  );
  return to ? <Link to={to}>{body}</Link> : body;
}

export default function AdminOverview() {
  const { user } = useAuth();
  const { data: counts, isLoading } = usePlatformCounts();
  const { data: usage } = useUsageEvents(30);

  const spend30 = (usage ?? []).reduce((a, e) => a + Number(e.cost_usd ?? 0), 0);
  const failRate =
    counts && counts.jobsTotal > 0
      ? Math.round((counts.jobsFailed / counts.jobsTotal) * 100)
      : 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl text-accent">Dashboard</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Signed in as {user?.email ?? "admin"}. Everything below is live from the database.
        </p>
      </div>

      {isLoading ? (
        <div className="flex items-center gap-2 text-sm text-muted-foreground py-12 justify-center">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading…
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Tile icon={Users} label="Users" value={counts?.users ?? 0} to="/admin/users" />
            <Tile
              icon={DollarSign}
              label="Spend (30 days)"
              value={spend30 > 0 ? `$${spend30.toFixed(2)}` : "—"}
              sub={spend30 > 0 ? undefined : "awaiting first tracked call"}
              to="/admin/costs"
            />
            <Tile
              icon={AlertTriangle}
              label="Job failure rate"
              value={`${failRate}%`}
              sub={`${counts?.jobsFailed ?? 0} failed of ${counts?.jobsTotal ?? 0}`}
              to="/admin/analytics"
            />
            <Tile icon={FileText} label="Sermons" value={counts?.sermons ?? 0} />
            <Tile icon={BookOpen} label="Studies" value={counts?.studies ?? 0} />
            <Tile
              icon={Mic}
              label="Voice profiles"
              value={counts?.voiceProfiles ?? 0}
              sub={`${counts?.kbEntries ?? 0} knowledge base entries`}
            />
          </div>

          <Card className="p-5">
            <div className="flex items-center gap-2 mb-3">
              <Activity className="h-4 w-4 text-accent" />
              <h3 className="font-serif text-lg">Where to look</h3>
            </div>
            <div className="space-y-2 text-sm">
              {[
                { to: "/admin/costs", label: "API Costs", note: "What every generation actually costs, by model and function" },
                { to: "/admin/users", label: "Users", note: "Who is on the platform and what they have built" },
                { to: "/admin/analytics", label: "Analytics", note: "Generation volume, job outcomes and failure reasons" },
                { to: "/admin/keys", label: "API Keys", note: "Which provider keys the backend holds and where to change them" },
                { to: "/admin/audit", label: "System Audit", note: "Database and security health checks" },
              ].map((l) => (
                <Link
                  key={l.to}
                  to={l.to}
                  className="flex items-center justify-between gap-4 rounded-md px-3 py-2 -mx-1 hover:bg-muted transition-colors group"
                >
                  <span>
                    <span className="font-medium">{l.label}</span>
                    <span className="text-muted-foreground"> — {l.note}</span>
                  </span>
                  <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground group-hover:text-accent" />
                </Link>
              ))}
            </div>
          </Card>
        </>
      )}
    </div>
  );
}
