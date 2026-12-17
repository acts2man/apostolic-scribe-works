import { useState } from "react";
import { Check, ChevronDown, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import BuilderSheet from "./BuilderSheet";
import { Hint } from "@/components/ui/hint";
import { HINTS } from "@/lib/hints";

// How much of the preacher's own corpus goes in front of the engine on a build.
//
// `value` matches the CHECK constraint on profiles.context_tier and the tier keys
// in supabase/functions/_shared/corpus.ts (TIER_TOKEN_BUDGET). The three tiers are
// the cost control: a cold build writes the whole corpus into the model's cache,
// and that write is where nearly all the money goes. Credits per depth are in
// supabase/functions/_shared/writing-complexity.ts (SERMON_CREDITS).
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
  /** The depth currently in effect (the saved profile default). */
  value: string | null | undefined;
  /** Called with the new depth. The caller persists it — every pick is the default. */
  onChange: (value: ContextTierValue) => void;
  /** Credits one draft costs at each depth, at the current complexity. */
  creditsFor?: (value: ContextTierValue) => number;
  /** "set" is the wide row on the start screen; "pick" is the pill in the workspace bar. */
  variant?: "set" | "pick";
  className?: string;
}

export default function DepthPicker({ value, onChange, creditsFor, variant = "pick", className }: DepthPickerProps) {
  const [open, setOpen] = useState(false);
  const selected = CONTEXT_TIERS.find((t) => t.value === value);

  return (
    <>
      {variant === "set" ? (
        <button type="button" className={cn("mx-bset", className)} aria-haspopup="dialog" onClick={() => setOpen(true)}>
          <div>
            <span className="mx-label">Voice reference</span>
            <strong>{selected ? selected.label : "Choose a depth"}{selected && <span> · {selected.short}</span>}</strong>
          </div>
          <ChevronRight strokeWidth={2} />
        </button>
      ) : (
        <Hint {...HINTS.builderVoice} side="top">
          <button
            type="button"
            className={cn("mx-bpick", className)}
            aria-haspopup="dialog"
            aria-label={selected ? `Voice reference: ${selected.label}` : "Voice reference"}
            onClick={() => setOpen(true)}
          >
            <small>Voice</small>
            <span className="mos-builder-pickv">{selected ? selected.label : "Choose"}</span>
            <ChevronDown strokeWidth={2} />
          </button>
        </Hint>
      )}

      <BuilderSheet open={open} onClose={() => setOpen(false)} label="Voice reference" eyebrow="Voice reference" title="How much of your own preaching it reads">
        <div className="mos-builder-opts">
          {CONTEXT_TIERS.map((t) => (
            <button key={t.value} type="button" className="mx-opt" aria-pressed={value === t.value} onClick={() => { onChange(t.value); setOpen(false); }}>
              <div><strong>{t.label}</strong><small>{t.short}{creditsFor ? ` · ${creditsFor(t.value)} credits` : ""}</small></div>
              {value === t.value && <span className="mx-tick"><Check strokeWidth={3} /></span>}
            </button>
          ))}
        </div>
        <p className="mx-vnote">This changes what the message is written from. It does not make the message shorter. Your choice is kept for next time.</p>
      </BuilderSheet>
    </>
  );
}
