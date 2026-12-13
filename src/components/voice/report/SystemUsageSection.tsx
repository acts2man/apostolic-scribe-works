import { Check } from "lucide-react";
import SectionHead from "./SectionHead";

const USAGE_ITEMS = [
  "Builds messages in your natural structure and revelation flow",
  "Chooses openings that fit your entry pattern and burden style",
  "Preserves your reasoning skeleton instead of flattening it into generic form",
  "Checks against your detected patterns to avoid generic sermon drift",
  "Adapts depth, pacing, and intensity to match your preaching curve",
];

export default function SystemUsageSection() {
  return (
    <section>
      <SectionHead
        eyebrow="How the system uses this"
        description="Where this reading is used when a message gets written."
      />
      <div className="mx-rcard mos-kb-flush">
        <ul className="mx-rlist">
          {USAGE_ITEMS.map((text, i) => (
            <li key={i}><Check /><span>{text}</span></li>
          ))}
        </ul>
      </div>
    </section>
  );
}
