import { cn } from "@/lib/utils";

interface Props {
  icon: React.ElementType;
  title: string;
  narrative: string;
  traits?: string[];
  confidenceNote?: string;
}

export default function AnalysisCard({ icon: Icon, title, narrative, traits, confidenceNote }: Props) {
  return (
    <div className="rounded-2xl bg-card/50 border border-border/40 p-6 space-y-3 transition-all duration-300 hover:border-accent/25 hover:shadow-soft group">
      <div className="flex items-center gap-2.5">
        <div className="p-1.5 rounded-lg bg-accent/8 group-hover:bg-accent/12 transition-colors">
          <Icon className="h-4 w-4 text-accent" />
        </div>
        <h3 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">{title}</h3>
      </div>

      <p className="text-sm text-foreground/85 leading-relaxed">{narrative}</p>

      {traits && traits.length > 0 && (
        <div className="flex flex-wrap gap-1.5 pt-1">
          {traits.map((t, i) => (
            <span key={i} className="text-xs bg-accent/8 text-accent/80 px-2.5 py-1 rounded-full capitalize">
              {t.replace(/_/g, " ")}
            </span>
          ))}
        </div>
      )}

      {confidenceNote && (
        <p className="text-[11px] text-muted-foreground/60 italic pt-1">{confidenceNote}</p>
      )}
    </div>
  );
}
