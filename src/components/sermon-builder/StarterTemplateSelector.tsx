import { useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { STARTER_TEMPLATES, type StarterTemplate } from "@/data/starterTemplates";
import { BookOpen, HandHeart, GraduationCap, ChevronsUp, GitFork, BookMarked } from "lucide-react";

const ICONS: Record<string, React.ElementType> = {
  doctrinal_revelatory: BookOpen,
  pastoral_encouraging: HandHeart,
  teaching_expository: GraduationCap,
  evangelistic_direct: ChevronsUp,
  prophetic_high_intensity: GitFork,
  narrative_story_driven: BookMarked,
};

interface Props {
  onSelect: (template: StarterTemplate) => void;
  onSkip: () => void;
}

export default function StarterTemplateSelector({ onSelect, onSkip }: Props) {
  const [selected, setSelected] = useState<string | null>(null);

  const handleContinue = () => {
    const template = STARTER_TEMPLATES.find(t => t.key === selected);
    if (template) onSelect(template);
  };

  return (
    <div className="max-w-3xl mx-auto animate-fade-in space-y-8">
      <div className="text-center space-y-3">
        <h2 className="text-2xl font-bold tracking-tight text-foreground">
          What kind of preacher are you?
        </h2>
        <p className="text-sm text-muted-foreground max-w-lg mx-auto leading-relaxed">
          Choose the style that best fits how you naturally preach. This gives the system a starting point until it learns your voice from your uploaded content.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {STARTER_TEMPLATES.map((t) => {
          const Icon = ICONS[t.key] || BookOpen;
          const isSelected = selected === t.key;
          return (
            <button
              key={t.key}
              onClick={() => setSelected(t.key)}
              className={cn(
                "text-left rounded-2xl border p-5 transition-all duration-200 space-y-2",
                isSelected
                  ? "border-accent bg-accent/5 shadow-[0_0_20px_hsl(var(--accent)/0.1)]"
                  : "border-border/40 bg-card/30 hover:border-accent/25 hover:bg-card/50"
              )}
            >
              <div className="flex items-center gap-2.5">
                <Icon className={cn("h-4 w-4", isSelected ? "text-accent" : "text-muted-foreground")} />
                <span className="text-sm font-semibold text-foreground">{t.label}</span>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">{t.description}</p>
            </button>
          );
        })}
      </div>

      <div className="flex items-center justify-center gap-3">
        <Button
          onClick={handleContinue}
          disabled={!selected}
          className="px-8 bg-accent text-accent-foreground hover:bg-accent/90"
        >
          Continue
        </Button>
        <Button
          onClick={onSkip}
          variant="ghost"
          className="text-muted-foreground text-xs"
        >
          Skip — I'll upload sermons first
        </Button>
      </div>
    </div>
  );
}
