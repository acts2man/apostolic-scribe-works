import { Sparkles, Lightbulb, ArrowRightLeft, Megaphone, Eye, Layers, Loader2 } from "lucide-react";

interface Props {
  onAction: (action: string) => void;
  isEnhancing: boolean;
}

export default function AIBubbleMenu({ onAction, isEnhancing }: Props) {
  const actions = [
    { id: "revelatory", icon: Lightbulb, label: "More Revelatory" },
    { id: "transitions", icon: ArrowRightLeft, label: "Transitions" },
    { id: "depth", icon: Layers, label: "Add Depth" },
    { id: "clarity", icon: Eye, label: "Simplify" },
    { id: "evangelistic", icon: Megaphone, label: "Evangelistic" },
  ];

  return (
    <div className="flex items-center gap-0.5 bg-popover border border-border rounded-lg shadow-xl p-1">
      <span className="text-accent px-1.5">
        <Sparkles className="h-3.5 w-3.5" />
      </span>
      {actions.map(a => (
        <button
          key={a.id}
          onClick={() => onAction(a.id)}
          disabled={isEnhancing}
          className="flex items-center gap-1 px-2 py-1 text-xs rounded-md hover:bg-accent/10 text-muted-foreground hover:text-foreground transition-colors disabled:opacity-50"
        >
          {isEnhancing ? <Loader2 className="h-3 w-3 animate-spin" /> : <a.icon className="h-3 w-3" />}
          {a.label}
        </button>
      ))}
    </div>
  );
}
