import { Lightbulb, BookOpen, Flame, Users, Heart, Crown, Shield, Star, Globe } from "lucide-react";
import { topicCategories } from "@/data/mockData";

const iconMap: Record<string, React.ElementType> = {
  BookOpen, Flame, Users, Sparkles: Star, Heart, Crown, HandMetal: Shield, Shield, Star, Globe, Swords: Shield, CloudRain: Globe
};

const sampleIdeas = [
  { title: "When God Is Silent", angle: "Exploring the purpose of divine silence in seasons of waiting", texts: ["Psalm 13", "Habakkuk 1:2", "1 Kings 19:12"] },
  { title: "The Cost of the Anointing", angle: "What are you willing to sacrifice for the move of God?", texts: ["2 Kings 2:9", "Luke 14:28", "Philippians 3:8"] },
  { title: "Breaking Generational Patterns", angle: "How the new birth breaks cycles of sin and dysfunction", texts: ["Ezekiel 18:20", "2 Corinthians 5:17", "John 8:36"] },
  { title: "Fire on the Altar", angle: "Keeping your personal altar burning in a busy world", texts: ["Leviticus 6:13", "Romans 12:11", "Acts 2:3"] },
];

export default function TopicsIdeas() {
  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-foreground flex items-center gap-3">
          <Lightbulb className="h-7 w-7 text-accent" /> Topics & Ideas
        </h1>
        <p className="text-muted-foreground mt-1">Explore sermon themes by category, audience, and moment.</p>
      </div>

      {/* Categories */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
        {topicCategories.map((cat) => (
          <div key={cat.name} className="glass-card p-4 hover:shadow-md transition-shadow cursor-pointer group">
            <h3 className="font-semibold text-foreground text-sm group-hover:text-accent transition-colors">{cat.name}</h3>
            <p className="text-xs text-muted-foreground">{cat.count} ideas</p>
          </div>
        ))}
      </div>

      {/* Ideas */}
      <div>
        <h2 className="font-display text-xl font-semibold text-foreground mb-4">Featured Ideas</h2>
        <div className="grid md:grid-cols-2 gap-4">
          {sampleIdeas.map((idea, i) => (
            <div key={i} className="glass-card p-5 hover:shadow-md transition-shadow">
              <h3 className="font-display text-lg font-semibold text-foreground mb-1">{idea.title}</h3>
              <p className="text-sm text-muted-foreground mb-3">{idea.angle}</p>
              <div className="flex flex-wrap gap-1">
                {idea.texts.map((t) => (
                  <span key={t} className="text-xs bg-accent/10 text-accent px-2 py-0.5 rounded-full">{t}</span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
