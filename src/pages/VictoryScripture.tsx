import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { BookOpen, ArrowLeft, Search, Loader2 } from "lucide-react";
import { useVictoryAI, BATTLE_CATEGORIES } from "@/hooks/useVictoryAssistant";
import { cn } from "@/lib/utils";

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
    <div className="space-y-6 max-w-[900px] mx-auto">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => navigate("/victory")}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <h1 className="font-display text-xl font-bold flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-accent" /> Scripture for My Situation
          </h1>
          <p className="text-sm text-muted-foreground">Find the scriptures that speak to exactly where you are.</p>
        </div>
      </div>

      {/* Search Card */}
      <div className="bg-white rounded-2xl border border-accent/15 p-6 shadow-sm space-y-4">
        <Input
          placeholder="Describe your situation or struggle…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleSearch()}
          className="h-12 bg-background border-accent/15"
        />
        <div>
          <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-accent/70 mb-3">Or select a category</p>
          <div className="flex flex-wrap gap-2">
            {BATTLE_CATEGORIES.slice(0, 12).map((cat) => (
              <button key={cat}
                onClick={() => { setCategory(category === cat ? "" : cat); if (!query) setQuery(cat); }}
                className={cn(
                  "px-3.5 py-1.5 rounded-full text-xs border transition-all duration-200",
                  category === cat
                    ? "bg-charcoal-black text-warm-white border-charcoal-black"
                    : "border-border/30 text-muted-foreground hover:border-accent/20 hover:text-charcoal-black"
                )}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
        <Button onClick={handleSearch} disabled={!query.trim() || searchScripture.isPending} className="w-full h-12 rounded-xl bg-charcoal-black text-warm-white hover:bg-charcoal-black/90 shadow-[0_8px_24px_hsl(var(--gold)/0.2)]">
          {searchScripture.isPending ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Search className="h-4 w-4 mr-2" />}
          {searchScripture.isPending ? "Searching Scripture…" : "Find Scripture"}
        </Button>
      </div>

      {result && (
        <div className="space-y-4">
          {result.summary && (
            <div className="relative overflow-hidden rounded-[1.75rem] border luxury-gradient border-charcoal-black/85 p-6 text-charcoal-black"
              style={{ boxShadow: "0 22px 52px -30px hsl(var(--charcoal-black) / 0.35), inset 0 1px 0 hsl(var(--warm-white) / 0.35)" }}>
              <div className="pointer-events-none absolute inset-0" style={{ background: "linear-gradient(180deg, hsl(var(--warm-white) / 0.18) 0%, transparent 100%)" }} />
              <p className="relative text-sm text-charcoal-black/80 leading-relaxed">{result.summary}</p>
            </div>
          )}

          {result.scriptures?.map((s: any, i: number) => {
            const isDark = i % 2 === 0;
            return (
              <div key={i}
                className={cn(
                  "relative overflow-hidden rounded-[1.75rem] border p-6 transition-all duration-300",
                  isDark
                    ? "bg-charcoal-black border-accent/28 text-warm-white"
                    : "bg-white border-accent/15 text-charcoal-black"
                )}
                style={{
                  boxShadow: isDark
                    ? "0 22px 52px -30px hsl(var(--gold) / 0.4), inset 0 1px 0 hsl(var(--warm-white) / 0.04)"
                    : "0 8px 24px -8px hsl(var(--charcoal-black) / 0.08)",
                }}
              >
                {isDark && <div className="pointer-events-none absolute inset-0" style={{ background: "linear-gradient(180deg, transparent 0%, hsl(var(--gold) / 0.06) 100%)" }} />}
                <div className="relative space-y-2">
                  <p className={cn("font-semibold text-sm", isDark ? "text-accent" : "text-accent")}>{s.reference}</p>
                  <blockquote className={cn("border-l-2 pl-3", isDark ? "border-accent/40" : "border-accent/30")}>
                    <p className={cn("text-sm italic leading-relaxed", isDark ? "text-warm-white/70" : "text-charcoal-black/70")}>"{s.text}"</p>
                  </blockquote>
                  <p className={cn("text-xs", isDark ? "text-warm-white/40" : "text-muted-foreground")}>{s.application}</p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
