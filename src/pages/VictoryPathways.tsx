import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { ArrowLeft, Loader2, ChevronRight, CheckCircle2, BookOpen } from "lucide-react";
import { useVictoryAI } from "@/hooks/useVictoryAssistant";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import WarriorVisual from "@/components/victory/WarriorVisual";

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
      <div className="flex flex-col items-center justify-center py-24 gap-4">
        <Loader2 className="h-8 w-8 animate-spin text-accent/60" />
        <p className="text-sm text-muted-foreground/60">Building your Victory Pathway for "{selectedCategory}"…</p>
      </div>
    );
  }

  if (pathway) {
    const progress = pathway.milestones?.length > 0
      ? (completedMilestones.length / pathway.milestones.length) * 100
      : 0;

    return (
      <div className="space-y-8 max-w-[800px] mx-auto animate-fade-in">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => setPathway(null)}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div className="flex-1">
            <h1 className="text-xl font-bold text-foreground">{pathway.title}</h1>
            <p className="text-sm text-muted-foreground/60">{pathway.description}</p>
          </div>
        </div>

        {pathway.milestones?.length > 0 && (
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs text-muted-foreground/50">
              <span>Progress</span>
              <span>{completedMilestones.length}/{pathway.milestones.length} milestones</span>
            </div>
            <Progress value={progress} className="h-1.5" />
          </div>
        )}

        {pathway.themeScripture?.text && (
          <div className="border-l-2 border-accent/30 pl-5 py-3">
            <p className="text-[10px] uppercase tracking-[0.15em] text-accent/60 font-medium mb-2">Theme Scripture</p>
            <blockquote className="text-base italic text-foreground/80 leading-relaxed">
              "{pathway.themeScripture.text}"
            </blockquote>
            <p className="text-xs text-muted-foreground/50 mt-1">— {pathway.themeScripture.reference}</p>
          </div>
        )}

        {[
          { key: "issueExplanation", label: "Understanding the Issue" },
          { key: "scripturalDiagnosis", label: "Scriptural Diagnosis" },
        ].map(({ key, label }) => pathway[key] && (
          <PathwaySection key={key} label={label}>
            <p className="text-sm text-foreground/70 leading-relaxed">{pathway[key]}</p>
          </PathwaySection>
        ))}

        {pathway.commonLies?.length > 0 && (
          <PathwaySection label="Common Lies vs. Truth">
            <div className="space-y-2">
              {pathway.commonLies.map((lie: string, i: number) => (
                <div key={i} className="flex items-start gap-2.5">
                  <span className="text-destructive/50 text-xs mt-0.5">✗</span>
                  <p className="text-sm text-foreground/60">{lie}</p>
                </div>
              ))}
              {pathway.replacementTruths?.map((t: any, i: number) => (
                <div key={i} className="flex items-start gap-2.5 mt-3">
                  <span className="text-accent/60 text-xs mt-0.5">✓</span>
                  <p className="text-sm text-foreground/70">
                    {t.truth} <span className="text-[10px] text-muted-foreground/40">({t.reference})</span>
                  </p>
                </div>
              ))}
            </div>
          </PathwaySection>
        )}

        {pathway.obedienceSteps?.length > 0 && (
          <PathwaySection label="Obedience Steps">
            <ol className="space-y-2">
              {pathway.obedienceSteps.map((s: string, i: number) => (
                <li key={i} className="flex items-start gap-3 text-sm text-foreground/70">
                  <span className="text-[10px] text-accent/40 mt-1 font-medium">{i + 1}</span>
                  {s}
                </li>
              ))}
            </ol>
          </PathwaySection>
        )}

        {pathway.prayerPrompts?.length > 0 && (
          <PathwaySection label="Prayer Focus">
            <ul className="space-y-2">
              {pathway.prayerPrompts.map((p: string, i: number) => (
                <li key={i} className="text-sm text-foreground/70 italic leading-relaxed">{p}</li>
              ))}
            </ul>
          </PathwaySection>
        )}

        {pathway.reflectionPrompts?.length > 0 && (
          <PathwaySection label="Reflection Questions">
            <ul className="space-y-2">
              {pathway.reflectionPrompts.map((q: string, i: number) => (
                <li key={i} className="text-sm text-foreground/70">{q}</li>
              ))}
            </ul>
          </PathwaySection>
        )}

        {pathway.memoryVerses?.length > 0 && (
          <PathwaySection label="Memory Verses">
            {pathway.memoryVerses.map((v: any, i: number) => (
              <div key={i} className="border-l-2 border-accent/20 pl-4 mb-3">
                <p className="text-sm italic text-foreground/70">"{v.text}"</p>
                <p className="text-[10px] text-muted-foreground/40 mt-0.5">— {v.reference}</p>
              </div>
            ))}
          </PathwaySection>
        )}

        {pathway.milestones?.length > 0 && (
          <PathwaySection label="Milestones">
            <div className="space-y-3">
              {pathway.milestones.map((m: any, i: number) => (
                <div key={i} className="flex items-start gap-3 cursor-pointer group" onClick={() => toggleMilestone(i)}>
                  <div className={cn(
                    "mt-0.5 h-5 w-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-all duration-200",
                    completedMilestones.includes(i) ? "bg-accent border-accent" : "border-border/40 group-hover:border-accent/40"
                  )}>
                    {completedMilestones.includes(i) && <CheckCircle2 className="h-3 w-3 text-accent-foreground" />}
                  </div>
                  <div>
                    <p className={cn("text-sm font-medium transition-all duration-200", completedMilestones.includes(i) ? "line-through text-muted-foreground/50" : "text-foreground")}>{m.title}</p>
                    <p className="text-xs text-muted-foreground/40">{m.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </PathwaySection>
        )}
      </div>
    );
  }

  /* ─── SELECTION VIEW ─── */
  return (
    <div className="relative max-w-[1100px] mx-auto space-y-16">
      {/* Warrior — far right, clean spacing */}
      <div className="fixed top-1/2 -translate-y-1/2 right-2 xl:right-8 w-[320px] h-[500px] pointer-events-none hidden lg:block">
        <WarriorVisual state={selectedCategory ? "engaged" : "idle"} height="h-full" opacity={0.85} brightness={1.1} scale={0.95} />
      </div>

      {/* Hero */}
      <div className="relative text-center space-y-4 pt-8">
        <Button variant="ghost" size="sm" onClick={() => navigate("/victory")} className="mb-2 text-muted-foreground/50">
          <ArrowLeft className="h-4 w-4 mr-1" /> Back
        </Button>
        <motion.h1
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="text-3xl md:text-4xl font-bold text-foreground tracking-tight"
        >
          Victory Pathways
        </motion.h1>
        <p className="text-sm text-muted-foreground/60 max-w-md mx-auto leading-relaxed">
          Guided biblical tracks for overcoming specific struggles. Choose your path.
        </p>
      </div>

      {/* Pathway grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {PATHWAY_SUGGESTIONS.map((p, i) => (
          <motion.button
            key={p}
            onClick={() => handleGenerate(p)}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 * i, duration: 0.35 }}
            className={cn(
              "group flex items-center justify-between p-5 rounded-2xl border border-border/20 bg-card/40 text-left",
              "hover:border-accent/25 hover:bg-card/70 hover:shadow-[0_6px_24px_-8px_hsl(var(--accent)/0.1)]",
              "hover:-translate-y-0.5 transition-all duration-250"
            )}
          >
            <div className="flex items-center gap-3">
              <BookOpen className="h-4 w-4 text-muted-foreground/40 group-hover:text-accent/60 transition-colors duration-200 shrink-0" />
              <span className="text-sm font-medium text-foreground/80 group-hover:text-foreground transition-colors duration-200">{p}</span>
            </div>
            <ChevronRight className="h-4 w-4 text-muted-foreground/30 group-hover:text-accent/50 transition-colors duration-200" />
          </motion.button>
        ))}
      </div>
    </div>
  );
}

function PathwaySection({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-3">
      <p className="text-[10px] font-medium uppercase tracking-[0.15em] text-muted-foreground/50">{label}</p>
      {children}
    </div>
  );
}
