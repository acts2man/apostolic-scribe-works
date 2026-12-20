import { motion } from "framer-motion";
import { Lightbulb, Layers, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";

interface Props {
  onFinish: () => void;
  saving: boolean;
  /** Their plan has the Message Builder. Without it, nothing here speaks of building messages. */
  preach?: boolean;
}

const PREACH_STEPS = [
  { icon: Lightbulb, text: "Start with what you have — a burden, a scripture, a thought" },
  { icon: Layers, text: "Build with structure and clarity" },
  { icon: CheckCircle2, text: "Apply truth in real life" },
];
const STUDY_STEPS = [
  { icon: Lightbulb, text: "Start with what you have — a verse, a word, a question" },
  { icon: Layers, text: "Go deeper into the text in front of you" },
  { icon: CheckCircle2, text: "Apply truth in real life" },
];

export default function OnboardingExplainer({ onFinish, saving, preach = false }: Props) {
  const steps = preach ? PREACH_STEPS : STUDY_STEPS;
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="space-y-8 max-w-md mx-auto text-center"
    >
      <div>
        <h2 className="font-display text-2xl font-bold text-foreground">How MinistryOS Works</h2>
        <p className="text-muted-foreground text-sm mt-1.5">Three simple principles.</p>
      </div>

      <div className="space-y-4">
        {steps.map((s, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.15 + i * 0.12 }}
            className="flex items-start gap-4 p-4 rounded-xl bg-muted/30 text-left"
          >
            <div className="h-10 w-10 rounded-lg bg-accent/15 flex items-center justify-center flex-shrink-0">
              <s.icon className="w-5 h-5 text-accent" />
            </div>
            <p className="text-sm text-foreground/80 leading-relaxed pt-2">{s.text}</p>
          </motion.div>
        ))}
      </div>

      <Button
        onClick={onFinish}
        disabled={saving}
        size="lg"
        className="w-full bg-accent text-accent-foreground hover:bg-accent/90 rounded-xl h-12 text-base font-semibold"
      >
        {saving ? "Setting up…" : "Get Started"}
      </Button>
    </motion.div>
  );
}
