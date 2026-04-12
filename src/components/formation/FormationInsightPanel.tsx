import { motion } from "framer-motion";
import { Sprout, TrendingUp, ArrowRight } from "lucide-react";
import { type FormationSnapshot, getDirectionLabel } from "@/hooks/useFormation";
import { type FormationCategories } from "@/hooks/useFormation";
import { cn } from "@/lib/utils";

interface Props {
  snapshot: FormationSnapshot;
  previousCategories: FormationCategories | null;
}

const categoryLabels: Record<keyof FormationCategories, string> = {
  consistency: "Consistency",
  depth: "Depth",
  clarity: "Clarity",
  discipline: "Discipline",
  victory: "Victory",
  understanding: "Understanding",
  application: "Application",
};

export default function FormationInsightPanel({ snapshot, previousCategories }: Props) {
  const activeCategories = (Object.entries(snapshot.categories) as [keyof FormationCategories, number][])
    .filter(([, v]) => v > 0)
    .sort((a, b) => b[1] - a[1]);

  return (
    <div className="glass-card p-5 space-y-5">
      {/* Header */}
      <div className="flex items-center gap-2.5">
        <div className="h-9 w-9 rounded-xl bg-accent/10 flex items-center justify-center">
          <Sprout className="w-4 h-4 text-accent" />
        </div>
        <div>
          <p className="text-sm font-semibold text-foreground">Formation Insights</p>
          <p className="text-[11px] text-muted-foreground">Who you're becoming through what you're doing</p>
        </div>
      </div>

      {/* Insights */}
      {snapshot.insights.length > 0 && (
        <div className="space-y-2">
          {snapshot.insights.slice(0, 3).map((insight, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.08 }}
              className="flex items-start gap-2.5 text-xs"
            >
              <div className="w-1.5 h-1.5 rounded-full bg-accent mt-1.5 flex-shrink-0" />
              <p className="text-foreground/80 leading-relaxed">{insight}</p>
            </motion.div>
          ))}
        </div>
      )}

      {/* Category indicators */}
      {activeCategories.length > 0 && (
        <div className="space-y-2.5">
          {activeCategories.slice(0, 5).map(([key, value]) => {
            const prev = previousCategories?.[key] ?? 0;
            const direction = value > prev ? "up" : value === prev ? "same" : "down";

            return (
              <div key={key} className="space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-medium text-foreground/70">
                    {categoryLabels[key]}
                  </span>
                  <span className="text-[10px] text-muted-foreground flex items-center gap-1">
                    {direction === "up" && <TrendingUp className="w-3 h-3 text-accent" />}
                    {getDirectionLabel(value)}
                  </span>
                </div>
                <div className="h-1.5 bg-muted/40 rounded-full overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${value}%` }}
                    transition={{ duration: 0.8, delay: 0.1 }}
                    className="h-full rounded-full bg-accent/60"
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Suggested next step */}
      {snapshot.suggestedNextStep && (
        <div className="flex items-center gap-2 p-3 rounded-xl bg-accent/5 border border-accent/10">
          <ArrowRight className="w-3.5 h-3.5 text-accent flex-shrink-0" />
          <p className="text-[11px] text-foreground/70 leading-relaxed">{snapshot.suggestedNextStep}</p>
        </div>
      )}
    </div>
  );
}
