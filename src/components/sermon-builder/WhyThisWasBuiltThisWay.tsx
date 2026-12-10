import { useState, useCallback, useEffect } from "react";
import { Brain, ChevronDown, Loader2, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import ReactMarkdown from "react-markdown";
import type { GeneratedSermon } from "@/hooks/useSermonGeneration";
import { invokeEdgeFunction, TIMEOUT } from "@/lib/invokeEdgeFunction";

interface Props {
  sermon: GeneratedSermon;
  sermonId?: string | null;
  className?: string;
}

export default function WhyThisWasBuiltThisWay({ sermon, sermonId, className }: Props) {
  const [expanded, setExpanded] = useState(false);
  const [analysis, setAnalysis] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const loadAnalysis = useCallback(async () => {
    if (analysis || loading) return;
    setLoading(true);
    try {
      const { data, error } = await invokeEdgeFunction("voice-coach", { action: "analyze", sermon, sermon_id: sermonId }, TIMEOUT.ANALYSIS);
      if (error) throw new Error(error.message);
      setAnalysis(data?.analysis || "Analysis unavailable.");
    } catch (e: any) {
      setAnalysis("Unable to generate analysis at this time. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [sermon, sermonId, analysis, loading]);

  const handleToggle = () => {
    const next = !expanded;
    setExpanded(next);
    if (next && !analysis) loadAnalysis();
  };

  const refresh = () => {
    setAnalysis(null);
    loadAnalysis();
  };

  return (
    <div className={`rounded-2xl bg-card/50 border border-accent/15 overflow-hidden ${className || ""}`}>
      <button
        onClick={handleToggle}
        className="w-full flex items-center justify-between px-6 py-4 hover:bg-muted/20 transition-colors"
      >
        <div className="flex items-center gap-3">
          <div className="h-8 w-8 rounded-full bg-accent/10 flex items-center justify-center">
            <Brain className="h-4 w-4 text-accent" />
          </div>
          <div className="text-left">
            <p className="text-sm font-semibold text-foreground">Why This Was Built This Way</p>
            <p className="text-xs text-muted-foreground">Architecture reasoning, voice application, and honest gaps</p>
          </div>
        </div>
        <ChevronDown className={`h-4 w-4 text-muted-foreground transition-transform ${expanded ? "rotate-180" : ""}`} />
      </button>

      {expanded && (
        <div className="px-6 pb-6 border-t border-border/30 pt-4">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="text-center space-y-3">
                <Loader2 className="h-6 w-6 animate-spin text-accent mx-auto" />
                <p className="text-xs text-muted-foreground">Analyzing architecture reasoning…</p>
              </div>
            </div>
          ) : analysis ? (
            <div className="space-y-4">
              <div className="prose prose-sm prose-invert max-w-none text-sm leading-relaxed">
                <ReactMarkdown>{analysis}</ReactMarkdown>
              </div>
              <div className="pt-3 border-t border-border/20">
                <Button size="sm" variant="ghost" onClick={refresh} className="text-xs text-muted-foreground hover:text-accent gap-1.5">
                  <RefreshCw className="h-3 w-3" /> Re-analyze
                </Button>
              </div>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground text-center py-8">Click to load analysis</p>
          )}
        </div>
      )}
    </div>
  );
}
