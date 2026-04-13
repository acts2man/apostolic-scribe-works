import { Cpu, MessageSquare, BookOpen, Mic, Shield, Layers } from "lucide-react";

const USAGE_ITEMS = [
  { icon: MessageSquare, text: "Build messages in your natural structure and revelation flow" },
  { icon: BookOpen, text: "Choose openings that fit your entry pattern and burden style" },
  { icon: Layers, text: "Preserve your reasoning skeleton instead of flattening into generic form" },
  { icon: Shield, text: "Avoid generic sermon drift by checking against your detected patterns" },
  { icon: Mic, text: "Adapt depth, pacing, and intensity to match your preaching curve" },
];

export default function SystemUsageSection() {
  return (
    <section className="rounded-2xl bg-card/50 border border-border/40 p-7 space-y-4">
      <div className="flex items-center gap-2.5">
        <Cpu className="h-4 w-4 text-accent" />
        <h3 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
          How This Profile Shapes Your Experience
        </h3>
      </div>
      <p className="text-sm text-muted-foreground leading-relaxed">
        Your voice intelligence profile actively influences every output the system generates for you:
      </p>
      <ul className="space-y-3 pt-1">
        {USAGE_ITEMS.map(({ icon: Icon, text }, i) => (
          <li key={i} className="flex items-start gap-3">
            <Icon className="h-4 w-4 text-accent/70 mt-0.5 shrink-0" />
            <span className="text-sm text-foreground/80 leading-relaxed">{text}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
