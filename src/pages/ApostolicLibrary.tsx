import { useState } from "react";
import { Library, BookOpen, User, Cross } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { apostolicResources } from "@/data/mockData";
import { doctrineTags, type DoctrineTag } from "@/data/apostolicDoctrine";
import DoctrineTagFilter from "@/components/apostolic/DoctrineTagFilter";
import { cn } from "@/lib/utils";

const categories = ["All", "Oneness", "Acts 2:38", "Holiness", "Pentecost", "Leadership", "Prayer"];

const categoryToTag: Record<string, DoctrineTag> = {
  Oneness: "Oneness",
  "Acts 2:38": "Salvation (Acts 2:38)",
  Holiness: "Holiness",
  Pentecost: "Revival",
  Leadership: "Apostolic Identity" as const,
  Prayer: "Faith",
};

export default function ApostolicLibrary() {
  const [activeCategory, setActiveCategory] = useState("All");
  const [selectedTags, setSelectedTags] = useState<DoctrineTag[]>([]);
  const [searchQuery, setSearchQuery] = useState("");

  let filtered = activeCategory === "All" ? apostolicResources : apostolicResources.filter((r) => r.category === activeCategory);

  if (searchQuery.trim()) {
    const q = searchQuery.toLowerCase();
    filtered = filtered.filter(
      (r) => r.title.toLowerCase().includes(q) || r.description.toLowerCase().includes(q) || r.author.toLowerCase().includes(q)
    );
  }

  return (
    <div className="mos-collection mos-resource-library max-w-[1200px] mx-auto space-y-8">
      <div className="mos-page-heading"><div>
        <p className="mos-eyebrow">Your collection</p>
        <h1 className="font-display text-2xl md:text-3xl font-bold text-foreground flex items-center gap-3">
          <Library className="h-7 w-7 text-accent" /> Resource Library
        </h1>
        <p className="text-muted-foreground mt-1 text-sm">Curated resources rooted in Biblical truth. Filter by doctrine to find what you need.</p>
      </div></div>

      {/* Doctrine Tag Filter */}
      <div className="bg-white rounded-2xl border border-accent/15 p-5 shadow-sm">
        <h3 className="text-[11px] font-medium uppercase tracking-[0.12em] text-accent/70 mb-3 flex items-center gap-1.5">
          <Cross className="h-3.5 w-3.5 text-accent" /> Filter by Doctrine
        </h3>
        <DoctrineTagFilter selected={selectedTags} onChange={setSelectedTags} />
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <Input
          placeholder="Search resources..."
          className="max-w-sm h-11 bg-white border-accent/15"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
        <div className="flex flex-wrap gap-2">
          {categories.map((c) => (
            <button
              key={c}
              onClick={() => setActiveCategory(c)}
              className={cn(
                "px-4 py-2 rounded-full text-xs font-medium border transition-all duration-200",
                activeCategory === c
                  ? "bg-charcoal-black text-warm-white border-charcoal-black shadow-[0_4px_12px_hsl(var(--charcoal-black)/0.2)]"
                  : "border-accent/20 text-charcoal-black/60 hover:border-accent/40 hover:text-charcoal-black"
              )}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        {filtered.map((r, i) => {
          const isGold = i % 2 !== 0;
          return (
            <div key={r.id}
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
                  <span className={cn("text-[10px] px-2 py-0.5 rounded-full border", isGold ? "border-charcoal-black/15 text-charcoal-black/60" : "border-accent/20 text-accent/70")}>{r.type}</span>
                  <span className={cn("text-[10px]", isGold ? "text-charcoal-black/40" : "text-warm-white/35")}>{r.category}</span>
                </div>
                <h3 className="font-display text-base font-semibold mb-1">{r.title}</h3>
                <div className={cn("flex items-center gap-1 text-[11px] mb-3", isGold ? "text-charcoal-black/50" : "text-warm-white/40")}>
                  <User className="h-3 w-3" /> {r.author}
                </div>
                <p className={cn("text-sm leading-relaxed mb-4", isGold ? "text-charcoal-black/65" : "text-warm-white/55")}>{r.description}</p>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" className={cn("text-xs", isGold ? "border-charcoal-black/15 text-charcoal-black/70 hover:bg-charcoal-black/5" : "border-accent/20 text-accent/70 hover:bg-accent/10")}>Read</Button>
                  <Button variant="ghost" size="sm" className={cn("text-xs", isGold ? "text-charcoal-black/50" : "text-warm-white/40")}>Save</Button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
