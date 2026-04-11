import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { ArrowLeft, Send, Loader2, Heart } from "lucide-react";
import { useVictoryCheckins, useVictoryAI, BATTLE_CATEGORIES, EMOTION_OPTIONS } from "@/hooks/useVictoryAssistant";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import HeroPromptScene from "@/components/ui/HeroPromptScene";
import PremiumPromptInput from "@/components/ui/premium-prompt-input";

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
    <div className="space-y-0">
      {/* ─── HERO PROMPT SCENE ─── */}
      <HeroPromptScene
        headline={<>How are you doing<span className="text-accent">?</span></>}
        subtitle="Share what's on your heart. Scripture will meet you right where you are."
        className="min-h-[420px] rounded-b-[2rem]"
      >
        <PremiumPromptInput
          saveTarget="victory"
          value={freeformText}
          onChange={setFreeformText}
          onSubmit={handleSubmit}
          placeholder="Be as open as you'd like…"
          isLoading={submitting}
          showMic={true}
        />
      </HeroPromptScene>

      {/* ─── FORM SECTIONS ─── */}
      <div className="max-w-[700px] mx-auto space-y-8 px-4 pt-10 pb-12">

        {/* Battle Category */}
        <PremiumTagSection label="What area describes this?">
          {BATTLE_CATEGORIES.map((cat) => (
            <PremiumTagPill
              key={cat}
              label={cat}
              active={battleCategory === cat}
              onClick={() => setBattleCategory(battleCategory === cat ? "" : cat)}
            />
          ))}
        </PremiumTagSection>

        {/* Emotions */}
        <PremiumTagSection label="How are you feeling?">
          <div className="w-full max-w-md mx-auto mb-3">
            <Input
              placeholder="In your own words (optional)"
              value={feeling}
              onChange={(e) => setFeeling(e.target.value)}
              className="text-center placeholder:text-center bg-charcoal-black/60 border-accent/15 text-warm-white placeholder:text-warm-white/25 focus-visible:border-accent/40 rounded-xl h-11"
            />
          </div>
          <div className="flex flex-wrap justify-center gap-2">
            {EMOTION_OPTIONS.map((em) => (
              <PremiumTagPill
                key={em}
                label={em}
                active={emotions.includes(em)}
                onClick={() => toggleTag(emotions, setEmotions, em)}
              />
            ))}
          </div>
        </PremiumTagSection>

        {/* Triggers */}
        <PremiumTagSection label="What triggered this?" sublabel="(optional)">
          {TRIGGER_OPTIONS.map((tr) => (
            <PremiumTagPill
              key={tr}
              label={tr}
              active={triggers.includes(tr)}
              onClick={() => toggleTag(triggers, setTriggers, tr)}
            />
          ))}
        </PremiumTagSection>

        {/* Scripture & Prayer */}
        <div className="space-y-4 max-w-md mx-auto">
          <Input
            placeholder="Scripture you're standing on (optional)"
            value={scriptureRef}
            onChange={(e) => setScriptureRef(e.target.value)}
            className="text-center placeholder:text-center bg-charcoal-black/60 border-accent/15 text-warm-white placeholder:text-warm-white/25 focus-visible:border-accent/40 rounded-xl h-11"
          />
          <textarea
            placeholder="What do you need prayer for?"
            value={prayerNeed}
            onChange={(e) => setPrayerNeed(e.target.value)}
            rows={3}
            className="w-full resize-none text-center placeholder:text-center bg-charcoal-black/60 border border-accent/15 text-warm-white placeholder:text-warm-white/25 focus-visible:border-accent/40 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-0"
          />
        </div>

        {/* Victory toggle */}
        <div className="flex items-center justify-center gap-3 py-2">
          <Switch checked={isVictory} onCheckedChange={setIsVictory} />
          <Label className="text-sm text-foreground/60">I experienced victory today</Label>
        </div>
        {isVictory && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} className="max-w-md mx-auto">
            <textarea
              placeholder="Describe the victory…"
              value={victoryNote}
              onChange={(e) => setVictoryNote(e.target.value)}
              rows={3}
              className="w-full resize-none text-center placeholder:text-center bg-charcoal-black/60 border border-accent/15 text-warm-white placeholder:text-warm-white/25 focus-visible:border-accent/40 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-0"
            />
          </motion.div>
        )}

        {/* Submit */}
        <div className="text-center">
          <Button
            onClick={handleSubmit}
            disabled={!freeformText.trim() || submitting}
            className="px-10 h-12 rounded-xl text-sm font-medium bg-charcoal-black text-warm-white hover:bg-charcoal-black/90 shadow-[0_8px_24px_hsl(var(--gold)/0.2)] disabled:opacity-40"
          >
            {submitting ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Send className="h-4 w-4 mr-2" />}
            {submitting ? "Seeking Scripture…" : "Submit Check-In"}
          </Button>
        </div>
      </div>
    </div>
  );
}

/* ── Premium Tag Components ── */

function PremiumTagSection({ label, sublabel, children }: { label: string; sublabel?: string; children: React.ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="relative overflow-hidden rounded-[1.75rem] bg-charcoal-black border border-accent/15 p-6 space-y-4"
      style={{ boxShadow: "0 16px 40px -20px hsl(var(--gold) / 0.15), inset 0 1px 0 hsl(var(--warm-white) / 0.04)" }}
    >
      <div className="pointer-events-none absolute inset-0" style={{ background: "linear-gradient(180deg, transparent 0%, hsl(var(--gold) / 0.04) 100%)" }} />
      <label className="relative text-[11px] font-medium uppercase tracking-[0.15em] text-accent/70 block text-center">
        {label} {sublabel && <span className="normal-case text-warm-white/30">{sublabel}</span>}
      </label>
      <div className="relative flex flex-wrap justify-center gap-2">
        {children}
      </div>
    </motion.div>
  );
}

function PremiumTagPill({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "px-4 py-2 rounded-full text-xs font-medium border transition-all duration-200",
        active
          ? "bg-accent/15 border-accent/40 text-accent shadow-[0_2px_8px_hsl(var(--gold)/0.15)]"
          : "border-warm-white/10 text-warm-white/50 hover:border-accent/25 hover:text-warm-white/70"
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
    <div className="space-y-8 max-w-2xl mx-auto">
      {response.scriptureReveals && (
        <div className="relative overflow-hidden rounded-[1.75rem] bg-charcoal-black border border-accent/20 p-8 text-center space-y-6"
          style={{ boxShadow: "0 22px 52px -30px hsl(var(--gold) / 0.3), inset 0 1px 0 hsl(var(--warm-white) / 0.04)" }}>
          <div className="pointer-events-none absolute inset-0" style={{ background: "linear-gradient(180deg, transparent 0%, hsl(var(--gold) / 0.06) 100%)" }} />
          <p className="relative text-[10px] font-medium uppercase tracking-[0.2em] text-accent/70">What Scripture Reveals</p>
          {response.scriptureReveals.verses?.map((v: any, i: number) => (
            <div key={i} className="relative space-y-1">
              <blockquote className="text-lg md:text-xl text-warm-white/80 italic leading-relaxed">"{v.text}"</blockquote>
              <p className="text-xs text-warm-white/35">— {v.reference}</p>
            </div>
          ))}
          {response.scriptureReveals.explanation && (
            <p className="relative text-sm text-warm-white/50 leading-relaxed max-w-lg mx-auto">{response.scriptureReveals.explanation}</p>
          )}
        </div>
      )}

      {sections.map(({ key, label }, i) => {
        const content = response[key];
        if (!content) return null;
        const isGold = i % 2 === 0;
        return (
          <div key={key}
            className={cn(
              "relative overflow-hidden rounded-[1.75rem] border p-6",
              isGold ? "luxury-gradient border-charcoal-black/85 text-charcoal-black" : "bg-charcoal-black border-accent/20 text-warm-white"
            )}
            style={{
              boxShadow: isGold
                ? "0 16px 40px -20px hsl(var(--charcoal-black) / 0.3), inset 0 1px 0 hsl(var(--warm-white) / 0.35)"
                : "0 16px 40px -20px hsl(var(--gold) / 0.2), inset 0 1px 0 hsl(var(--warm-white) / 0.04)",
            }}
          >
            <div className="pointer-events-none absolute inset-0" style={{ background: isGold ? "linear-gradient(180deg, hsl(var(--warm-white) / 0.18) 0%, transparent 100%)" : "linear-gradient(180deg, transparent 0%, hsl(var(--gold) / 0.04) 100%)" }} />
            <p className={cn("relative text-[10px] font-medium uppercase tracking-[0.15em] mb-2", isGold ? "text-charcoal-black/50" : "text-accent/60")}>{label}</p>
            <p className={cn("relative text-sm leading-[1.8]", isGold ? "text-charcoal-black/70" : "text-warm-white/60")}>{content}</p>
          </div>
        );
      })}

      {response.nextSteps?.length > 0 && (
        <div className="relative overflow-hidden rounded-[1.75rem] bg-charcoal-black border border-accent/20 p-6"
          style={{ boxShadow: "0 16px 40px -20px hsl(var(--gold) / 0.2), inset 0 1px 0 hsl(var(--warm-white) / 0.04)" }}>
          <div className="pointer-events-none absolute inset-0" style={{ background: "linear-gradient(180deg, transparent 0%, hsl(var(--gold) / 0.04) 100%)" }} />
          <p className="relative text-[10px] font-medium uppercase tracking-[0.15em] text-accent/60 mb-3">Your Next Steps</p>
          <ol className="relative space-y-2">
            {response.nextSteps.map((step: string, i: number) => (
              <li key={i} className="flex items-start gap-3 text-sm text-warm-white/60 leading-relaxed">
                <span className="text-[10px] font-medium text-accent/50 mt-1">{i + 1}</span>
                {step}
              </li>
            ))}
          </ol>
        </div>
      )}

      {response.prayerFocus && (
        <div className="relative overflow-hidden rounded-[1.75rem] luxury-gradient border border-charcoal-black/85 p-6 text-center"
          style={{ boxShadow: "0 16px 40px -20px hsl(var(--charcoal-black) / 0.3), inset 0 1px 0 hsl(var(--warm-white) / 0.35)" }}>
          <div className="pointer-events-none absolute inset-0" style={{ background: "linear-gradient(180deg, hsl(var(--warm-white) / 0.18) 0%, transparent 100%)" }} />
          <p className="relative text-[10px] font-medium uppercase tracking-[0.2em] text-charcoal-black/50 mb-3">Prayer Focus</p>
          <p className="relative text-base text-charcoal-black/70 italic leading-relaxed max-w-lg mx-auto">{response.prayerFocus}</p>
        </div>
      )}
    </div>
  );
}
