import { useState } from "react";
import { Lightbulb, BookOpen, Flame, Users, Heart, Crown, Shield, Star, Globe, Cross, ChevronDown } from "lucide-react";
import { topicCategories } from "@/data/mockData";
import { enhancedTopics, type DoctrineTag } from "@/data/apostolicDoctrine";
import DoctrineTagFilter from "@/components/apostolic/DoctrineTagFilter";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";

export default function TopicsIdeas() {
  const [selectedTags, setSelectedTags] = useState<DoctrineTag[]>([]);

  const filtered = selectedTags.length === 0
    ? enhancedTopics
    : enhancedTopics.filter((t) => t.tags.some((tag) => selectedTags.includes(tag)));

  return (
    <div className="mos-collection mos-topics max-w-[1200px] mx-auto space-y-7">
      <div className="mos-page-heading"><div>
        <p className="mos-eyebrow">A starting point for your message</p>
        <h1 className="font-display text-3xl font-bold text-foreground flex items-center gap-3">
          <Lightbulb className="h-7 w-7 text-accent" /> Topics & Ideas
        </h1>
        <p className="text-muted-foreground mt-1">Explore sermon themes with doctrinal direction, scriptures, and preaching angles.</p>
      </div></div>

      {/* Doctrine Tag Filter */}
      <div className="glass-card p-4">
        <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3 flex items-center gap-1.5">
          <Cross className="h-3.5 w-3.5 text-accent" /> Filter by Doctrine
        </h3>
        <DoctrineTagFilter selected={selectedTags} onChange={setSelectedTags} />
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

      {/* Enhanced Topic Ideas */}
      <div>
        <h2 className="font-display text-xl font-semibold text-foreground mb-4">Featured Ideas</h2>
        <div className="space-y-4">
          {filtered.map((topic, i) => (
            <Collapsible key={i}>
              <div className="glass-card overflow-hidden hover:shadow-md transition-shadow">
                <CollapsibleTrigger className="w-full p-5 text-left flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <h3 className="font-display text-lg font-semibold text-foreground mb-1">{topic.topic}</h3>
                    <p className="text-sm text-muted-foreground">{topic.doctrinalDirection}</p>
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {topic.tags.map((tag) => (
                        <span key={tag} className="text-[11px] bg-accent/10 text-accent px-2 py-0.5 rounded-full font-medium">{tag}</span>
                      ))}
                    </div>
                  </div>
                  <ChevronDown className="h-4 w-4 text-muted-foreground shrink-0 mt-1" />
                </CollapsibleTrigger>
                <CollapsibleContent>
                  <div className="px-5 pb-5 space-y-4 border-t border-border pt-4">
                    {/* Key Scriptures */}
                    <div>
                      <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Key Scriptures</h4>
                      <div className="flex flex-wrap gap-1.5">
                        {topic.keyScriptures.map((s) => (
                          <span key={s} className="text-xs bg-accent/10 text-accent px-2 py-0.5 rounded-full">{s}</span>
                        ))}
                      </div>
                    </div>

                    {/* Preaching Angles */}
                    <div>
                      <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Preaching Angles</h4>
                      <div className="space-y-1.5">
                        {topic.preachingAngles.map((a, j) => (
                          <div key={j} className="flex items-start gap-2">
                            <span className="text-accent font-bold text-sm">→</span>
                            <span className="text-sm text-foreground">{a}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Suggested Titles */}
                    <div>
                      <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Suggested Titles</h4>
                      <div className="grid sm:grid-cols-2 gap-2">
                        {topic.suggestedTitles.map((t, j) => (
                          <div key={j} className="flex items-center gap-2 p-2 rounded-lg bg-muted/30 hover:bg-muted/50 transition-colors cursor-pointer">
                            <span className="text-accent font-bold text-sm">{j + 1}.</span>
                            <span className="text-sm text-foreground font-medium">{t}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </CollapsibleContent>
              </div>
            </Collapsible>
          ))}
        </div>
      </div>
    </div>
  );
}
