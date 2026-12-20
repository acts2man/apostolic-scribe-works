import { Link } from "react-router-dom";
import { Lock, ArrowRight, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSubscription } from "@/hooks/useSubscription";

interface Props {
  remaining: number;
  onClose?: () => void;
}

export default function GenerationLimitPrompt({ remaining, onClose }: Props) {
  if (remaining > 0) return null;

  return (
    <div className="glass-card p-6 text-center space-y-4 border-accent/20 border">
      <div className="h-12 w-12 rounded-full bg-accent/10 flex items-center justify-center mx-auto">
        <Zap className="h-6 w-6 text-accent" />
      </div>
      <div>
        <h3 className="font-display text-lg font-semibold text-foreground">
          Out of credits
        </h3>
        <p className="text-sm text-muted-foreground mt-1.5">
          You've used this month's credits. A credit pack or a bigger plan
          lets you keep going.
        </p>
      </div>
      <Link to="/account?tab=plan">
        <Button className="bg-accent text-accent-foreground hover:bg-accent/90 gap-2">
          See plans and packs <ArrowRight className="h-4 w-4" />
        </Button>
      </Link>
    </div>
  );
}
