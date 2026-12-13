import { List, FileText, BookOpen } from "lucide-react";
import { cn } from "@/lib/utils";

export type WorkspaceMode = "outline" | "manuscript" | "preach";

interface Props {
  mode: WorkspaceMode;
  onChange: (mode: WorkspaceMode) => void;
  className?: string;
}

const modes: { value: WorkspaceMode; label: string; icon: typeof List }[] = [
  { value: "outline", label: "Outline", icon: List },
  { value: "manuscript", label: "Manuscript", icon: FileText },
  { value: "preach", label: "Preach", icon: BookOpen },
];

/** Outline · Manuscript · Preach. Preach opens the Preach editor over the builder, so it never reads as the current view. */
export default function WorkspaceModeSwitcher({ mode, onChange, className }: Props) {
  return (
    <div className={cn("mx-seg", className)} role="group" aria-label="Workspace view">
      {modes.map((m) => {
        const Icon = m.icon;
        return (
          <button key={m.value} type="button" aria-pressed={mode === m.value} onClick={() => onChange(m.value)}>
            <Icon />{m.label}
          </button>
        );
      })}
    </div>
  );
}
