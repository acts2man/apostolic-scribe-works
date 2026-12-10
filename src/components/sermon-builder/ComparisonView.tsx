import { useState, useCallback } from "react";
import { GitCompare, Loader2, ChevronDown, Trophy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import type { GeneratedSermon } from "@/hooks/useSermonGeneration";
import { displayError } from "@/lib/edgeFunctionError";
import { invokeEdgeFunction, TIMEOUT } from "@/lib/invokeEdgeFunction";

interface Props {
  currentSermon: GeneratedSermon;
  versions: { label: string; content: GeneratedSermon }[];
}

interface ComparisonResult {
  preferred: string;
  a_score: number;
  b_score: number;
  comparison: Record<string, { a: number; b: number; winner: string; reason: string }>;
  why_preferred: string;
  what_a_did_better: string[];
  what_b_did_better: string[];
}

export default function ComparisonView({ currentSermon, versions }: Props) {
  const [expanded, setExpanded] = useState(false);
  const [loading, setLoading] = useState(false);
  const [selectedVersion, setSelectedVersion] = useState(0);
  const [result, setResult] = useState<ComparisonResult | null>(null);

  const runComparison = useCallback(async () => {
    if (!versions.length) return;
    setLoading(true);
    try {
      const { data, error } = await invokeEdgeFunction("voice-evaluate", {
          action: "compare",
          version_a: currentSermon,
          version_b: versions[selectedVersion].content,
        }, TIMEOUT.ANALYSIS);
      if (error) throw error;
      setResult(data);
      setExpanded(true);
      toast.success("Comparison complete");
    } catch (e: any) {
      toast.error(displayError(e, "Comparison failed"));
    } finally {
      setLoading(false);
    }
  }, [currentSermon, versions, selectedVersion]);

  if (!versions.length) return null;

  const CATEGORY_LABELS: Record<string, string> = {
    tone: "Tone", cadence: "Cadence", spoken_quality: "Spoken Quality",
    phrase_authenticity: "Phrases", pacing: "Pacing", altar: "Altar Call",
  };

  return (
    <div className="glass-card overflow-hidden">
      <button
        onClick={() => result ? setExpanded(prev => !prev) : undefined}
        className="w-full flex items-center justify-between px-5 py-4 hover:bg-muted/30 transition-colors"
      >
        <div className="flex items-center gap-3">
          <GitCompare className="h-5 w-5 text-accent" />
          <div className="text-left">
            <p className="text-sm font-semibold text-foreground">Version Comparison</p>
            <p className="text-xs text-muted-foreground">Compare this sermon against a previous version</p>
          </div>
        </div>
        {result && <ChevronDown className={`h-4 w-4 text-muted-foreground transition-transform ${expanded ? "rotate-180" : ""}`} />}
      </button>

      <div className="px-5 pb-5 space-y-4 border-t border-border/30 pt-4">
        {/* Version selector */}
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground">Compare against:</span>
          <select
            value={selectedVersion}
            onChange={e => setSelectedVersion(Number(e.target.value))}
            className="text-xs bg-muted/30 border border-border rounded px-2 py-1 text-foreground"
          >
            {versions.map((v, i) => (
              <option key={i} value={i}>{v.label}</option>
            ))}
          </select>
          <Button size="sm" variant="outline" onClick={runComparison} disabled={loading} className="text-xs gap-1.5 ml-auto">
            {loading ? <Loader2 className="h-3 w-3 animate-spin" /> : <GitCompare className="h-3 w-3" />}
            Compare
          </Button>
        </div>

        {result && expanded && (
          <div className="space-y-4 animate-fade-in">
            {/* Winner */}
            <div className="bg-accent/10 border border-accent/20 rounded-lg p-4 text-center">
              <Trophy className="h-5 w-5 text-accent mx-auto mb-1" />
              <p className="text-sm font-semibold text-foreground">
                Version {result.preferred} is more authentic
              </p>
              <p className="text-xs text-muted-foreground mt-1">{result.why_preferred}</p>
              <div className="flex justify-center gap-6 mt-3">
                <div className="text-center">
                  <p className="text-[10px] text-muted-foreground">Current (A)</p>
                  <p className={`text-xl font-bold ${result.a_score >= 70 ? "text-green-500" : "text-amber-500"}`}>{result.a_score}%</p>
                </div>
                <div className="text-center">
                  <p className="text-[10px] text-muted-foreground">{versions[selectedVersion].label} (B)</p>
                  <p className={`text-xl font-bold ${result.b_score >= 70 ? "text-green-500" : "text-amber-500"}`}>{result.b_score}%</p>
                </div>
              </div>
            </div>

            {/* Category breakdown */}
            <div className="space-y-2">
              {Object.entries(result.comparison || {}).map(([key, comp]) => (
                <div key={key} className="bg-muted/20 rounded-lg p-3">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-medium text-foreground">{CATEGORY_LABELS[key] || key}</span>
                    <span className="text-[10px] text-accent font-semibold">Winner: {comp.winner}</span>
                  </div>
                  <div className="flex gap-4 mb-1">
                    <div className="flex-1">
                      <div className="flex justify-between text-[10px] text-muted-foreground mb-0.5"><span>A</span><span>{comp.a}%</span></div>
                      <div className="h-1 bg-muted/30 rounded-full overflow-hidden">
                        <div className={`h-full rounded-full ${comp.winner === "A" ? "bg-green-500" : "bg-muted-foreground/40"}`} style={{ width: `${comp.a}%` }} />
                      </div>
                    </div>
                    <div className="flex-1">
                      <div className="flex justify-between text-[10px] text-muted-foreground mb-0.5"><span>B</span><span>{comp.b}%</span></div>
                      <div className="h-1 bg-muted/30 rounded-full overflow-hidden">
                        <div className={`h-full rounded-full ${comp.winner === "B" ? "bg-green-500" : "bg-muted-foreground/40"}`} style={{ width: `${comp.b}%` }} />
                      </div>
                    </div>
                  </div>
                  <p className="text-[10px] text-muted-foreground">{comp.reason}</p>
                </div>
              ))}
            </div>

            {/* What each did better */}
            <div className="grid grid-cols-2 gap-3">
              {result.what_a_did_better?.length > 0 && (
                <div>
                  <h4 className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">Current did better</h4>
                  <ul className="space-y-1">
                    {result.what_a_did_better.map((s, i) => (
                      <li key={i} className="text-xs text-muted-foreground">• {s}</li>
                    ))}
                  </ul>
                </div>
              )}
              {result.what_b_did_better?.length > 0 && (
                <div>
                  <h4 className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">{versions[selectedVersion].label} did better</h4>
                  <ul className="space-y-1">
                    {result.what_b_did_better.map((s, i) => (
                      <li key={i} className="text-xs text-muted-foreground">• {s}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
