import { cn } from "@/lib/utils";

interface Option {
  value: string;
  label: string;
  icon: string;
  description: string;
}

interface Props {
  title: string;
  subtitle: string;
  options: Option[];
  selected: string;
  onSelect: (v: string) => void;
}

export default function SermonStepSelect({ title, subtitle, options, selected, onSelect }: Props) {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-xl font-semibold text-foreground mb-1">{title}</h2>
        <p className="text-muted-foreground text-sm">{subtitle}</p>
      </div>
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {options.map(opt => (
          <button
            key={opt.value}
            onClick={() => onSelect(opt.value)}
            className={cn(
              "glass-card p-4 text-left transition-all duration-200 hover:scale-[1.02]",
              selected === opt.value
                ? "ring-2 ring-accent bg-accent/10"
                : "hover:bg-muted/50"
            )}
          >
            <div className="flex items-center gap-2 mb-1.5">
              <span className="text-lg">{opt.icon}</span>
              <span className="font-medium text-foreground text-sm">{opt.label}</span>
            </div>
            <p className="text-muted-foreground text-xs leading-relaxed">{opt.description}</p>
          </button>
        ))}
      </div>
    </div>
  );
}
