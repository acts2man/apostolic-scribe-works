import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import HubHero from "@/components/victory/HubHero";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ChevronDown, ChevronUp, BookOpen, Flame } from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import VictoryScripture from "./VictoryScripture";
import VictoryPrayerBuilder from "./VictoryPrayerBuilder";
import { useVictoryTeachings } from "@/hooks/useVictoryProfile";
import { BackButton } from "@/components/shared/BackButton";

export default function MyResources() {
  return (
    <div className="max-w-[1200px] mx-auto space-y-8">
      <BackButton className="mb-2" />
      <div className="pt-4">
        <HubHero
          label="Victory Assistant"
          title="My Resources"
          subtitle="Scripture, prayer, and teaching for your journey."
        />
      </div>

      <Tabs defaultValue="scripture" className="w-full">
        <TabsList className="bg-muted/40 p-1 rounded-xl">
          <TabsTrigger value="scripture">Scripture for My Situation</TabsTrigger>
          <TabsTrigger value="prayer">Prayer Builder</TabsTrigger>
          <TabsTrigger value="teachings">My Teachings</TabsTrigger>
        </TabsList>

        <TabsContent value="scripture" className="mt-6 focus-visible:outline-none">
          <VictoryScripture />
        </TabsContent>
        <TabsContent value="prayer" className="mt-6 focus-visible:outline-none">
          <VictoryPrayerBuilder />
        </TabsContent>
        <TabsContent value="teachings" className="mt-6 focus-visible:outline-none">
          <TeachingsTab />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function TeachingsTab() {
  const { teachings, isLoading } = useVictoryTeachings();
  const [openId, setOpenId] = useState<string | null>(null);

  if (isLoading) {
    return <p className="text-sm text-muted-foreground">Loading your teachings…</p>;
  }
  if (!teachings.length) {
    return (
      <Card className="p-10 text-center border-accent/15 max-w-[800px]">
        <Flame className="h-8 w-8 text-accent mx-auto mb-3 opacity-60" />
        <p className="text-sm text-muted-foreground">
          No teachings yet. Use <strong>"Teach Me Something"</strong> on the Victory Home to receive
          your first personalized teaching.
        </p>
      </Card>
    );
  }

  return (
    <div className="space-y-3 max-w-[900px]">
      {teachings.map((t: any) => {
        const open = openId === t.id;
        const scriptures = Array.isArray(t.scriptures) ? t.scriptures : [];
        return (
          <Card key={t.id} className="border-accent/15 overflow-hidden">
            <button
              type="button"
              onClick={() => setOpenId(open ? null : t.id)}
              className="w-full text-left p-5 flex items-start justify-between gap-4 hover:bg-muted/30 transition-colors"
            >
              <div className="space-y-2 flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-[11px] uppercase tracking-wider text-muted-foreground">
                    {format(new Date(t.created_at), "MMM d, yyyy")}
                  </span>
                  {t.teaching_area && (
                    <Badge variant="outline" className="text-[10px]">
                      {t.teaching_area}
                    </Badge>
                  )}
                </div>
                {t.trigger_phrase && (
                  <p className="text-sm font-medium text-charcoal-black line-clamp-1">
                    "{t.trigger_phrase}"
                  </p>
                )}
                {scriptures.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {scriptures.slice(0, 4).map((s: any, i: number) => (
                      <span
                        key={i}
                        className="inline-flex items-center gap-1 text-[11px] text-accent/90 bg-accent/8 px-2 py-0.5 rounded-md"
                      >
                        <BookOpen className="h-3 w-3" />
                        {s.reference || s.ref || "Scripture"}
                      </span>
                    ))}
                  </div>
                )}
              </div>
              {open ? (
                <ChevronUp className="h-4 w-4 text-muted-foreground shrink-0 mt-1" />
              ) : (
                <ChevronDown className="h-4 w-4 text-muted-foreground shrink-0 mt-1" />
              )}
            </button>
            {open && (
              <div className="px-5 pb-5 pt-1 border-t border-accent/10 space-y-4">
                {scriptures.length > 0 && (
                  <div className="space-y-2">
                    {scriptures.map((s: any, i: number) => (
                      <div key={i} className="border-l-2 border-accent/40 pl-4 py-1">
                        <p className="font-display italic text-sm text-charcoal-black/80 leading-relaxed">
                          "{s.text || s.verse || ""}"
                        </p>
                        <p className="text-[11px] mt-1 text-accent font-medium">
                          — {s.reference || s.ref}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
                {t.doctrine_notes && (
                  <div>
                    <p className="text-[11px] uppercase tracking-wider text-accent font-semibold mb-1.5">
                      Doctrine
                    </p>
                    <p className="text-sm text-charcoal-black/75 leading-relaxed whitespace-pre-wrap">
                      {t.doctrine_notes}
                    </p>
                  </div>
                )}
                {t.application && (
                  <div>
                    <p className="text-[11px] uppercase tracking-wider text-accent font-semibold mb-1.5">
                      Application
                    </p>
                    <p className="text-sm text-charcoal-black/75 leading-relaxed whitespace-pre-wrap">
                      {t.application}
                    </p>
                  </div>
                )}
              </div>
            )}
          </Card>
        );
      })}
    </div>
  );
}
