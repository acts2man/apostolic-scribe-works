import { useState, useEffect, useCallback } from "react";
import { TrendingUp, TrendingDown, Minus, Loader2, RefreshCw, BarChart3 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { invokeEdgeFunction, TIMEOUT } from "@/lib/invokeEdgeFunction";

interface Datapoint {
  date: string;
  overall: number;
  structure: number;
  revelation: number;
  application: number;
  scripture: number;
  intensity: number;
  spoken: number;
  phrase: number;
  non_native_count: number;
}

interface TrendsData {
  datapoints: Datapoint[];
  summary: string;
}

const METRICS: { key: keyof Datapoint; label: string; invert?: boolean }[] = [
  { key: "overall", label: "Overall Authenticity" },
  { key: "structure", label: "Structure Match" },
  { key: "revelation", label: "Revelation Clarity" },
  { key: "application", label: "Application Match" },
  { key: "scripture", label: "Scripture Handling" },
  { key: "intensity", label: "Intensity Curve" },
  { key: "spoken", label: "Spoken Naturalness" },
  { key: "phrase", label: "Phrase Authenticity" },
  { key: "non_native_count", label: "Non-Native Phrases", invert: true },
];

function TrendIcon({ value, invert }: { value: number; invert?: boolean }) {
  const isGood = invert ? value <= 0 : value >= 0;
  if (value === 0) return <Minus className="h-3.5 w-3.5 text-muted-foreground" />;
  if (isGood) return <TrendingUp className="h-3.5 w-3.5 text-green-500" />;
  return <TrendingDown className="h-3.5 w-3.5 text-red-400" />;
}

export default function ImprovementDashboard() {
  const [data, setData] = useState<TrendsData | null>(null);
  const [loading, setLoading] = useState(false);

  const loadTrends = useCallback(async () => {
    setLoading(true);
    try {
      const { data: result, error } = await invokeEdgeFunction("voice-evaluate", { action: "trends" }, TIMEOUT.ANALYSIS);
      if (error) throw error;
      setData(result);
    } catch {
      // silent
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadTrends(); }, [loadTrends]);

  if (loading && !data) {
    return (
      <div className="glass-card p-8 flex items-center justify-center gap-2 text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" /> Loading improvement data…
      </div>
    );
  }

  if (!data || data.datapoints.length === 0) {
    return (
      <div className="glass-card p-6 text-center">
        <BarChart3 className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
        <p className="text-sm text-muted-foreground">No evaluation data yet. Use the Voice Scorecard on generated sermons to start tracking improvement.</p>
      </div>
    );
  }

  const pts = data.datapoints;
  const latest = pts[pts.length - 1];
  const earliest = pts[0];
  const delta = (key: keyof Datapoint) => (Number(latest[key]) || 0) - (Number(earliest[key]) || 0);

  return (
    <div className="glass-card overflow-hidden">
      <div className="flex items-center justify-between px-5 py-4">
        <div className="flex items-center gap-3">
          <TrendingUp className="h-5 w-5 text-accent" />
          <div>
            <p className="text-sm font-semibold text-foreground">Improvement Dashboard</p>
            <p className="text-xs text-muted-foreground">{pts.length} evaluations tracked</p>
          </div>
        </div>
        <Button size="sm" variant="ghost" onClick={loadTrends} disabled={loading} className="text-xs gap-1.5">
          <RefreshCw className={`h-3 w-3 ${loading ? "animate-spin" : ""}`} /> Refresh
        </Button>
      </div>

      <div className="px-5 pb-5 space-y-4">
        <p className="text-sm text-foreground bg-muted/20 rounded-lg p-3">{data.summary}</p>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {METRICS.map(({ key, label, invert }) => {
            const d = delta(key);
            const current = Number(latest[key]) || 0;
            const isGood = invert ? d <= 0 : d >= 0;
            return (
              <div key={key} className="bg-muted/20 rounded-lg p-3 text-center">
                <p className="text-[10px] text-muted-foreground uppercase tracking-wider mb-1">{label}</p>
                <p className={`text-xl font-bold ${key === "non_native_count" ? (current <= 2 ? "text-green-500" : "text-amber-500") : current >= 70 ? "text-green-500" : current >= 50 ? "text-amber-500" : "text-red-400"}`}>
                  {key === "non_native_count" ? current : `${current}%`}
                </p>
                {pts.length >= 2 && (
                  <div className="flex items-center justify-center gap-1 mt-1">
                    <TrendIcon value={d} invert={invert} />
                    <span className={`text-[10px] font-medium ${isGood ? "text-green-500" : d === 0 ? "text-muted-foreground" : "text-red-400"}`}>
                      {d >= 0 ? "+" : ""}{key === "non_native_count" ? d : `${d}%`}
                    </span>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Mini sparkline — simple text representation */}
        {pts.length >= 3 && (
          <div>
            <h4 className="text-xs font-semibold text-accent uppercase tracking-wider mb-2">Authenticity Over Time</h4>
            <div className="flex items-end gap-1 h-12">
              {pts.map((pt, i) => {
                const h = Math.max(4, (pt.overall / 100) * 48);
                return (
                  <div
                    key={i}
                    className={`flex-1 rounded-t transition-all ${pt.overall >= 70 ? "bg-green-500/60" : pt.overall >= 50 ? "bg-amber-500/60" : "bg-red-400/60"}`}
                    style={{ height: `${h}px` }}
                    title={`${new Date(pt.date).toLocaleDateString()}: ${pt.overall}%`}
                  />
                );
              })}
            </div>
            <div className="flex justify-between mt-1">
              <span className="text-[9px] text-muted-foreground">{new Date(pts[0].date).toLocaleDateString()}</span>
              <span className="text-[9px] text-muted-foreground">{new Date(pts[pts.length - 1].date).toLocaleDateString()}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
