import { useState } from "react";
import { BookMarked, Languages, Link2, Map, Cross } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { commentaryData } from "@/data/mockData";
import DoctrineInsightPanel from "@/components/apostolic/DoctrineInsightPanel";
import ScriptureLinkingPanel from "@/components/apostolic/ScriptureLinkingPanel";

const commentary = commentaryData["John 3:5"];

export default function StudyTools() {
  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-foreground flex items-center gap-3">
          <BookMarked className="h-7 w-7 text-accent" /> Study Tools
        </h1>
        <p className="text-muted-foreground mt-1">Commentary, word studies, cross-references, doctrinal insights, and topical chains.</p>
      </div>

      <Tabs defaultValue="commentary" className="w-full">
        <TabsList className="bg-muted/50">
          <TabsTrigger value="commentary">Commentary</TabsTrigger>
          <TabsTrigger value="greek">Greek / Hebrew</TabsTrigger>
          <TabsTrigger value="crossref">Cross References</TabsTrigger>
          <TabsTrigger value="doctrine">Doctrine Assistant</TabsTrigger>
          <TabsTrigger value="topical">Topical Chains</TabsTrigger>
        </TabsList>

        <TabsContent value="commentary" className="mt-4 space-y-4">
          <div className="glass-card p-6">
            <h3 className="font-display text-xl font-semibold text-foreground mb-1">{commentary.title}</h3>
            <p className="text-xs text-accent mb-4">John 3:5 · Apostolic Study Commentary</p>
            <p className="text-foreground leading-relaxed">{commentary.content}</p>
          </div>
          {/* Smart Scripture Linking */}
          <ScriptureLinkingPanel scripture="John 3:5" />
        </TabsContent>

        <TabsContent value="greek" className="mt-4">
          <div className="glass-card p-6">
            <div className="flex items-center gap-2 mb-4">
              <Languages className="h-5 w-5 text-accent" />
              <h3 className="font-display text-xl font-semibold">Word Study</h3>
            </div>
            <div className="grid md:grid-cols-2 gap-6">
              <div>
                <p className="text-4xl font-display text-foreground mb-2">{commentary.greek.word}</p>
                <p className="text-sm text-muted-foreground italic">{commentary.greek.transliteration}</p>
              </div>
              <div className="space-y-3">
                <div>
                  <p className="text-xs font-semibold text-accent uppercase tracking-wider">Definition</p>
                  <p className="text-foreground text-sm">{commentary.greek.definition}</p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-accent uppercase tracking-wider">Morphology</p>
                  <p className="text-foreground text-sm">{commentary.greek.morphology}</p>
                </div>
              </div>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="crossref" className="mt-4 space-y-4">
          <div className="glass-card p-6">
            <div className="flex items-center gap-2 mb-4">
              <Link2 className="h-5 w-5 text-accent" />
              <h3 className="font-display text-xl font-semibold">Cross References for John 3:5</h3>
            </div>
            <div className="space-y-3">
              {commentary.crossRefs.map((ref) => (
                <div key={ref} className="flex items-center gap-3 p-3 rounded-lg bg-muted/30 hover:bg-muted/50 transition-colors cursor-pointer">
                  <BookMarked className="h-4 w-4 text-accent" />
                  <span className="font-medium text-foreground">{ref}</span>
                </div>
              ))}
            </div>
          </div>
          <ScriptureLinkingPanel scripture="Acts 2:38" />
        </TabsContent>

        <TabsContent value="doctrine" className="mt-4">
          <DoctrineInsightPanel />
        </TabsContent>

        <TabsContent value="topical" className="mt-4">
          <div className="glass-card p-6">
            <div className="flex items-center gap-2 mb-4">
              <Map className="h-5 w-5 text-accent" />
              <h3 className="font-display text-xl font-semibold">Topical Chains</h3>
            </div>
            <div className="space-y-4">
              {["New Birth", "Water Baptism", "Holy Spirit Baptism", "Salvation"].map((topic) => (
                <div key={topic} className="p-4 rounded-lg border border-border hover:border-accent/30 transition-colors cursor-pointer">
                  <h4 className="font-semibold text-foreground">{topic}</h4>
                  <p className="text-xs text-muted-foreground mt-1">Explore the chain of scriptures related to {topic.toLowerCase()}</p>
                </div>
              ))}
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
