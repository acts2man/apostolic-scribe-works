import { useState } from "react";
import { Check, ChevronDown, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import BuilderSheet from "./BuilderSheet";
import { Hint } from "@/components/ui/hint";
import { HINTS } from "@/lib/hints";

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
  /** The saved default, so the list can mark it. */
  defaultValue?: string | null;
  /**
   * How the control is drawn. "set" is the wide row under the burden card on the
   * start screen; "pick" is the pill in the workspace bar. Both open the same sheet.
   */
  variant?: "set" | "pick";
  className?: string;
}

export default function StylePicker({
  value, onChange, needed = false, onSetDefault, isDefault = false, defaultValue, variant = "pick", className,
}: StylePickerProps) {
  const [open, setOpen] = useState(false);
  const selected = PREACHING_STYLES.find((s) => s.value === value);
  const savedDefault = defaultValue ?? (isDefault ? value : null);

  const pick = (next: string) => {
    onChange(next);
    // A build that was waiting on this choice starts the moment it is made.
    if (needed) setOpen(false);
  };

  return (
    <>
      {variant === "set" ? (
        <button type="button" className={cn("mx-bset", needed && "mx-need", className)} aria-haspopup="dialog" onClick={() => setOpen(true)}>
          <div>
            <span className="mx-label">Message type</span>
            <strong>{selected ? selected.label : "Choose a preaching style"}{selected && <span> · {selected.short}</span>}</strong>
          </div>
          <ChevronRight strokeWidth={2} />
        </button>
      ) : (
        <Hint {...HINTS.builderType} side="top">
          <button
            type="button"
            className={cn("mx-bpick", needed && "mos-builder-need", className)}
            aria-haspopup="dialog"
            aria-label={selected ? `Message type: ${selected.label}` : "Message type"}
            onClick={() => setOpen(true)}
          >
            <small>Type</small>
            <span className="mos-builder-pickv">{selected ? selected.label : "Choose"}</span>
            <ChevronDown strokeWidth={2} />
          </button>
        </Hint>
      )}

      <BuilderSheet open={open} onClose={() => setOpen(false)} label="Message type" eyebrow="Message type" title="How this one is preached">
        {needed && <p className="mx-bneed" role="alert">Pick a style to continue.</p>}
        <div className="mos-builder-opts">
          {PREACHING_STYLES.map((s) => (
            <button key={s.value} type="button" className="mx-opt" aria-pressed={value === s.value} onClick={() => pick(s.value)}>
              <div>
                <strong>{s.label}{s.value === savedDefault && <span className="mx-tagp mx-q mos-builder-deftag">Default</span>}</strong>
                <small>{s.short}</small>
              </div>
              {value === s.value && <span className="mx-tick"><Check strokeWidth={3} /></span>}
            </button>
          ))}
        </div>
        <div className="mx-two">
          {onSetDefault && value && !isDefault
            ? <button type="button" className="mx-btn mx-ghost" title="Save this as your default preaching style" onClick={onSetDefault}>Set as default</button>
            : <span />}
          <button type="button" className="mx-btn" onClick={() => setOpen(false)}>Done</button>
        </div>
      </BuilderSheet>
    </>
  );
}
