import { useState } from "react";
import { ChevronsUp, BookOpen, Anchor, HandHeart, Zap, SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface Props {
  onRefine: (refinement: string) => void;
  isRefining: boolean;
}

const refinements = [
  { key: "doctrinal", label: "More Doctrinal Weight", icon: BookOpen, description: "Deepen theological grounding" },
  { key: "prophetic", label: "More Prophetic Intensity", icon: ChevronsUp, description: "Increase urgency and prophetic edge" },
  { key: "identity", label: "More Identity Emphasis", icon: Anchor, description: "Strengthen who-you-are-in-Christ focus" },
  { key: "conviction", label: "Strengthen Conviction", icon: Zap, description: "Sharpen confrontation and challenge" },
  { key: "restoration", label: "Soften Toward Restoration", icon: HandHeart, description: "More tenderness and healing tone" },
];

export default function PostGenerationRefinements({ onRefine, isRefining }: Props) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="space-y-3">
      <button
        onClick={() => setExpanded(!expanded)}
        className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.15em] text-muted-foreground hover:text-foreground transition-colors"
      >
        <SlidersHorizontal className="h-3.5 w-3.5" />
        Refine Direction
      </button>

      {expanded && (
        <div className="flex flex-wrap gap-2 animate-fade-in">
          {refinements.map((r) => (
            <Button
              key={r.key}
              variant="outline"
              size="sm"
              disabled={isRefining}
              onClick={() => onRefine(r.key)}
              className="gap-1.5 text-xs border-border/40 hover:border-accent/40 hover:bg-accent/5"
              title={r.description}
            >
              <r.icon className="h-3.5 w-3.5" />
              {r.label}
            </Button>
          ))}
        </div>
      )}
    </div>
  );
}
