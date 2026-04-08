import { useState } from "react";
import { RefreshCw, Save, Sparkles, Eye, List, Lightbulb, ArrowRightLeft, Layers, Megaphone, BookOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const sampleOutput = {
  titles: ["Faith in the Fire", "Furnace Faith", "When God Doesn't Remove the Fire"],
  bigIdea: "God's presence is not proven by the absence of fire, but by His presence in it.",
  hook: "Three Hebrew boys stood before the most powerful ruler on earth. The furnace was heated seven times hotter. And their answer? 'Our God is able... but even if He doesn't.'",
  points: [
    {
      title: "1. The Setup: A World That Demands Conformity",
      sub: "Nebuchadnezzar's image represents every system that tries to bend your worship.",
      scripture: "Daniel 3:1-7",
    },
    {
      title: "2. The Stand: Faith Before the Fire",
      sub: "Their response wasn't arrogance—it was anchored trust. 'We are not careful to answer thee in this matter.'",
      scripture: "Daniel 3:16-18",
    },
    {
      title: "3. The Surprise: A Fourth Man in the Fire",
      sub: "God didn't prevent the fire, but He showed up in it. The only thing that burned were the ropes that bound them.",
      scripture: "Daniel 3:24-25",
    },
  ],
  illustrations: [
    "Like a firefighter who runs into a burning building—not because the fire isn't real, but because the life inside matters more.",
    "Gold is purified by fire. The impurities rise to the surface and are removed. What if your trial is God refining you?",
  ],
  application: "What fire are you facing this week? A diagnosis. A relationship. A financial storm. God is not asking you to deny the heat—He's asking you to trust His presence in it.",
  closing: "I want you to leave here tonight knowing: the fire is real, but so is the Fourth Man. He's walking with you. If you need to rededicate your trust to Him, come to this altar.",
};

interface Props {
  onBack: () => void;
}

export default function SermonOutput({ onBack }: Props) {
  const [viewMode, setViewMode] = useState<"outline" | "manuscript">("outline");

  const enhanceButtons = [
    { icon: Lightbulb, label: "More Revelatory" },
    { icon: ArrowRightLeft, label: "Strengthen Transitions" },
    { icon: Layers, label: "Add Depth" },
    { icon: Eye, label: "Simplify Clarity" },
    { icon: Megaphone, label: "More Evangelistic" },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Top bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button variant="outline" size="sm" onClick={onBack}>← Back to Builder</Button>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm"><RefreshCw className="h-3 w-3 mr-1" /> Regenerate</Button>
          <Button className="bg-accent text-accent-foreground hover:bg-accent/90" size="sm">
            <Save className="h-3 w-3 mr-1" /> Save Draft
          </Button>
        </div>
      </div>

      {/* View mode toggle */}
      <div className="glass-card p-3 flex items-center justify-between">
        <span className="text-sm font-medium text-foreground">View Mode</span>
        <div className="flex gap-1 bg-muted/50 rounded-lg p-0.5">
          <button
            onClick={() => setViewMode("outline")}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all ${viewMode === "outline" ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:text-foreground"}`}
          >
            <List className="h-3 w-3 inline mr-1" />Outline
          </button>
          <button
            onClick={() => setViewMode("manuscript")}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all ${viewMode === "manuscript" ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:text-foreground"}`}
          >
            <BookOpen className="h-3 w-3 inline mr-1" />Manuscript
          </button>
        </div>
      </div>

      {/* AI Enhancement buttons */}
      <div className="glass-card p-4">
        <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3 flex items-center gap-1.5">
          <Sparkles className="h-3.5 w-3.5 text-accent" /> AI Enhancements
        </h3>
        <div className="flex flex-wrap gap-2">
          {enhanceButtons.map(btn => (
            <Button key={btn.label} variant="outline" size="sm" className="text-xs">
              <btn.icon className="h-3 w-3 mr-1" /> {btn.label}
            </Button>
          ))}
        </div>
      </div>

      {viewMode === "outline" ? <OutlineView /> : <ManuscriptView />}
    </div>
  );
}

function OutlineView() {
  return (
    <Tabs defaultValue="outline" className="w-full">
      <TabsList className="w-full justify-start bg-muted/50">
        <TabsTrigger value="outline">Full Outline</TabsTrigger>
        <TabsTrigger value="titles">Titles</TabsTrigger>
        <TabsTrigger value="illustrations">Illustrations</TabsTrigger>
        <TabsTrigger value="closing">Closing & Altar</TabsTrigger>
      </TabsList>

      <TabsContent value="outline" className="space-y-4 mt-4">
        <div className="glass-card p-5">
          <h3 className="font-display text-sm font-semibold text-accent uppercase tracking-wider mb-2">Central Burden</h3>
          <p className="text-foreground text-lg font-medium italic">"{sampleOutput.bigIdea}"</p>
        </div>
        <div className="glass-card p-5">
          <h3 className="font-display text-sm font-semibold text-accent uppercase tracking-wider mb-2">Opening Hook</h3>
          <p className="text-foreground leading-relaxed">{sampleOutput.hook}</p>
        </div>
        {sampleOutput.points.map((pt, i) => (
          <div key={i} className="glass-card p-5">
            <h3 className="font-display text-lg font-semibold text-foreground mb-1">{pt.title}</h3>
            <p className="text-muted-foreground text-sm mb-2">{pt.sub}</p>
            <span className="text-xs bg-accent/10 text-accent px-2 py-0.5 rounded-full">{pt.scripture}</span>
          </div>
        ))}
        <div className="glass-card p-5">
          <h3 className="font-display text-sm font-semibold text-accent uppercase tracking-wider mb-2">Application</h3>
          <p className="text-foreground leading-relaxed">{sampleOutput.application}</p>
        </div>
      </TabsContent>

      <TabsContent value="titles" className="mt-4">
        <div className="glass-card p-5 space-y-3">
          <h3 className="font-display text-sm font-semibold text-accent uppercase tracking-wider mb-3">Title Ideas</h3>
          {sampleOutput.titles.map((t, i) => (
            <div key={i} className="flex items-center gap-3 p-3 rounded-lg hover:bg-muted/50 transition-colors">
              <span className="text-accent font-bold">{i + 1}.</span>
              <span className="text-foreground font-medium">{t}</span>
            </div>
          ))}
        </div>
      </TabsContent>

      <TabsContent value="illustrations" className="mt-4">
        <div className="glass-card p-5 space-y-4">
          <h3 className="font-display text-sm font-semibold text-accent uppercase tracking-wider mb-3">Illustrations</h3>
          {sampleOutput.illustrations.map((ill, i) => (
            <div key={i} className="border-l-2 border-accent/30 pl-4">
              <p className="text-foreground leading-relaxed text-sm">{ill}</p>
            </div>
          ))}
        </div>
      </TabsContent>

      <TabsContent value="closing" className="mt-4">
        <div className="glass-card p-5">
          <h3 className="font-display text-sm font-semibold text-accent uppercase tracking-wider mb-3">Closing & Altar Call</h3>
          <p className="text-foreground leading-relaxed">{sampleOutput.closing}</p>
        </div>
      </TabsContent>
    </Tabs>
  );
}

function ManuscriptView() {
  return (
    <div className="glass-card p-6 md:p-8 space-y-6">
      <h2 className="font-display text-2xl font-bold text-foreground">{sampleOutput.titles[0]}</h2>
      <p className="text-accent italic font-medium text-lg">"{sampleOutput.bigIdea}"</p>
      <div className="border-t border-border pt-4">
        <p className="text-foreground leading-[1.9] mb-6">{sampleOutput.hook}</p>
        {sampleOutput.points.map((pt, i) => (
          <div key={i} className="mb-6">
            <h3 className="font-display text-lg font-semibold text-foreground mb-2">{pt.title}</h3>
            <p className="text-foreground leading-[1.9] mb-1">{pt.sub}</p>
            <p className="text-muted-foreground text-sm italic mb-3">— {pt.scripture}</p>
          </div>
        ))}
        <h3 className="font-display text-lg font-semibold text-foreground mb-2">Application</h3>
        <p className="text-foreground leading-[1.9] mb-6">{sampleOutput.application}</p>
        <h3 className="font-display text-lg font-semibold text-foreground mb-2">Closing & Altar Call</h3>
        <p className="text-foreground leading-[1.9]">{sampleOutput.closing}</p>
      </div>
    </div>
  );
}
