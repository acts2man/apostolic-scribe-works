import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { BookOpen, Mic2, Heart, Shield, Target, Check } from "lucide-react";
import { cn } from "@/lib/utils";

const focusOptions = [
  { value: "study", label: "Study", icon: BookOpen },
  { value: "sermons", label: "Message prep", icon: Mic2 },
  { value: "growth", label: "Personal growth", icon: Heart },
  { value: "struggle", label: "Overcoming a struggle", icon: Shield },
];

interface Props {
  currentFocus: string | null;
  onSetFocus: (focus: string) => void;
  isLoading: boolean;
}

export default function WeeklyReset({ currentFocus, onSetFocus, isLoading }: Props) {
  const [selected, setSelected] = useState<string | null>(currentFocus);

  if (currentFocus) {
    const focus = focusOptions.find((f) => f.value === currentFocus);
    return (
      <div className="glass-card p-5 flex items-center gap-3">
        <div className="h-9 w-9 rounded-xl bg-accent/10 flex items-center justify-center">
          <Target className="w-4 h-4 text-accent" />
        </div>
        <div>
          <p className="text-sm font-medium text-foreground">This week's focus</p>
          <p className="text-xs text-muted-foreground">{focus?.label ?? currentFocus}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="glass-card p-5 space-y-4 border-accent/20">
      <div className="flex items-center gap-2">
        <Target className="w-4 h-4 text-accent" />
        <p className="text-sm font-semibold text-foreground">New Week — What are you focusing on?</p>
      </div>
      <div className="grid grid-cols-2 gap-2">
        {focusOptions.map((f) => (
          <button
            key={f.value}
            onClick={() => setSelected(f.value)}
            className={cn(
              "flex items-center gap-2 p-3 rounded-xl border text-xs font-medium transition-all text-left",
              selected === f.value
                ? "border-accent bg-accent/5 text-foreground"
                : "border-border/60 text-muted-foreground hover:border-accent/30"
            )}
          >
            <f.icon className="w-4 h-4 flex-shrink-0" />
            {f.label}
          </button>
        ))}
      </div>
      <AnimatePresence>
        {selected && selected !== currentFocus && (
          <motion.button
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            onClick={() => onSetFocus(selected)}
            disabled={isLoading}
            className="w-full py-2.5 rounded-xl bg-accent text-accent-foreground text-sm font-semibold hover:bg-accent/90 transition-colors disabled:opacity-50"
          >
            {isLoading ? "Saving…" : "Set Focus"}
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
}
