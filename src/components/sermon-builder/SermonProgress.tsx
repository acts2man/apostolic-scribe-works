import { cn } from "@/lib/utils";
import { Check } from "lucide-react";

const STEPS = [
  { label: "Input", short: "1" },
  { label: "Audience", short: "2" },
  { label: "Tone", short: "3" },
  { label: "Goal", short: "4" },
  { label: "Generate", short: "5" },
];

interface Props {
  currentStep: number;
}

export default function SermonProgress({ currentStep }: Props) {
  return (
    <div className="flex items-center justify-between w-full max-w-lg mx-auto mb-8">
      {STEPS.map((step, i) => {
        const done = i < currentStep;
        const active = i === currentStep;
        return (
          <div key={i} className="flex items-center flex-1 last:flex-none">
            <div className="flex flex-col items-center gap-1.5">
              <div
                className={cn(
                  "w-9 h-9 rounded-full flex items-center justify-center text-sm font-semibold transition-all duration-300",
                  done && "bg-accent text-accent-foreground",
                  active && "bg-accent text-accent-foreground ring-4 ring-accent/20",
                  !done && !active && "bg-muted text-muted-foreground"
                )}
              >
                {done ? <Check className="h-4 w-4" /> : step.short}
              </div>
              <span className={cn(
                "text-[10px] font-medium hidden sm:block",
                active ? "text-accent" : done ? "text-foreground" : "text-muted-foreground"
              )}>
                {step.label}
              </span>
            </div>
            {i < STEPS.length - 1 && (
              <div className={cn(
                "h-0.5 flex-1 mx-2 rounded-full transition-all duration-300",
                i < currentStep ? "bg-accent" : "bg-muted"
              )} />
            )}
          </div>
        );
      })}
    </div>
  );
}
