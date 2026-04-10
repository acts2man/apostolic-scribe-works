import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { ArrowLeft, Send, Loader2, Sun } from "lucide-react";
import { useVictoryCheckins, useVictoryAI, BATTLE_CATEGORIES, EMOTION_OPTIONS } from "@/hooks/useVictoryAssistant";
import { cn } from "@/lib/utils";

const TRIGGER_OPTIONS = [
  "Stress", "Rejection", "Conflict", "Loneliness", "Social media", "Financial pressure",
  "Failure", "Comparison", "Exhaustion", "News/world events", "Family situation", "Workplace",
];

export default function VictoryCheckin() {
  const navigate = useNavigate();
  const { addCheckin } = useVictoryCheckins();
  const { getResponse } = useVictoryAI();

  const [battleCategory, setBattleCategory] = useState("");
  const [emotions, setEmotions] = useState<string[]>([]);
  const [triggers, setTriggers] = useState<string[]>([]);
  const [feeling, setFeeling] = useState("");
  const [freeformText, setFreeformText] = useState("");
  const [scriptureRef, setScriptureRef] = useState("");
  const [prayerNeed, setPrayerNeed] = useState("");
  const [isVictory, setIsVictory] = useState(false);
  const [victoryNote, setVictoryNote] = useState("");
  const [response, setResponse] = useState<any>(null);
  const [submitting, setSubmitting] = useState(false);

  const toggleTag = (list: string[], setList: (v: string[]) => void, tag: string) => {
    setList(list.includes(tag) ? list.filter((t) => t !== tag) : [...list, tag]);
  };

  const handleSubmit = async () => {
    if (!freeformText.trim()) return;
    setSubmitting(true);
    try {
      await addCheckin.mutateAsync({
        battle_category: battleCategory || undefined,
        emotion_tags: emotions,
        trigger_tags: triggers,
        freeform_text: freeformText,
        scripture_referenced: scriptureRef ? [scriptureRef] : [],
        prayer_need: prayerNeed || undefined,
        self_reported_victory: isVictory,
        victory_note: victoryNote || undefined,
        feeling: feeling || undefined,
      });
      const res = await getResponse.mutateAsync({
        input: freeformText,
        battleCategory: battleCategory || undefined,
      });
      setResponse(res);
    } catch {
    } finally {
      setSubmitting(false);
    }
  };

  if (response) {
    return (
      <div className="max-w-[900px] mx-auto space-y-10 animate-fade-in">
        <Button variant="ghost" size="sm" onClick={() => { setResponse(null); setFreeformText(""); }}>
          <ArrowLeft className="h-4 w-4 mr-1" /> New Check-In
        </Button>
        <VictoryResponseView response={response} />
        <div className="flex gap-3 justify-center">
          <Button variant="outline" onClick={() => navigate("/victory")}>Back to Dashboard</Button>
          <Button variant="outline" onClick={() => { setResponse(null); setFreeformText(""); }}>Another Check-In</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[800px] mx-auto space-y-10">
      {/* Header */}
      <div className="text-center space-y-2 pt-4 animate-fade-in">
        <Button variant="ghost" size="sm" onClick={() => navigate("/victory")} className="mb-4">
          <ArrowLeft className="h-4 w-4 mr-1" /> Back
        </Button>
        <div className="inline-flex items-center gap-2 text-[10px] font-medium uppercase tracking-[0.2em] text-muted-foreground/50">
          <Sun className="h-3.5 w-3.5" /> Check-In
        </div>
        <h1 className="font-display text-2xl md:text-3xl font-medium text-foreground tracking-tight">
          How are you doing?
        </h1>
        <p className="text-sm text-muted-foreground max-w-sm mx-auto leading-relaxed">
          Share what's on your heart. Scripture will meet you here.
        </p>
      </div>

      {/* Main textarea — centered, immersive */}
      <div className="space-y-3 animate-fade-in-up">
        <label className="text-[10px] font-medium uppercase tracking-[0.15em] text-muted-foreground/60 block text-center">
          What are you dealing with right now?
        </label>
        <Textarea
          placeholder="Be as open as you'd like…"
          value={freeformText}
          onChange={(e) => setFreeformText(e.target.value)}
          rows={5}
          className="resize-none text-center placeholder:text-center"
        />
      </div>

      {/* Battle Category */}
      <div className="space-y-3">
        <label className="text-[10px] font-medium uppercase tracking-[0.15em] text-muted-foreground/60 block text-center">
          What area describes this?
        </label>
        <div className="flex flex-wrap justify-center gap-2">
          {BATTLE_CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setBattleCategory(battleCategory === cat ? "" : cat)}
              className={cn(
                "px-3.5 py-1.5 rounded-full text-xs border transition-all duration-200",
                battleCategory === cat
                  ? "bg-accent/10 border-accent/40 text-accent"
                  : "border-border/40 text-muted-foreground hover:border-accent/25"
              )}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Emotions */}
      <div className="space-y-3">
        <label className="text-[10px] font-medium uppercase tracking-[0.15em] text-muted-foreground/60 block text-center">
          How are you feeling?
        </label>
        <Input placeholder="In your own words (optional)" value={feeling} onChange={(e) => setFeeling(e.target.value)} className="text-center placeholder:text-center" />
        <div className="flex flex-wrap justify-center gap-2">
          {EMOTION_OPTIONS.map((em) => (
            <button
              key={em}
              onClick={() => toggleTag(emotions, setEmotions, em)}
              className={cn(
                "px-3 py-1.5 rounded-full text-xs border transition-all duration-200",
                emotions.includes(em)
                  ? "bg-accent/10 border-accent/40 text-accent"
                  : "border-border/40 text-muted-foreground hover:border-accent/25"
              )}
            >
              {em}
            </button>
          ))}
        </div>
      </div>

      {/* Triggers */}
      <div className="space-y-3">
        <label className="text-[10px] font-medium uppercase tracking-[0.15em] text-muted-foreground/60 block text-center">
          What triggered this? <span className="normal-case">(optional)</span>
        </label>
        <div className="flex flex-wrap justify-center gap-2">
          {TRIGGER_OPTIONS.map((tr) => (
            <button
              key={tr}
              onClick={() => toggleTag(triggers, setTriggers, tr)}
              className={cn(
                "px-3 py-1.5 rounded-full text-xs border transition-all duration-200",
                triggers.includes(tr)
                  ? "bg-accent/10 border-accent/40 text-accent"
                  : "border-border/40 text-muted-foreground hover:border-accent/25"
              )}
            >
              {tr}
            </button>
          ))}
        </div>
      </div>

      {/* Scripture & Prayer */}
      <div className="space-y-4 max-w-md mx-auto">
        <Input placeholder="Scripture you're standing on (optional)" value={scriptureRef} onChange={(e) => setScriptureRef(e.target.value)} className="text-center placeholder:text-center" />
        <Textarea
          placeholder="What do you need prayer for?"
          value={prayerNeed}
          onChange={(e) => setPrayerNeed(e.target.value)}
          rows={2}
          className="resize-none text-center placeholder:text-center"
        />
      </div>

      {/* Victory toggle */}
      <div className="flex items-center justify-center gap-3">
        <Switch checked={isVictory} onCheckedChange={setIsVictory} />
        <Label className="text-sm text-foreground/70">I experienced victory today</Label>
      </div>
      {isVictory && (
        <div className="max-w-md mx-auto animate-fade-in">
          <Textarea
            placeholder="Describe the victory…"
            value={victoryNote}
            onChange={(e) => setVictoryNote(e.target.value)}
            rows={2}
            className="resize-none text-center placeholder:text-center"
          />
        </div>
      )}

      {/* Submit */}
      <div className="text-center pb-8">
        <Button
          onClick={handleSubmit}
          disabled={!freeformText.trim() || submitting}
          variant="accent"
          size="lg"
          className="px-10 shadow-md shadow-accent/15"
        >
          {submitting ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Send className="h-4 w-4 mr-2" />}
          {submitting ? "Seeking Scripture…" : "Submit Check-In"}
        </Button>
      </div>
    </div>
  );
}

export function VictoryResponseView({ response }: { response: any }) {
  const sections = [
    { key: "facing", label: "What You're Facing", color: "text-accent" },
    { key: "beneathSurface", label: "Beneath the Surface", color: "text-muted-foreground" },
    { key: "victoryLooksLike", label: "What Victory Looks Like", color: "text-accent" },
    { key: "identityReminder", label: "Identity Reminder", color: "text-accent" },
  ];

  return (
    <div className="space-y-10 max-w-2xl mx-auto">
      {/* Scripture Reveals — prominent */}
      {response.scriptureReveals && (
        <div className="text-center space-y-6 py-4">
          <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-accent/70">What Scripture Reveals</p>
          {response.scriptureReveals.verses?.map((v: any, i: number) => (
            <div key={i} className="space-y-1">
              <blockquote className="font-display text-lg md:text-xl text-foreground italic leading-relaxed">
                "{v.text}"
              </blockquote>
              <p className="text-sm text-muted-foreground">— {v.reference}</p>
            </div>
          ))}
          {response.scriptureReveals.explanation && (
            <p className="text-sm text-foreground/70 leading-relaxed max-w-lg mx-auto">{response.scriptureReveals.explanation}</p>
          )}
        </div>
      )}

      <div className="w-12 h-px bg-border mx-auto" />

      {/* Content sections */}
      {sections.map(({ key, label, color }) => {
        const content = response[key];
        if (!content) return null;
        return (
          <div key={key} className="space-y-2">
            <p className={`text-[10px] font-medium uppercase tracking-[0.15em] ${color}/70`}>{label}</p>
            <p className="text-sm text-foreground/80 leading-[1.8]">{content}</p>
          </div>
        );
      })}

      {/* Next Steps */}
      {response.nextSteps?.length > 0 && (
        <div className="space-y-3">
          <p className="text-[10px] font-medium uppercase tracking-[0.15em] text-accent/70">Your Next Steps</p>
          <ol className="space-y-2">
            {response.nextSteps.map((step: string, i: number) => (
              <li key={i} className="flex items-start gap-3 text-sm text-foreground/80 leading-relaxed">
                <span className="text-[10px] font-medium text-accent/50 mt-1">{i + 1}</span>
                {step}
              </li>
            ))}
          </ol>
        </div>
      )}

      {/* Prayer Focus */}
      {response.prayerFocus && (
        <div className="text-center py-6 space-y-3 border-t border-border/30">
          <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-accent/70">Prayer Focus</p>
          <p className="font-display text-base text-foreground/80 italic leading-relaxed max-w-lg mx-auto">
            {response.prayerFocus}
          </p>
        </div>
      )}
    </div>
  );
}
