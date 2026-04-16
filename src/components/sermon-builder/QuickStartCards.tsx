import { HandHeart, BookOpen, Lightbulb, ScrollText } from "lucide-react";
import { cn } from "@/lib/utils";

interface QuickStartCardsProps {
  onStartMode: (mode: "burden" | "scripture" | "topic" | "previous") => void;
}

const starters = [
  {
    key: "burden" as const,
    title: "From a Burden",
    description: "Something's on your heart — let's shape it into a message.",
    icon: HandHeart,
  },
  {
    key: "scripture" as const,
    title: "From Scripture",
    description: "A passage is speaking to you — let's develop it.",
    icon: BookOpen,
  },
  {
    key: "topic" as const,
    title: "From a Topic",
    description: "You know the subject — let's find the angle.",
    icon: Lightbulb,
  },
  {
    key: "previous" as const,
    title: "From a Previous Message",
    description: "Build on something you've already preached.",
    icon: ScrollText,
  },
];

export default function QuickStartCards({ onStartMode }: QuickStartCardsProps) {
  return (
    <div className="space-y-6">
      <div className="text-center">
        <p className="text-[10px] font-medium uppercase tracking-[0.15em] text-muted-foreground/60">
          How would you like to begin?
        </p>
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {starters.map((s, i) => (
          <button
            key={s.key}
            onClick={() => onStartMode(s.key)}
            className={cn(
              "group relative p-6 rounded-2xl border border-border/40 bg-card text-left",
              "hover:border-accent/30 hover:bg-accent/5 hover:-translate-y-1",
              "transition-all duration-300 animate-fade-in-up"
            )}
            style={{ animationDelay: `${i * 0.08}s` }}
          >
            <div className="h-12 w-12 rounded-2xl bg-muted/50 flex items-center justify-center mb-4 group-hover:bg-accent/15 transition-all duration-300">
              <s.icon className="h-5 w-5 text-muted-foreground group-hover:text-accent transition-colors duration-300" />
            </div>
            <h4 className="font-display font-medium text-foreground text-sm mb-1.5 tracking-tight">{s.title}</h4>
            <p className="text-xs text-muted-foreground/70 leading-relaxed">{s.description}</p>
          </button>
        ))}
      </div>
    </div>
  );
}
