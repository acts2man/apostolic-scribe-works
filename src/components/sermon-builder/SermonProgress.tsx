import { Check } from "lucide-react";

interface Props {
  currentStep: number;
  labels: string[];
  /** When true, all steps light up as complete (final celebratory state). */
  complete?: boolean;
  /** When true, the step the build stopped on is marked, and the ones after it stay unlit. */
  error?: boolean;
}

/** The seven steps of a build, as a ledger: done, now, or still to come. */
export default function SermonProgress({ currentStep, labels, complete = false, error = false }: Props) {
  return (
    <ul className="mx-bsteps" aria-label="Build progress">
      {labels.map((label, i) => {
        const state = complete || i < currentStep ? "done" : i === currentStep ? (error ? "bad" : "now") : "";
        return (
          <li key={label} data-s={state} aria-current={state === "now" ? "step" : undefined}>
            <i>{state === "done" && <Check strokeWidth={3.4} />}</i>{label}
          </li>
        );
      })}
    </ul>
  );
}
