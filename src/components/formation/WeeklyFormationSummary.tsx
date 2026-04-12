import { motion } from "framer-motion";
import { Sprout, BookOpen, Mic2, Shield, Calendar } from "lucide-react";
import { type FormationSnapshot } from "@/hooks/useFormation";

interface Props {
  snapshot: FormationSnapshot;
}

const signalIcons: Record<string, React.ElementType> = {
  depth: BookOpen,
  clarity: Mic2,
  consistency: Calendar,
  victory: Shield,
  understanding: BookOpen,
  discipline: Calendar,
  application: Shield,
};

export default function WeeklyFormationSummary({ snapshot }: Props) {
  if (!snapshot.summaryText) return null;

  return (
    <div className="glass-card p-5 space-y-4 border-accent/15">
      <div className="flex items-center gap-2.5">
        <div className="h-9 w-9 rounded-xl bg-accent/10 flex items-center justify-center">
          <Sprout className="w-4 h-4 text-accent" />
        </div>
        <div>
          <p className="text-sm font-semibold text-foreground">This Week's Formation</p>
          <p className="text-[11px] text-muted-foreground">Here's what's been happening in your walk</p>
        </div>
      </div>

      <p className="text-xs text-foreground/80 leading-relaxed">{snapshot.summaryText}</p>

      {/* Active signals */}
      {snapshot.signals.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {snapshot.signals.map((signal, i) => {
            const Icon = signalIcons[signal.category] ?? Sprout;
            return (
              <motion.div
                key={i}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: i * 0.05 }}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-accent/5 border border-accent/10"
              >
                <Icon className="w-3 h-3 text-accent" />
                <span className="text-[10px] font-medium text-foreground/70">{signal.label}</span>
              </motion.div>
            );
          })}
        </div>
      )}

      {snapshot.suggestedNextStep && (
        <p className="text-[11px] text-muted-foreground italic">
          Next: {snapshot.suggestedNextStep}
        </p>
      )}
    </div>
  );
}
