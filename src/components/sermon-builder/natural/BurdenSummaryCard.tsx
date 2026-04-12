import { Sparkles, ArrowRight, SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";

export interface BurdenSummary {
  burden_statement: string;
  problem_to_address: string;
  audience_need: string;
  key_truth_to_reveal: string;
  suggested_direction: string;
  tone_of_message: string;
  possible_outcome_for_listener: string;
}

interface Props {
  burden: BurdenSummary;
  openingPreview?: string;
  onContinueBuilding: () => void;
  onAdjustDirection: () => void;
  isBuilding: boolean;
}

export default function BurdenSummaryCard({
  burden,
  openingPreview,
  onContinueBuilding,
  onAdjustDirection,
  isBuilding,
}: Props) {
  return (
    <div className="max-w-2xl mx-auto space-y-6 animate-fade-in">
      {/* Summary card */}
      <div className="rounded-2xl border border-border/30 bg-card/80 overflow-hidden">
        {/* Header */}
        <div className="px-6 py-5 border-b border-border/20 bg-accent/[0.03]">
          <div className="flex items-center gap-2.5">
            <div className="h-8 w-8 rounded-lg bg-accent/10 flex items-center justify-center">
              <Sparkles className="h-4 w-4 text-accent" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-foreground">Here's What's Forming</h3>
              <p className="text-[11px] text-muted-foreground">This is what the system is starting to see from what you shared</p>
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="px-6 py-5 space-y-5">
          <div className="space-y-4">
            <SummaryRow label="What's Forming" value={burden.burden_statement} accent />
            <SummaryRow label="The Tension" value={burden.problem_to_address} />
            <SummaryRow label="The Truth" value={burden.key_truth_to_reveal} />
            <SummaryRow label="Where This Is Going" value={burden.suggested_direction} />
          </div>

          {/* Additional context (collapsed feel) */}
          <div className="flex items-center gap-4 text-[11px] text-muted-foreground pt-2 border-t border-border/15">
            <span>Tone: <span className="text-foreground/70 font-medium">{burden.tone_of_message}</span></span>
            <span className="text-border/50">·</span>
            <span>Audience need: <span className="text-foreground/70 font-medium">{burden.audience_need}</span></span>
          </div>
        </div>
      </div>

      {/* Opening preview (if available) */}
      {openingPreview && (
        <div className="rounded-2xl border border-accent/15 bg-accent/[0.02] p-6 space-y-3">
          <p className="text-[11px] font-semibold uppercase tracking-[0.15em] text-accent/70">Opening Preview</p>
          <div className="text-sm text-foreground/80 leading-relaxed whitespace-pre-line">
            {openingPreview.slice(0, 600)}
            {openingPreview.length > 600 && "…"}
          </div>
        </div>
      )}

      {/* Actions */}
      <div className="flex items-center justify-center gap-3 pt-2">
        <Button
          onClick={onContinueBuilding}
          disabled={isBuilding}
          className="gap-2 bg-accent text-accent-foreground hover:bg-accent/90 px-8 h-12 rounded-xl text-sm font-semibold shadow-[0_4px_20px_hsl(43_56%_52%/0.3)]"
        >
          {isBuilding ? (
            <div className="h-4 w-4 border-2 border-accent-foreground/30 border-t-accent-foreground rounded-full animate-spin" />
          ) : (
            <ArrowRight className="w-4 h-4" />
          )}
          Continue Building
        </Button>
        <Button
          onClick={onAdjustDirection}
          variant="outline"
          className="gap-2 border-border/30 text-muted-foreground hover:text-foreground px-6 h-12 rounded-xl text-sm font-medium"
        >
          <SlidersHorizontal className="w-4 h-4" />
          Adjust Direction
        </Button>
      </div>
    </div>
  );
}

function SummaryRow({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className="space-y-1">
      <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground/70">{label}</p>
      <p className={`text-sm leading-relaxed ${accent ? "text-foreground font-medium" : "text-foreground/80"}`}>
        {value}
      </p>
    </div>
  );
}
