import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { TrendingUp, Shield, Heart, CheckCircle2 } from "lucide-react";
import { useVictoryCheckins, useVictoryBattles } from "@/hooks/useVictoryAssistant";
import { format } from "date-fns";
import VictoryHero from "@/components/victory/VictoryHero";

export default function BreakthroughTimeline() {
  const navigate = useNavigate();
  const { checkins } = useVictoryCheckins();
  const { resolvedBattles, activeBattles } = useVictoryBattles();

  type TimelineEvent = { date: string; type: string; title: string; detail?: string };
  const events: TimelineEvent[] = [];

  checkins.filter((c: any) => c.self_reported_victory).forEach((c: any) => {
    events.push({
      date: c.created_at,
      type: "victory",
      title: "Victory Reported",
      detail: c.victory_note || c.freeform_text?.slice(0, 100),
    });
  });

  resolvedBattles.forEach((b: any) => {
    events.push({
      date: b.resolved_at || b.updated_at,
      type: "battle_won",
      title: `Battle Won: ${b.category}`,
      detail: `Intensity was ${b.intensity}/10 — started ${format(new Date(b.started_at), "MMM d")}`,
    });
  });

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
    <div className="max-w-[1200px] mx-auto space-y-12">
      {/* ─── HERO ─── */}
      <div className="pt-4">
        <VictoryHero
          title="Breakthrough Timeline"
          subtitle="See your spiritual growth and victories over time."
          warriorState="victory"
          onBack={() => navigate("/victory")}
          warriorHeight="h-[420px]"
          brightness={1.25}
          scale={1.1}
        />
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3 max-w-xl">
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

      {activeBattles.length > 0 && (
        <Card className="max-w-xl">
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

      {events.length === 0 ? (
        <Card className="max-w-xl">
          <CardContent className="py-12 text-center space-y-3">
            <TrendingUp className="h-10 w-10 text-muted-foreground/30 mx-auto" />
            <p className="text-sm text-muted-foreground">Your breakthrough timeline will build as you check in, track battles, and report victories.</p>
            <Button variant="outline" onClick={() => navigate("/victory/checkin")}>Start a Check-In</Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-0 max-w-xl">
          {events.map((event, i) => (
            <div key={i} className="flex gap-4 pb-4">
              <div className="flex flex-col items-center">
                <div className="h-8 w-8 rounded-full bg-card border flex items-center justify-center shrink-0">
                  {iconForType(event.type)}
                </div>
                {i < events.length - 1 && <div className="w-px flex-1 bg-border mt-1" />}
              </div>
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
