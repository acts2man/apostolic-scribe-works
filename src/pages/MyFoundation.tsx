import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import HubHero from "@/components/victory/HubHero";
import { Progress } from "@/components/ui/progress";
import { Card } from "@/components/ui/card";
import { CheckCircle2, Circle } from "lucide-react";
import VictoryKnowledgeBase from "./VictoryKnowledgeBase";
import SpiritualProfile from "./SpiritualProfile";
import { useVictoryProfile } from "@/hooks/useVictoryProfile";
import { useVictoryCheckins } from "@/hooks/useVictoryAssistant";
import { cn } from "@/lib/utils";

export default function MyFoundation() {
  return (
    <div className="max-w-[1200px] mx-auto space-y-8">
      <div className="pt-4">
        <HubHero
          label="Victory Assistant"
          title="My Foundation"
          subtitle="Help your companion know you deeply. The more you share, the more personal the guidance becomes."
        />
      </div>

      <Tabs defaultValue="story" className="w-full">
        <TabsList className="bg-muted/40 p-1 rounded-xl">
          <TabsTrigger value="story">My Story</TabsTrigger>
          <TabsTrigger value="profile">Spiritual Profile</TabsTrigger>
          <TabsTrigger value="depth">Profile Depth</TabsTrigger>
        </TabsList>

        <TabsContent value="story" className="mt-6 focus-visible:outline-none">
          <VictoryKnowledgeBase />
        </TabsContent>
        <TabsContent value="profile" className="mt-6 focus-visible:outline-none">
          <SpiritualProfile />
        </TabsContent>
        <TabsContent value="depth" className="mt-6 focus-visible:outline-none">
          <ProfileDepthTab />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function ProfileDepthTab() {
  const { profile, depth } = useVictoryProfile();
  const { checkins } = useVictoryCheckins();

  const items = [
    { label: "Personal background shared", complete: !!profile?.background_summary, weight: 20 },
    { label: "Spiritual journey shared", complete: !!profile?.spiritual_journey, weight: 20 },
    { label: "3+ strengths identified", complete: Array.isArray(profile?.strengths) && profile!.strengths.length >= 3, weight: 15 },
    { label: "3+ growth areas identified", complete: Array.isArray(profile?.weakness_areas) && profile!.weakness_areas.length >= 3, weight: 15 },
    { label: "Current spiritual season set", complete: !!profile?.current_season, weight: 10 },
    { label: "5+ life themes captured", complete: Array.isArray(profile?.life_themes) && profile!.life_themes.length >= 5, weight: 10 },
    { label: "10+ check-ins logged", complete: checkins.length >= 10, weight: 10 },
  ];

  const shared = items.filter((i) => i.complete);
  const missing = items.filter((i) => !i.complete);

  return (
    <div className="space-y-6 max-w-[800px]">
      <Card className="p-8 bg-gradient-to-br from-charcoal-black to-charcoal-black/90 border-accent/20 text-warm-white">
        <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-warm-white/50 mb-3">
          Profile Depth
        </p>
        <div className="flex items-baseline gap-3 mb-4">
          <span className="font-display text-6xl font-bold text-accent">{depth}</span>
          <span className="text-2xl text-warm-white/40">%</span>
        </div>
        <Progress value={depth} className="h-2 bg-warm-white/10" />
        <p className="mt-4 text-sm text-warm-white/60 leading-relaxed">
          {depth >= 80
            ? "Your companion knows you deeply. Guidance is highly personalized."
            : depth >= 50
            ? "Your companion is getting to know you. Keep sharing to deepen guidance."
            : "Share more about your story so your companion can guide you personally."}
        </p>
      </Card>

      <Card className="p-6 border-accent/15">
        <h3 className="text-sm font-semibold text-charcoal-black mb-4 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 text-accent" />
          What's been shared
        </h3>
        {shared.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nothing shared yet — start with your story.</p>
        ) : (
          <ul className="space-y-2">
            {shared.map((i) => (
              <li key={i.label} className="flex items-center gap-2 text-sm text-charcoal-black/75">
                <CheckCircle2 className="h-3.5 w-3.5 text-accent shrink-0" />
                {i.label}
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card className="p-6 border-accent/15">
        <h3 className="text-sm font-semibold text-charcoal-black mb-4 flex items-center gap-2">
          <Circle className="h-4 w-4 text-muted-foreground" />
          What would deepen your profile
        </h3>
        {missing.length === 0 ? (
          <p className="text-sm text-muted-foreground">Profile complete — your companion knows you well.</p>
        ) : (
          <ul className="space-y-2">
            {missing.map((i) => (
              <li key={i.label} className={cn("flex items-center gap-2 text-sm text-charcoal-black/65")}>
                <Circle className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                {i.label}
                <span className="ml-auto text-[10px] text-muted-foreground">+{i.weight}%</span>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-5 text-xs text-muted-foreground italic">
          Share more in <strong>My Story</strong> or check in regularly to unlock more personalized guidance.
        </p>
      </Card>
    </div>
  );
}
