import { Image, Search, Heart } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { sampleIllustrations } from "@/data/mockData";
import { useState } from "react";

export default function Illustrations() {
  const [favorites, setFavorites] = useState<Set<string>>(new Set());
  const toggle = (id: string) => setFavorites((prev) => {
    const n = new Set(prev);
    n.has(id) ? n.delete(id) : n.add(id);
    return n;
  });

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-foreground flex items-center gap-3">
          <Image className="h-7 w-7 text-accent" /> Illustrations Bank
        </h1>
        <p className="text-muted-foreground mt-1">Stories, analogies, and examples for your sermons.</p>
      </div>
      <Input placeholder="Search by topic, emotion, or keyword..." className="max-w-md" />
      <div className="grid md:grid-cols-2 gap-4">
        {sampleIllustrations.map((ill) => (
          <div key={ill.id} className="glass-card p-5">
            <div className="flex items-start justify-between mb-2">
              <div>
                <h3 className="font-display text-lg font-semibold text-foreground">{ill.title}</h3>
                <div className="flex gap-2 mt-1">
                  <span className="text-xs bg-accent/10 text-accent px-2 py-0.5 rounded-full">{ill.category}</span>
                  <span className="text-xs bg-muted text-muted-foreground px-2 py-0.5 rounded-full">{ill.emotion}</span>
                </div>
              </div>
              <button onClick={() => toggle(ill.id)} className="p-1">
                <Heart className={`h-4 w-4 ${favorites.has(ill.id) ? 'text-red-500 fill-red-500' : 'text-muted-foreground'}`} />
              </button>
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed mt-3">{ill.preview}</p>
            <Button variant="ghost" size="sm" className="mt-3 text-accent">Use in Sermon</Button>
          </div>
        ))}
      </div>
    </div>
  );
}
