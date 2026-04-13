import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Brain } from "lucide-react";

const ANALYSIS_PHASES = [
  "Detecting entry patterns…",
  "Analyzing cadence and intensity…",
  "Measuring revelation style…",
  "Building preaching mind profile…",
  "Evaluating application logic…",
  "Refining intensity curve…",
  "Mapping governing frameworks…",
  "Calibrating voice model…",
];

export default function AnalyzingOverlay() {
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setPhase(p => (p + 1) % ANALYSIS_PHASES.length);
    }, 2800);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="rounded-2xl bg-card/80 border border-accent/20 p-10 flex flex-col items-center justify-center space-y-6 min-h-[240px]">
      <motion.div
        animate={{ rotate: 360 }}
        transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
      >
        <Brain className="h-10 w-10 text-accent" />
      </motion.div>

      <AnimatePresence mode="wait">
        <motion.p
          key={phase}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.4 }}
          className="text-sm text-foreground/70 font-medium tracking-wide"
        >
          {ANALYSIS_PHASES[phase]}
        </motion.p>
      </AnimatePresence>

      <div className="flex gap-1.5">
        {ANALYSIS_PHASES.map((_, i) => (
          <div
            key={i}
            className={`h-1 w-6 rounded-full transition-all duration-500 ${
              i <= phase ? "bg-accent/60" : "bg-muted/30"
            }`}
          />
        ))}
      </div>
    </div>
  );
}
