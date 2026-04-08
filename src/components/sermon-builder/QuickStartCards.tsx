import { Heart, BookOpen, Lightbulb, ScrollText } from "lucide-react";
import { useNavigate } from "react-router-dom";

interface QuickStartCardsProps {
  onStartMode: (mode: "burden" | "scripture" | "topic" | "previous") => void;
}

const starters = [
  {
    key: "burden" as const,
    title: "Start From Burden",
    description: "You have something on your heart — let's build around it.",
    icon: Heart,
  },
  {
    key: "scripture" as const,
    title: "Start From Scripture",
    description: "A passage is speaking to you — let's develop it.",
    icon: BookOpen,
  },
  {
    key: "topic" as const,
    title: "Start From Topic",
    description: "You know the subject — let's find the angle.",
    icon: Lightbulb,
  },
  {
    key: "previous" as const,
    title: "From Previous Message",
    description: "Build on something you've already preached.",
    icon: ScrollText,
  },
];

export default function QuickStartCards({ onStartMode }: QuickStartCardsProps) {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
      {starters.map((s) => (
        <button
          key={s.key}
          onClick={() => onStartMode(s.key)}
          className="glass-card p-4 text-left hover:border-accent/30 hover:shadow-md transition-all group"
        >
          <div className="h-10 w-10 rounded-xl bg-accent/10 flex items-center justify-center mb-3 group-hover:bg-accent/20 transition-colors">
            <s.icon className="h-5 w-5 text-accent" />
          </div>
          <h4 className="font-display font-semibold text-foreground text-sm mb-1">{s.title}</h4>
          <p className="text-xs text-muted-foreground leading-relaxed">{s.description}</p>
        </button>
      ))}
    </div>
  );
}
