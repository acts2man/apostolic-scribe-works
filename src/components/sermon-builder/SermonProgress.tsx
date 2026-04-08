import { cn } from "@/lib/utils";

interface Props {
  currentStep: number;
  labels: string[];
}

export default function SermonProgress({ currentStep, labels }: Props) {
  const progress = ((currentStep) / (labels.length - 1)) * 100;

  return (
    <div className="space-y-2">
      {/* Progress bar */}
      <div className="w-full h-1.5 bg-muted rounded-full overflow-hidden">
        <div
          className="h-full bg-primary rounded-full transition-all duration-500 ease-out"
          style={{ width: `${progress}%` }}
        />
      </div>
      {/* Labels */}
      <div className="flex justify-between">
        {labels.map((label, i) => (
          <span
            key={label}
            className={cn(
              "text-[10px] uppercase tracking-wider font-semibold transition-colors",
              i === currentStep
                ? "text-accent"
                : i < currentStep
                ? "text-foreground"
                : "text-muted-foreground/50"
            )}
          >
            {label}
          </span>
        ))}
      </div>
    </div>
  );
}
