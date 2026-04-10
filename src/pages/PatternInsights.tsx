import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Eye, ArrowLeft, Loader2, RefreshCw } from "lucide-react";
import { useVictoryAI } from "@/hooks/useVictoryAssistant";

export default function PatternInsights() {
  const navigate = useNavigate();
  const { detectPatterns } = useVictoryAI();
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const handleDetect = async () => {
    setLoading(true);
    try {
      const res = await detectPatterns.mutateAsync();
      setResult(res);
    } finally {
      setLoading(false);
    }
  };

  const confidenceColor = (c: string) => {
    if (c === "strong") return "destructive" as const;
    if (c === "moderate") return "default" as const;
    return "secondary" as const;
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate("/victory")}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="font-display text-xl font-bold flex items-center gap-2">
              <Eye className="h-5 w-5 text-accent" /> Pattern Insights
            </h1>
            <p className="text-sm text-muted-foreground">Discover recurring patterns in your spiritual walk.</p>
          </div>
        </div>
        <Button size="sm" onClick={handleDetect} disabled={loading}>
          {loading ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <RefreshCw className="h-4 w-4 mr-1" />}
          {loading ? "Analyzing…" : result ? "Refresh" : "Detect Patterns"}
        </Button>
      </div>

      {!result && !loading && (
        <Card>
          <CardContent className="py-12 text-center space-y-3">
            <Eye className="h-10 w-10 text-muted-foreground/30 mx-auto" />
            <p className="text-sm text-muted-foreground">
              Pattern detection analyzes your check-ins, battles, and journal entries to surface recurring struggles, triggers, and growth indicators.
            </p>
            <p className="text-xs text-muted-foreground">The more check-ins you complete, the stronger the insights become.</p>
            <Button onClick={handleDetect}>Detect Patterns</Button>
          </CardContent>
        </Card>
      )}

      {loading && (
        <Card>
          <CardContent className="py-12 text-center">
            <Loader2 className="h-8 w-8 animate-spin text-accent mx-auto mb-3" />
            <p className="text-sm text-muted-foreground">Analyzing your spiritual data for patterns…</p>
          </CardContent>
        </Card>
      )}

      {result && !loading && (
        <div className="space-y-4">
          {/* Patterns */}
          {result.patterns?.length > 0 && (
            <div className="space-y-3">
              <h2 className="text-sm font-semibold text-foreground">Detected Patterns</h2>
              {result.patterns.map((p: any, i: number) => (
                <Card key={i}>
                  <CardContent className="pt-5 space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="font-medium text-sm">{p.title}</h3>
                      <Badge variant={confidenceColor(p.confidence)} className="text-[10px] capitalize">{p.confidence}</Badge>
                    </div>
                    <p className="text-sm text-foreground/80 leading-relaxed">{p.description}</p>

                    {p.supportingSignals?.length > 0 && (
                      <div>
                        <p className="text-xs text-muted-foreground font-medium mb-1">Supporting signals:</p>
                        <ul className="list-disc list-inside text-xs text-muted-foreground space-y-0.5">
                          {p.supportingSignals.map((s: string, j: number) => <li key={j}>{s}</li>)}
                        </ul>
                      </div>
                    )}

                    {p.suggestedScriptures?.length > 0 && (
                      <div className="space-y-1.5">
                        {p.suggestedScriptures.map((s: any, j: number) => (
                          <blockquote key={j} className="border-l-2 border-accent/40 pl-3">
                            <p className="text-xs italic text-foreground/70">"{s.text}"</p>
                            <p className="text-[10px] text-muted-foreground font-medium">— {s.reference}</p>
                          </blockquote>
                        ))}
                      </div>
                    )}

                    {p.suggestedActions?.length > 0 && (
                      <div>
                        <p className="text-xs text-muted-foreground font-medium mb-1">Suggested actions:</p>
                        <ul className="list-disc list-inside text-xs text-foreground/70 space-y-0.5">
                          {p.suggestedActions.map((a: string, j: number) => <li key={j}>{a}</li>)}
                        </ul>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          {/* Growth Indicators */}
          {result.growthIndicators?.length > 0 && (
            <Card className="border-accent/20 bg-accent/5">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm text-accent">Growth Indicators</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="list-disc list-inside text-sm text-foreground/80 space-y-1">
                  {result.growthIndicators.map((g: string, i: number) => <li key={i}>{g}</li>)}
                </ul>
              </CardContent>
            </Card>
          )}

          {/* Areas Needing Attention */}
          {result.areasNeedingAttention?.length > 0 && (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm text-destructive">Areas Needing Attention</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="list-disc list-inside text-sm text-foreground/80 space-y-1">
                  {result.areasNeedingAttention.map((a: string, i: number) => <li key={i}>{a}</li>)}
                </ul>
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
