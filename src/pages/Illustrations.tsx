import { Image, Search, Heart } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { sampleIllustrations } from "@/data/mockData";
import { useState } from "react";
import { cn } from "@/lib/utils";

export default function Illustrations() {
  const [favorites, setFavorites] = useState<Set<string>>(new Set());
  const toggle = (id: string) => setFavorites((prev) => {
    const n = new Set(prev);
    n.has(id) ? n.delete(id) : n.add(id);
    return n;
  });

  return (
    <div className="mos-collection mos-illustrations max-w-[1200px] mx-auto space-y-8">
      <div className="mos-page-heading"><div>
        <p className="mos-eyebrow">Make truth memorable</p>
        <h1 className="font-display text-2xl md:text-3xl font-bold text-foreground flex items-center gap-3">
          <Image className="h-7 w-7 text-accent" /> Illustrations Bank
        </h1>
        <p className="text-muted-foreground mt-1 text-sm">Stories, analogies, and examples for your sermons.</p>
      </div></div>
      <Input placeholder="Search by topic, emotion, or keyword..." className="max-w-md h-11 bg-white border-accent/15" />
      <div className="grid md:grid-cols-2 gap-4">
        {sampleIllustrations.map((ill, i) => {
          const isGold = i % 2 !== 0;
          return (
            <div key={ill.id}
              className={cn(
                "mos-resource-card relative overflow-hidden rounded-xl border p-7 transition-all duration-300 hover:-translate-y-0.5",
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
              <div className="relative">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <h3 className="font-display text-base font-semibold mb-1.5">{ill.title}</h3>
                    <div className="flex gap-2">
                      <span className={cn("text-[10px] px-2 py-0.5 rounded-full border", isGold ? "border-charcoal-black/15 text-charcoal-black/60" : "border-accent/20 text-accent/70")}>{ill.category}</span>
                      <span className={cn("text-[10px] px-2 py-0.5 rounded-full border", isGold ? "border-charcoal-black/10 text-charcoal-black/45" : "border-warm-white/10 text-warm-white/40")}>{ill.emotion}</span>
                    </div>
                  </div>
                  <button onClick={() => toggle(ill.id)} className="p-1">
                    <Heart className={`h-4 w-4 ${favorites.has(ill.id) ? 'text-red-500 fill-red-500' : isGold ? 'text-charcoal-black/30' : 'text-warm-white/30'}`} />
                  </button>
                </div>
                <p className={cn("text-sm leading-relaxed mb-3", isGold ? "text-charcoal-black/65" : "text-warm-white/55")}>{ill.preview}</p>
                <Button variant="ghost" size="sm" className={cn("text-xs", isGold ? "text-charcoal-black/70 hover:text-charcoal-black" : "text-accent/70 hover:text-accent")}>Use in Sermon</Button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
