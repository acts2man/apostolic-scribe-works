import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { TrendingUp, ArrowLeft, Shield, Heart, CheckCircle2, BookOpen } from "lucide-react";
import { useVictoryCheckins, useVictoryBattles } from "@/hooks/useVictoryAssistant";
import { format } from "date-fns";
import WarriorVisual from "@/components/victory/WarriorVisual";

export default function BreakthroughTimeline() {
  const navigate = useNavigate();
  const { checkins } = useVictoryCheckins();
  const { resolvedBattles, activeBattles } = useVictoryBattles();

  // Build timeline events
  type TimelineEvent = { date: string; type: string; title: string; detail?: string };
  const events: TimelineEvent[] = [];

  // Victories from check-ins
  checkins.filter((c: any) => c.self_reported_victory).forEach((c: any) => {
    events.push({
      date: c.created_at,
      type: "victory",
      title: "Victory Reported",
      detail: c.victory_note || c.freeform_text?.slice(0, 100),
    });
  });

  // Resolved battles
  resolvedBattles.forEach((b: any) => {
    events.push({
      date: b.resolved_at || b.updated_at,
      type: "battle_won",
      title: `Battle Won: ${b.category}`,
      detail: `Intensity was ${b.intensity}/10 — started ${format(new Date(b.started_at), "MMM d")}`,
    });
  });

  // Sort by date descending
  events.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  const totalVictories = checkins.filter((c: any) => c.self_reported_victory).length;
  const totalBattlesWon = resolvedBattles.length;
  const totalCheckins = checkins.length;

  const iconForType = (type: string) => {
    if (type === "victory") return <Heart className="h-4 w-4 text-accent" />;
    if (type === "battle_won") return <Shield className="h-4 w-4 text-green-500" />;
    return <CheckCircle2 className="h-4 w-4 text-muted-foreground" />;
  };

  return (
    <div className="relative space-y-6 max-w-3xl">
      {/* Warrior ambient */}
      <div className="fixed top-0 right-0 w-[400px] h-[600px] -z-10 pointer-events-none hidden lg:block">
        <WarriorVisual state="victory" height="h-full" opacity={0.06} />
      </div>
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => navigate("/victory")}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <h1 className="font-display text-xl font-bold flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-accent" /> Breakthrough Timeline
          </h1>
          <p className="text-sm text-muted-foreground">See your spiritual growth and victories over time.</p>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3">
        <Card>
          <CardContent className="py-4 text-center">
            <p className="text-2xl font-bold text-accent">{totalVictories}</p>
            <p className="text-xs text-muted-foreground">Victories</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="py-4 text-center">
            <p className="text-2xl font-bold text-foreground">{totalBattlesWon}</p>
            <p className="text-xs text-muted-foreground">Battles Won</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="py-4 text-center">
            <p className="text-2xl font-bold text-foreground">{totalCheckins}</p>
            <p className="text-xs text-muted-foreground">Check-Ins</p>
          </CardContent>
        </Card>
      </div>

      {/* Active battles still present */}
      {activeBattles.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">Battles Still in Progress</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-1.5">
              {activeBattles.map((b: any) => (
                <Badge key={b.id} variant="outline" className="text-xs">{b.category}</Badge>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Timeline */}
      {events.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center space-y-3">
            <TrendingUp className="h-10 w-10 text-muted-foreground/30 mx-auto" />
            <p className="text-sm text-muted-foreground">Your breakthrough timeline will build as you check in, track battles, and report victories.</p>
            <Button variant="outline" onClick={() => navigate("/victory/checkin")}>Start a Check-In</Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-0">
          {events.map((event, i) => (
            <div key={i} className="flex gap-4 pb-4">
              {/* Timeline line */}
              <div className="flex flex-col items-center">
                <div className="h-8 w-8 rounded-full bg-card border flex items-center justify-center shrink-0">
                  {iconForType(event.type)}
                </div>
                {i < events.length - 1 && <div className="w-px flex-1 bg-border mt-1" />}
              </div>
              {/* Content */}
              <div className="pb-4 pt-1">
                <p className="text-xs text-muted-foreground">{format(new Date(event.date), "MMMM d, yyyy · h:mm a")}</p>
                <p className="text-sm font-medium mt-0.5">{event.title}</p>
                {event.detail && <p className="text-xs text-muted-foreground mt-0.5">{event.detail}</p>}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
