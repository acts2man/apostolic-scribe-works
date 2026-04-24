import { cn } from "@/lib/utils";

interface Props {
  currentStep: number;
  labels: string[];
  /** When true, all steps light up as complete (final celebratory state). */
  complete?: boolean;
  /** When true, show error styling on the entire bar. */
  error?: boolean;
}

export default function SermonProgress({ currentStep, labels, complete = false, error = false }: Props) {
  const progress = complete
    ? 100
    : Math.min(100, Math.max(0, (currentStep / Math.max(1, labels.length - 1)) * 100));

  return (
    <div className="space-y-3">
      {/* Progress bar */}
      <div className="w-full h-1 bg-muted/40 rounded-full overflow-hidden">
        <div
          className={cn(
            "h-full rounded-full transition-all duration-700 ease-out",
            error ? "bg-destructive" : "bg-accent"
          )}
          style={{ width: `${progress}%` }}
        />
      </div>
      {/* Step indicators */}
      <div className="flex justify-between px-1">
        {labels.map((label, i) => {
          const isActive = !complete && !error && i === currentStep;
          const isComplete = complete || (!error && i < currentStep);
          const isErrored = error;
          return (
            <div key={label} className="flex flex-col items-center gap-1.5">
              <div
                className={cn(
                  "h-2 w-2 rounded-full transition-all duration-300",
                  isErrored
                    ? "bg-destructive/60"
                    : isActive
                    ? "bg-accent scale-125 shadow-sm shadow-accent/40 animate-pulse"
                    : isComplete
                    ? "bg-accent"
                    : "bg-muted"
                )}
              />
              <span
                className={cn(
                  "text-[10px] tracking-wide transition-all duration-300",
                  isErrored
                    ? "text-destructive/80 font-medium"
                    : isActive
                    ? "text-accent font-semibold animate-pulse"
                    : isComplete
                    ? "text-accent/80 font-medium"
                    : "text-muted-foreground/40"
                )}
              >
                {label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
