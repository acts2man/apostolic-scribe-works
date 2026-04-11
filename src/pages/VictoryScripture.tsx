import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { BookOpen, Loader2, Search } from "lucide-react";
import { useVictoryAI, BATTLE_CATEGORIES } from "@/hooks/useVictoryAssistant";
import { cn } from "@/lib/utils";
import HeroPromptScene from "@/components/ui/HeroPromptScene";
import PremiumPromptInput from "@/components/ui/premium-prompt-input";

export default function VictoryScripture() {
  const navigate = useNavigate();
  const { searchScripture } = useVictoryAI();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [result, setResult] = useState<any>(null);

  const handleSearch = async () => {
    if (!query.trim()) return;
    const res = await searchScripture.mutateAsync({ query, battleCategory: category || undefined });
    setResult(res);
  };

  return (
    <div className="space-y-0">
      {/* ─── HERO PROMPT ─── */}
      <HeroPromptScene
        headline={<>Scripture for your <span className="text-accent">situation</span></>}
        subtitle="Find the scriptures that speak to exactly where you are right now."
        className="min-h-[420px] rounded-b-[2rem]"
      >
        <PremiumPromptInput
          saveTarget="victory"
          value={query}
          onChange={setQuery}
          onSubmit={handleSearch}
          placeholder="Describe your situation or struggle…"
          isLoading={searchScripture.isPending}
          showMic={true}
        />
      </HeroPromptScene>

      {/* ─── CATEGORY FILTER + RESULTS ─── */}
      <div className="max-w-[800px] mx-auto space-y-6 px-4 pt-8 pb-12">
        {/* Category pills */}
        <div className="relative overflow-hidden rounded-[1.75rem] bg-charcoal-black border border-accent/15 p-6"
          style={{ boxShadow: "0 16px 40px -20px hsl(var(--gold) / 0.12), inset 0 1px 0 hsl(var(--warm-white) / 0.04)" }}>
          <div className="pointer-events-none absolute inset-0" style={{ background: "linear-gradient(180deg, transparent 0%, hsl(var(--gold) / 0.04) 100%)" }} />
          <p className="relative text-[11px] font-medium uppercase tracking-[0.12em] text-accent/70 mb-4 text-center">Or select a category</p>
          <div className="relative flex flex-wrap justify-center gap-2">
            {BATTLE_CATEGORIES.map((cat) => (
              <button key={cat}
                onClick={() => { setCategory(category === cat ? "" : cat); if (!query) setQuery(cat); }}
                className={cn(
                  "px-4 py-2 rounded-full text-xs font-medium border transition-all duration-200",
                  category === cat
                    ? "bg-accent/15 border-accent/40 text-accent shadow-[0_2px_8px_hsl(var(--gold)/0.15)]"
                    : "border-warm-white/10 text-warm-white/50 hover:border-accent/25 hover:text-warm-white/70"
                )}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Results */}
        {result && (
          <div className="space-y-4">
            {result.summary && (
              <div className="relative overflow-hidden rounded-[1.75rem] luxury-gradient border border-charcoal-black/85 p-6 text-charcoal-black"
                style={{ boxShadow: "0 22px 52px -30px hsl(var(--charcoal-black) / 0.35), inset 0 1px 0 hsl(var(--warm-white) / 0.35)" }}>
                <div className="pointer-events-none absolute inset-0" style={{ background: "linear-gradient(180deg, hsl(var(--warm-white) / 0.18) 0%, transparent 100%)" }} />
                <p className="relative text-sm text-charcoal-black/80 leading-relaxed">{result.summary}</p>
              </div>
            )}

            {result.scriptures?.map((s: any, i: number) => {
              const isGold = i % 2 !== 0;
              return (
                <div key={i}
                  className={cn(
                    "relative overflow-hidden rounded-[1.75rem] border p-6 transition-all duration-300 hover:-translate-y-0.5",
                    isGold
                      ? "luxury-gradient border-charcoal-black/85 text-charcoal-black"
                      : "bg-charcoal-black border-accent/20 text-warm-white"
                  )}
                  style={{
                    boxShadow: isGold
                      ? "0 22px 52px -30px hsl(var(--charcoal-black) / 0.35), inset 0 1px 0 hsl(var(--warm-white) / 0.35)"
                      : "0 22px 52px -30px hsl(var(--gold) / 0.3), inset 0 1px 0 hsl(var(--warm-white) / 0.04)",
                  }}
                >
                  <div className={cn("pointer-events-none absolute inset-0")} style={{ background: isGold ? "linear-gradient(180deg, hsl(var(--warm-white) / 0.18) 0%, transparent 100%)" : "linear-gradient(180deg, transparent 0%, hsl(var(--gold) / 0.04) 100%)" }} />
                  <div className="relative space-y-2">
                    <p className="font-semibold text-sm text-accent">{s.reference}</p>
                    <blockquote className={cn("border-l-2 pl-3", isGold ? "border-charcoal-black/20" : "border-accent/30")}>
                      <p className={cn("text-sm italic leading-relaxed", isGold ? "text-charcoal-black/70" : "text-warm-white/70")}>"{s.text}"</p>
                    </blockquote>
                    <p className={cn("text-xs", isGold ? "text-charcoal-black/50" : "text-warm-white/40")}>{s.application}</p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
