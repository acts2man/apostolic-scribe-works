import { Link } from "react-router-dom";
import { Lock, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface Props {
  feature: string;
  requiredPlan: "believer" | "minister";
  className?: string;
}

const planLabels: Record<string, string> = {
  believer: "Believer",
  minister: "Minister",
};

export default function UpgradePrompt({ feature, requiredPlan, className }: Props) {
  return (
    <div className={cn(
      "glass-card p-6 text-center space-y-4 border-accent/20",
      className
    )}>
      <div className="h-12 w-12 rounded-full bg-accent/10 flex items-center justify-center mx-auto">
        <Lock className="h-6 w-6 text-accent" />
      </div>
      <div>
        <h3 className="font-display text-lg font-semibold text-foreground">
          Upgrade to {planLabels[requiredPlan]}
        </h3>
        <p className="text-sm text-muted-foreground mt-1.5">
          {feature} is available on the {planLabels[requiredPlan]} plan and above.
        </p>
      </div>
      <Link to="/account?tab=plan">
        <Button className="bg-accent text-accent-foreground hover:bg-accent/90 gap-2">
          View Plans <ArrowRight className="h-4 w-4" />
        </Button>
      </Link>
    </div>
  );
}
