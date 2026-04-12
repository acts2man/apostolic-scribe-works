import { BookOpen, Mic2, FileText, Shield, Flame, Calendar } from "lucide-react";
import type { UserStats } from "@/hooks/useRetention";

interface Props {
  stats: UserStats;
}

export default function GrowthStats({ stats }: Props) {
  const items = [
    { label: "Studies", value: stats.totalStudies, icon: BookOpen },
    { label: "Messages", value: stats.totalSermons, icon: Mic2 },
    { label: "Notes", value: stats.totalNotes, icon: FileText },
    { label: "Battles", value: stats.totalBattles, icon: Shield },
    { label: "Streak", value: `${stats.currentStreak}d`, icon: Flame },
    { label: "Active Days", value: stats.totalActiveDays, icon: Calendar },
  ];

  return (
    <div className="glass-card p-5 space-y-4">
      <p className="text-sm font-semibold text-foreground">Your Growth</p>
      <div className="grid grid-cols-3 gap-3">
        {items.map((item) => (
          <div key={item.label} className="text-center space-y-1.5">
            <div className="h-9 w-9 mx-auto rounded-xl bg-accent/10 flex items-center justify-center">
              <item.icon className="w-4 h-4 text-accent/70" />
            </div>
            <p className="text-lg font-bold text-foreground tracking-tight">{item.value}</p>
            <p className="text-[10px] text-muted-foreground uppercase tracking-widest">{item.label}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
