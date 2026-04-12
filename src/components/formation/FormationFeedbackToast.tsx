import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Sprout, X } from "lucide-react";
import { getPostActionFeedback } from "@/hooks/useFormation";

interface Props {
  action: "study" | "sermon" | "victory" | "notes";
  show: boolean;
  onDismiss: () => void;
}

export default function FormationFeedbackToast({ action, show, onDismiss }: Props) {
  const [message] = useState(() => getPostActionFeedback(action));

  useEffect(() => {
    if (show) {
      const timer = setTimeout(onDismiss, 5000);
      return () => clearTimeout(timer);
    }
  }, [show, onDismiss]);

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ opacity: 0, y: 20, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 10, scale: 0.95 }}
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 flex items-center gap-3 px-4 py-3 rounded-xl bg-card border border-accent/20 shadow-lg max-w-sm"
        >
          <Sprout className="w-4 h-4 text-accent flex-shrink-0" />
          <p className="text-xs text-foreground/80 leading-relaxed">{message}</p>
          <button onClick={onDismiss} className="text-muted-foreground hover:text-foreground transition-colors flex-shrink-0">
            <X className="w-3.5 h-3.5" />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
