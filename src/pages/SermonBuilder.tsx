import { useState } from "react";
import { PenTool, Sparkles, RefreshCw, ArrowDown, ArrowUp, BookOpen, Heart, Megaphone, GraduationCap, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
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

export default function SermonBuilder() {
  const [topic, setTopic] = useState("Faith in the Fire");
  const [scripture, setScripture] = useState("Daniel 3:16-18");
  const [audience, setAudience] = useState("general");
  const [tone, setTone] = useState("passionate");
  const [generated, setGenerated] = useState(false);

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-foreground flex items-center gap-3">
          <PenTool className="h-7 w-7 text-accent" /> Sermon Builder
        </h1>
        <p className="text-muted-foreground mt-1">Create powerful messages from a topic, scripture, or concept.</p>
      </div>

      {/* Input Form */}
      <div className="glass-card p-6 space-y-4">
        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <label className="text-sm font-medium text-foreground mb-1 block">Topic or Title</label>
            <Input value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="e.g., Faith in the Fire" />
          </div>
          <div>
            <label className="text-sm font-medium text-foreground mb-1 block">Anchor Scripture</label>
            <Input value={scripture} onChange={(e) => setScripture(e.target.value)} placeholder="e.g., Daniel 3:16-18" />
          </div>
        </div>
        <div className="grid md:grid-cols-3 gap-4">
          <div>
            <label className="text-sm font-medium text-foreground mb-1 block">Audience</label>
            <Select value={audience} onValueChange={setAudience}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="general">General</SelectItem>
                <SelectItem value="youth">Youth</SelectItem>
                <SelectItem value="believers">Believers</SelectItem>
                <SelectItem value="seekers">Seekers</SelectItem>
                <SelectItem value="ministers">Ministers</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <label className="text-sm font-medium text-foreground mb-1 block">Tone</label>
            <Select value={tone} onValueChange={setTone}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="passionate">Passionate</SelectItem>
                <SelectItem value="teaching">Teaching</SelectItem>
                <SelectItem value="prophetic">Prophetic</SelectItem>
                <SelectItem value="conversational">Conversational</SelectItem>
                <SelectItem value="evangelistic">Evangelistic</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <label className="text-sm font-medium text-foreground mb-1 block">Voice Mode</label>
            <Select defaultValue="generic">
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="generic">Generic Mode</SelectItem>
                <SelectItem value="my-voice">My Voice Mode</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <div>
          <label className="text-sm font-medium text-foreground mb-1 block">Additional Context (optional)</label>
          <Textarea placeholder="Any specific angle, story, or goal for this message..." rows={2} />
        </div>
        <Button
          className="bg-accent text-accent-foreground hover:bg-accent/90"
          onClick={() => setGenerated(true)}
        >
          <Sparkles className="h-4 w-4 mr-2" /> Generate Sermon
        </Button>
      </div>

      {/* Generated Output */}
      {generated && (
        <div className="space-y-6 animate-fade-in">
          {/* Action bar */}
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm"><RefreshCw className="h-3 w-3 mr-1" /> Regenerate</Button>
            <Button variant="outline" size="sm"><ArrowDown className="h-3 w-3 mr-1" /> Simplify</Button>
            <Button variant="outline" size="sm"><ArrowUp className="h-3 w-3 mr-1" /> Intensify</Button>
            <Button variant="outline" size="sm"><BookOpen className="h-3 w-3 mr-1" /> More Revelatory</Button>
            <Button variant="outline" size="sm"><Megaphone className="h-3 w-3 mr-1" /> More Evangelistic</Button>
            <Button variant="outline" size="sm"><GraduationCap className="h-3 w-3 mr-1" /> More Teaching</Button>
            <Button className="ml-auto bg-accent text-accent-foreground hover:bg-accent/90" size="sm">
              <Save className="h-3 w-3 mr-1" /> Save Draft
            </Button>
          </div>

          <Tabs defaultValue="outline" className="w-full">
            <TabsList className="w-full justify-start bg-muted/50">
              <TabsTrigger value="outline">Full Outline</TabsTrigger>
              <TabsTrigger value="titles">Titles</TabsTrigger>
              <TabsTrigger value="illustrations">Illustrations</TabsTrigger>
              <TabsTrigger value="closing">Closing & Altar</TabsTrigger>
            </TabsList>

            <TabsContent value="outline" className="space-y-4 mt-4">
              {/* Big Idea */}
              <div className="glass-card p-5">
                <h3 className="font-display text-sm font-semibold text-accent uppercase tracking-wider mb-2">Big Idea</h3>
                <p className="text-foreground text-lg font-medium italic">"{sampleOutput.bigIdea}"</p>
              </div>

              {/* Hook */}
              <div className="glass-card p-5">
                <h3 className="font-display text-sm font-semibold text-accent uppercase tracking-wider mb-2">Opening Hook</h3>
                <p className="text-foreground leading-relaxed">{sampleOutput.hook}</p>
              </div>

              {/* Points */}
              {sampleOutput.points.map((pt, i) => (
                <div key={i} className="glass-card p-5">
                  <h3 className="font-display text-lg font-semibold text-foreground mb-1">{pt.title}</h3>
                  <p className="text-muted-foreground text-sm mb-2">{pt.sub}</p>
                  <span className="text-xs bg-accent/10 text-accent px-2 py-0.5 rounded-full">{pt.scripture}</span>
                </div>
              ))}

              {/* Application */}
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
        </div>
      )}
    </div>
  );
}
