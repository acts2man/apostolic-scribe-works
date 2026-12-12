import { MessageSquare, BookOpen, Shield, Mic, Layers } from "lucide-react";
import SectionHead from "./SectionHead";

const USAGE_ITEMS = [
  { icon: MessageSquare, text: "Builds messages in your natural structure and revelation flow" },
  { icon: BookOpen, text: "Chooses openings that fit your entry pattern and burden style" },
  { icon: Layers, text: "Preserves your reasoning skeleton instead of flattening it into generic form" },
  { icon: Shield, text: "Checks against your detected patterns to avoid generic sermon drift" },
  { icon: Mic, text: "Adapts depth, pacing, and intensity to match your preaching curve" },
];

export default function SystemUsageSection() {
  return (
    <section>
      <SectionHead
        eyebrow="What This Shapes"
        description="Where this reading is used when a message gets written."
      />
      <div className="mos-vir-card">
        <ul className="mos-vir-list">
          {USAGE_ITEMS.map(({ icon: Icon, text }, i) => (
            <li key={i}><Icon />{text}</li>
          ))}
        </ul>
      </div>
    </section>
  );
}
