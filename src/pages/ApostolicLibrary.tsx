import { useState } from "react";
import { Library, BookOpen, User, Cross } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { apostolicResources } from "@/data/mockData";
import { doctrineTags, type DoctrineTag } from "@/data/apostolicDoctrine";
import DoctrineTagFilter from "@/components/apostolic/DoctrineTagFilter";

const categories = ["All", "Oneness", "Acts 2:38", "Holiness", "Pentecost", "Leadership", "Prayer"];

// Map library categories to doctrine tags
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

  // Filter by search
  if (searchQuery.trim()) {
    const q = searchQuery.toLowerCase();
    filtered = filtered.filter(
      (r) => r.title.toLowerCase().includes(q) || r.description.toLowerCase().includes(q) || r.author.toLowerCase().includes(q)
    );
  }

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-foreground flex items-center gap-3">
          <Library className="h-7 w-7 text-accent" /> Resource Library
        </h1>
        <p className="text-muted-foreground mt-1">Curated resources rooted in Biblical truth. Filter by doctrine to find what you need.</p>
      </div>

      {/* Doctrine Tag Filter */}
      <div className="glass-card p-4">
        <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3 flex items-center gap-1.5">
          <Cross className="h-3.5 w-3.5 text-accent" /> Filter by Doctrine
        </h3>
        <DoctrineTagFilter selected={selectedTags} onChange={setSelectedTags} />
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <Input
          placeholder="Search resources..."
          className="max-w-sm"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
        <div className="flex flex-wrap gap-2">
          {categories.map((c) => (
            <Button
              key={c}
              variant={activeCategory === c ? "default" : "outline"}
              size="sm"
              onClick={() => setActiveCategory(c)}
              className={activeCategory === c ? "bg-accent text-accent-foreground hover:bg-accent/90" : ""}
            >
              {c}
            </Button>
          ))}
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        {filtered.map((r) => (
          <div key={r.id} className="glass-card p-5 hover:shadow-md transition-shadow">
            <div className="flex items-start justify-between mb-3">
              <span className="text-xs bg-accent/10 text-accent px-2 py-0.5 rounded-full">{r.type}</span>
              <span className="text-xs text-muted-foreground">{r.category}</span>
            </div>
            <h3 className="font-display text-lg font-semibold text-foreground mb-1">{r.title}</h3>
            <div className="flex items-center gap-1 text-xs text-muted-foreground mb-3">
              <User className="h-3 w-3" /> {r.author}
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed">{r.description}</p>
            <div className="mt-4 flex gap-2">
              <Button variant="outline" size="sm">Read</Button>
              <Button variant="ghost" size="sm">Save</Button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
