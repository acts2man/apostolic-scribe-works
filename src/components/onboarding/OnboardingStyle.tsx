import { motion } from "framer-motion";
import { Gem, List, ScrollText, BookMarked, Flame, Megaphone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// The six v1 preaching styles. Values match the DB CHECK constraint on
// profiles.preaching_style / sermons.preaching_style.
const styles = [
  { value: "revelatory", label: "Revelatory", desc: "Build the whole message around one governing truth and go deep.", icon: Gem },
  { value: "topical", label: "Topical", desc: "A few clear points under one unifying theme.", icon: List },
  { value: "narrative", label: "Story-Driven", desc: "Let a Bible story carry the message.", icon: ScrollText },
  { value: "teaching", label: "Teaching", desc: "Walk the passage line by line, explaining as you go.", icon: BookMarked },
  { value: "prophetic", label: "Prophetic", desc: "Direct, urgent, declaration — build the heat.", icon: Flame },
  { value: "evangelistic", label: "Evangelistic", desc: "Build everything toward a strong altar call.", icon: Megaphone },
];

interface Props {
  selected: string;
  onChange: (v: string) => void;
  onNext: () => void;
}

export default function OnboardingStyle({ selected, onChange, onNext }: Props) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="space-y-6 max-w-md mx-auto"
    >
      <div className="text-center">
        <h2 className="font-display text-2xl font-bold text-foreground">How do you preach?</h2>
        <p className="text-muted-foreground text-sm mt-1.5">
          We'll build your messages this way. You can change it anytime, or pick a different style for any single message.
        </p>
      </div>

      <div className="space-y-3">
        {styles.map((s, i) => (
          <motion.button
            key={s.value}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.06 }}
            onClick={() => onChange(s.value)}
            className={cn(
              "w-full p-4 rounded-xl border-2 text-left transition-all flex items-start gap-4",
              selected === s.value
                ? "border-accent bg-accent/5"
                : "border-border hover:border-accent/40"
            )}
          >
            <div className={cn(
              "h-10 w-10 rounded-lg flex items-center justify-center shrink-0",
              selected === s.value ? "bg-accent/20" : "bg-muted"
            )}>
              <s.icon className={cn("h-5 w-5", selected === s.value ? "text-accent" : "text-muted-foreground")} />
            </div>
            <div>
              <p className="font-semibold text-foreground">{s.label}</p>
              <p className="text-sm text-muted-foreground mt-0.5">{s.desc}</p>
            </div>
          </motion.button>
        ))}
      </div>

      <div className="space-y-2">
        <Button
          onClick={onNext}
          size="lg"
          className="w-full bg-accent text-accent-foreground hover:bg-accent/90 rounded-xl h-12 text-base font-semibold"
        >
          Continue
        </Button>
        {/* Skippable — leaving it unset keeps preaching_style NULL; the first
            message build will prompt for a style. */}
        <button
          onClick={onNext}
          className="w-full text-sm text-muted-foreground/60 hover:text-muted-foreground transition-colors"
        >
          Not sure yet — I'll choose later
        </button>
      </div>
    </motion.div>
  );
}
