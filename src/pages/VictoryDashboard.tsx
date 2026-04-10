import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Shield, BookOpen, Heart, Flame, PenTool, TrendingUp, ChevronRight, Swords } from "lucide-react";
import { useVictoryCheckins, useVictoryBattles } from "@/hooks/useVictoryAssistant";
import { format } from "date-fns";

const DAILY_VERSES = [
  { ref: "Romans 8:37", text: "Nay, in all these things we are more than conquerors through him that loved us." },
  { ref: "1 John 5:4", text: "For whatsoever is born of God overcometh the world: and this is the victory that overcometh the world, even our faith." },
  { ref: "2 Corinthians 2:14", text: "Now thanks be unto God, which always causeth us to triumph in Christ." },
  { ref: "Philippians 4:13", text: "I can do all things through Christ which strengtheneth me." },
  { ref: "Isaiah 41:10", text: "Fear thou not; for I am with thee: be not dismayed; for I am thy God." },
  { ref: "Psalm 34:17", text: "The righteous cry, and the LORD heareth, and delivereth them out of all their troubles." },
  { ref: "James 4:7", text: "Submit yourselves therefore to God. Resist the devil, and he will flee from you." },
];

export default function VictoryDashboard() {
  const navigate = useNavigate();
  const { checkins } = useVictoryCheckins();
  const { activeBattles, resolvedBattles } = useVictoryBattles();

  const todayVerse = DAILY_VERSES[new Date().getDay() % DAILY_VERSES.length];
  const recentCheckins = checkins.slice(0, 3);
  const recentVictories = checkins.filter((c: any) => c.self_reported_victory).slice(0, 3);

  return (
    <div className="max-w-[1400px] mx-auto space-y-8">
      {/* Header */}
      <div>
        <h1 className="font-display text-2xl font-bold text-foreground flex items-center gap-2">
          <Shield className="h-7 w-7 text-accent" />
          Victory Assistant
        </h1>
        <p className="text-muted-foreground text-sm mt-1">
          Your scripture-first guide for overcoming life's battles and walking in biblical victory.
        </p>
      </div>

      {/* Today's Scripture */}
      <Card className="border-accent/30 bg-accent/5">
        <CardContent className="p-5">
          <p className="text-xs uppercase tracking-widest text-accent font-semibold mb-2">Today's Victory Word</p>
          <blockquote className="font-display text-lg text-foreground italic leading-relaxed">
            "{todayVerse.text}"
          </blockquote>
          <p className="text-sm text-muted-foreground mt-2 font-medium">— {todayVerse.ref}</p>
        </CardContent>
      </Card>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <Button variant="outline" className="h-auto py-4 flex flex-col items-center gap-2" onClick={() => navigate("/victory/checkin")}>
          <Heart className="h-5 w-5 text-accent" />
          <span className="text-sm font-medium">Check In</span>
        </Button>
        <Button variant="outline" className="h-auto py-4 flex flex-col items-center gap-2" onClick={() => navigate("/victory/scripture")}>
          <BookOpen className="h-5 w-5 text-accent" />
          <span className="text-sm font-medium">Find Scripture</span>
        </Button>
        <Button variant="outline" className="h-auto py-4 flex flex-col items-center gap-2" onClick={() => navigate("/victory/prayer")}>
          <Flame className="h-5 w-5 text-accent" />
          <span className="text-sm font-medium">Prayer Builder</span>
        </Button>
        <Button variant="outline" className="h-auto py-4 flex flex-col items-center gap-2" onClick={() => navigate("/victory/journal")}>
          <PenTool className="h-5 w-5 text-accent" />
          <span className="text-sm font-medium">Journal</span>
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Active Battles */}
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base flex items-center gap-2">
                <Swords className="h-4 w-4 text-destructive" /> Current Battles
              </CardTitle>
              <Button variant="ghost" size="sm" onClick={() => navigate("/victory/battles")} className="text-xs">
                View All <ChevronRight className="h-3 w-3 ml-1" />
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-2">
            {activeBattles.length === 0 ? (
              <p className="text-sm text-muted-foreground">No active battles tracked yet.</p>
            ) : (
              activeBattles.slice(0, 5).map((b: any) => (
                <div key={b.id} className="flex items-center justify-between py-2 border-b last:border-0">
                  <span className="text-sm font-medium">{b.category}</span>
                  <div className="flex items-center gap-2">
                    <div className="h-1.5 w-16 bg-muted rounded-full overflow-hidden">
                      <div className="h-full bg-destructive/70 rounded-full" style={{ width: `${b.intensity * 10}%` }} />
                    </div>
                    <span className="text-xs text-muted-foreground">{b.intensity}/10</span>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        {/* Recent Check-Ins */}
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base flex items-center gap-2">
                <Heart className="h-4 w-4 text-accent" /> Recent Check-Ins
              </CardTitle>
              <Button variant="ghost" size="sm" onClick={() => navigate("/victory/checkin")} className="text-xs">
                New Check-In <ChevronRight className="h-3 w-3 ml-1" />
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-2">
            {recentCheckins.length === 0 ? (
              <p className="text-sm text-muted-foreground">No check-ins yet. Start your first one.</p>
            ) : (
              recentCheckins.map((c: any) => (
                <div key={c.id} className="py-2 border-b last:border-0">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs text-muted-foreground">{format(new Date(c.created_at), "MMM d, h:mm a")}</span>
                    {c.self_reported_victory && <Badge variant="secondary" className="text-[10px]">Victory</Badge>}
                  </div>
                  {c.battle_category && <Badge variant="outline" className="text-[10px] mr-1">{c.battle_category}</Badge>}
                  <p className="text-sm text-foreground/80 line-clamp-2 mt-1">{c.freeform_text}</p>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        {/* Victories */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-green-500" /> Recent Victories
            </CardTitle>
          </CardHeader>
          <CardContent>
            {recentVictories.length === 0 ? (
              <p className="text-sm text-muted-foreground">Your breakthroughs will appear here.</p>
            ) : (
              recentVictories.map((v: any) => (
                <div key={v.id} className="py-2 border-b last:border-0">
                  <p className="text-xs text-muted-foreground">{format(new Date(v.created_at), "MMM d")}</p>
                  <p className="text-sm">{v.victory_note || v.freeform_text}</p>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        {/* Resolved Battles */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Shield className="h-4 w-4 text-green-500" /> Battles Won
            </CardTitle>
          </CardHeader>
          <CardContent>
            {resolvedBattles.length === 0 ? (
              <p className="text-sm text-muted-foreground">Resolved battles will appear here as you walk in victory.</p>
            ) : (
              resolvedBattles.slice(0, 5).map((b: any) => (
                <div key={b.id} className="py-2 border-b last:border-0 flex items-center justify-between">
                  <span className="text-sm">{b.category}</span>
                  <span className="text-xs text-muted-foreground">{b.resolved_at ? format(new Date(b.resolved_at), "MMM d") : ""}</span>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
