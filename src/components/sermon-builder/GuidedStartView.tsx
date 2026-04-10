import { useState } from "react";
import { BookOpen, Lightbulb, Heart, MessageSquare, ScrollText, RefreshCw, ArrowRight } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import PremiumPromptInput from "@/components/ui/premium-prompt-input";
import HeroPromptScene from "@/components/ui/HeroPromptScene";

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

const allSuggestions = [
  "The power of prayer",
  "Acts 2:38",
  "Walking by faith",
  "Overcoming temptation",
  "The name of Jesus",
  "Living holy",
  "The baptism of the Holy Ghost",
  "Spiritual warfare",
  "The blood of Jesus",
  "Pressing toward the mark",
  "Holiness or hell",
  "The gift of the Holy Ghost",
  "Standing in the gap",
  "Trusting God in the storm",
  "The power of fasting",
  "Obedience over sacrifice",
];

export default function GuidedStartView({
  topic, setTopic, scripture, setScripture, context, setContext,
  onProceed, onQuickGenerate, onTranscriptReady, onLoadPrevious,
}: Props) {
  const [activeEntry, setActiveEntry] = useState<string | null>(null);
  const [spokenIdea, setSpokenIdea] = useState("");
  const [ideaInput, setIdeaInput] = useState("");
  const [suggestionPage, setSuggestionPage] = useState(0);

  const handleCardClick = (key: string) => {
    if (key === "previous") {
      onLoadPrevious();
      return;
    }
    setActiveEntry(key);
  };

  const hasInput = topic.trim().length > 0 || scripture.trim().length > 0 || context.trim().length > 0;

  const suggestionsPerPage = 8;
  const totalPages = Math.ceil(allSuggestions.length / suggestionsPerPage);
  const currentSuggestions = allSuggestions.slice(
    suggestionPage * suggestionsPerPage,
    (suggestionPage + 1) * suggestionsPerPage
  );

  const cycleSuggestions = () => {
    setSuggestionPage((prev) => (prev + 1) % totalPages);
  };

  return (
    <div className="space-y-0 animate-fade-in -mx-4 md:-mx-6 lg:-mx-8 -mt-6">
      {/* ─── HERO PROMPT SCENE — full width ─── */}
      <HeroPromptScene
        headline={
          <>
            What will you <em className="text-accent not-italic font-bold italic">preach</em> today?
          </>
        }
        subtitle="Speak or type your message idea and let the system shape it into a sermon."
      >
        <PremiumPromptInput
          value={spokenIdea}
          onChange={setSpokenIdea}
          onSubmit={() => { if (spokenIdea.trim()) onQuickGenerate(spokenIdea.trim()); }}
          placeholder="Describe your message idea..."
        />
      </HeroPromptScene>

      {/* ─── BELOW THE HERO ─── */}
      <div className="px-4 md:px-6 lg:px-8 space-y-14 pt-14">

        {/* ─── ENTRY CARDS ─── */}
        <div className="text-center space-y-8">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-charcoal-black/65">
            Or choose a starting point
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 max-w-[940px] mx-auto">
            {entryCards.map((card, i) => {
              const isGoldCard = i % 2 === 1;
              const isActive = activeEntry === card.key;

              return (
                <button
                  key={card.key}
                  onClick={() => handleCardClick(card.key)}
                  className={cn(
                    "group relative flex flex-col items-center gap-4 rounded-[1.75rem] border p-7 transition-all duration-300 will-change-transform hover:-translate-y-1.5",
                    isGoldCard
                      ? "luxury-gradient border-charcoal-black/85 text-charcoal-black"
                      : "bg-charcoal-black border-accent/30 text-accent hover:border-accent/55",
                    isActive && (isGoldCard
                      ? "scale-[1.02] ring-2 ring-charcoal-black/20 ring-offset-2 ring-offset-background"
                      : "scale-[1.02] ring-2 ring-accent/35 ring-offset-2 ring-offset-background")
                  )}
                  style={{
                    animationDelay: `${i * 60}ms`,
                    boxShadow: isGoldCard
                      ? isActive
                        ? "0 24px 56px -28px hsl(var(--charcoal-black) / 0.45), inset 0 1px 0 hsl(var(--warm-white) / 0.35)"
                        : "0 18px 44px -30px hsl(var(--charcoal-black) / 0.38), inset 0 1px 0 hsl(var(--warm-white) / 0.28)"
                      : isActive
                        ? "0 24px 60px -28px hsl(var(--gold) / 0.45), inset 0 1px 0 hsl(var(--warm-white) / 0.05)"
                        : "0 18px 44px -28px hsl(var(--gold) / 0.32), inset 0 1px 0 hsl(var(--warm-white) / 0.04)",
                  }}
                >
                  <div className={cn(
                    "flex h-12 w-12 items-center justify-center rounded-xl border transition-all duration-300",
                    isGoldCard
                      ? "border-charcoal-black/15 bg-charcoal-black/10 text-charcoal-black group-hover:bg-charcoal-black/15"
                      : "border-accent/20 bg-accent/10 text-accent group-hover:bg-accent/15"
                  )}>
                    <card.icon className="h-5 w-5" />
                  </div>
                  <span className={cn(
                    "text-sm font-semibold tracking-tight transition-colors duration-200",
                    isGoldCard ? "text-charcoal-black" : "text-accent"
                  )}>
                    {card.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* ─── DYNAMIC INPUT AREA ─── */}
        {activeEntry && activeEntry !== "previous" && (
          <div className="max-w-xl mx-auto space-y-6 animate-fade-in" key={activeEntry}>
            {activeEntry === "topic" && (
              <Input
                value={topic}
                onChange={e => setTopic(e.target.value)}
                placeholder="What will you preach about?"
                className="h-14 text-base text-center placeholder:text-center bg-card border-accent/20 rounded-xl focus:border-accent/50 focus:ring-accent/20"
                autoFocus
              />
            )}
            {activeEntry === "scripture" && (
              <Input
                value={scripture}
                onChange={e => setScripture(e.target.value)}
                placeholder="Enter a scripture reference (e.g. John 3:16)"
                className="h-14 text-base text-center placeholder:text-center bg-card border-accent/20 rounded-xl focus:border-accent/50 focus:ring-accent/20"
                autoFocus
              />
            )}
            {activeEntry === "story" && (
              <Textarea
                value={context}
                onChange={e => setContext(e.target.value)}
                placeholder="Describe a story or illustration to build around..."
                rows={4}
                className="text-base text-center placeholder:text-center bg-card border-accent/20 rounded-xl resize-none focus:border-accent/50 focus:ring-accent/20"
                autoFocus
              />
            )}
            {activeEntry === "burden" && (
              <Textarea
                value={context}
                onChange={e => setContext(e.target.value)}
                placeholder="What burden is on your heart right now?"
                rows={4}
                className="text-base text-center placeholder:text-center bg-card border-accent/20 rounded-xl resize-none focus:border-accent/50 focus:ring-accent/20"
                autoFocus
              />
            )}

            {hasInput && (
              <div className="flex justify-center animate-fade-in">
                <Button
                  onClick={onProceed}
                  className="gap-2 bg-accent text-accent-foreground hover:bg-accent/90 px-8 h-11 rounded-xl text-sm font-semibold shadow-[0_4px_16px_hsl(43_56%_52%/0.3)]"
                >
                  Continue
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </div>
            )}
          </div>
        )}

        {/* ─── TWO-SECTION: POPULAR TOPICS + GET IDEAS ─── */}
        {(!activeEntry || activeEntry === "topic") && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 max-w-4xl mx-auto">
            {/* LEFT: Popular Topics */}
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#C9A241]">
                  Popular Topics
                </p>
                <button
                  onClick={cycleSuggestions}
                  className="flex items-center gap-1.5 text-xs text-muted-foreground transition-colors duration-200 hover:text-accent"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>More</span>
                </button>
              </div>
              <div className="flex flex-wrap gap-2.5">
                {currentSuggestions.map((s) => (
                  <button
                    key={s}
                    onClick={() => {
                      setTopic(s);
                      setActiveEntry("topic");
                    }}
                    className="rounded-full border border-accent/30 px-4 py-2.5 text-sm font-medium text-foreground/70 transition-all duration-200 hover:border-accent/60 hover:bg-accent/10 hover:text-accent hover:shadow-[0_2px_12px_hsl(var(--gold)/0.1)]"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            {/* RIGHT: Get Ideas */}
            <div className="space-y-5">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#C9A241]">
                Get Ideas from a Thought
              </p>
              <div className="p-5 rounded-2xl border-2 border-[#C9A241]/20 bg-card/60 space-y-4">
                <Textarea
                  value={ideaInput}
                  onChange={(e) => setIdeaInput(e.target.value)}
                  placeholder="Describe a thought, experience, or burden and get sermon ideas..."
                  rows={3}
                  className="resize-none rounded-xl border-accent/15 bg-transparent text-sm placeholder:text-muted-foreground/50 focus:border-accent/40 focus:ring-accent/20"
                />
                <Button
                  onClick={() => {
                    if (ideaInput.trim()) {
                      onQuickGenerate(ideaInput.trim());
                    }
                  }}
                  disabled={!ideaInput.trim()}
                  className="h-10 w-full gap-2 rounded-xl bg-accent text-accent-foreground text-sm font-semibold shadow-[0_4px_16px_hsl(var(--gold)/0.25)] hover:bg-accent/90 disabled:opacity-40 disabled:shadow-none"
                >
                  <Lightbulb className="w-4 h-4" />
                  Generate Ideas
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
