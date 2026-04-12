import { useNavigate } from "react-router-dom";
import { ArrowRight, RotateCcw } from "lucide-react";
import type { UserStats } from "@/hooks/useRetention";

interface Props {
  stats: UserStats;
}

export default function ReEngagementPrompt({ stats }: Props) {
  const navigate = useNavigate();

  // Only show if user has been away 2+ days
  if (!stats.daysSinceLastVisit || stats.daysSinceLastVisit < 2) return null;

  const options: { label: string; path: string }[] = [];

  if (stats.lastSermon) {
    options.push({ label: `Continue "${stats.lastSermon.title}"`, path: "/sermons?view=drafts" });
  }
  if (stats.lastStudy) {
    options.push({ label: `Continue your study`, path: "/study-engine" });
  }
  options.push({ label: "Check in spiritually", path: "/victory/checkin" });

  return (
    <div className="glass-card p-5 space-y-3 border-accent/20">
      <div className="flex items-center gap-2">
        <RotateCcw className="w-4 h-4 text-accent" />
        <p className="text-sm font-semibold text-foreground">Pick up where you left off</p>
      </div>
      <p className="text-xs text-muted-foreground">
        It's been {stats.daysSinceLastVisit} days — here's how to get back in.
      </p>
      <div className="space-y-1.5">
        {options.slice(0, 3).map((opt) => (
          <button
            key={opt.path}
            onClick={() => navigate(opt.path)}
            className="w-full flex items-center justify-between p-3 rounded-xl hover:bg-accent/5 transition-colors text-left group"
          >
            <span className="text-xs font-medium text-foreground truncate">{opt.label}</span>
            <ArrowRight className="w-3.5 h-3.5 text-muted-foreground group-hover:text-accent transition-colors flex-shrink-0" />
          </button>
        ))}
      </div>
    </div>
  );
}
