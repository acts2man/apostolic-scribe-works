import { useState, useCallback } from "react";
import { BarChart3, ChevronDown, Check, AlertTriangle, Loader2, Shield, MessageCircleQuestion } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import type { GeneratedSermon } from "@/hooks/useSermonGeneration";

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
  human_review_answers: Record<string, any>;
}

const OVERALL_LABELS: Record<string, string> = {
  structure_match: "Structure",
  tone_match: "Tone",
  cadence_match: "Cadence",
  phrase_authenticity: "Phrases",
  theology_match: "Theology",
  application_match: "Application",
  altar_match: "Altar Call",
  spoken_naturalness: "Spoken Feel",
  non_native_risk: "Non-Native Risk",
  overall_authenticity: "Overall",
};

const SECTION_ICONS: Record<string, string> = {
  opening: "🤝", context: "🌍", tension: "⚡", revelation: "💡",
  anchor: "🎯", application: "💬", build: "🔥", altar: "🙏",
};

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
  const [expanded, setExpanded] = useState(false);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ScorecardResult | null>(null);

  const runEvaluation = useCallback(async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("voice-evaluate", {
        body: { action: "scorecard", sermon_content: sermon, sermon_id: sermonId },
      });
      if (error) throw error;
      setResult(data);
      setExpanded(true);
      toast.success("Evaluation complete");
    } catch (e: any) {
      toast.error(e.message || "Evaluation failed");
    } finally {
      setLoading(false);
    }
  }, [sermon, sermonId]);

  return (
    <div className="glass-card overflow-hidden">
      <button
        onClick={() => result ? setExpanded(prev => !prev) : runEvaluation()}
        className="w-full flex items-center justify-between px-5 py-4 hover:bg-muted/30 transition-colors"
      >
        <div className="flex items-center gap-3">
          <Shield className="h-5 w-5 text-accent" />
          <div className="text-left">
            <p className="text-sm font-semibold text-foreground">Voice Authenticity Scorecard</p>
            <p className="text-xs text-muted-foreground">
              {result ? "Detailed section-by-section evaluation" : "Run a deep evaluation of this sermon"}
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
            <Button size="sm" variant="outline" className="text-xs" onClick={(e) => { e.stopPropagation(); runEvaluation(); }}>
              Evaluate
            </Button>
          )}
          {result && <ChevronDown className={`h-4 w-4 text-muted-foreground transition-transform ${expanded ? "rotate-180" : ""}`} />}
        </div>
      </button>

      {expanded && result && (
        <div className="px-5 pb-5 space-y-5 border-t border-border/30 pt-4">
          {/* Confidence Warnings */}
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

          {/* Overall Scores Grid */}
          <div>
            <h4 className="text-xs font-semibold text-accent uppercase tracking-wider mb-3">Overall Scores</h4>
            <div className="grid grid-cols-2 gap-x-4 gap-y-2">
              {Object.entries(OVERALL_LABELS).map(([key, label]) => (
                <ScoreBar key={key} value={result.overall?.[key] || 0} label={label} />
              ))}
            </div>
          </div>

          {/* Section Scores */}
          <div>
            <h4 className="text-xs font-semibold text-accent uppercase tracking-wider mb-3">Section-Level Evaluation</h4>
            <div className="space-y-2">
              {Object.entries(result.sections || {}).map(([key, sec]) => (
                <div key={key} className="bg-muted/20 rounded-lg p-3">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm font-medium text-foreground flex items-center gap-1.5">
                      <span>{SECTION_ICONS[key] || "📄"}</span> {key.charAt(0).toUpperCase() + key.slice(1)}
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

          {/* Strengths & Weaknesses */}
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
                <h4 className="text-xs font-semibold text-amber-500 uppercase tracking-wider mb-2">Weaknesses</h4>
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

          {/* Non-native phrases */}
          {result.non_native_phrases?.length > 0 && (
            <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-3">
              <h4 className="text-xs font-semibold text-destructive uppercase tracking-wider mb-2">Non-Native Phrases Detected ({result.non_native_phrases.length})</h4>
              <div className="flex flex-wrap gap-1.5">
                {result.non_native_phrases.map((p, i) => (
                  <span key={i} className="text-xs bg-destructive/10 text-destructive px-2.5 py-1 rounded-full line-through">"{p}"</span>
                ))}
              </div>
            </div>
          )}

          {/* Spoken Issues */}
          {result.spoken_issues?.length > 0 && (
            <div>
              <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Lines That Sound Written (Not Spoken)</h4>
              <ul className="space-y-1">
                {result.spoken_issues.map((s, i) => (
                  <li key={i} className="text-xs text-muted-foreground italic">"{s}"</li>
                ))}
              </ul>
            </div>
          )}

          {/* Human Review Summary */}
          {result.human_review_answers && (
            <div>
              <h4 className="text-xs font-semibold text-accent uppercase tracking-wider mb-2 flex items-center gap-1.5">
                <MessageCircleQuestion className="h-3.5 w-3.5" /> Review Questions
              </h4>
              <div className="grid grid-cols-2 gap-1.5">
                {[
                  ["sounds_like_me", "Sounds like me?"],
                  ["would_say_aloud", "Would say aloud?"],
                  ["started_too_intense", "Started too intense?"],
                  ["moved_too_fast", "Moved too fast?"],
                  ["unfolded_naturally", "Unfolded naturally?"],
                  ["connected_before_pressed", "Connected first?"],
                  ["too_polished", "Too polished?"],
                  ["too_generic", "Too generic?"],
                  ["altar_preserved_voice", "Altar kept voice?"],
                ].map(([key, label]) => {
                  const val = result.human_review_answers[key];
                  const isGood = key === "started_too_intense" || key === "moved_too_fast" || key === "too_polished" || key === "too_generic" ? !val : val;
                  return (
                    <div key={key} className="flex items-center gap-1.5 text-xs">
                      <span className={isGood ? "text-green-500" : "text-red-400"}>{isGood ? "✓" : "✗"}</span>
                      <span className="text-muted-foreground">{label}</span>
                    </div>
                  );
                })}
              </div>
              {result.human_review_answers.least_authentic_section && (
                <p className="text-xs text-muted-foreground mt-2">
                  Weakest section: <strong className="text-foreground">{result.human_review_answers.least_authentic_section}</strong>
                </p>
              )}
            </div>
          )}

          {/* Re-evaluate */}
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
