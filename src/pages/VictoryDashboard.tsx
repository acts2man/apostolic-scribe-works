import { useNavigate } from "react-router-dom";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { BookOpen, Heart, Flame, PenTool, TrendingUp, ChevronRight, Swords, Sun } from "lucide-react";
import { useVictoryCheckins, useVictoryBattles } from "@/hooks/useVictoryAssistant";
import { format } from "date-fns";
import { cn } from "@/lib/utils";

const DAILY_VERSES = [
  { ref: "Romans 8:37", text: "Nay, in all these things we are more than conquerors through him that loved us." },
  { ref: "1 John 5:4", text: "For whatsoever is born of God overcometh the world: and this is the victory that overcometh the world, even our faith." },
  { ref: "2 Corinthians 2:14", text: "Now thanks be unto God, which always causeth us to triumph in Christ." },
  { ref: "Philippians 4:13", text: "I can do all things through Christ which strengtheneth me." },
  { ref: "Isaiah 41:10", text: "Fear thou not; for I am with thee: be not dismayed; for I am thy God." },
  { ref: "Psalm 34:17", text: "The righteous cry, and the LORD heareth, and delivereth them out of all their troubles." },
  { ref: "James 4:7", text: "Submit yourselves therefore to God. Resist the devil, and he will flee from you." },
];

const quickActions = [
  { label: "Check In", icon: Heart, route: "/victory/checkin", hint: "Share what you're facing" },
  { label: "Find Scripture", icon: BookOpen, route: "/victory/scripture", hint: "Search for a word" },
  { label: "Prayer Builder", icon: Flame, route: "/victory/prayer", hint: "Build a targeted prayer" },
  { label: "Journal", icon: PenTool, route: "/victory/journal", hint: "Process through writing" },
];

export default function VictoryDashboard() {
  const navigate = useNavigate();
  const { checkins } = useVictoryCheckins();
  const { activeBattles, resolvedBattles } = useVictoryBattles();

  const todayVerse = DAILY_VERSES[new Date().getDay() % DAILY_VERSES.length];
  const recentCheckins = checkins.slice(0, 3);
  const recentVictories = checkins.filter((c: any) => c.self_reported_victory).slice(0, 3);

  return (
    <div className="max-w-[1200px] mx-auto space-y-12">
      {/* Header — quiet, centered */}
      <div className="text-center space-y-2 animate-fade-in pt-4">
        <div className="inline-flex items-center gap-2 text-[10px] font-medium uppercase tracking-[0.2em] text-muted-foreground/50 mb-2">
          <Sun className="h-3.5 w-3.5" /> Victory Assistant
        </div>
        <h1 className="font-display text-3xl md:text-4xl font-medium text-foreground tracking-tight">
          Walk in Victory
        </h1>
        <p className="text-muted-foreground text-sm max-w-md mx-auto leading-relaxed">
          A scripture-first space for overcoming life's battles and growing in strength.
        </p>
      </div>

      {/* Today's Word — typography-driven, no box */}
      <div className="text-center max-w-2xl mx-auto space-y-4 animate-fade-in-up py-6">
        <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-accent/70">
          Today's Victory Word
        </p>
        <blockquote className="font-display text-xl md:text-2xl text-foreground italic leading-relaxed font-medium">
          "{todayVerse.text}"
        </blockquote>
        <p className="text-sm text-muted-foreground font-medium">— {todayVerse.ref}</p>
      </div>

      {/* Divider */}
      <div className="w-16 h-px bg-border mx-auto" />

      {/* Quick Actions */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {quickActions.map((action, i) => (
          <button
            key={action.label}
            onClick={() => navigate(action.route)}
            className={cn(
              "group relative p-6 rounded-2xl border border-border/40 bg-card text-left",
              "hover:border-accent/30 hover:bg-accent/5 hover:-translate-y-1",
              "transition-all duration-300 animate-fade-in-up"
            )}
            style={{ animationDelay: `${i * 0.06}s` }}
          >
            <div className="h-11 w-11 rounded-2xl bg-muted/50 flex items-center justify-center mb-4 group-hover:bg-accent/15 transition-all duration-300">
              <action.icon className="h-5 w-5 text-muted-foreground group-hover:text-accent transition-colors duration-300" />
            </div>
            <h4 className="font-display font-medium text-foreground text-sm mb-1">{action.label}</h4>
            <p className="text-[11px] text-muted-foreground/60 leading-relaxed">{action.hint}</p>
          </button>
        ))}
      </div>

      {/* Two-column content */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Active Battles */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-medium text-foreground">Current Battles</h2>
            <Button variant="ghost" size="sm" onClick={() => navigate("/victory/battles")} className="text-xs text-muted-foreground">
              View All <ChevronRight className="h-3 w-3 ml-1" />
            </Button>
          </div>
          {activeBattles.length === 0 ? (
            <div className="surface-sunken p-8 text-center rounded-2xl">
              <p className="text-sm text-muted-foreground/60">No active battles tracked yet.</p>
            </div>
          ) : (
            <div className="space-y-2">
              {activeBattles.slice(0, 5).map((b: any) => (
                <div key={b.id} className="flex items-center justify-between p-4 rounded-xl border border-border/30 bg-card/50 transition-all duration-200 hover:bg-card">
                  <div className="flex items-center gap-3">
                    <Swords className="h-4 w-4 text-destructive/60" />
                    <span className="text-sm font-medium text-foreground">{b.category}</span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <div className="h-1 w-12 bg-muted rounded-full overflow-hidden">
                      <div className="h-full bg-destructive/60 rounded-full transition-all duration-500" style={{ width: `${b.intensity * 10}%` }} />
                    </div>
                    <span className="text-[10px] text-muted-foreground/60 w-6 text-right">{b.intensity}/10</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Check-Ins */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-medium text-foreground">Recent Check-Ins</h2>
            <Button variant="ghost" size="sm" onClick={() => navigate("/victory/checkin")} className="text-xs text-muted-foreground">
              New <ChevronRight className="h-3 w-3 ml-1" />
            </Button>
          </div>
          {recentCheckins.length === 0 ? (
            <div className="surface-sunken p-8 text-center rounded-2xl">
              <p className="text-sm text-muted-foreground/60">No check-ins yet. Start your first one.</p>
            </div>
          ) : (
            <div className="space-y-2">
              {recentCheckins.map((c: any) => (
                <div key={c.id} className="p-4 rounded-xl border border-border/30 bg-card/50 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] text-muted-foreground/60">{format(new Date(c.created_at), "MMM d, h:mm a")}</span>
                    {c.self_reported_victory && <Badge variant="accent" className="text-[10px]">Victory</Badge>}
                  </div>
                  {c.battle_category && <Badge variant="outline" className="text-[10px]">{c.battle_category}</Badge>}
                  <p className="text-sm text-foreground/70 line-clamp-2 leading-relaxed">{c.freeform_text}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Victories */}
        <div className="space-y-4">
          <h2 className="font-display text-lg font-medium text-foreground flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-accent/60" /> Victories
          </h2>
          {recentVictories.length === 0 ? (
            <div className="surface-sunken p-8 text-center rounded-2xl">
              <p className="text-sm text-muted-foreground/60">Your breakthroughs will appear here.</p>
            </div>
          ) : (
            <div className="space-y-2">
              {recentVictories.map((v: any) => (
                <div key={v.id} className="p-4 rounded-xl border border-border/30 bg-card/50">
                  <p className="text-[10px] text-muted-foreground/60 mb-1">{format(new Date(v.created_at), "MMM d")}</p>
                  <p className="text-sm text-foreground/70 leading-relaxed">{v.victory_note || v.freeform_text}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Battles Won */}
        <div className="space-y-4">
          <h2 className="font-display text-lg font-medium text-foreground">Battles Won</h2>
          {resolvedBattles.length === 0 ? (
            <div className="surface-sunken p-8 text-center rounded-2xl">
              <p className="text-sm text-muted-foreground/60">Resolved battles will appear here.</p>
            </div>
          ) : (
            <div className="space-y-2">
              {resolvedBattles.slice(0, 5).map((b: any) => (
                <div key={b.id} className="p-4 rounded-xl border border-border/30 bg-card/50 flex items-center justify-between">
                  <span className="text-sm text-foreground/70">{b.category}</span>
                  <span className="text-[10px] text-muted-foreground/50">{b.resolved_at ? format(new Date(b.resolved_at), "MMM d") : ""}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
