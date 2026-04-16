import { Layers, FileText, BookOpen } from "lucide-react";
import { cn } from "@/lib/utils";

export type WorkspaceMode = "outline" | "manuscript" | "preach";

interface Props {
  mode: WorkspaceMode;
  onChange: (mode: WorkspaceMode) => void;
}

const modes: { value: WorkspaceMode; label: string; icon: typeof Layers }[] = [
  { value: "outline", label: "Outline", icon: Layers },
  { value: "manuscript", label: "Manuscript", icon: FileText },
  { value: "preach", label: "Preach", icon: BookOpen },
];

export default function WorkspaceModeSwitcher({ mode, onChange }: Props) {
  return (
    <div className="flex items-center rounded-lg bg-card/40 border border-border/15 p-0.5">
      {modes.map(m => {
        const Icon = m.icon;
        const active = mode === m.value;
        return (
          <button
            key={m.value}
            onClick={() => onChange(m.value)}
            className={cn(
              "flex items-center gap-1.5 px-3 py-1.5 rounded-md text-[11px] font-semibold tracking-wide transition-all duration-200",
              active
                ? "bg-accent/10 text-accent shadow-sm border border-accent/15"
                : "text-muted-foreground/60 hover:text-foreground hover:bg-muted/15 border border-transparent"
            )}
          >
            <Icon className="h-3 w-3" />
            {m.label}
          </button>
        );
      })}
    </div>
  );
}
