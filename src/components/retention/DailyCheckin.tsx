import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Sun, CloudRain, Wind, Compass, ArrowRight, Check } from "lucide-react";
import { cn } from "@/lib/utils";

const moods = [
  { value: "focused", label: "Focused and growing", icon: Sun, color: "text-green-500" },
  { value: "struggling", label: "Struggling in an area", icon: CloudRain, color: "text-blue-400" },
  { value: "distracted", label: "Feeling distracted", icon: Wind, color: "text-amber-400" },
  { value: "need_direction", label: "Need direction", icon: Compass, color: "text-accent" },
];

interface Props {
  onCheckin: (mood: string) => void;
  isLoading: boolean;
  completed: boolean;
  completedMood?: string;
}

export default function DailyCheckin({ onCheckin, isLoading, completed, completedMood }: Props) {
  const [selected, setSelected] = useState<string | null>(null);

  if (completed) {
    const mood = moods.find((m) => m.value === completedMood);
    return (
      <div className="glass-card p-5 flex items-center gap-3">
        <div className="h-9 w-9 rounded-xl bg-green-500/10 flex items-center justify-center">
          <Check className="w-4 h-4 text-green-500" />
        </div>
        <div>
          <p className="text-sm font-medium text-foreground">Today's check-in complete</p>
          <p className="text-xs text-muted-foreground">{mood?.label ?? "Checked in"}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="glass-card p-5 space-y-4">
      <div>
        <p className="text-sm font-semibold text-foreground">How are you doing today?</p>
        <p className="text-xs text-muted-foreground mt-0.5">Quick check-in to guide your session</p>
      </div>
      <div className="grid grid-cols-2 gap-2">
        {moods.map((m) => (
          <button
            key={m.value}
            onClick={() => setSelected(m.value)}
            className={cn(
              "flex items-center gap-2.5 p-3 rounded-xl border text-left transition-all text-xs font-medium",
              selected === m.value
                ? "border-accent bg-accent/5 text-foreground"
                : "border-border/60 hover:border-accent/30 text-muted-foreground hover:text-foreground"
            )}
          >
            <m.icon className={cn("w-4 h-4 flex-shrink-0", selected === m.value ? m.color : "")} />
            {m.label}
          </button>
        ))}
      </div>
      <AnimatePresence>
        {selected && (
          <motion.button
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            onClick={() => onCheckin(selected)}
            disabled={isLoading}
            className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-accent text-accent-foreground text-sm font-semibold hover:bg-accent/90 transition-colors disabled:opacity-50"
          >
            {isLoading ? "Saving…" : "Check In"}
            {!isLoading && <ArrowRight className="w-3.5 h-3.5" />}
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
}
