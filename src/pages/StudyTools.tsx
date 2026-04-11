import { useState } from "react";
import { BookMarked, Languages, Link2, Map, Cross } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { commentaryData } from "@/data/mockData";
import DoctrineInsightPanel from "@/components/apostolic/DoctrineInsightPanel";
import ScriptureLinkingPanel from "@/components/apostolic/ScriptureLinkingPanel";
import { cn } from "@/lib/utils";

const commentary = commentaryData["John 3:5"];

export default function StudyTools() {
  return (
    <div className="max-w-[1100px] mx-auto space-y-8">
      <div>
        <h1 className="font-display text-2xl md:text-3xl font-bold text-foreground flex items-center gap-3">
          <BookMarked className="h-7 w-7 text-accent" /> Study Tools
        </h1>
        <p className="text-muted-foreground mt-1 text-sm">Commentary, word studies, cross-references, doctrinal insights, and topical chains.</p>
      </div>

      <Tabs defaultValue="commentary" className="w-full">
        <TabsList className="bg-muted/50 h-11">
          <TabsTrigger value="commentary" className="data-[state=active]:bg-background">Commentary</TabsTrigger>
          <TabsTrigger value="greek" className="data-[state=active]:bg-background">Greek / Hebrew</TabsTrigger>
          <TabsTrigger value="crossref" className="data-[state=active]:bg-background">Cross References</TabsTrigger>
          <TabsTrigger value="doctrine" className="data-[state=active]:bg-background">Doctrine Assistant</TabsTrigger>
          <TabsTrigger value="topical" className="data-[state=active]:bg-background">Topical Chains</TabsTrigger>
        </TabsList>

        <TabsContent value="commentary" className="mt-6 space-y-4">
          <div className="bg-white rounded-2xl border border-accent/15 p-7 shadow-sm hover:shadow-md transition-shadow duration-300">
            <h3 className="font-display text-xl font-semibold text-charcoal-black mb-1">{commentary.title}</h3>
            <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-accent/70 mb-4">John 3:5 · Study Commentary</p>
            <p className="text-charcoal-black/70 leading-relaxed">{commentary.content}</p>
          </div>
          <ScriptureLinkingPanel scripture="John 3:5" />
        </TabsContent>

        <TabsContent value="greek" className="mt-6">
          <div className="bg-white rounded-2xl border border-accent/15 p-7 shadow-sm hover:shadow-md transition-shadow duration-300">
            <div className="flex items-center gap-2 mb-5">
              <Languages className="h-5 w-5 text-accent" />
              <h3 className="font-display text-xl font-semibold text-charcoal-black">Word Study</h3>
            </div>
            <div className="grid md:grid-cols-2 gap-6">
              <div>
                <p className="text-4xl font-display text-charcoal-black mb-2">{commentary.greek.word}</p>
                <p className="text-sm text-muted-foreground italic">{commentary.greek.transliteration}</p>
              </div>
              <div className="space-y-4">
                <div>
                  <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-accent/70 mb-1">Definition</p>
                  <p className="text-charcoal-black/70 text-sm">{commentary.greek.definition}</p>
                </div>
                <div>
                  <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-accent/70 mb-1">Morphology</p>
                  <p className="text-charcoal-black/70 text-sm">{commentary.greek.morphology}</p>
                </div>
              </div>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="crossref" className="mt-6 space-y-4">
          <div className="bg-white rounded-2xl border border-accent/15 p-7 shadow-sm hover:shadow-md transition-shadow duration-300">
            <div className="flex items-center gap-2 mb-5">
              <Link2 className="h-5 w-5 text-accent" />
              <h3 className="font-display text-xl font-semibold text-charcoal-black">Cross References for John 3:5</h3>
            </div>
            <div className="space-y-2">
              {commentary.crossRefs.map((ref) => (
                <div key={ref} className="flex items-center gap-3 p-4 rounded-xl border border-accent/10 bg-background hover:bg-accent/5 transition-colors cursor-pointer">
                  <BookMarked className="h-4 w-4 text-accent" />
                  <span className="font-medium text-charcoal-black text-sm">{ref}</span>
                </div>
              ))}
            </div>
          </div>
          <ScriptureLinkingPanel scripture="Acts 2:38" />
        </TabsContent>

        <TabsContent value="doctrine" className="mt-6">
          <DoctrineInsightPanel />
        </TabsContent>

        <TabsContent value="topical" className="mt-6">
          <div className="bg-white rounded-2xl border border-accent/15 p-7 shadow-sm hover:shadow-md transition-shadow duration-300">
            <div className="flex items-center gap-2 mb-5">
              <Map className="h-5 w-5 text-accent" />
              <h3 className="font-display text-xl font-semibold text-charcoal-black">Topical Chains</h3>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {["New Birth", "Water Baptism", "Holy Spirit Baptism", "Salvation"].map((topic, i) => {
                const isGold = i % 2 !== 0;
                return (
                  <div key={topic}
                    className={cn(
                      "relative overflow-hidden rounded-[1.75rem] border p-5 cursor-pointer transition-all duration-300 hover:-translate-y-0.5",
                      isGold
                        ? "luxury-gradient border-charcoal-black/85 text-charcoal-black"
                        : "bg-charcoal-black border-accent/28 text-warm-white"
                    )}
                    style={{
                      boxShadow: isGold
                        ? "0 18px 44px -30px hsl(var(--charcoal-black) / 0.35), inset 0 1px 0 hsl(var(--warm-white) / 0.35)"
                        : "0 18px 44px -28px hsl(var(--gold) / 0.32), inset 0 1px 0 hsl(var(--warm-white) / 0.04)",
                    }}
                  >
                    <div className="pointer-events-none absolute inset-0" style={{ background: isGold ? "linear-gradient(180deg, hsl(var(--warm-white) / 0.18) 0%, transparent 100%)" : "linear-gradient(180deg, transparent 0%, hsl(var(--gold) / 0.06) 100%)" }} />
                    <div className="relative">
                      <h4 className="font-semibold text-sm mb-1">{topic}</h4>
                      <p className={cn("text-[11px] leading-relaxed", isGold ? "text-charcoal-black/50" : "text-warm-white/40")}>Explore the chain of scriptures related to {topic.toLowerCase()}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
