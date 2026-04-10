import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Heart, ArrowLeft, Send, Loader2 } from "lucide-react";
import { useVictoryCheckins, useVictoryAI, BATTLE_CATEGORIES, EMOTION_OPTIONS } from "@/hooks/useVictoryAssistant";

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

      // Get AI response
      const res = await getResponse.mutateAsync({
        input: freeformText,
        battleCategory: battleCategory || undefined,
      });
      setResponse(res);
    } catch {
      // error toast already handled
    } finally {
      setSubmitting(false);
    }
  };

  if (response) {
    return (
      <div className="space-y-8 max-w-[1200px] mx-auto">
        <Button variant="ghost" size="sm" onClick={() => { setResponse(null); setFreeformText(""); }} className="mb-2">
          <ArrowLeft className="h-4 w-4 mr-1" /> New Check-In
        </Button>

        <VictoryResponseView response={response} />

        <div className="flex gap-3">
          <Button variant="outline" onClick={() => navigate("/victory")}>Back to Dashboard</Button>
          <Button variant="outline" onClick={() => { setResponse(null); setFreeformText(""); }}>Another Check-In</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 max-w-[1000px] mx-auto">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => navigate("/victory")}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <h1 className="font-display text-xl font-bold flex items-center gap-2">
            <Heart className="h-5 w-5 text-accent" /> Victory Check-In
          </h1>
          <p className="text-sm text-muted-foreground">Share what you're facing. Scripture will meet you here.</p>
        </div>
      </div>

      {/* What are you facing */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">What are you dealing with right now?</CardTitle>
        </CardHeader>
        <CardContent>
          <Textarea
            placeholder="Describe what you're going through — be as open as you'd like…"
            value={freeformText}
            onChange={(e) => setFreeformText(e.target.value)}
            rows={4}
            className="resize-none"
          />
        </CardContent>
      </Card>

      {/* Battle Category */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">What area best describes this battle?</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-1.5">
            {BATTLE_CATEGORIES.map((cat) => (
              <Badge
                key={cat}
                variant={battleCategory === cat ? "default" : "outline"}
                className="cursor-pointer text-xs"
                onClick={() => setBattleCategory(battleCategory === cat ? "" : cat)}
              >
                {cat}
              </Badge>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Emotions */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">How are you feeling?</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <Input placeholder="Describe in your own words (optional)" value={feeling} onChange={(e) => setFeeling(e.target.value)} />
          <div className="flex flex-wrap gap-1.5">
            {EMOTION_OPTIONS.map((em) => (
              <Badge
                key={em}
                variant={emotions.includes(em) ? "default" : "outline"}
                className="cursor-pointer text-xs"
                onClick={() => toggleTag(emotions, setEmotions, em)}
              >
                {em}
              </Badge>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Triggers */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">What triggered this? (optional)</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-1.5">
            {TRIGGER_OPTIONS.map((tr) => (
              <Badge
                key={tr}
                variant={triggers.includes(tr) ? "default" : "outline"}
                className="cursor-pointer text-xs"
                onClick={() => toggleTag(triggers, setTriggers, tr)}
              >
                {tr}
              </Badge>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Scripture & Prayer */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">Scripture you're standing on (optional)</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <Input placeholder="e.g. Philippians 4:6-7" value={scriptureRef} onChange={(e) => setScriptureRef(e.target.value)} />
          <div>
            <Label className="text-sm text-muted-foreground">What do you need prayer for?</Label>
            <Textarea
              placeholder="Share your prayer need…"
              value={prayerNeed}
              onChange={(e) => setPrayerNeed(e.target.value)}
              rows={2}
              className="resize-none mt-1"
            />
          </div>
        </CardContent>
      </Card>

      {/* Victory */}
      <Card>
        <CardContent className="pt-5 space-y-3">
          <div className="flex items-center gap-3">
            <Switch checked={isVictory} onCheckedChange={setIsVictory} />
            <Label className="text-sm">I experienced victory today</Label>
          </div>
          {isVictory && (
            <Textarea
              placeholder="Describe the victory…"
              value={victoryNote}
              onChange={(e) => setVictoryNote(e.target.value)}
              rows={2}
              className="resize-none"
            />
          )}
        </CardContent>
      </Card>

      <Button onClick={handleSubmit} disabled={!freeformText.trim() || submitting} className="w-full">
        {submitting ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Send className="h-4 w-4 mr-2" />}
        {submitting ? "Seeking Scripture…" : "Submit Check-In"}
      </Button>
    </div>
  );
}

export function VictoryResponseView({ response }: { response: any }) {
  return (
    <div className="space-y-5">
      {/* What You're Facing */}
      {response.facing && (
        <Card className="border-l-4 border-l-accent">
          <CardContent className="pt-5">
            <h3 className="text-xs uppercase tracking-widest text-accent font-semibold mb-2">What You're Facing</h3>
            <p className="text-sm text-foreground/90 leading-relaxed">{response.facing}</p>
          </CardContent>
        </Card>
      )}

      {/* What Scripture Reveals */}
      {response.scriptureReveals && (
        <Card className="border-l-4 border-l-primary">
          <CardContent className="pt-5">
            <h3 className="text-xs uppercase tracking-widest text-primary font-semibold mb-2">What Scripture Reveals</h3>
            {response.scriptureReveals.verses?.map((v: any, i: number) => (
              <blockquote key={i} className="border-l-2 border-muted pl-3 mb-2">
                <p className="text-sm italic text-foreground/80">"{v.text}"</p>
                <p className="text-xs text-muted-foreground font-medium mt-0.5">— {v.reference}</p>
              </blockquote>
            ))}
            <p className="text-sm text-foreground/80 mt-3 leading-relaxed">{response.scriptureReveals.explanation}</p>
          </CardContent>
        </Card>
      )}

      {/* Beneath the Surface */}
      {response.beneathSurface && (
        <Card>
          <CardContent className="pt-5">
            <h3 className="text-xs uppercase tracking-widest text-muted-foreground font-semibold mb-2">What May Be Happening Beneath the Surface</h3>
            <p className="text-sm text-foreground/80 leading-relaxed">{response.beneathSurface}</p>
          </CardContent>
        </Card>
      )}

      {/* Victory Looks Like */}
      {response.victoryLooksLike && (
        <Card>
          <CardContent className="pt-5">
            <h3 className="text-xs uppercase tracking-widest text-green-600 font-semibold mb-2">What Victory Looks Like Here</h3>
            <p className="text-sm text-foreground/80 leading-relaxed">{response.victoryLooksLike}</p>
          </CardContent>
        </Card>
      )}

      {/* Next Steps */}
      {response.nextSteps?.length > 0 && (
        <Card>
          <CardContent className="pt-5">
            <h3 className="text-xs uppercase tracking-widest text-accent font-semibold mb-2">Your Next Steps</h3>
            <ol className="list-decimal list-inside space-y-1.5">
              {response.nextSteps.map((step: string, i: number) => (
                <li key={i} className="text-sm text-foreground/80">{step}</li>
              ))}
            </ol>
          </CardContent>
        </Card>
      )}

      {/* Prayer Focus */}
      {response.prayerFocus && (
        <Card className="border-l-4 border-l-accent/50">
          <CardContent className="pt-5">
            <h3 className="text-xs uppercase tracking-widest text-accent font-semibold mb-2">Prayer Focus</h3>
            <p className="text-sm text-foreground/80 leading-relaxed italic">{response.prayerFocus}</p>
          </CardContent>
        </Card>
      )}

      {/* Identity Reminder */}
      {response.identityReminder && (
        <Card className="bg-accent/5 border-accent/20">
          <CardContent className="pt-5">
            <h3 className="text-xs uppercase tracking-widest text-accent font-semibold mb-2">Identity Reminder</h3>
            <p className="text-sm text-foreground/90 leading-relaxed font-medium">{response.identityReminder}</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
