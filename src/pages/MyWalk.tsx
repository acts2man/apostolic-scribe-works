import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import HubHero from "@/components/victory/HubHero";
import MyWalkAreas from "@/components/victory/walk/MyWalkAreas";
import VictoryCheckin from "./VictoryCheckin";
import VictoryJournal from "./VictoryJournal";
import PatternInsights from "./PatternInsights";
import BreakthroughTimeline from "./BreakthroughTimeline";
import { BackButton } from "@/components/shared/BackButton";

export default function MyWalk() {
  return (
    <div className="max-w-[1200px] mx-auto space-y-8">
      <BackButton className="mb-2" />
      <div className="pt-4">
        <HubHero
          label="Victory Assistant"
          title="My Walk"
          subtitle="Your ongoing journey with God — daily check-ins, journal entries, patterns, and breakthroughs."
        />
      </div>

      <Tabs defaultValue="areas" className="w-full">
        <TabsList className="bg-muted/40 p-1 rounded-xl">
          <TabsTrigger value="areas">My Plan</TabsTrigger>
          <TabsTrigger value="checkin">Check In</TabsTrigger>
          <TabsTrigger value="journal">Journal</TabsTrigger>
          <TabsTrigger value="insights">Insights</TabsTrigger>
          <TabsTrigger value="breakthroughs">Breakthroughs</TabsTrigger>
        </TabsList>

        <TabsContent value="areas" className="mt-6 focus-visible:outline-none">
          <MyWalkAreas />
        </TabsContent>
        <TabsContent value="checkin" className="mt-6 focus-visible:outline-none">
          <VictoryCheckin />
        </TabsContent>
        <TabsContent value="journal" className="mt-6 focus-visible:outline-none">
          <VictoryJournal />
        </TabsContent>
        <TabsContent value="insights" className="mt-6 focus-visible:outline-none">
          <PatternInsights />
        </TabsContent>
        <TabsContent value="breakthroughs" className="mt-6 focus-visible:outline-none">
          <BreakthroughTimeline />
        </TabsContent>
      </Tabs>
    </div>
  );
}
