import { motion } from "framer-motion";
import { Mic2, BookOpen, Shield, Compass } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface IntentAccess { study: boolean; preach: boolean; victory: boolean }

const intents = [
  { value: "sermons", label: "Build a message", desc: "Start developing a sermon or teaching", icon: Mic2 },
  { value: "study", label: "Study scripture", desc: "Go deeper into a passage or topic", icon: BookOpen },
  { value: "read", label: "Read the Bible", desc: "Open the Word, with the Greek and Hebrew beside it", icon: BookOpen },
  { value: "victory", label: "Work through a personal struggle", desc: "Get scripture-based direction for what you're facing", icon: Shield },
  { value: "explore", label: "Explore the platform", desc: "Look around and see what's available", icon: Compass },
];

/** Only what this member's plan opens: no Message Builder without Minister, no Walk in Victory without the add-on. */
export const intentsFor = (isMinister: boolean, a: IntentAccess) =>
  intents.filter((i) =>
    i.value === "sermons" ? isMinister && a.preach
      : i.value === "study" ? a.study
      : i.value === "read" ? !a.study
      : i.value === "victory" ? a.victory
      : true);

interface Props {
  /** They said they preach (one of their answers to the first question). */
  isMinister: boolean;
  access: IntentAccess;
  selected: string;
  onChange: (v: string) => void;
  onNext: () => void;
}

export default function OnboardingIntent({ isMinister, access, selected, onChange, onNext }: Props) {
  const shown = intentsFor(isMinister, access);
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="space-y-6 max-w-md mx-auto"
    >
      <div className="text-center">
        <h2 className="font-display text-2xl font-bold text-foreground">What would you like to do today?</h2>
        <p className="text-muted-foreground text-sm mt-1.5">This determines your first experience.</p>
      </div>

      <div className="space-y-3">
        {shown.map((item, i) => (
          <motion.button
            key={item.value}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.06 }}
            type="button"
            onClick={() => onChange(item.value)}
            className={cn(
              "w-full p-4 rounded-xl border-2 text-left transition-all flex items-start gap-4",
              selected === item.value
                ? "border-accent bg-accent/5"
                : "border-border hover:border-accent/40"
            )}
          >
            <div className={cn(
              "h-10 w-10 rounded-lg flex items-center justify-center shrink-0",
              selected === item.value ? "bg-accent/20" : "bg-muted"
            )}>
              <item.icon className={cn("h-5 w-5", selected === item.value ? "text-accent" : "text-muted-foreground")} />
            </div>
            <div>
              <p className="font-semibold text-foreground">{item.label}</p>
              <p className="text-sm text-muted-foreground mt-0.5">{item.desc}</p>
            </div>
          </motion.button>
        ))}
      </div>

      <Button
        onClick={onNext}
        disabled={!selected}
        size="lg"
        className="w-full bg-accent text-accent-foreground hover:bg-accent/90 rounded-xl h-12 text-base font-semibold"
      >
        Continue
      </Button>
    </motion.div>
  );
}
