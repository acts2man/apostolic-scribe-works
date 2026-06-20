import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";

// The six v1 preaching styles. `value` matches the DB CHECK constraint on
// profiles.preaching_style / sermons.preaching_style. Phase 1: all six route to
// the revelatory generation scaffold (zero behavior change) — the picker, gate,
// and plumbing are the skeleton that the per-style scaffolds drop into later.
export const PREACHING_STYLES = [
  { value: "revelatory", label: "Revelatory", short: "One governing truth, deep" },
  { value: "topical", label: "Topical", short: "A few clear points" },
  { value: "narrative", label: "Story-Driven", short: "A Bible story carries it" },
  { value: "teaching", label: "Teaching", short: "Walk the passage line by line" },
  { value: "prophetic", label: "Prophetic", short: "Direct, urgent declaration" },
  { value: "evangelistic", label: "Evangelistic", short: "Build to the altar call" },
] as const;

interface StylePickerProps {
  /** Current effective style (per-sermon override or profile default), or null/undefined if unset. */
  value: string | null | undefined;
  onChange: (value: string) => void;
  /** When true, the picker shows a "pick a style to continue" required state. */
  needed?: boolean;
  /** Optional — render a "Set as my default" affordance (writes to profiles). */
  onSetDefault?: () => void;
  /** Whether the current value already matches the saved default (hides Set-as-default). */
  isDefault?: boolean;
  className?: string;
}

export default function StylePicker({
  value, onChange, needed = false, onSetDefault, isDefault = false, className,
}: StylePickerProps) {
  return (
    <div className={cn("flex flex-col gap-1", className)}>
      <div className="flex items-center gap-2">
        <Select value={value ?? undefined} onValueChange={onChange}>
          <SelectTrigger
            className={cn(
              "h-9 min-w-[180px] text-xs",
              needed && "border-accent ring-1 ring-accent/40",
            )}
            aria-label="Preaching style"
          >
            <SelectValue placeholder="Choose a preaching style" />
          </SelectTrigger>
          <SelectContent>
            {PREACHING_STYLES.map((s) => (
              <SelectItem key={s.value} value={s.value} className="text-xs">
                <span className="font-medium">{s.label}</span>
                <span className="text-muted-foreground"> — {s.short}</span>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {onSetDefault && value && !isDefault && (
          <button
            type="button"
            onClick={onSetDefault}
            className="shrink-0 text-[11px] text-muted-foreground/70 underline-offset-2 hover:text-accent hover:underline transition-colors"
            title="Save this as your default preaching style"
          >
            Set as default
          </button>
        )}
      </div>

      {needed && (
        <span className="text-[11px] text-accent">Pick a style to continue.</span>
      )}
    </div>
  );
}
