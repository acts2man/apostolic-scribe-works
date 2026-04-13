import { useEffect, useState } from "react";
import { useSystemAudit, type SystemAuditRecord, type AuditCategory } from "@/hooks/useSystemAudit";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { ShieldCheck, AlertTriangle, XCircle, RefreshCw, ChevronDown, ChevronUp } from "lucide-react";
import { format } from "date-fns";

function statusColor(status: string) {
  if (status === "pass") return "text-emerald-400";
  if (status === "partial") return "text-amber-400";
  return "text-red-400";
}

function statusIcon(status: string) {
  if (status === "pass") return <ShieldCheck className="h-4 w-4 text-emerald-400" />;
  if (status === "partial") return <AlertTriangle className="h-4 w-4 text-amber-400" />;
  return <XCircle className="h-4 w-4 text-red-400" />;
}

function ScoreBar({ label, value }: { label: string; value: number }) {
  const color = value >= 75 ? "bg-emerald-500" : value >= 50 ? "bg-amber-500" : "bg-red-500";
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-xs">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-mono font-bold">{value}</span>
      </div>
      <div className="h-2 rounded-full bg-muted">
        <div className={`h-full rounded-full ${color} transition-all`} style={{ width: `${Math.min(value, 100)}%` }} />
      </div>
    </div>
  );
}

function AuditCard({ audit }: { audit: SystemAuditRecord }) {
  const [expanded, setExpanded] = useState(false);
  const v = audit.verdict;
  const failCount = (audit.audit_categories || []).filter((c: AuditCategory) => c.status === "fail").length;
  const partialCount = (audit.audit_categories || []).filter((c: AuditCategory) => c.status === "partial").length;

  return (
    <Card className="border-border/40 bg-card/60">
      <CardHeader className="pb-3 cursor-pointer" onClick={() => setExpanded(!expanded)}>
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Badge variant="outline" className="text-xs uppercase">{audit.output_type}</Badge>
              <span className="text-muted-foreground text-xs">{format(new Date(audit.created_at), "MMM d, h:mm a")}</span>
            </CardTitle>
            <div className="flex gap-3 text-xs">
              <span className="text-emerald-400">{10 - failCount - partialCount} pass</span>
              <span className="text-amber-400">{partialCount} partial</span>
              <span className="text-red-400">{failCount} fail</span>
              {audit.critical_failures.length > 0 && (
                <span className="text-red-500 font-bold">⚠ {audit.critical_failures.length} critical</span>
              )}
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right">
              <div className={`text-2xl font-mono font-bold ${v.fidelity_score >= 75 ? "text-emerald-400" : v.fidelity_score >= 50 ? "text-amber-400" : "text-red-400"}`}>
                {v.fidelity_score}
              </div>
              <div className="text-xs text-muted-foreground">fidelity</div>
            </div>
            {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </div>
        </div>
      </CardHeader>

      {expanded && (
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <ScoreBar label="Voice Similarity" value={v.voice_similarity} />
            <ScoreBar label="Structural Accuracy" value={v.structural_accuracy} />
            <ScoreBar label="Depth Accuracy" value={v.depth_accuracy} />
            <ScoreBar label="Cadence Authenticity" value={v.cadence_authenticity} />
          </div>

          <Separator />

          <div className="space-y-2">
            <h4 className="text-xs font-semibold uppercase text-muted-foreground">Category Results</h4>
            {(audit.audit_categories || []).map((cat: AuditCategory, i: number) => (
              <div key={i} className="rounded-md border border-border/30 p-2 space-y-1">
                <div className="flex items-center gap-2">
                  {statusIcon(cat.status)}
                  <span className={`text-sm font-medium ${statusColor(cat.status)}`}>{cat.category}</span>
                </div>
                <p className="text-xs text-muted-foreground">{cat.explanation}</p>
                {cat.what_went_wrong && (
                  <p className="text-xs text-red-400">⚠ {cat.what_went_wrong}</p>
                )}
                {cat.what_should_have_happened && (
                  <p className="text-xs text-emerald-400/70">→ {cat.what_should_have_happened}</p>
                )}
              </div>
            ))}
          </div>

          {audit.critical_failures.length > 0 && (
            <>
              <Separator />
              <div className="space-y-1">
                <h4 className="text-xs font-semibold uppercase text-red-400">Critical Failures</h4>
                {audit.critical_failures.map((f, i) => (
                  <div key={i} className="text-xs text-red-300 flex items-center gap-1">
                    <XCircle className="h-3 w-3" /> {f}
                  </div>
                ))}
              </div>
            </>
          )}

          {Object.keys(audit.root_causes || {}).length > 0 && (
            <>
              <Separator />
              <div className="space-y-1">
                <h4 className="text-xs font-semibold uppercase text-muted-foreground">Root Causes</h4>
                {Object.entries(audit.root_causes).map(([failure, engine], i) => (
                  <div key={i} className="text-xs flex justify-between">
                    <span className="text-muted-foreground">{failure}</span>
                    <Badge variant="secondary" className="text-xs">{engine}</Badge>
                  </div>
                ))}
              </div>
            </>
          )}

          <Separator />
          <div className="flex gap-2 flex-wrap">
            <span className="text-xs text-muted-foreground">Engines ran:</span>
            {audit.engines_executed.map((e, i) => (
              <Badge key={i} variant="outline" className="text-xs">{e}</Badge>
            ))}
          </div>
          {audit.engines_skipped.length > 0 && (
            <div className="flex gap-2 flex-wrap">
              <span className="text-xs text-red-400">Skipped:</span>
              {audit.engines_skipped.map((e, i) => (
                <Badge key={i} variant="destructive" className="text-xs">{e}</Badge>
              ))}
            </div>
          )}
        </CardContent>
      )}
    </Card>
  );
}

export default function SystemAuditDashboard() {
  const { audits, loading, fetchAudits } = useSystemAudit();

  useEffect(() => {
    fetchAudits();
  }, [fetchAudits]);

  const avgFidelity = audits.length
    ? Math.round(audits.reduce((s, a) => s + (a.verdict?.fidelity_score || 0), 0) / audits.length)
    : 0;

  const totalCritical = audits.reduce((s, a) => s + (a.critical_failures?.length || 0), 0);

  return (
    <div className="min-h-screen bg-background p-4 md:p-8">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground">System Self-Audit</h1>
            <p className="text-sm text-muted-foreground">Architecture compliance diagnostics — internal only</p>
          </div>
          <Button variant="outline" size="sm" onClick={() => fetchAudits()} disabled={loading}>
            <RefreshCw className={`h-4 w-4 mr-1 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
        </div>

        <div className="grid grid-cols-3 gap-4">
          <Card className="bg-card/60">
            <CardContent className="pt-4 text-center">
              <div className={`text-3xl font-mono font-bold ${avgFidelity >= 75 ? "text-emerald-400" : avgFidelity >= 50 ? "text-amber-400" : "text-red-400"}`}>
                {avgFidelity}
              </div>
              <div className="text-xs text-muted-foreground">Avg Fidelity</div>
            </CardContent>
          </Card>
          <Card className="bg-card/60">
            <CardContent className="pt-4 text-center">
              <div className="text-3xl font-mono font-bold">{audits.length}</div>
              <div className="text-xs text-muted-foreground">Total Audits</div>
            </CardContent>
          </Card>
          <Card className="bg-card/60">
            <CardContent className="pt-4 text-center">
              <div className={`text-3xl font-mono font-bold ${totalCritical > 0 ? "text-red-400" : "text-emerald-400"}`}>
                {totalCritical}
              </div>
              <div className="text-xs text-muted-foreground">Critical Failures</div>
            </CardContent>
          </Card>
        </div>

        <ScrollArea className="h-[calc(100vh-280px)]">
          <div className="space-y-3">
            {audits.length === 0 && !loading && (
              <p className="text-center text-muted-foreground py-12">No audits yet. Generate a sermon or study to trigger an automatic audit.</p>
            )}
            {audits.map((audit) => (
              <AuditCard key={audit.id} audit={audit} />
            ))}
          </div>
        </ScrollArea>
      </div>
    </div>
  );
}
