import { useState } from "react";
import { ArrowRight, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface DirectionAdjustments {
  emphasis: string;
  direction: string;
  outputType: string;
}

interface Props {
  onApply: (adjustments: DirectionAdjustments) => void;
  onCancel: () => void;
  isLoading: boolean;
}

const emphasisOptions = [
  { key: "doctrinal", label: "More Doctrinal" },
  { key: "revelatory", label: "More Revelatory" },
  { key: "pastoral", label: "More Pastoral" },
  { key: "confrontational", label: "More Confrontational" },
  { key: "prophetic", label: "More Prophetic" },
];

const directionOptions = [
  { key: "conviction", label: "Stronger Conviction" },
  { key: "restoration", label: "More Restoration" },
  { key: "faith-building", label: "More Faith-Building" },
  { key: "holiness", label: "More Holiness Emphasis" },
  { key: "identity", label: "More Identity Focus" },
];

const outputOptions = [
  { key: "full-draft", label: "Full Draft" },
  { key: "outline", label: "Outline" },
  { key: "opening-only", label: "Opening Only" },
  { key: "skeleton", label: "Message Skeleton" },
  { key: "altar-call", label: "Altar Call Only" },
];

export default function AdjustDirectionPanel({ onApply, onCancel, isLoading }: Props) {
  const [emphasis, setEmphasis] = useState("");
  const [direction, setDirection] = useState("");
  const [outputType, setOutputType] = useState("full-draft");

  return (
    <div className="max-w-2xl mx-auto animate-fade-in space-y-8">
      <div className="rounded-2xl border border-border/30 bg-card/80 overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-border/20 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-foreground">Adjust Direction</h3>
            <p className="text-[11px] text-muted-foreground mt-0.5">Refine how the system builds from the interpreted burden</p>
          </div>
          <button onClick={onCancel} className="h-8 w-8 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="px-6 py-5 space-y-6">
          {/* Emphasis */}
          <ChipGroup
            label="Emphasis"
            options={emphasisOptions}
            selected={emphasis}
            onSelect={setEmphasis}
          />

          {/* Direction */}
          <ChipGroup
            label="Direction"
            options={directionOptions}
            selected={direction}
            onSelect={setDirection}
          />

          {/* Output type */}
          <ChipGroup
            label="Output Type"
            options={outputOptions}
            selected={outputType}
            onSelect={setOutputType}
          />
        </div>
      </div>

      {/* Apply */}
      <div className="flex items-center justify-center gap-3">
        <Button
          onClick={() => onApply({ emphasis, direction, outputType })}
          disabled={isLoading}
          className="gap-2 bg-accent text-accent-foreground hover:bg-accent/90 px-8 h-12 rounded-xl text-sm font-semibold shadow-[0_4px_20px_hsl(43_56%_52%/0.3)]"
        >
          {isLoading ? (
            <div className="h-4 w-4 border-2 border-accent-foreground/30 border-t-accent-foreground rounded-full animate-spin" />
          ) : (
            <ArrowRight className="w-4 h-4" />
          )}
          Build With These Adjustments
        </Button>
      </div>
    </div>
  );
}

function ChipGroup({
  label,
  options,
  selected,
  onSelect,
}: {
  label: string;
  options: { key: string; label: string }[];
  selected: string;
  onSelect: (key: string) => void;
}) {
  return (
    <div className="space-y-2.5">
      <p className="text-[11px] font-semibold uppercase tracking-[0.15em] text-muted-foreground/70">{label}</p>
      <div className="flex flex-wrap gap-2">
        {options.map((opt) => (
          <button
            key={opt.key}
            onClick={() => onSelect(selected === opt.key ? "" : opt.key)}
            className={cn(
              "px-4 py-2 rounded-full text-xs font-medium transition-all duration-200 border",
              selected === opt.key
                ? "bg-accent/15 text-accent border-accent/30 shadow-[0_2px_8px_hsl(var(--gold)/0.1)]"
                : "text-foreground/60 border-border/30 hover:border-accent/20 hover:text-foreground/80 hover:bg-accent/[0.03]"
            )}
          >
            {opt.label}
          </button>
        ))}
      </div>
    </div>
  );
}
