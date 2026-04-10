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
    <div className="space-y-8">
      {/* Centered headline */}
      <div className="text-center max-w-lg mx-auto">
        <h2 className="font-display text-2xl md:text-3xl font-medium text-foreground mb-2 tracking-tight">{title}</h2>
        <p className="text-muted-foreground text-sm leading-relaxed">{subtitle}</p>
      </div>

      {/* Options grid */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 max-w-3xl mx-auto">
        {options.map((opt, i) => (
          <button
            key={opt.value}
            onClick={() => onSelect(opt.value)}
            className={cn(
              "relative p-5 rounded-2xl border text-left transition-all duration-300 group",
              `animate-fade-in`,
              selected === opt.value
                ? "border-accent/50 bg-accent/8 shadow-sm"
                : "border-border/40 bg-card hover:border-accent/25 hover:bg-muted/20 hover:-translate-y-0.5"
            )}
            style={{ animationDelay: `${i * 0.04}s` }}
          >
            {/* Selected indicator */}
            {selected === opt.value && (
              <div className="absolute top-3 right-3 h-2 w-2 rounded-full bg-accent animate-scale-in" />
            )}
            <div className="flex items-start gap-3">
              <span className="text-xl mt-0.5 block">{opt.icon}</span>
              <div className="flex-1 min-w-0">
                <span className="font-medium text-foreground text-sm block mb-1">{opt.label}</span>
                <p className="text-muted-foreground text-xs leading-relaxed">{opt.description}</p>
              </div>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
