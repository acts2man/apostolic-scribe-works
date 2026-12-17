import { useState } from "react";
import { Check, ChevronDown, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import BuilderSheet from "./BuilderSheet";
import type { WritingComplexity } from "@/lib/sermonCredits";
import { Hint } from "@/components/ui/hint";
import { HINTS } from "@/lib/hints";

// Which writer drafts the message. `value` matches the CHECK constraint on
// profiles.writing_complexity and the keys in
// supabase/functions/_shared/writing-complexity.ts (standard → the everyday
// writer, high → the most capable one). The app never names the model.
//
// Like Voice reference, this changes how the message is written, never its
// length: the length target is identical on both settings.
export const COMPLEXITY_OPTIONS = [
  { value: "standard", label: "Standard", short: "Clear, well-built message — fewer credits" },
  { value: "high", label: "High", short: "Deeper reasoning and fuller development — more credits" },
] as const satisfies readonly { value: WritingComplexity; label: string; short: string }[];

interface ComplexityPickerProps {
  value: string | null | undefined;
  /** Called with the new setting. The caller persists it — every pick is the default. */
  onChange: (value: WritingComplexity) => void;
  /** Credits one draft costs at each setting, at the current Voice reference. */
  creditsFor?: (value: WritingComplexity) => number;
  /** "set" is the wide row on the start screen; "pick" is the pill in the workspace bar. */
  variant?: "set" | "pick";
  className?: string;
}

export default function ComplexityPicker({ value, onChange, creditsFor, variant = "pick", className }: ComplexityPickerProps) {
  const [open, setOpen] = useState(false);
  const selected = COMPLEXITY_OPTIONS.find((o) => o.value === value);

  return (
    <>
      {variant === "set" ? (
        <button type="button" className={cn("mx-bset", className)} aria-haspopup="dialog" onClick={() => setOpen(true)}>
          <div>
            <span className="mx-label">Complexity</span>
            <strong>{selected ? selected.label : "Choose"}{selected && <span> · {selected.short}</span>}</strong>
          </div>
          <ChevronRight strokeWidth={2} />
        </button>
      ) : (
        <Hint {...HINTS.builderComplexity} side="top">
          <button
            type="button"
            className={cn("mx-bpick", className)}
            aria-haspopup="dialog"
            aria-label={selected ? `Complexity: ${selected.label}` : "Complexity"}
            onClick={() => setOpen(true)}
          >
            <small>Complexity</small>
            <span className="mos-builder-pickv">{selected ? selected.label : "Choose"}</span>
            <ChevronDown strokeWidth={2} />
          </button>
        </Hint>
      )}

      <BuilderSheet open={open} onClose={() => setOpen(false)} label="Complexity" eyebrow="Complexity" title="How deeply the message is developed">
        <div className="mos-builder-opts">
          {COMPLEXITY_OPTIONS.map((o) => (
            <button key={o.value} type="button" className="mx-opt" aria-pressed={value === o.value} onClick={() => { onChange(o.value); setOpen(false); }}>
              <div>
                <strong>{o.label}</strong>
                <small>{o.short}{creditsFor ? ` · ${creditsFor(o.value)} credits` : ""}</small>
              </div>
              {value === o.value && <span className="mx-tick"><Check strokeWidth={3} /></span>}
            </button>
          ))}
        </div>
        <p className="mx-vnote">This changes how the message is developed. It does not make the message longer or shorter. Your choice is kept for next time.</p>
      </BuilderSheet>
    </>
  );
}
