import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { BookOpen, Lightbulb, MessageSquare, Heart } from "lucide-react";

interface Props {
  topic: string;
  setTopic: (v: string) => void;
  scripture: string;
  setScripture: (v: string) => void;
  context: string;
  setContext: (v: string) => void;
}

const startingPoints = [
  { key: "Topic" as const, label: "Topic", icon: Lightbulb, hint: "A subject or theme" },
  { key: "Scripture" as const, label: "Scripture", icon: BookOpen, hint: "A passage or verse" },
  { key: "Story" as const, label: "Story", icon: MessageSquare, hint: "An illustration or narrative" },
  { key: "Burden/idea" as const, label: "Burden", icon: Heart, hint: "What's on your heart" },
];

const quickSuggestions = [
  "The power of prayer",
  "Acts 2:38",
  "Walking by faith",
  "Overcoming temptation",
  "The name of Jesus",
  "Living holy",
  "The baptism of the Holy Ghost",
  "Spiritual warfare",
];

export default function SermonStepInput({ topic, setTopic, scripture, setScripture, context, setContext }: Props) {
  const [activeTab, setActiveTab] = useState<string>("Topic");

  return (
    <div className="space-y-8">
      {/* Centered headline */}
      <div className="text-center max-w-lg mx-auto">
        <h2 className="font-display text-2xl md:text-3xl font-medium text-foreground mb-2 tracking-tight">
          Where does this message begin?
        </h2>
        <p className="text-muted-foreground text-sm leading-relaxed">
          Every great sermon starts somewhere. Choose your starting point.
        </p>
      </div>

      {/* Starting point cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 max-w-2xl mx-auto">
        {startingPoints.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={cn(
              "flex flex-col items-center gap-2.5 p-5 rounded-2xl border transition-all duration-300",
              activeTab === tab.key
                ? "bg-accent/10 border-accent/40 shadow-sm"
                : "bg-card border-border/40 hover:border-accent/20 hover:bg-muted/30"
            )}
          >
            <div className={cn(
              "h-10 w-10 rounded-xl flex items-center justify-center transition-all duration-300",
              activeTab === tab.key ? "bg-accent text-accent-foreground" : "bg-muted/60 text-muted-foreground"
            )}>
              <tab.icon className="h-4.5 w-4.5" />
            </div>
            <div className="text-center">
              <span className={cn(
                "text-sm font-medium block",
                activeTab === tab.key ? "text-accent" : "text-foreground"
              )}>{tab.label}</span>
              <span className="text-[10px] text-muted-foreground/60">{tab.hint}</span>
            </div>
          </button>
        ))}
      </div>

      {/* Input field — centered and wide */}
      <div className="max-w-xl mx-auto animate-fade-in" key={activeTab}>
        {activeTab === "Topic" && (
          <Input
            value={topic}
            onChange={e => setTopic(e.target.value)}
            placeholder="What will you preach about?"
            className="h-14 text-base text-center placeholder:text-center"
          />
        )}
        {activeTab === "Scripture" && (
          <Input
            value={scripture}
            onChange={e => setScripture(e.target.value)}
            placeholder="Enter a scripture reference (e.g. John 3:16)"
            className="h-14 text-base text-center placeholder:text-center"
          />
        )}
        {activeTab === "Story" && (
          <Textarea
            value={context}
            onChange={e => setContext(e.target.value)}
            placeholder="Describe a story or illustration to build around..."
            rows={4}
            className="text-base text-center placeholder:text-center"
          />
        )}
        {activeTab === "Burden/idea" && (
          <Textarea
            value={context}
            onChange={e => setContext(e.target.value)}
            placeholder="What burden is on your heart right now?"
            rows={4}
            className="text-base text-center placeholder:text-center"
          />
        )}
      </div>

      {/* Quick Suggestions */}
      <div className="text-center space-y-3">
        <p className="text-[10px] font-medium uppercase tracking-[0.15em] text-muted-foreground/60">
          Or start with one of these
        </p>
        <div className="flex flex-wrap justify-center gap-2 max-w-lg mx-auto">
          {quickSuggestions.map((s) => (
            <button
              key={s}
              onClick={() => {
                if (activeTab === "Topic") setTopic(s);
                else if (activeTab === "Scripture") setScripture(s);
                else setContext(s);
              }}
              className="px-4 py-2 rounded-full text-sm border border-border/40 text-muted-foreground hover:text-foreground hover:border-accent/40 hover:bg-accent/5 transition-all duration-200"
            >
              {s}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
