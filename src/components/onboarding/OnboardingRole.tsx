import { motion } from "framer-motion";
import { Mic, GraduationCap, BookOpen, HandHeart, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const ROLES = [
  { value: "minister", label: "Minister / Preacher", desc: "Prepare sermons and lead your congregation", icon: Mic },
  { value: "teacher", label: "Teacher", desc: "Teach and explain scripture to others", icon: GraduationCap },
  { value: "student", label: "Bible Student", desc: "Study scripture and grow in understanding", icon: BookOpen },
  { value: "believer", label: "Growing in my walk with God", desc: "Personal growth and spiritual development", icon: HandHeart },
];

/** The one saved in profiles.role: the first chosen, in this list's order (a minister who also teaches is a minister). */
export const primaryRole = (chosen: string[]) => ROLES.find((r) => chosen.includes(r.value))?.value ?? "";

interface Props {
  /** Every answer that fits: a minister may also be a teacher and growing in their walk (owner, 2026-12-20). */
  selected: string[];
  onChange: (v: string[]) => void;
  onNext: () => void;
}

export default function OnboardingRole({ selected, onChange, onNext }: Props) {
  const toggle = (v: string) => onChange(selected.includes(v) ? selected.filter((x) => x !== v) : [...selected, v]);
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="space-y-6 max-w-md mx-auto"
    >
      <div className="text-center">
        <h2 className="font-display text-2xl font-bold text-foreground">How will you use MinistryOS?</h2>
        <p className="text-muted-foreground text-sm mt-1.5">Choose all that fit you.</p>
      </div>

      <div className="space-y-3">
        {ROLES.map((r, i) => { const on = selected.includes(r.value); return (
          <motion.button
            key={r.value}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.06 }}
            type="button"
            role="checkbox"
            aria-checked={on}
            onClick={() => toggle(r.value)}
            className={cn(
              "w-full p-4 rounded-xl border-2 text-left transition-all flex items-start gap-4",
              on
                ? "border-accent bg-accent/5"
                : "border-border hover:border-accent/40"
            )}
          >
            <div className={cn(
              "h-10 w-10 rounded-lg flex items-center justify-center shrink-0",
              on ? "bg-accent/20" : "bg-muted"
            )}>
              <r.icon className={cn("h-5 w-5", on ? "text-accent" : "text-muted-foreground")} />
            </div>
            <div>
              <p className="font-semibold text-foreground">{r.label}</p>
              <p className="text-sm text-muted-foreground mt-0.5">{r.desc}</p>
            </div>
            <span
              aria-hidden="true"
              className={cn(
                "ml-auto mt-2 h-5 w-5 rounded-md border-2 flex items-center justify-center shrink-0 transition-colors",
                on ? "border-accent bg-accent text-accent-foreground" : "border-border"
              )}
            >
              {on && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
            </span>
          </motion.button>
        ); })}
      </div>

      <Button
        onClick={onNext}
        disabled={selected.length === 0}
        size="lg"
        className="w-full bg-accent text-accent-foreground hover:bg-accent/90 rounded-xl h-12 text-base font-semibold"
      >
        Continue
      </Button>
    </motion.div>
  );
}
