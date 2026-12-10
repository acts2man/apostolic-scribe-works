import { useState, useCallback } from "react";
import { BarChart3, ChevronDown, Check, AlertTriangle, Loader2, Anchor } from "lucide-react";
import SectionIconMap from "@/components/icons/SectionIcons";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import type { GeneratedSermon } from "@/hooks/useSermonGeneration";
import { useAuth } from "@/contexts/AuthContext";
import { displayError } from "@/lib/edgeFunctionError";
import { invokeEdgeFunction, TIMEOUT } from "@/lib/invokeEdgeFunction";

interface Props {
  sermon: GeneratedSermon;
  sermonId?: string | null;
}

interface ScorecardResult {
  overall: Record<string, number>;
  sections: Record<string, { score: number; notes: string }>;
  non_native_phrases: string[];
  spoken_issues: string[];
  strengths: string[];
  weaknesses: string[];
  confidence_warnings: string[];
}

const OVERALL_LABELS: Record<string, string> = {
  structure_score: "Structure (30%)",
  revelation_score: "Revelation (25%)",
  scripture_score: "Scripture (15%)",
  application_score: "Application (15%)",
  intensity_score: "Intensity (10%)",
  phrase_score: "Phrases (5%)",
  spoken_naturalness: "Spoken Feel",
  overall_authenticity: "Overall",
};

function SectionIconInline({ sectionKey }: { sectionKey: string }) {
  const Icon = SectionIconMap[sectionKey as keyof typeof SectionIconMap];
  if (!Icon) return <span className="text-muted-foreground">•</span>;
  return <Icon className="h-3.5 w-3.5 text-accent/70 inline" />;
}

function ScoreBar({ value, label }: { value: number; label: string }) {
  const color = value >= 70 ? "bg-green-500" : value >= 50 ? "bg-amber-500" : "bg-red-400";
  const textColor = value >= 70 ? "text-green-500" : value >= 50 ? "text-amber-500" : "text-red-400";
  return (
    <div className="space-y-1">
      <div className="flex justify-between items-center">
        <span className="text-xs text-muted-foreground">{label}</span>
        <span className={`text-xs font-bold ${textColor}`}>{value}%</span>
      </div>
      <div className="h-1.5 bg-muted/30 rounded-full overflow-hidden">
        <div className={`h-full rounded-full transition-all ${color}`} style={{ width: `${value}%` }} />
      </div>
    </div>
  );
}

export default function VoiceScorecard({ sermon, sermonId }: Props) {
  const { user, loading: authLoading } = useAuth();
  const [expanded, setExpanded] = useState(false);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ScorecardResult | null>(null);

  const runEvaluation = useCallback(async () => {
    if (authLoading) {
      toast.info("Still loading your session — try again in a moment");
      return;
    }

    if (!user) {
      toast.error("Please sign in to run the scorecard");
      return;
    }

    setLoading(true);
    try {
      const { data, error } = await invokeEdgeFunction("voice-evaluate", { action: "scorecard", sermon_content: sermon, sermon_id: sermonId }, TIMEOUT.ANALYSIS);
      if (error) {
        console.error("Voice scorecard error:", error);
        throw new Error(typeof error === "object" && error.message ? error.message : "Evaluation failed — the request may have timed out. Please try again.");
      }
      if (!data || !data.overall) {
        throw new Error("Evaluation returned incomplete data — please try again.");
      }
      setResult(data);
      setExpanded(true);
      toast.success("Evaluation complete");
    } catch (e: any) {
      const msg = displayError(e, "Evaluation failed — please try again.");
      if (msg.includes("Failed to send")) {
        toast.error("Connection issue — please check your network and try again");
      } else {
        toast.error(msg);
      }
    } finally {
      setLoading(false);
    }
  }, [authLoading, sermon, sermonId, user]);

  return (
    <div className="glass-card overflow-hidden">
      <button
        onClick={() => result ? setExpanded(prev => !prev) : runEvaluation()}
        className="w-full flex items-center justify-between px-5 py-4 hover:bg-muted/30 transition-colors"
      >
        <div className="flex items-center gap-3">
          <Anchor className="h-5 w-5 text-accent" />
          <div className="text-left">
            <p className="text-sm font-semibold text-foreground">Voice Authenticity Scorecard</p>
            <p className="text-xs text-muted-foreground">
              {result ? "Structure · Revelation · Scripture · Application · Intensity" : "Run a deep evaluation of this sermon"}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {loading && <Loader2 className="h-4 w-4 animate-spin text-accent" />}
          {result && (
            <span className={`text-lg font-bold ${(result.overall?.overall_authenticity || 0) >= 70 ? "text-green-500" : (result.overall?.overall_authenticity || 0) >= 50 ? "text-amber-500" : "text-red-400"}`}>
              {result.overall?.overall_authenticity || 0}%
            </span>
          )}
          {!loading && !result && (
            <Button size="sm" variant="outline" className="text-xs" disabled={loading || authLoading || !user} onClick={(e) => { e.stopPropagation(); runEvaluation(); }}>
              Evaluate
            </Button>
          )}
          {result && <ChevronDown className={`h-4 w-4 text-muted-foreground transition-transform ${expanded ? "rotate-180" : ""}`} />}
        </div>
      </button>

      {expanded && result && (
        <div className="px-5 pb-5 space-y-5 border-t border-border/30 pt-4">
          {result.confidence_warnings?.length > 0 && (
            <div className="bg-amber-500/10 border border-amber-500/20 rounded-lg p-3 space-y-1.5">
              <h4 className="text-xs font-semibold text-amber-500 uppercase tracking-wider">Confidence Warnings</h4>
              {result.confidence_warnings.map((w, i) => (
                <p key={i} className="text-xs text-muted-foreground flex items-start gap-1.5">
                  <AlertTriangle className="h-3 w-3 text-amber-500 mt-0.5 shrink-0" /> {w}
                </p>
              ))}
            </div>
          )}

          <div>
            <h4 className="text-xs font-semibold text-accent uppercase tracking-wider mb-3">Voice Match Scores</h4>
            <div className="grid grid-cols-2 gap-x-4 gap-y-2">
              {Object.entries(OVERALL_LABELS).map(([key, label]) => (
                <ScoreBar key={key} value={result.overall?.[key] || 0} label={label} />
              ))}
            </div>
          </div>

          {Object.keys(result.sections || {}).length > 0 && (
            <div>
              <h4 className="text-xs font-semibold text-accent uppercase tracking-wider mb-3">Section-Level Evaluation</h4>
              <div className="space-y-2">
                {Object.entries(result.sections).map(([key, sec]) => (
                  <div key={key} className="bg-muted/20 rounded-lg p-3">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm font-medium text-foreground flex items-center gap-1.5">
                        <SectionIconInline sectionKey={key} /> {key.charAt(0).toUpperCase() + key.slice(1)}
                      </span>
                      <span className={`text-sm font-bold ${sec.score >= 70 ? "text-green-500" : sec.score >= 50 ? "text-amber-500" : "text-red-400"}`}>
                        {sec.score}%
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground">{sec.notes}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            {result.strengths?.length > 0 && (
              <div>
                <h4 className="text-xs font-semibold text-green-500 uppercase tracking-wider mb-2">Strengths</h4>
                <ul className="space-y-1">
                  {result.strengths.map((s, i) => (
                    <li key={i} className="text-xs text-muted-foreground flex items-start gap-1.5">
                      <Check className="h-3 w-3 text-green-500 mt-0.5 shrink-0" /> {s}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {result.weaknesses?.length > 0 && (
              <div>
                <h4 className="text-xs font-semibold text-amber-500 uppercase tracking-wider mb-2">Areas to Improve</h4>
                <ul className="space-y-1">
                  {result.weaknesses.map((w, i) => (
                    <li key={i} className="text-xs text-muted-foreground flex items-start gap-1.5">
                      <AlertTriangle className="h-3 w-3 text-amber-500 mt-0.5 shrink-0" /> {w}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {result.non_native_phrases?.length > 0 && (
            <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-3">
              <h4 className="text-xs font-semibold text-destructive uppercase tracking-wider mb-2">Non-Native Phrases ({result.non_native_phrases.length})</h4>
              <div className="flex flex-wrap gap-1.5">
                {result.non_native_phrases.map((p, i) => (
                  <span key={i} className="text-xs bg-destructive/10 text-destructive px-2.5 py-1 rounded-full line-through">"{p}"</span>
                ))}
              </div>
            </div>
          )}

          <div className="pt-2 border-t border-border/30">
            <Button size="sm" variant="outline" onClick={runEvaluation} disabled={loading} className="text-xs gap-1.5">
              {loading ? <Loader2 className="h-3 w-3 animate-spin" /> : <BarChart3 className="h-3 w-3" />}
              Re-evaluate
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
