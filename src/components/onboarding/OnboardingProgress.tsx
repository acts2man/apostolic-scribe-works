import { cn } from "@/lib/utils";

interface Props {
  current: number;
  total: number;
}

export default function OnboardingProgress({ current, total }: Props) {
  return (
    <div className="flex items-center gap-3">
      <div className="flex gap-1.5 flex-1">
        {Array.from({ length: total }).map((_, i) => (
          <div
            key={i}
            className={cn(
              "h-1.5 flex-1 rounded-full transition-all duration-500",
              i <= current ? "bg-accent" : "bg-muted/60"
            )}
          />
        ))}
      </div>
      <span className="text-xs text-muted-foreground/60 tabular-nums whitespace-nowrap">
        {current + 1} of {total}
      </span>
    </div>
  );
}
