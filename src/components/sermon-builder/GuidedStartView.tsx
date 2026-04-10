import { useState } from "react";
import { Mic, BookOpen, Lightbulb, Heart, MessageSquare, ScrollText } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import AudioRecorder from "@/components/audio/AudioRecorder";

interface Props {
  topic: string;
  setTopic: (v: string) => void;
  scripture: string;
  setScripture: (v: string) => void;
  context: string;
  setContext: (v: string) => void;
  onProceed: () => void;
  onQuickGenerate: (transcript: string) => void;
  onTranscriptReady: (transcript: string) => void;
  onLoadPrevious: () => void;
}

const entryCards = [
  { key: "topic", label: "Topic", icon: Lightbulb },
  { key: "scripture", label: "Scripture", icon: BookOpen },
  { key: "story", label: "Story", icon: MessageSquare },
  { key: "burden", label: "Burden", icon: Heart },
  { key: "previous", label: "Previous Message", icon: ScrollText },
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

export default function GuidedStartView({
  topic, setTopic, scripture, setScripture, context, setContext,
  onProceed, onQuickGenerate, onTranscriptReady, onLoadPrevious,
}: Props) {
  const [activeEntry, setActiveEntry] = useState<string | null>(null);

  const handleCardClick = (key: string) => {
    if (key === "previous") {
      onLoadPrevious();
      return;
    }
    setActiveEntry(key);
  };

  const hasInput = topic.trim().length > 0 || scripture.trim().length > 0 || context.trim().length > 0;

  return (
    <div className="space-y-16 animate-fade-in">
      {/* ─── HERO SECTION ─── */}
      <div className="text-center max-w-xl mx-auto space-y-3">
        <h1 className="text-3xl md:text-4xl font-bold text-foreground tracking-tight">
          Where does your message begin?
        </h1>
        <p className="text-muted-foreground text-sm">
          Choose a starting point and let the system guide you from there.
        </p>
      </div>

      {/* ─── ENTRY CARDS ─── */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 max-w-[900px] mx-auto">
        {entryCards.map((card, i) => (
          <button
            key={card.key}
            onClick={() => handleCardClick(card.key)}
            className={cn(
              "group relative flex flex-col items-center gap-3 p-6 rounded-2xl border transition-all duration-200",
              activeEntry === card.key
                ? "bg-accent/8 border-accent/30 shadow-sm"
                : "bg-card border-border/30 hover:border-border/60 hover:shadow-[var(--shadow-card)] hover:-translate-y-0.5"
            )}
            style={{ animationDelay: `${i * 60}ms` }}
          >
            <div className={cn(
              "h-11 w-11 rounded-xl flex items-center justify-center transition-all duration-200",
              activeEntry === card.key
                ? "bg-accent/15 text-accent"
                : "bg-muted/50 text-muted-foreground group-hover:bg-muted/80 group-hover:text-foreground"
            )}>
              <card.icon className="h-5 w-5" />
            </div>
            <span className={cn(
              "text-sm font-medium transition-colors duration-200",
              activeEntry === card.key ? "text-accent" : "text-foreground"
            )}>
              {card.label}
            </span>
          </button>
        ))}
      </div>

      {/* ─── DYNAMIC INPUT AREA ─── */}
      {activeEntry && activeEntry !== "previous" && (
        <div className="max-w-xl mx-auto space-y-6 animate-fade-in" key={activeEntry}>
          {activeEntry === "topic" && (
            <Input
              value={topic}
              onChange={e => setTopic(e.target.value)}
              placeholder="What will you preach about?"
              className="h-14 text-base text-center placeholder:text-center bg-card border-border/30 rounded-xl"
              autoFocus
            />
          )}
          {activeEntry === "scripture" && (
            <Input
              value={scripture}
              onChange={e => setScripture(e.target.value)}
              placeholder="Enter a scripture reference (e.g. John 3:16)"
              className="h-14 text-base text-center placeholder:text-center bg-card border-border/30 rounded-xl"
              autoFocus
            />
          )}
          {activeEntry === "story" && (
            <Textarea
              value={context}
              onChange={e => setContext(e.target.value)}
              placeholder="Describe a story or illustration to build around..."
              rows={4}
              className="text-base text-center placeholder:text-center bg-card border-border/30 rounded-xl resize-none"
              autoFocus
            />
          )}
          {activeEntry === "burden" && (
            <Textarea
              value={context}
              onChange={e => setContext(e.target.value)}
              placeholder="What burden is on your heart right now?"
              rows={4}
              className="text-base text-center placeholder:text-center bg-card border-border/30 rounded-xl resize-none"
              autoFocus
            />
          )}

          {/* Proceed button */}
          {hasInput && (
            <div className="flex justify-center animate-fade-in">
              <Button
                onClick={onProceed}
                className="gap-2 bg-foreground text-background hover:bg-foreground/90 px-8 h-11 rounded-xl text-sm font-medium"
              >
                Continue
              </Button>
            </div>
          )}
        </div>
      )}

      {/* ─── QUICK SUGGESTIONS ─── */}
      {(!activeEntry || activeEntry === "topic") && (
        <div className="text-center space-y-4 max-w-lg mx-auto">
          <p className="text-xs font-medium uppercase tracking-widest text-muted-foreground/50">
            Or start with one of these
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            {quickSuggestions.map((s) => (
              <button
                key={s}
                onClick={() => {
                  setTopic(s);
                  setActiveEntry("topic");
                }}
                className="px-4 py-2 rounded-full text-sm border border-border/30 text-muted-foreground hover:text-foreground hover:border-border/60 hover:bg-muted/30 transition-all duration-200"
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* ─── SPEAK SECTION ─── */}
      <div className="max-w-lg mx-auto">
        <div className="rounded-2xl border border-border/20 bg-card/80 p-8 text-center space-y-4">
          <div className="h-12 w-12 rounded-xl bg-muted/50 flex items-center justify-center mx-auto">
            <Mic className="h-5 w-5 text-muted-foreground" />
          </div>
          <div className="space-y-1">
            <h3 className="text-base font-semibold text-foreground">Speak your message idea</h3>
            <p className="text-sm text-muted-foreground">Record your thoughts and let the system shape them.</p>
          </div>
          <AudioRecorder
            onTurnIntoSermon={onQuickGenerate}
            onTranscriptReady={onTranscriptReady}
            compact
          />
        </div>
      </div>
    </div>
  );
}
