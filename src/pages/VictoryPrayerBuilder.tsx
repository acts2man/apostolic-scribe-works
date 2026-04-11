import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Flame, Loader2, BookmarkPlus } from "lucide-react";
import { useVictoryAI, useVictoryPrayers, PRAYER_TYPES, BATTLE_CATEGORIES } from "@/hooks/useVictoryAssistant";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import HeroPromptScene from "@/components/ui/HeroPromptScene";
import PremiumPromptInput from "@/components/ui/premium-prompt-input";

const PRAYER_LABELS: Record<string, string> = {
  surrender: "Surrender", faith: "Faith", warfare: "Warfare",
  repentance: "Repentance", thanksgiving: "Thanksgiving",
  healing: "Healing", identity: "Identity", endurance: "Endurance",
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
      title: result.title || `${PRAYER_LABELS[prayerType] || prayerType} Prayer`,
      prayer_text: result.prayerText,
      scripture_basis: result.scriptureBasis || [],
      battle_category: battleCat || undefined,
    });
  };

  return (
    <div className="space-y-0">
      {/* ─── HERO ─── */}
      <HeroPromptScene
        headline={<>Build a <span className="text-accent">prayer</span></>}
        subtitle="Generate scripture-rooted prayers for your battle. Speak or type your context."
        className="min-h-[400px] rounded-b-[2rem]"
      >
        <PremiumPromptInput
          saveTarget="victory"
          value={context}
          onChange={setContext}
          onSubmit={handleGenerate}
          placeholder="Additional context for your prayer (optional)…"
          isLoading={generatePrayer.isPending}
          showMic={true}
        />
      </HeroPromptScene>

      <div className="max-w-[800px] mx-auto space-y-6 px-4 pt-8 pb-12">
        <Tabs defaultValue="generate">
          <TabsList className="mx-auto flex w-fit bg-charcoal-black/80 border border-accent/15">
            <TabsTrigger value="generate" className="data-[state=active]:bg-accent/15 data-[state=active]:text-accent">Generate</TabsTrigger>
            <TabsTrigger value="saved" className="data-[state=active]:bg-accent/15 data-[state=active]:text-accent">Saved ({prayers.length})</TabsTrigger>
          </TabsList>

          <TabsContent value="generate" className="space-y-4 mt-6">
            {/* Prayer Type */}
            <div className="relative overflow-hidden rounded-[1.75rem] bg-charcoal-black border border-accent/15 p-6"
              style={{ boxShadow: "0 16px 40px -20px hsl(var(--gold) / 0.12), inset 0 1px 0 hsl(var(--warm-white) / 0.04)" }}>
              <div className="pointer-events-none absolute inset-0" style={{ background: "linear-gradient(180deg, transparent 0%, hsl(var(--gold) / 0.04) 100%)" }} />
              <p className="relative text-[11px] font-medium uppercase tracking-[0.12em] text-accent/70 mb-4">Prayer Type</p>
              <div className="relative flex flex-wrap gap-2">
                {PRAYER_TYPES.map((t) => (
                  <button key={t}
                    onClick={() => setPrayerType(prayerType === t ? "" : t)}
                    className={cn(
                      "px-4 py-2 rounded-full text-xs font-medium border transition-all duration-200",
                      prayerType === t
                        ? "bg-accent/15 border-accent/40 text-accent shadow-[0_2px_8px_hsl(var(--gold)/0.15)]"
                        : "border-warm-white/10 text-warm-white/50 hover:border-accent/25 hover:text-warm-white/70"
                    )}
                  >
                    {PRAYER_LABELS[t] || t}
                  </button>
                ))}
              </div>
            </div>

            {/* Battle Area */}
            <div className="relative overflow-hidden rounded-[1.75rem] bg-charcoal-black border border-accent/15 p-6"
              style={{ boxShadow: "0 16px 40px -20px hsl(var(--gold) / 0.12), inset 0 1px 0 hsl(var(--warm-white) / 0.04)" }}>
              <div className="pointer-events-none absolute inset-0" style={{ background: "linear-gradient(180deg, transparent 0%, hsl(var(--gold) / 0.04) 100%)" }} />
              <p className="relative text-[11px] font-medium uppercase tracking-[0.12em] text-accent/70 mb-4">Battle Area (optional)</p>
              <div className="relative flex flex-wrap gap-2">
                {BATTLE_CATEGORIES.slice(0, 12).map((cat) => (
                  <button key={cat}
                    onClick={() => setBattleCat(battleCat === cat ? "" : cat)}
                    className={cn(
                      "px-4 py-2 rounded-full text-xs font-medium border transition-all duration-200",
                      battleCat === cat
                        ? "bg-accent/15 border-accent/40 text-accent shadow-[0_2px_8px_hsl(var(--gold)/0.15)]"
                        : "border-warm-white/10 text-warm-white/50 hover:border-accent/25 hover:text-warm-white/70"
                    )}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <Button onClick={handleGenerate} disabled={!prayerType || generatePrayer.isPending}
              className="w-full h-12 rounded-xl bg-charcoal-black text-warm-white hover:bg-charcoal-black/90 shadow-[0_8px_24px_hsl(var(--gold)/0.2)] border border-accent/15">
              {generatePrayer.isPending ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Flame className="h-4 w-4 mr-2" />}
              {generatePrayer.isPending ? "Building Prayer…" : "Generate Prayer"}
            </Button>

            {result && (
              <div className="relative overflow-hidden rounded-[1.75rem] luxury-gradient border border-charcoal-black/85 p-7 text-charcoal-black"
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
              <div className="relative overflow-hidden rounded-[1.75rem] bg-charcoal-black border border-accent/15 p-12 text-center"
                style={{ boxShadow: "0 16px 40px -20px hsl(var(--gold) / 0.12)" }}>
                <Flame className="h-10 w-10 text-accent/30 mx-auto mb-3" />
                <p className="text-sm text-warm-white/40">No saved prayers yet.</p>
              </div>
            ) : (
              prayers.map((p: any, i: number) => {
                const isGold = i % 2 === 0;
                return (
                  <div key={p.id}
                    className={cn(
                      "relative overflow-hidden rounded-[1.75rem] border p-6 transition-all duration-300 hover:-translate-y-0.5",
                      isGold ? "luxury-gradient border-charcoal-black/85 text-charcoal-black" : "bg-charcoal-black border-accent/20 text-warm-white"
                    )}
                    style={{
                      boxShadow: isGold
                        ? "0 22px 52px -30px hsl(var(--charcoal-black) / 0.35), inset 0 1px 0 hsl(var(--warm-white) / 0.35)"
                        : "0 22px 52px -30px hsl(var(--gold) / 0.3), inset 0 1px 0 hsl(var(--warm-white) / 0.04)",
                    }}
                  >
                    <div className="pointer-events-none absolute inset-0" style={{ background: isGold ? "linear-gradient(180deg, hsl(var(--warm-white) / 0.18) 0%, transparent 100%)" : "linear-gradient(180deg, transparent 0%, hsl(var(--gold) / 0.04) 100%)" }} />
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
    </div>
  );
}
