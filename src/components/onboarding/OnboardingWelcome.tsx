import { motion } from "framer-motion";
import { Church, Heart, Shield, User } from "lucide-react";
import { Button } from "@/components/ui/button";

interface Props {
  onNext: () => void;
}

export default function OnboardingWelcome({ onNext }: Props) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="text-center space-y-8 max-w-md mx-auto"
    >
      <div className="h-16 w-16 rounded-2xl bg-accent/10 flex items-center justify-center mx-auto">
        <Church className="h-8 w-8 text-accent" />
      </div>

      <div>
        <h1 className="font-display text-3xl md:text-4xl font-bold text-foreground tracking-tight">
          Welcome to Ministry OS
        </h1>
        <p className="text-muted-foreground mt-3 leading-relaxed">
          A system to help you study deeper, build with clarity, and grow in truth.
        </p>
      </div>

      <div className="space-y-3 text-left">
        {[
          { icon: Heart, text: "This is not replacing your relationship with God" },
          { icon: Shield, text: "This system is built to assist you — not think for you" },
          { icon: User, text: "You're in control of what you build" },
        ].map((item, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.3 + i * 0.1 }}
            className="flex items-start gap-3 p-3 rounded-xl bg-muted/30"
          >
            <item.icon className="w-4 h-4 text-accent mt-0.5 flex-shrink-0" />
            <p className="text-sm text-foreground/80">{item.text}</p>
          </motion.div>
        ))}
      </div>

      <Button
        onClick={onNext}
        size="lg"
        className="w-full bg-accent text-accent-foreground hover:bg-accent/90 rounded-xl h-12 text-base font-semibold"
      >
        Continue
      </Button>
    </motion.div>
  );
}
