import { Sparkles, SlidersHorizontal } from "lucide-react";
import { cn } from "@/lib/utils";

export type BuilderMode = "natural" | "guided";

interface Props {
  mode: BuilderMode;
  onChange: (mode: BuilderMode) => void;
}

const modes = [
  { key: "natural" as const, label: "Natural", icon: Sparkles, desc: "System infers direction from your voice" },
  { key: "guided" as const, label: "Guided", icon: SlidersHorizontal, desc: "Choose tone and goal before generating" },
];

export default function BuilderModeToggle({ mode, onChange }: Props) {
  return (
    <div className="flex items-center gap-1 rounded-full border border-border/30 bg-card/50 p-1">
      {modes.map((m) => (
        <button
          key={m.key}
          onClick={() => onChange(m.key)}
          className={cn(
            "flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-medium transition-all duration-200",
            mode === m.key
              ? "bg-accent text-accent-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground"
          )}
          title={m.desc}
        >
          <m.icon className="h-3.5 w-3.5" />
          {m.label}
        </button>
      ))}
    </div>
  );
}
