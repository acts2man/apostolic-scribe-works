import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

interface Props {
  topic: string;
  setTopic: (v: string) => void;
  scripture: string;
  setScripture: (v: string) => void;
  context: string;
  setContext: (v: string) => void;
}

const startingPoints = ["Topic", "Scripture", "Story", "Burden/idea"] as const;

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
  const [activeTab, setActiveTab] = useState<typeof startingPoints[number]>("Topic");

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-xl md:text-2xl font-semibold text-foreground mb-1">
          What is your starting point?
        </h2>
      </div>

      {/* Starting point tabs */}
      <div className="flex flex-wrap gap-2">
        {startingPoints.map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={cn(
              "px-4 py-2 rounded-full text-sm font-medium border transition-all",
              activeTab === tab
                ? "bg-accent text-accent-foreground border-accent"
                : "bg-background text-foreground border-border hover:border-accent/50"
            )}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Input field */}
      <div>
        {activeTab === "Topic" && (
          <Input
            value={topic}
            onChange={e => setTopic(e.target.value)}
            placeholder="Enter a topic..."
            className="h-12 text-base"
          />
        )}
        {activeTab === "Scripture" && (
          <Input
            value={scripture}
            onChange={e => setScripture(e.target.value)}
            placeholder="Enter a scripture reference..."
            className="h-12 text-base"
          />
        )}
        {activeTab === "Story" && (
          <Textarea
            value={context}
            onChange={e => setContext(e.target.value)}
            placeholder="Describe a story or illustration to build around..."
            rows={3}
            className="text-base"
          />
        )}
        {activeTab === "Burden/idea" && (
          <Textarea
            value={context}
            onChange={e => setContext(e.target.value)}
            placeholder="What burden or idea is on your heart?"
            rows={3}
            className="text-base"
          />
        )}
      </div>

      {/* Quick Suggestions */}
      <div className="space-y-2.5">
        <p className="text-[10px] font-semibold uppercase tracking-[0.15em] text-muted-foreground">
          Quick Suggestions
        </p>
        <div className="flex flex-wrap gap-2">
          {quickSuggestions.map((s) => (
            <button
              key={s}
              onClick={() => {
                if (activeTab === "Topic") setTopic(s);
                else if (activeTab === "Scripture") setScripture(s);
                else setContext(s);
              }}
              className="px-3.5 py-2 rounded-full text-sm border border-border text-foreground hover:border-accent/50 hover:bg-accent/5 transition-all"
            >
              {s}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
