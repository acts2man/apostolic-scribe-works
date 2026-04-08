import { Cross, BookOpen, Compass } from "lucide-react";
import { scriptureDoctrineMap } from "@/data/apostolicDoctrine";

interface Props {
  scripture: string;
}

export default function ScriptureLinkingPanel({ scripture }: Props) {
  const data = scriptureDoctrineMap[scripture];
  if (!data) return null;

  return (
    <div className="border border-accent/20 rounded-lg p-4 space-y-3 bg-accent/5 animate-fade-in">
      <div className="flex items-center gap-2">
        <Cross className="h-4 w-4 text-accent" />
        <h4 className="text-sm font-semibold text-foreground">Apostolic Insights — {scripture}</h4>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {data.themes.map((t) => (
          <span key={t} className="text-[11px] bg-accent/10 text-accent px-2 py-0.5 rounded-full font-medium">{t}</span>
        ))}
      </div>

      <p className="text-sm text-foreground/80 leading-relaxed">{data.preachingNotes}</p>

      <div className="space-y-1">
        <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1">
          <BookOpen className="h-3 w-3" /> Doctrinal Cross-References
        </span>
        <div className="flex flex-wrap gap-1.5">
          {data.doctrinalPassages.map((ref) => (
            <span key={ref} className="text-xs bg-muted text-foreground px-2 py-0.5 rounded-full cursor-pointer hover:bg-accent/10 hover:text-accent transition-colors">
              {ref}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
