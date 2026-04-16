import { useState } from "react";
import { BookOpen, ChevronDown, ChevronUp, Copy, Check, Lightbulb, Waypoints, HandHandHeart, Anchor, GitFork, Compass, Ungroup, Music } from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

const SEED_TEMPLATE = `Build a message on [topic/title].

Anchor scripture: [scripture]

The burden of this message is: [what is stirring in me / what needs to be exposed, corrected, revealed, or formed].

The governing truth is: [core truth, law, principle, or spiritual mechanism].

The main tension is: [false assumption, contradiction, struggle, or issue this message is confronting].

I want the message to develop like this: [how it should move from beginning to end].

This message should produce: [desired effect in the hearer].

Tone / mode: [teaching, revelatory, exhortational, diagnostic, pastoral, etc.].

This message is NOT about: [optional but helpful guardrail].

Build it with depth, clear movement, and strong connection to the text.`;

const EXAMPLE_SEED = `Build a message on overcoming temptation.

Anchor scripture: James 1:14–15 and Galatians 5:16.

The burden of this message is that many people think temptation is mainly about resisting external pressure, but temptation actually reveals what is still alive and agreeing inside of us.

The governing truth is that temptation is not random; it exposes inward alignment. Victory is not just resisting wrong behavior but becoming incompatible with it through the Spirit.

The main tension is that many believers are trying to conquer the flesh by effort, while still leaving the inward source untouched.

I want the message to develop like this: start by exposing the misunderstanding about temptation, then break down the mechanism in James 1, then connect victory to walking in the Spirit, and end by calling people to deal with the inward agreement rather than just the outward behavior.

This message should produce conviction, clarity, and a desire for inward transformation.

Tone / mode: teaching with pressure, diagnostic, revelatory.

This message is NOT about simple moral advice or trying harder.

Build it with depth, clear movement, and strong connection to the text.`;

const checklistItems = [
  { key: "Topic", icon: Lightbulb, desc: "What is the message about on the surface?" },
  { key: "Text", icon: BookOpen, desc: "What scripture governs the message?" },
  { key: "Burden", icon: HandHeart, desc: "What is stirring in you? What are you trying to expose, reveal, correct, or build?" },
  { key: "Truth", icon: Anchor, desc: "What is the central truth, principle, law, or mechanism behind the message?" },
  { key: "Tension", icon: GitFork, desc: "What false assumption, contradiction, or struggle is the message confronting?" },
  { key: "Direction", icon: Compass, desc: "How should the message develop from beginning to end?" },
  { key: "Outcome", icon: Waypoints, desc: "What should this produce in the hearer?" },
  { key: "Tone", icon: Music, desc: "How should the message feel? (teaching, revelatory, exhortational, diagnostic, pastoral, corrective)" },
];

const weakVsStrong = [
  {
    weak: "Preach on faith.",
    strong: "Build a message on faith from Hebrews 11. The burden is that people trust so many things in everyday life but struggle to trust God when it matters most. I want this message to expose misplaced confidence, reframe faith as spiritual vision, and call people into surrender.",
  },
  {
    weak: "Preach on prayer.",
    strong: "Build a message on prayer from Luke 18:1–8. The burden is that most people pray for things to change around them but never let prayer change what is inside them. The governing truth is that prayer is alignment, not just petition. Confront the consumer mindset toward God and call people into real communion.",
  },
  {
    weak: "Talk about the Holy Ghost.",
    strong: "Build a message on being filled with the Spirit from Acts 2 and Ephesians 5:18. The burden is that many have reduced the Holy Ghost to an experience instead of understanding Him as the governing presence of the believer's life. Expose the difference between encountering the Spirit and being led by the Spirit daily.",
  },
];

function CopyButton({ text, label }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  const handleCopy = () => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    toast.success(label || "Copied to clipboard");
    setTimeout(() => setCopied(false), 2000);
  };
  return (
    <button
      onClick={handleCopy}
      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-medium transition-all duration-200 text-accent border border-accent/20 hover:bg-accent/10"
    >
      {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
      {copied ? "Copied" : (label || "Copy")}
    </button>
  );
}

export default function HowToSeedPanel() {
  const [expandedItem, setExpandedItem] = useState<string | null>(null);
  const [showExamples, setShowExamples] = useState(false);
  const [showTemplate, setShowTemplate] = useState(false);
  const [showFullExample, setShowFullExample] = useState(false);

  return (
    <div className="space-y-6">
      {/* ─── HEADER ─── */}
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <Ungroup className="h-5 w-5 text-accent" />
          <h2 className="text-lg font-semibold text-foreground tracking-tight">How To Seed A Message Well</h2>
        </div>
        <p className="text-sm text-muted-foreground leading-relaxed">
          The system builds best when you give more than a topic. Give it the burden behind the message — what you're trying to expose, reveal, or build — and the output will meet you at a completely different level.
        </p>
      </div>

      {/* ─── CORE INSIGHT ─── */}
      <div className="rounded-xl border border-accent/20 bg-accent/5 p-4 space-y-2">
        <p className="text-sm font-medium text-foreground">A weak seed gives only the subject.</p>
        <p className="text-sm text-muted-foreground">
          A strong seed gives <span className="text-foreground font-medium">what the message is about</span>, <span className="text-foreground font-medium">what it's really trying to do</span>, <span className="text-foreground font-medium">where it should go</span>, and <span className="text-foreground font-medium">what it should produce</span>.
        </p>
      </div>

      {/* ─── CHECKLIST ─── */}
      <div className="space-y-2">
        <h3 className="text-xs font-medium uppercase tracking-[0.15em] text-muted-foreground">The 8-Point Seed</h3>
        <div className="space-y-1">
          {checklistItems.map((item) => {
            const isOpen = expandedItem === item.key;
            const Icon = item.icon;
            return (
              <button
                key={item.key}
                onClick={() => setExpandedItem(isOpen ? null : item.key)}
                className={cn(
                  "w-full flex items-start gap-3 p-3 rounded-xl text-left transition-all duration-200",
                  isOpen ? "bg-secondary" : "hover:bg-secondary/50"
                )}
              >
                <Icon className={cn("h-4 w-4 mt-0.5 shrink-0", isOpen ? "text-accent" : "text-muted-foreground")} />
                <div className="flex-1 min-w-0">
                  <span className={cn("text-sm font-medium", isOpen ? "text-foreground" : "text-foreground/80")}>{item.key}</span>
                  {isOpen && (
                    <p className="text-sm text-muted-foreground mt-1 animate-fade-in">{item.desc}</p>
                  )}
                </div>
                {isOpen ? <ChevronUp className="h-3.5 w-3.5 text-muted-foreground mt-1 shrink-0" /> : <ChevronDown className="h-3.5 w-3.5 text-muted-foreground mt-1 shrink-0" />}
              </button>
            );
          })}
        </div>
      </div>

      {/* ─── WEAK VS STRONG ─── */}
      <div className="space-y-3">
        <button
          onClick={() => setShowExamples(!showExamples)}
          className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.15em] text-muted-foreground hover:text-foreground transition-colors"
        >
          {showExamples ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
          Weak vs Strong Seeds
        </button>
        {showExamples && (
          <div className="space-y-4 animate-fade-in">
            {weakVsStrong.map((ex, i) => (
              <div key={i} className="grid grid-cols-1 gap-2">
                <div className="rounded-xl border border-destructive/20 bg-destructive/5 p-3">
                  <span className="text-[10px] uppercase tracking-wider text-destructive font-semibold">Weak</span>
                  <p className="text-sm text-foreground/70 mt-1 italic">"{ex.weak}"</p>
                </div>
                <div className="rounded-xl border border-accent/20 bg-accent/5 p-3">
                  <span className="text-[10px] uppercase tracking-wider text-accent font-semibold">Strong</span>
                  <p className="text-sm text-foreground/80 mt-1">"{ex.strong}"</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ─── TEMPLATE ─── */}
      <div className="space-y-3">
        <button
          onClick={() => setShowTemplate(!showTemplate)}
          className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.15em] text-muted-foreground hover:text-foreground transition-colors"
        >
          {showTemplate ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
          Copy-Ready Template
        </button>
        {showTemplate && (
          <div className="animate-fade-in space-y-2">
            <div className="rounded-xl border border-border bg-secondary/50 p-4">
              <pre className="text-sm text-foreground/80 whitespace-pre-wrap font-sans leading-relaxed">{SEED_TEMPLATE}</pre>
            </div>
            <CopyButton text={SEED_TEMPLATE} label="Copy template" />
          </div>
        )}
      </div>

      {/* ─── FULL EXAMPLE ─── */}
      <div className="space-y-3">
        <button
          onClick={() => setShowFullExample(!showFullExample)}
          className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.15em] text-muted-foreground hover:text-foreground transition-colors"
        >
          {showFullExample ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
          Full Example Seed
        </button>
        {showFullExample && (
          <div className="animate-fade-in space-y-2">
            <div className="rounded-xl border border-accent/15 bg-accent/5 p-4">
              <pre className="text-sm text-foreground/80 whitespace-pre-wrap font-sans leading-relaxed">{EXAMPLE_SEED}</pre>
            </div>
            <CopyButton text={EXAMPLE_SEED} label="Copy example" />
          </div>
        )}
      </div>

      {/* ─── TIPS ─── */}
      <div className="rounded-xl border border-border bg-card p-4 space-y-2">
        <h3 className="text-xs font-medium uppercase tracking-[0.15em] text-muted-foreground">Quick Tips</h3>
        <ul className="space-y-1.5 text-sm text-muted-foreground">
          <li className="flex items-start gap-2"><span className="text-accent mt-0.5">•</span>Always include the anchor scripture if possible.</li>
          <li className="flex items-start gap-2"><span className="text-accent mt-0.5">•</span>Explain what the message is trying to do, not just what it's about.</li>
          <li className="flex items-start gap-2"><span className="text-accent mt-0.5">•</span>Say what the message is NOT about — it sharpens the build.</li>
          <li className="flex items-start gap-2"><span className="text-accent mt-0.5">•</span>Even a few extra lines of context dramatically improve the result.</li>
        </ul>
      </div>
    </div>
  );
}
