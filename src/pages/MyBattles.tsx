import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import VictoryBattles from "./VictoryBattles";
import VictoryPathways from "./VictoryPathways";
import IdentityBuilder from "./IdentityBuilder";
import VictoryCheckin from "./VictoryCheckin";
import VictoryScripture from "./VictoryScripture";
import { BackButton } from "@/components/shared/BackButton";

/**
 * My Battles hub — wraps existing Victory Battles page (which already
 * carries the Roman soldier "Current Battles" hero), plus Pathways and
 * Identity Builder under tabs.
 */
export default function MyBattles() {
  return (
    <div className="max-w-[1200px] mx-auto space-y-6">
      <BackButton className="mb-2" />
      <Tabs defaultValue="current" className="w-full">
        <div className="pt-4 px-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <TabsList className="bg-muted/40 p-1 rounded-xl">
            <TabsTrigger value="current">Current Battles</TabsTrigger>
            <TabsTrigger value="checkin">Check In</TabsTrigger>
            <TabsTrigger value="scripture">Scripture</TabsTrigger>
            <TabsTrigger value="pathways">Pathways</TabsTrigger>
            <TabsTrigger value="identity">Identity</TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="current" className="mt-6 focus-visible:outline-none">
          <VictoryBattles />
        </TabsContent>
        <TabsContent value="checkin" className="mt-6 focus-visible:outline-none">
          <VictoryCheckin />
        </TabsContent>
        <TabsContent value="scripture" className="mt-6 focus-visible:outline-none">
          <VictoryScripture />
        </TabsContent>
        <TabsContent value="pathways" className="mt-6 focus-visible:outline-none">
          <VictoryPathways />
        </TabsContent>
        <TabsContent value="identity" className="mt-6 focus-visible:outline-none">
          <IdentityBuilder />
        </TabsContent>
      </Tabs>
    </div>
  );
}
