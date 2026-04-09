import { Heart, BookOpen, Lightbulb, ScrollText } from "lucide-react";

interface QuickStartCardsProps {
  onStartMode: (mode: "burden" | "scripture" | "topic" | "previous") => void;
}

const starters = [
  {
    key: "burden" as const,
    title: "Start From Burden",
    description: "You have something on your heart — let's build around it.",
    icon: Heart,
    accent: "from-rose-500/10 to-rose-500/5",
  },
  {
    key: "scripture" as const,
    title: "Start From Scripture",
    description: "A passage is speaking to you — let's develop it.",
    icon: BookOpen,
    accent: "from-blue-500/10 to-blue-500/5",
  },
  {
    key: "topic" as const,
    title: "Start From Topic",
    description: "You know the subject — let's find the angle.",
    icon: Lightbulb,
    accent: "from-amber-500/10 to-amber-500/5",
  },
  {
    key: "previous" as const,
    title: "From Previous Message",
    description: "Build on something you've already preached.",
    icon: ScrollText,
    accent: "from-emerald-500/10 to-emerald-500/5",
  },
];

export default function QuickStartCards({ onStartMode }: QuickStartCardsProps) {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
      {starters.map((s, i) => (
        <button
          key={s.key}
          onClick={() => onStartMode(s.key)}
          className={`glass-card-hover p-5 text-left group animate-fade-in stagger-${i + 1}`}
        >
          <div className={`h-11 w-11 rounded-xl bg-gradient-to-br ${s.accent} flex items-center justify-center mb-3 group-hover:scale-105 transition-transform duration-200`}>
            <s.icon className="h-5 w-5 text-accent" />
          </div>
          <h4 className="font-display font-semibold text-foreground text-sm mb-1 tracking-tight">{s.title}</h4>
          <p className="text-xs text-muted-foreground leading-relaxed">{s.description}</p>
        </button>
      ))}
    </div>
  );
}
