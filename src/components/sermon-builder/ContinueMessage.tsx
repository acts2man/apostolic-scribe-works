import { ArrowRight, Clock } from "lucide-react";
import { Link } from "react-router-dom";
import type { SermonRow } from "@/hooks/useSermons";

interface ContinueMessageProps {
  sermon: SermonRow;
}

export default function ContinueMessage({ sermon }: ContinueMessageProps) {
  return (
    <Link
      to={`/sermons?view=drafts`}
      className="glass-card p-5 flex items-center justify-between hover:border-accent/30 hover:shadow-md transition-all group"
    >
      <div className="space-y-1">
        <p className="text-[10px] font-semibold text-accent uppercase tracking-[0.15em]">Continue Your Message</p>
        <p className="font-display text-lg font-bold text-foreground">{sermon.title}</p>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          {sermon.scripture && <span>{sermon.scripture}</span>}
          <span className="flex items-center gap-1">
            <Clock className="h-3 w-3" />
            {new Date(sermon.updated_at).toLocaleDateString()}
          </span>
        </div>
      </div>
      <ArrowRight className="h-5 w-5 text-muted-foreground group-hover:text-accent group-hover:translate-x-1 transition-all" />
    </Link>
  );
}
