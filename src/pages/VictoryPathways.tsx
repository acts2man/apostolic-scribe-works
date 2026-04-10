import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Compass, ArrowLeft, Loader2, ChevronRight, CheckCircle2, BookOpen } from "lucide-react";
import { useVictoryAI, BATTLE_CATEGORIES } from "@/hooks/useVictoryAssistant";

const PATHWAY_SUGGESTIONS = [
  "Overcoming Fear", "Battling Temptation", "Healing From Offense",
  "Rebuilding Prayer Consistency", "Overcoming Shame", "Walking Through Grief",
  "Guarding the Mind", "Growing in Discipline", "Restoring Joy",
  "Becoming Consistent in the Word", "Walking in Purity", "Enduring Spiritual Warfare",
];

export default function VictoryPathways() {
  const navigate = useNavigate();
  const { getResponse } = useVictoryAI();
  const [selectedCategory, setSelectedCategory] = useState("");
  const [pathway, setPathway] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [completedMilestones, setCompletedMilestones] = useState<number[]>([]);

  const handleGenerate = async (cat: string) => {
    setSelectedCategory(cat);
    setLoading(true);
    setCompletedMilestones([]);
    try {
      const { data, error } = await (await import("@/integrations/supabase/client")).supabase.functions.invoke("victory-assist", {
        body: { action: "generate-pathway", category: cat },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      setPathway(data);
    } catch (e: any) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const toggleMilestone = (idx: number) => {
    setCompletedMilestones((prev) =>
      prev.includes(idx) ? prev.filter((i) => i !== idx) : [...prev, idx]
    );
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-3">
        <Loader2 className="h-8 w-8 animate-spin text-accent" />
        <p className="text-sm text-muted-foreground">Building your Victory Pathway for "{selectedCategory}"…</p>
      </div>
    );
  }

  if (pathway) {
    const progress = pathway.milestones?.length > 0
      ? (completedMilestones.length / pathway.milestones.length) * 100
      : 0;

    return (
      <div className="space-y-6 max-w-3xl">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => setPathway(null)}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div className="flex-1">
            <h1 className="font-display text-xl font-bold">{pathway.title}</h1>
            <p className="text-sm text-muted-foreground">{pathway.description}</p>
          </div>
        </div>

        {/* Progress */}
        {pathway.milestones?.length > 0 && (
          <div className="space-y-1">
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>Progress</span>
              <span>{completedMilestones.length}/{pathway.milestones.length} milestones</span>
            </div>
            <Progress value={progress} className="h-2" />
          </div>
        )}

        {/* Theme Scripture */}
        {pathway.themeScripture?.text && (
          <Card className="border-accent/30 bg-accent/5">
            <CardContent className="pt-5">
              <p className="text-xs uppercase tracking-widest text-accent font-semibold mb-2">Theme Scripture</p>
              <blockquote className="font-display text-base italic text-foreground leading-relaxed">
                "{pathway.themeScripture.text}"
              </blockquote>
              <p className="text-sm text-muted-foreground mt-1">— {pathway.themeScripture.reference}</p>
            </CardContent>
          </Card>
        )}

        {/* Issue + Diagnosis */}
        {pathway.issueExplanation && (
          <Card>
            <CardContent className="pt-5">
              <h3 className="text-xs uppercase tracking-widest text-muted-foreground font-semibold mb-2">Understanding the Issue</h3>
              <p className="text-sm text-foreground/80 leading-relaxed">{pathway.issueExplanation}</p>
            </CardContent>
          </Card>
        )}

        {pathway.scripturalDiagnosis && (
          <Card>
            <CardContent className="pt-5">
              <h3 className="text-xs uppercase tracking-widest text-primary font-semibold mb-2">Scriptural Diagnosis</h3>
              <p className="text-sm text-foreground/80 leading-relaxed">{pathway.scripturalDiagnosis}</p>
            </CardContent>
          </Card>
        )}

        {/* Lies vs Truth */}
        {pathway.commonLies?.length > 0 && (
          <Card>
            <CardContent className="pt-5 space-y-3">
              <h3 className="text-xs uppercase tracking-widest text-destructive font-semibold mb-2">Common Lies</h3>
              {pathway.commonLies.map((lie: string, i: number) => (
                <div key={i} className="flex items-start gap-2">
                  <span className="text-destructive text-sm">✗</span>
                  <p className="text-sm text-foreground/70">{lie}</p>
                </div>
              ))}
              {pathway.replacementTruths?.length > 0 && (
                <>
                  <h3 className="text-xs uppercase tracking-widest text-accent font-semibold mt-4 mb-2">Replacement Truths</h3>
                  {pathway.replacementTruths.map((t: any, i: number) => (
                    <div key={i} className="flex items-start gap-2">
                      <span className="text-accent text-sm">✓</span>
                      <p className="text-sm text-foreground/80">
                        {t.truth} <span className="text-xs text-muted-foreground">({t.reference})</span>
                      </p>
                    </div>
                  ))}
                </>
              )}
            </CardContent>
          </Card>
        )}

        {/* Obedience Steps */}
        {pathway.obedienceSteps?.length > 0 && (
          <Card>
            <CardContent className="pt-5">
              <h3 className="text-xs uppercase tracking-widest text-accent font-semibold mb-2">Obedience Steps</h3>
              <ol className="list-decimal list-inside space-y-1.5">
                {pathway.obedienceSteps.map((s: string, i: number) => (
                  <li key={i} className="text-sm text-foreground/80">{s}</li>
                ))}
              </ol>
            </CardContent>
          </Card>
        )}

        {/* Prayer Prompts */}
        {pathway.prayerPrompts?.length > 0 && (
          <Card>
            <CardContent className="pt-5">
              <h3 className="text-xs uppercase tracking-widest text-accent font-semibold mb-2">Prayer Focus</h3>
              <ul className="list-disc list-inside space-y-1.5">
                {pathway.prayerPrompts.map((p: string, i: number) => (
                  <li key={i} className="text-sm text-foreground/80 italic">{p}</li>
                ))}
              </ul>
            </CardContent>
          </Card>
        )}

        {/* Reflection Prompts */}
        {pathway.reflectionPrompts?.length > 0 && (
          <Card>
            <CardContent className="pt-5">
              <h3 className="text-xs uppercase tracking-widest text-muted-foreground font-semibold mb-2">Reflection Questions</h3>
              <ul className="space-y-2">
                {pathway.reflectionPrompts.map((q: string, i: number) => (
                  <li key={i} className="text-sm text-foreground/80">{q}</li>
                ))}
              </ul>
            </CardContent>
          </Card>
        )}

        {/* Memory Verses */}
        {pathway.memoryVerses?.length > 0 && (
          <Card>
            <CardContent className="pt-5">
              <h3 className="text-xs uppercase tracking-widest text-primary font-semibold mb-2">Memory Verses</h3>
              {pathway.memoryVerses.map((v: any, i: number) => (
                <blockquote key={i} className="border-l-2 border-accent/50 pl-3 mb-3">
                  <p className="text-sm italic text-foreground/80">"{v.text}"</p>
                  <p className="text-[10px] text-muted-foreground font-medium mt-0.5">— {v.reference}</p>
                </blockquote>
              ))}
            </CardContent>
          </Card>
        )}

        {/* Milestones */}
        {pathway.milestones?.length > 0 && (
          <Card>
            <CardContent className="pt-5">
              <h3 className="text-xs uppercase tracking-widest text-accent font-semibold mb-3">Milestones</h3>
              <div className="space-y-3">
                {pathway.milestones.map((m: any, i: number) => (
                  <div key={i} className="flex items-start gap-3 cursor-pointer" onClick={() => toggleMilestone(i)}>
                    <div className={`mt-0.5 h-5 w-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors ${
                      completedMilestones.includes(i) ? "bg-accent border-accent" : "border-muted-foreground/30"
                    }`}>
                      {completedMilestones.includes(i) && <CheckCircle2 className="h-3 w-3 text-accent-foreground" />}
                    </div>
                    <div>
                      <p className={`text-sm font-medium ${completedMilestones.includes(i) ? "line-through text-muted-foreground" : ""}`}>{m.title}</p>
                      <p className="text-xs text-muted-foreground">{m.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => navigate("/victory")}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <h1 className="font-display text-xl font-bold flex items-center gap-2">
            <Compass className="h-5 w-5 text-accent" /> Victory Pathways
          </h1>
          <p className="text-sm text-muted-foreground">Guided biblical tracks for overcoming specific struggles.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {PATHWAY_SUGGESTIONS.map((p) => (
          <Card key={p} className="cursor-pointer hover:border-accent/50 transition-colors" onClick={() => handleGenerate(p)}>
            <CardContent className="py-5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-accent shrink-0" />
                <span className="text-sm font-medium">{p}</span>
              </div>
              <ChevronRight className="h-4 w-4 text-muted-foreground" />
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
