import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Flame, ArrowLeft, Loader2, BookmarkPlus } from "lucide-react";
import { useVictoryAI, useVictoryPrayers, PRAYER_TYPES, BATTLE_CATEGORIES } from "@/hooks/useVictoryAssistant";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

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
    <div className="space-y-6 max-w-[900px] mx-auto">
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
        <TabsList className="bg-muted/50 h-11">
          <TabsTrigger value="generate" className="data-[state=active]:bg-background">Generate</TabsTrigger>
          <TabsTrigger value="saved" className="data-[state=active]:bg-background">Saved ({prayers.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="generate" className="space-y-4 mt-6">
          {/* Prayer Type */}
          <div className="bg-white rounded-2xl border border-accent/15 p-6 shadow-sm">
            <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-accent/70 mb-4">Prayer Type</p>
            <div className="flex flex-wrap gap-2">
              {PRAYER_TYPES.map((t) => (
                <button key={t}
                  onClick={() => setPrayerType(prayerType === t ? "" : t)}
                  className={cn(
                    "px-4 py-2 rounded-full text-xs font-medium border transition-all duration-200",
                    prayerType === t
                      ? "bg-charcoal-black text-warm-white border-charcoal-black shadow-[0_4px_12px_hsl(var(--charcoal-black)/0.2)]"
                      : "border-accent/20 text-charcoal-black/60 hover:border-accent/40 hover:text-charcoal-black"
                  )}
                >
                  {PRAYER_LABELS[t] || t}
                </button>
              ))}
            </div>
          </div>

          {/* Battle Area */}
          <div className="bg-white rounded-2xl border border-accent/15 p-6 shadow-sm">
            <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-accent/70 mb-4">Battle Area (optional)</p>
            <div className="flex flex-wrap gap-2">
              {BATTLE_CATEGORIES.slice(0, 12).map((cat) => (
                <button key={cat}
                  onClick={() => setBattleCat(battleCat === cat ? "" : cat)}
                  className={cn(
                    "px-3.5 py-1.5 rounded-full text-xs border transition-all duration-200",
                    battleCat === cat
                      ? "bg-accent/10 border-accent/30 text-accent"
                      : "border-border/30 text-muted-foreground hover:border-accent/20 hover:text-charcoal-black"
                  )}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <Textarea placeholder="Additional context (optional)" value={context} onChange={(e) => setContext(e.target.value)} rows={2} className="bg-white border-accent/15" />

          <Button onClick={handleGenerate} disabled={!prayerType || generatePrayer.isPending} className="w-full h-12 rounded-xl bg-charcoal-black text-warm-white hover:bg-charcoal-black/90 shadow-[0_8px_24px_hsl(var(--gold)/0.2)]">
            {generatePrayer.isPending ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Flame className="h-4 w-4 mr-2" />}
            {generatePrayer.isPending ? "Building Prayer…" : "Generate Prayer"}
          </Button>

          {result && (
            <div className="relative overflow-hidden rounded-[1.75rem] border luxury-gradient border-charcoal-black/85 p-7 text-charcoal-black"
              style={{ boxShadow: "0 22px 52px -30px hsl(var(--charcoal-black) / 0.35), inset 0 1px 0 hsl(var(--warm-white) / 0.35)" }}>
              <div className="pointer-events-none absolute inset-0" style={{ background: "linear-gradient(180deg, hsl(var(--warm-white) / 0.18) 0%, transparent 100%)" }} />
              <div className="relative space-y-3">
                <h3 className="font-display font-bold text-base text-charcoal-black">{result.title}</h3>
                <p className="text-sm text-charcoal-black/70 leading-relaxed whitespace-pre-line italic">{result.prayerText}</p>
                {result.scriptureBasis?.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-2">
                    {result.scriptureBasis.map((ref: string, i: number) => (
                      <span key={i} className="text-[10px] px-2 py-0.5 rounded-full border border-charcoal-black/15 text-charcoal-black/60">{ref}</span>
                    ))}
                  </div>
                )}
                <Button variant="outline" size="sm" onClick={handleSave} disabled={savePrayer.isPending} className="border-charcoal-black/20 text-charcoal-black hover:bg-charcoal-black/5">
                  <BookmarkPlus className="h-3.5 w-3.5 mr-1" /> Save Prayer
                </Button>
              </div>
            </div>
          )}
        </TabsContent>

        <TabsContent value="saved" className="space-y-3 mt-6">
          {prayers.length === 0 ? (
            <div className="bg-white rounded-2xl border border-accent/15 p-12 text-center shadow-sm">
              <Flame className="h-10 w-10 text-muted-foreground/30 mx-auto mb-3" />
              <p className="text-sm text-muted-foreground">No saved prayers yet.</p>
            </div>
          ) : (
            prayers.map((p: any, i: number) => {
              const isGold = i % 2 === 0;
              return (
                <div key={p.id}
                  className={cn(
                    "relative overflow-hidden rounded-[1.75rem] border p-6 transition-all duration-300",
                    isGold
                      ? "luxury-gradient border-charcoal-black/85 text-charcoal-black"
                      : "bg-charcoal-black border-accent/28 text-warm-white"
                  )}
                  style={{
                    boxShadow: isGold
                      ? "0 22px 52px -30px hsl(var(--charcoal-black) / 0.35), inset 0 1px 0 hsl(var(--warm-white) / 0.35)"
                      : "0 22px 52px -30px hsl(var(--gold) / 0.4), inset 0 1px 0 hsl(var(--warm-white) / 0.04)",
                  }}
                >
                  <div className="pointer-events-none absolute inset-0" style={{ background: isGold ? "linear-gradient(180deg, hsl(var(--warm-white) / 0.18) 0%, transparent 100%)" : "linear-gradient(180deg, transparent 0%, hsl(var(--gold) / 0.06) 100%)" }} />
                  <div className="relative space-y-2">
                    <div className="flex items-center gap-2">
                      <h3 className="font-semibold text-sm">{p.title}</h3>
                      <span className={cn("text-[10px] px-2 py-0.5 rounded-full border capitalize", isGold ? "border-charcoal-black/15 text-charcoal-black/60" : "border-accent/20 text-accent/70")}>{p.prayer_type}</span>
                    </div>
                    <p className={cn("text-sm whitespace-pre-line italic leading-relaxed", isGold ? "text-charcoal-black/70" : "text-warm-white/60")}>{p.prayer_text}</p>
                  </div>
                </div>
              );
            })
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
