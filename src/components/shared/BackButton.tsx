import { ChevronLeft } from "lucide-react";
import { useNavigationHistory } from "@/contexts/NavigationHistoryContext";
import { cn } from "@/lib/utils";

interface BackButtonProps {
  className?: string;
  /** Override the auto-derived label */
  label?: string;
  /** "default" = outlined pill (page header), "ghost" = compact (mobile bar) */
  variant?: "default" | "ghost";
}

export function BackButton({ className, label, variant = "default" }: BackButtonProps) {
  const { canGoBack, previousLabel, goBack } = useNavigationHistory();

  if (!canGoBack) return null;

  const text = label ?? previousLabel;

  return (
    <button
      type="button"
      onClick={goBack}
      aria-label={`Back to ${text}`}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full text-sm font-medium transition-colors",
        variant === "default"
          ? "h-9 px-3 border border-border bg-background hover:bg-muted text-foreground/80 hover:text-foreground"
          : "h-9 px-2 hover:bg-muted/60 text-foreground/80 hover:text-foreground",
        className,
      )}
    >
      <ChevronLeft className="h-4 w-4" />
      <span className="truncate max-w-[140px]">{text}</span>
    </button>
  );
}
