import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Flame, ArrowLeft, Loader2, BookmarkPlus } from "lucide-react";
import { useVictoryAI, useVictoryPrayers, PRAYER_TYPES, BATTLE_CATEGORIES } from "@/hooks/useVictoryAssistant";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const PRAYER_LABELS: Record<string, string> = {
  surrender: "Surrender Prayer", faith: "Faith Prayer", warfare: "Warfare Prayer",
  repentance: "Repentance Prayer", thanksgiving: "Thanksgiving Prayer",
  healing: "Healing Prayer", identity: "Identity Prayer", endurance: "Endurance Prayer",
};

export default function VictoryPrayerBuilder() {
  const navigate = useNavigate();
  const { generatePrayer } = useVictoryAI();
  const { prayers, savePrayer } = useVictoryPrayers();
  const [prayerType, setPrayerType] = useState("");
  const [battleCat, setBattleCat] = useState("");
  const [context, setContext] = useState("");
  const [result, setResult] = useState<any>(null);

  const handleGenerate = async () => {
    if (!prayerType) return;
    const res = await generatePrayer.mutateAsync({
      prayerType, battleCategory: battleCat || undefined, context: context || undefined,
    });
    setResult(res);
  };

  const handleSave = async () => {
    if (!result) return;
    await savePrayer.mutateAsync({
      prayer_type: prayerType,
      title: result.title || `${PRAYER_LABELS[prayerType] || prayerType}`,
      prayer_text: result.prayerText,
      scripture_basis: result.scriptureBasis || [],
      battle_category: battleCat || undefined,
    });
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => navigate("/victory")}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <h1 className="font-display text-xl font-bold flex items-center gap-2">
            <Flame className="h-5 w-5 text-accent" /> Prayer Builder
          </h1>
          <p className="text-sm text-muted-foreground">Generate scripture-rooted prayers for your battle.</p>
        </div>
      </div>

      <Tabs defaultValue="generate">
        <TabsList>
          <TabsTrigger value="generate">Generate</TabsTrigger>
          <TabsTrigger value="saved">Saved ({prayers.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="generate" className="space-y-4 mt-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">Prayer Type</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-1.5">
                {PRAYER_TYPES.map((t) => (
                  <Badge key={t} variant={prayerType === t ? "default" : "outline"} className="cursor-pointer text-xs capitalize"
                    onClick={() => setPrayerType(prayerType === t ? "" : t)}>
                    {PRAYER_LABELS[t] || t}
                  </Badge>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">Battle Area (optional)</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-1.5">
                {BATTLE_CATEGORIES.slice(0, 12).map((cat) => (
                  <Badge key={cat} variant={battleCat === cat ? "default" : "outline"} className="cursor-pointer text-xs"
                    onClick={() => setBattleCat(battleCat === cat ? "" : cat)}>
                    {cat}
                  </Badge>
                ))}
              </div>
            </CardContent>
          </Card>

          <Textarea placeholder="Additional context (optional)" value={context} onChange={(e) => setContext(e.target.value)} rows={2} />

          <Button onClick={handleGenerate} disabled={!prayerType || generatePrayer.isPending} className="w-full">
            {generatePrayer.isPending ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Flame className="h-4 w-4 mr-2" />}
            {generatePrayer.isPending ? "Building Prayer…" : "Generate Prayer"}
          </Button>

          {result && (
            <Card className="border-accent/30">
              <CardContent className="pt-5 space-y-3">
                <h3 className="font-display font-bold text-base">{result.title}</h3>
                <p className="text-sm text-foreground/90 leading-relaxed whitespace-pre-line italic">{result.prayerText}</p>
                {result.scriptureBasis?.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-2">
                    {result.scriptureBasis.map((ref: string, i: number) => (
                      <Badge key={i} variant="outline" className="text-[10px]">{ref}</Badge>
                    ))}
                  </div>
                )}
                <Button variant="outline" size="sm" onClick={handleSave} disabled={savePrayer.isPending}>
                  <BookmarkPlus className="h-3.5 w-3.5 mr-1" /> Save Prayer
                </Button>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="saved" className="space-y-3 mt-4">
          {prayers.length === 0 ? (
            <Card><CardContent className="py-8 text-center text-sm text-muted-foreground">No saved prayers yet.</CardContent></Card>
          ) : (
            prayers.map((p: any) => (
              <Card key={p.id}>
                <CardContent className="pt-5 space-y-2">
                  <div className="flex items-center gap-2">
                    <h3 className="font-medium text-sm">{p.title}</h3>
                    <Badge variant="secondary" className="text-[10px] capitalize">{p.prayer_type}</Badge>
                  </div>
                  <p className="text-sm text-foreground/80 whitespace-pre-line italic">{p.prayer_text}</p>
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
