import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";

// How much of the preacher's own corpus goes in front of the engine on a build.
//
// `value` matches the CHECK constraint on profiles.context_tier and the tier keys
// in supabase/functions/_shared/corpus.ts (TIER_TOKEN_BUDGET). The three tiers are
// the cost control: a cold build writes the whole corpus into the model's cache,
// and that write is where nearly all the money goes. Full is set so a cold build
// can never exceed $0.50 even when the message comes out long.
//
// Deliberately described in terms of the MESSAGE, not tokens or dollars — the
// preacher is choosing how much of himself the engine reads, not buying tokens.
//
// The tier changes INPUT only. It does not make the generated message shorter:
// generate-direct carries an explicit LENGTH_TARGET in its cached prefix that is
// identical on every tier. Say nothing here that implies a cheaper tier produces
// a shorter sermon — it produces one written from less reference material.
export const CONTEXT_TIERS = [
  { value: "quick", label: "Quick", short: "A few of your messages — fastest" },
  { value: "standard", label: "Standard", short: "Several of your messages — balanced" },
  { value: "full", label: "Full Depth", short: "All ten — richest voice reference" },
] as const;

export type ContextTierValue = (typeof CONTEXT_TIERS)[number]["value"];

interface DepthPickerProps {
  /** Current effective tier (per-message override or profile default). */
  value: string | null | undefined;
  onChange: (value: ContextTierValue) => void;
  /** Optional — render a "Set as my default" affordance (writes to profiles). */
  onSetDefault?: () => void;
  /** Whether the current value already matches the saved default (hides Set-as-default). */
  isDefault?: boolean;
  className?: string;
}

export default function DepthPicker({
  value, onChange, onSetDefault, isDefault = false, className,
}: DepthPickerProps) {
  const selected = CONTEXT_TIERS.find((t) => t.value === value);
  const fullLabel = selected ? `${selected.label} — ${selected.short}` : "Message depth";
  return (
    <div className={cn("flex flex-col gap-1 min-w-0", className)}>
      <div className="flex items-center gap-2 min-w-0">
        <Select
          value={value ?? undefined}
          onValueChange={(v) => onChange(v as ContextTierValue)}
        >
          <SelectTrigger
            title={fullLabel}
            // Same shrink-and-truncate behaviour as StylePicker so the Message
            // Builder header stays on one row.
            className="h-9 min-w-0 max-w-[200px] text-xs"
            aria-label="Message depth"
          >
            <SelectValue placeholder="Choose a depth" />
          </SelectTrigger>
          <SelectContent>
            {CONTEXT_TIERS.map((t) => (
              <SelectItem key={t.value} value={t.value} className="text-xs">
                <span className="font-medium">{t.label}</span>
                <span className="text-muted-foreground"> — {t.short}</span>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {onSetDefault && value && !isDefault && (
          <button
            type="button"
            onClick={onSetDefault}
            className="shrink-0 text-[11px] text-muted-foreground/70 underline-offset-2 hover:text-accent hover:underline transition-colors"
            title="Save this as your default depth"
          >
            Set as default
          </button>
        )}
      </div>
    </div>
  );
}
