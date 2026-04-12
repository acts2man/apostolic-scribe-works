import { useNavigate } from "react-router-dom";
import { Lightbulb, ArrowRight } from "lucide-react";
import type { UserStats } from "@/hooks/useRetention";

interface Props {
  stats: UserStats;
}

export default function ContextualSuggestions({ stats }: Props) {
  const navigate = useNavigate();

  // Determine suggestions based on behavior
  const suggestions: { text: string; path: string }[] = [];

  if (stats.totalStudies > stats.totalSermons && stats.totalStudies > 0) {
    suggestions.push({ text: "Continue your study journey", path: "/study-engine" });
  }
  if (stats.totalSermons > 0) {
    suggestions.push({ text: "Start your next message", path: "/sermons" });
  }
  if (stats.totalBattles > 0 || stats.totalCheckins > 0) {
    suggestions.push({ text: "Check in and stay consistent", path: "/victory/checkin" });
  }
  if (stats.totalNotes > 0) {
    suggestions.push({ text: "Review your notes", path: "/notes" });
  }

  // Default suggestion
  if (suggestions.length === 0) {
    suggestions.push({ text: "Start with a Bible study", path: "/study-engine" });
  }

  return (
    <div className="glass-card p-5 space-y-3">
      <div className="flex items-center gap-2">
        <Lightbulb className="w-4 h-4 text-accent" />
        <p className="text-sm font-semibold text-foreground">Suggested Next Steps</p>
      </div>
      <div className="space-y-1">
        {suggestions.slice(0, 3).map((s) => (
          <button
            key={s.path}
            onClick={() => navigate(s.path)}
            className="w-full flex items-center justify-between p-3 rounded-xl hover:bg-accent/5 transition-colors text-left group"
          >
            <span className="text-xs font-medium text-foreground">{s.text}</span>
            <ArrowRight className="w-3.5 h-3.5 text-muted-foreground group-hover:text-accent transition-colors flex-shrink-0" />
          </button>
        ))}
      </div>
    </div>
  );
}
