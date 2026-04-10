import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { ArrowLeft, Send, Loader2 } from "lucide-react";
import { useVictoryCheckins, useVictoryAI, BATTLE_CATEGORIES, EMOTION_OPTIONS } from "@/hooks/useVictoryAssistant";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import WarriorVisual from "@/components/victory/WarriorVisual";
import type { WarriorState } from "@/components/victory/WarriorVisual";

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

  const warriorState: WarriorState = isVictory ? "victory" : freeformText.length > 10 ? "engaged" : "idle";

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
      <div className="max-w-[800px] mx-auto space-y-10 animate-fade-in">
        <Button variant="ghost" size="sm" onClick={() => { setResponse(null); setFreeformText(""); }}>
          <ArrowLeft className="h-4 w-4 mr-1" /> New Check-In
        </Button>
        <VictoryResponseView response={response} />
        <div className="flex gap-3 justify-center pb-8">
          <Button variant="outline" onClick={() => navigate("/victory")}>Back to Dashboard</Button>
          <Button variant="outline" onClick={() => { setResponse(null); setFreeformText(""); }}>Another Check-In</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="relative max-w-[700px] mx-auto">
      {/* Warrior — right side, mid-height, clearly visible */}
      <div className="fixed top-1/2 -translate-y-1/2 right-4 xl:right-12 w-[360px] h-[540px] pointer-events-none hidden lg:block">
        <WarriorVisual state={warriorState} height="h-full" opacity={0.9} brightness={1.1} scale={1} />
      </div>

      <div className="space-y-12 pb-12">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="text-center space-y-3 pt-6"
        >
          <Button variant="ghost" size="sm" onClick={() => navigate("/victory")} className="mb-3 text-muted-foreground/50">
            <ArrowLeft className="h-4 w-4 mr-1" /> Back
          </Button>
          <h1 className="text-2xl md:text-3xl font-bold text-foreground tracking-tight">
            How are you doing?
          </h1>
          <p className="text-sm text-muted-foreground/50 max-w-sm mx-auto leading-relaxed">
            Share what's on your heart. Scripture will meet you here.
          </p>
        </motion.div>

        {/* Main textarea */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1, duration: 0.4 }}
          className="space-y-2"
        >
          <label className="text-[10px] font-medium uppercase tracking-[0.15em] text-muted-foreground/40 block text-center">
            What are you dealing with right now?
          </label>
          <Textarea
            placeholder="Be as open as you'd like…"
            value={freeformText}
            onChange={(e) => setFreeformText(e.target.value)}
            rows={6}
            className="resize-none text-center placeholder:text-center bg-card/40 border-border/20 focus-visible:border-accent/30"
          />
        </motion.div>

        {/* Battle Category */}
        <TagSection label="What area describes this?">
          {BATTLE_CATEGORIES.map((cat) => (
            <TagPill
              key={cat}
              label={cat}
              active={battleCategory === cat}
              onClick={() => setBattleCategory(battleCategory === cat ? "" : cat)}
            />
          ))}
        </TagSection>

        {/* Emotions */}
        <TagSection label="How are you feeling?">
          <Input
            placeholder="In your own words (optional)"
            value={feeling}
            onChange={(e) => setFeeling(e.target.value)}
            className="text-center placeholder:text-center bg-card/40 border-border/20 focus-visible:border-accent/30 mb-3"
          />
          <div className="flex flex-wrap justify-center gap-2">
            {EMOTION_OPTIONS.map((em) => (
              <TagPill
                key={em}
                label={em}
                active={emotions.includes(em)}
                onClick={() => toggleTag(emotions, setEmotions, em)}
              />
            ))}
          </div>
        </TagSection>

        {/* Triggers */}
        <TagSection label="What triggered this?" sublabel="(optional)">
          {TRIGGER_OPTIONS.map((tr) => (
            <TagPill
              key={tr}
              label={tr}
              active={triggers.includes(tr)}
              onClick={() => toggleTag(triggers, setTriggers, tr)}
            />
          ))}
        </TagSection>

        {/* Scripture & Prayer */}
        <div className="space-y-5 max-w-md mx-auto">
          <Input
            placeholder="Scripture you're standing on (optional)"
            value={scriptureRef}
            onChange={(e) => setScriptureRef(e.target.value)}
            className="text-center placeholder:text-center bg-card/40 border-border/20 focus-visible:border-accent/30"
          />
          <Textarea
            placeholder="What do you need prayer for?"
            value={prayerNeed}
            onChange={(e) => setPrayerNeed(e.target.value)}
            rows={3}
            className="resize-none text-center placeholder:text-center bg-card/40 border-border/20 focus-visible:border-accent/30"
          />
        </div>

        {/* Victory toggle */}
        <div className="flex items-center justify-center gap-3">
          <Switch checked={isVictory} onCheckedChange={setIsVictory} />
          <Label className="text-sm text-foreground/60">I experienced victory today</Label>
        </div>
        {isVictory && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            className="max-w-md mx-auto"
          >
            <Textarea
              placeholder="Describe the victory…"
              value={victoryNote}
              onChange={(e) => setVictoryNote(e.target.value)}
              rows={3}
              className="resize-none text-center placeholder:text-center bg-card/40 border-border/20 focus-visible:border-accent/30"
            />
          </motion.div>
        )}

        {/* Submit */}
        <div className="text-center">
          <Button
            onClick={handleSubmit}
            disabled={!freeformText.trim() || submitting}
            className={cn(
              "px-10 h-12 rounded-xl text-sm font-medium transition-all duration-200",
              "bg-foreground text-background hover:bg-foreground/90",
              "disabled:bg-muted/50 disabled:text-muted-foreground"
            )}
          >
            {submitting ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Send className="h-4 w-4 mr-2" />}
            {submitting ? "Seeking Scripture…" : "Submit Check-In"}
          </Button>
        </div>
      </div>
    </div>
  );
}

/* ── Helper components ── */

function TagSection({ label, sublabel, children }: { label: string; sublabel?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-3">
      <label className="text-[10px] font-medium uppercase tracking-[0.15em] text-muted-foreground/40 block text-center">
        {label} {sublabel && <span className="normal-case">{sublabel}</span>}
      </label>
      <div className="flex flex-wrap justify-center gap-2">
        {children}
      </div>
    </div>
  );
}

function TagPill({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "px-3.5 py-1.5 rounded-full text-xs border transition-all duration-200",
        active
          ? "bg-accent/10 border-accent/30 text-accent"
          : "border-border/20 text-muted-foreground/60 hover:border-accent/20 hover:text-foreground/70"
      )}
    >
      {label}
    </button>
  );
}

export function VictoryResponseView({ response }: { response: any }) {
  const sections = [
    { key: "facing", label: "What You're Facing" },
    { key: "beneathSurface", label: "Beneath the Surface" },
    { key: "victoryLooksLike", label: "What Victory Looks Like" },
    { key: "identityReminder", label: "Identity Reminder" },
  ];

  return (
    <div className="space-y-12 max-w-2xl mx-auto">
      {response.scriptureReveals && (
        <div className="text-center space-y-6 py-4">
          <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-accent/60">What Scripture Reveals</p>
          {response.scriptureReveals.verses?.map((v: any, i: number) => (
            <div key={i} className="space-y-1">
              <blockquote className="text-lg md:text-xl text-foreground/80 italic leading-relaxed">
                "{v.text}"
              </blockquote>
              <p className="text-xs text-muted-foreground/50">— {v.reference}</p>
            </div>
          ))}
          {response.scriptureReveals.explanation && (
            <p className="text-sm text-foreground/60 leading-relaxed max-w-lg mx-auto">{response.scriptureReveals.explanation}</p>
          )}
        </div>
      )}

      <div className="w-12 h-px bg-border/30 mx-auto" />

      {sections.map(({ key, label }) => {
        const content = response[key];
        if (!content) return null;
        return (
          <div key={key} className="space-y-2">
            <p className="text-[10px] font-medium uppercase tracking-[0.15em] text-muted-foreground/40">{label}</p>
            <p className="text-sm text-foreground/70 leading-[1.8]">{content}</p>
          </div>
        );
      })}

      {response.nextSteps?.length > 0 && (
        <div className="space-y-3">
          <p className="text-[10px] font-medium uppercase tracking-[0.15em] text-accent/50">Your Next Steps</p>
          <ol className="space-y-2">
            {response.nextSteps.map((step: string, i: number) => (
              <li key={i} className="flex items-start gap-3 text-sm text-foreground/70 leading-relaxed">
                <span className="text-[10px] font-medium text-accent/40 mt-1">{i + 1}</span>
                {step}
              </li>
            ))}
          </ol>
        </div>
      )}

      {response.prayerFocus && (
        <div className="text-center py-6 space-y-3 border-t border-border/15">
          <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-accent/50">Prayer Focus</p>
          <p className="text-base text-foreground/70 italic leading-relaxed max-w-lg mx-auto">
            {response.prayerFocus}
          </p>
        </div>
      )}
    </div>
  );
}
