import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import HubHero from "@/components/victory/HubHero";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CheckCircle2, Circle, ArrowRight } from "lucide-react";
import { useNavigate } from "react-router-dom";
import VictoryKnowledgeBase from "./VictoryKnowledgeBase";
import SpiritualProfile from "./SpiritualProfile";
import { useVictoryProfile } from "@/hooks/useVictoryProfile";
import { useVictoryCheckins, useVictoryJournal } from "@/hooks/useVictoryAssistant";
import { cn } from "@/lib/utils";
import { BackButton } from "@/components/shared/BackButton";

export default function MyFoundation() {
  return (
    <div className="max-w-[1200px] mx-auto space-y-8">
      <BackButton className="mb-2" />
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

interface DepthItem {
  label: string;
  complete: boolean;
  weight: number;
  detail?: string;
  ctaLabel: string;
  ctaTarget: string;
}

function ProfileDepthTab() {
  const navigate = useNavigate();
  const { profile, depth } = useVictoryProfile();
  const { checkins } = useVictoryCheckins();
  const { entries: journalEntries } = useVictoryJournal();

  const strengths = Array.isArray(profile?.strengths) ? (profile!.strengths as string[]) : [];
  const weaknesses = Array.isArray(profile?.weakness_areas)
    ? (profile!.weakness_areas as string[])
    : [];
  const themes = Array.isArray(profile?.life_themes) ? (profile!.life_themes as string[]) : [];

  const items: DepthItem[] = [
    {
      label: "Your story (background shared)",
      complete: !!profile?.background_summary,
      weight: 20,
      detail: profile?.background_summary
        ? truncate(profile.background_summary, 140)
        : undefined,
      ctaLabel: "Share my story",
      ctaTarget: "story",
    },
    {
      label: "Spiritual journey",
      complete: !!profile?.spiritual_journey,
      weight: 20,
      detail: profile?.spiritual_journey
        ? truncate(profile.spiritual_journey, 140)
        : undefined,
      ctaLabel: "Add my testimony",
      ctaTarget: "story",
    },
    {
      label: "Strengths identified (3+)",
      complete: strengths.length >= 3,
      weight: 15,
      detail: strengths.length ? strengths.slice(0, 6).join(" · ") : undefined,
      ctaLabel: "Share more about your gifts",
      ctaTarget: "story",
    },
    {
      label: "Battle areas identified (3+)",
      complete: weaknesses.length >= 3,
      weight: 15,
      detail: weaknesses.length ? weaknesses.slice(0, 6).join(" · ") : undefined,
      ctaLabel: "Track a battle",
      ctaTarget: "battles",
    },
    {
      label: "Current spiritual season set",
      complete: !!profile?.current_season,
      weight: 10,
      detail: profile?.current_season ?? undefined,
      ctaLabel: "Check in to update season",
      ctaTarget: "checkin",
    },
    {
      label: "Life themes captured (5+)",
      complete: themes.length >= 5,
      weight: 10,
      detail: themes.length ? themes.slice(0, 6).join(" · ") : undefined,
      ctaLabel: "Journal what God is teaching you",
      ctaTarget: "journal",
    },
    {
      label: "10+ check-ins logged",
      complete: checkins.length >= 10,
      weight: 10,
      detail: `${checkins.length} so far`,
      ctaLabel: "Check in today",
      ctaTarget: "checkin",
    },
    {
      label: "Journal entries (3+)",
      complete: journalEntries.length >= 3,
      weight: 0,
      detail: `${journalEntries.length} so far`,
      ctaLabel: "Add a journal entry",
      ctaTarget: "journal",
    },
  ];

  const shared = items.filter((i) => i.complete);
  const missing = items.filter((i) => !i.complete);

  function handleCta(target: string) {
    switch (target) {
      case "story":
        // We're already on My Foundation — nudge them to the story tab.
        document
          .querySelector<HTMLButtonElement>('[role="tab"][value="story"]')
          ?.click();
        break;
      case "battles":
        navigate("/victory/battles");
        break;
      case "checkin":
      case "journal":
        navigate("/victory/walk");
        break;
      default:
        break;
    }
  }

  return (
    <div className="space-y-6 max-w-[860px]">
      {/* ── Hero score with circular indicator ── */}
      <Card className="p-8 bg-gradient-to-br from-charcoal-black to-charcoal-black/90 border-accent/20 text-warm-white">
        <div className="flex flex-col md:flex-row items-center md:items-stretch gap-8">
          <CircularDepth value={depth} />
          <div className="flex-1 min-w-0 text-center md:text-left">
            <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-warm-white/50 mb-2">
              Profile Depth
            </p>
            <h3 className="font-display text-2xl text-warm-white mb-3">
              Your companion knows you {depth}%
            </h3>
            <p className="text-sm text-warm-white/60 leading-relaxed max-w-md">
              {depth >= 80
                ? "Your companion knows you deeply. Guidance is highly personalized."
                : depth >= 50
                ? "Your companion is getting to know you. Keep sharing to deepen guidance."
                : depth >= 20
                ? "A foundation is forming. Share more to unlock more personalized guidance."
                : "Share more about your story so your companion can guide you personally."}
            </p>
          </div>
        </div>
      </Card>

      {/* ── What's been shared ── */}
      <Card className="p-6 border-accent/15">
        <h3 className="text-sm font-semibold text-charcoal-black mb-4 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 text-accent" />
          What's been shared
        </h3>
        {shared.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Nothing shared yet — start with your story.
          </p>
        ) : (
          <ul className="space-y-3">
            {shared.map((i) => (
              <li key={i.label} className="flex items-start gap-2.5 text-sm">
                <CheckCircle2 className="h-4 w-4 text-accent shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <p className="text-charcoal-black/80 font-medium">{i.label}</p>
                  {i.detail && (
                    <p className="text-[12px] text-muted-foreground mt-0.5 leading-relaxed">
                      {i.detail}
                    </p>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>

      {/* ── What would deepen the profile ── */}
      <Card className="p-6 border-accent/15">
        <h3 className="text-sm font-semibold text-charcoal-black mb-4 flex items-center gap-2">
          <Circle className="h-4 w-4 text-muted-foreground" />
          What would deepen your profile
        </h3>
        {missing.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Profile complete — your companion knows you well.
          </p>
        ) : (
          <ul className="space-y-3">
            {missing.map((i) => (
              <li
                key={i.label}
                className={cn(
                  "flex items-start gap-2.5 text-sm border border-transparent rounded-lg p-2 -mx-2",
                  "hover:border-accent/15 hover:bg-accent/[0.03] transition-colors",
                )}
              >
                <Circle className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="text-charcoal-black/80 font-medium">{i.label}</p>
                    {i.weight > 0 && (
                      <span className="text-[10px] text-muted-foreground">
                        +{i.weight}%
                      </span>
                    )}
                  </div>
                  {i.detail && (
                    <p className="text-[12px] text-muted-foreground mt-0.5 leading-relaxed">
                      {i.detail}
                    </p>
                  )}
                </div>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => handleCta(i.ctaTarget)}
                  className="text-accent hover:text-accent hover:bg-accent/10 shrink-0"
                >
                  {i.ctaLabel}
                  <ArrowRight className="h-3 w-3 ml-1" />
                </Button>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-5 text-xs text-muted-foreground italic">
          Share more in <strong>My Story</strong> or check in regularly to unlock more
          personalized guidance.
        </p>
      </Card>
    </div>
  );
}

function truncate(text: string, max: number) {
  const t = text.trim();
  if (t.length <= max) return t;
  return `${t.slice(0, max)}…`;
}

function CircularDepth({ value }: { value: number }) {
  const clamped = Math.max(0, Math.min(100, value));
  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;
  return (
    <div className="relative shrink-0" style={{ width: 140, height: 140 }}>
      <svg width="140" height="140" viewBox="0 0 140 140" className="-rotate-90">
        <circle
          cx="70"
          cy="70"
          r={radius}
          fill="none"
          stroke="hsl(var(--warm-white) / 0.1)"
          strokeWidth="10"
        />
        <circle
          cx="70"
          cy="70"
          r={radius}
          fill="none"
          stroke="hsl(var(--gold))"
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{ transition: "stroke-dashoffset 600ms ease" }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-display text-4xl font-bold text-accent leading-none">
          {clamped}
        </span>
        <span className="text-[10px] uppercase tracking-[0.2em] text-warm-white/50 mt-1">
          Depth
        </span>
      </div>
    </div>
  );
}
