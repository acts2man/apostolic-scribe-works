import { cn } from "@/lib/utils";

interface Props {
  currentStep: number;
  labels: string[];
}

export default function SermonProgress({ currentStep, labels }: Props) {
  const progress = ((currentStep) / (labels.length - 1)) * 100;

  return (
    <div className="space-y-3">
      {/* Progress bar */}
      <div className="w-full h-1 bg-muted/40 rounded-full overflow-hidden">
        <div
          className="h-full bg-accent rounded-full transition-all duration-700 ease-out"
          style={{ width: `${progress}%` }}
        />
      </div>
      {/* Step indicators */}
      <div className="flex justify-between px-1">
        {labels.map((label, i) => (
          <div key={label} className="flex flex-col items-center gap-1.5">
            <div
              className={cn(
                "h-2 w-2 rounded-full transition-all duration-300",
                i === currentStep
                  ? "bg-accent scale-125 shadow-sm shadow-accent/30"
                  : i < currentStep
                  ? "bg-accent/50"
                  : "bg-muted"
              )}
            />
            <span
              className={cn(
                "text-[10px] tracking-wide transition-all duration-300",
                i === currentStep
                  ? "text-accent font-semibold"
                  : i < currentStep
                  ? "text-foreground/70 font-medium"
                  : "text-muted-foreground/40"
              )}
            >
              {label}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
