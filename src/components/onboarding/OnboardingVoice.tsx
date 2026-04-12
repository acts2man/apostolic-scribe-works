import { motion } from "framer-motion";
import { AudioLines, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

interface Props {
  onYes: () => void;
  onSkip: () => void;
}

export default function OnboardingVoice({ onYes, onSkip }: Props) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="space-y-6 max-w-md mx-auto text-center"
    >
      <div className="h-14 w-14 rounded-2xl bg-accent/10 flex items-center justify-center mx-auto">
        <AudioLines className="h-7 w-7 text-accent" />
      </div>

      <div>
        <h2 className="font-display text-2xl font-bold text-foreground">
          Train the System to Your Voice
        </h2>
        <p className="text-muted-foreground text-sm mt-2 leading-relaxed max-w-sm mx-auto">
          Upload previous sermons or notes so the system can match your natural preaching style when building messages.
        </p>
      </div>

      <div className="space-y-3 pt-2">
        <Button
          onClick={onYes}
          size="lg"
          className="w-full bg-accent text-accent-foreground hover:bg-accent/90 rounded-xl h-12 text-base font-semibold"
        >
          Yes — Set Up My Voice
          <ArrowRight className="w-4 h-4 ml-2" />
        </Button>
        <Button
          onClick={onSkip}
          variant="ghost"
          size="lg"
          className="w-full rounded-xl h-12 text-base text-muted-foreground hover:text-foreground"
        >
          Skip for now
        </Button>
      </div>

      <p className="text-muted-foreground/60 text-xs">You can always do this later in Settings.</p>
    </motion.div>
  );
}
