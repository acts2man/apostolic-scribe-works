import { motion } from "framer-motion";
import { Mic, GraduationCap, BookOpen, HandHeart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const roles = [
  { value: "minister", label: "Minister / Preacher", desc: "Prepare sermons and lead your congregation", icon: Mic },
  { value: "teacher", label: "Teacher", desc: "Teach and explain scripture to others", icon: GraduationCap },
  { value: "student", label: "Bible Student", desc: "Study scripture and grow in understanding", icon: BookOpen },
  { value: "believer", label: "Growing in my walk with God", desc: "Personal growth and spiritual development", icon: HandHeart },
];

interface Props {
  selected: string;
  onChange: (v: string) => void;
  onNext: () => void;
}

export default function OnboardingRole({ selected, onChange, onNext }: Props) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="space-y-6 max-w-md mx-auto"
    >
      <div className="text-center">
        <h2 className="font-display text-2xl font-bold text-foreground">How will you use Ministry OS?</h2>
        <p className="text-muted-foreground text-sm mt-1.5">This helps us personalize your experience.</p>
      </div>

      <div className="space-y-3">
        {roles.map((r, i) => (
          <motion.button
            key={r.value}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.06 }}
            onClick={() => onChange(r.value)}
            className={cn(
              "w-full p-4 rounded-xl border-2 text-left transition-all flex items-start gap-4",
              selected === r.value
                ? "border-accent bg-accent/5"
                : "border-border hover:border-accent/40"
            )}
          >
            <div className={cn(
              "h-10 w-10 rounded-lg flex items-center justify-center shrink-0",
              selected === r.value ? "bg-accent/20" : "bg-muted"
            )}>
              <r.icon className={cn("h-5 w-5", selected === r.value ? "text-accent" : "text-muted-foreground")} />
            </div>
            <div>
              <p className="font-semibold text-foreground">{r.label}</p>
              <p className="text-sm text-muted-foreground mt-0.5">{r.desc}</p>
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
