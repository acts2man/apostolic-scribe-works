import { useState } from "react";
import { PenLine, Loader2, Zap, AlertCircle, ScrollText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const toneOptions = [
  { value: "revelatory", label: "Revelatory" },
  { value: "doctrinal-build", label: "Doctrinal Build" },
  { value: "exhortation", label: "Exhortation" },
  { value: "prophetic", label: "Prophetic" },
];

const goalOptions = [
  { value: "conviction", label: "Conviction" },
  { value: "restoration", label: "Restoration" },
  { value: "identity", label: "Identity" },
  { value: "deliverance", label: "Deliverance" },
  { value: "faith-activation", label: "Faith Activation" },
  { value: "spiritual-alignment", label: "Spiritual Alignment" },
  { value: "encouragement", label: "Encouragement" },
  { value: "repentance", label: "Repentance" },
  { value: "holiness", label: "Holiness" },
];

interface Props {
  onGenerate: (prompt: string) => Promise<void>;
  isGenerating: boolean;
  hasVoiceProfile: boolean;
  isVoiceProfileLoading: boolean;
}

export default function QuickBuildMode({ onGenerate, isGenerating, hasVoiceProfile, isVoiceProfileLoading }: Props) {
  const [topic, setTopic] = useState("");
  const [scripture, setScripture] = useState("");
  const [tone, setTone] = useState("revelatory");
  const [goal, setGoal] = useState("");
  const [context, setContext] = useState("");

  const handleGenerate = () => {
    const prompt = [
      topic && `Topic: ${topic}`,
      scripture && `Scripture: ${scripture}`,
      `Tone: ${tone}`,
      goal && `Goal: ${goal}`,
      context && `Burden/Context: ${context}`,
      "Use my preaching voice and style",
    ].filter(Boolean).join(". ");

    onGenerate(prompt);
  };

  return (
    <div className="glass-card p-6 md:p-8 space-y-5 animate-fade-in">
      <div className="flex items-start gap-3">
        <div className="h-10 w-10 rounded-xl bg-accent/15 flex items-center justify-center shrink-0">
          <Zap className="h-5 w-5 text-accent" />
        </div>
        <div>
          <h2 className="font-display text-lg font-semibold text-foreground tracking-tight">Quick Build</h2>
          <p className="text-muted-foreground text-sm leading-relaxed">All options in one view — always in your voice.</p>
        </div>
      </div>

      {isVoiceProfileLoading && (
        <div className="flex items-start gap-2.5 rounded-xl bg-muted/40 border border-border/40 p-4">
          <Loader2 className="h-4 w-4 animate-spin text-muted-foreground shrink-0 mt-0.5" />
          <p className="text-xs text-muted-foreground">
            Loading your preaching profile…
          </p>
        </div>
      )}

      {!isVoiceProfileLoading && !hasVoiceProfile && (
        <div className="flex items-start gap-2.5 rounded-xl bg-accent/5 border border-accent/20 p-4">
          <AlertCircle className="h-4 w-4 text-accent shrink-0 mt-0.5" />
          <p className="text-xs text-muted-foreground">
            Upload sermon transcripts to your knowledge base first. The system generates in your authentic voice — no generic fallbacks.
          </p>
        </div>
      )}

      <div className="grid md:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label className="text-sm font-medium text-foreground">Topic or Title</label>
          <Input value={topic} onChange={e => setTopic(e.target.value)} placeholder="e.g., Faith in the Fire" className="transition-shadow focus:shadow-md focus:shadow-accent/10" />
        </div>
        <div className="space-y-1.5">
          <label className="text-sm font-medium text-foreground">Anchor Scripture <span className="text-muted-foreground font-normal">(optional)</span></label>
          <Input value={scripture} onChange={e => setScripture(e.target.value)} placeholder="e.g., Daniel 3:16-18" className="transition-shadow focus:shadow-md focus:shadow-accent/10" />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label className="text-sm font-medium text-foreground">Tone</label>
          <Select value={tone} onValueChange={setTone}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {toneOptions.map(o => (
                <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <label className="text-sm font-medium text-foreground">Goal <span className="text-muted-foreground font-normal">(optional)</span></label>
          <Select value={goal} onValueChange={setGoal}>
            <SelectTrigger><SelectValue placeholder="Select goal" /></SelectTrigger>
            <SelectContent>
              {goalOptions.map(o => (
                <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-1.5">
        <label className="text-sm font-medium text-foreground">Burden / Context <span className="text-muted-foreground font-normal">(optional)</span></label>
        <Textarea placeholder="What's on your heart? Any specific angle, story, or direction..." rows={2} value={context} onChange={e => setContext(e.target.value)} className="transition-shadow focus:shadow-md focus:shadow-accent/10" />
      </div>

      <Button
        className="bg-accent text-accent-foreground hover:bg-accent/90 gap-2 px-6 shadow-md shadow-accent/20 hover:shadow-lg hover:shadow-accent/30 transition-all"
        onClick={handleGenerate}
        disabled={isGenerating || isVoiceProfileLoading || !topic.trim() || !hasVoiceProfile}
        size="lg"
      >
        {isGenerating ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            <span>Building your message…</span>
          </>
        ) : (
          <>
            <PenLine className="h-4 w-4" /> Generate Sermon
          </>
        )}
      </Button>

      {/* Generation loading overlay */}
      {isGenerating && (
        <div className="glass-card p-8 text-center space-y-4 animate-fade-in">
          <div className="relative mx-auto w-16 h-16">
            <div className="absolute inset-0 rounded-full bg-accent/20 pulse-soft" />
            <div className="absolute inset-2 rounded-full bg-accent/10 flex items-center justify-center">
              <ScrollText className="h-6 w-6 text-accent animate-pulse" />
            </div>
          </div>
          <div>
            <p className="font-display text-lg font-semibold text-foreground">Preparing your message…</p>
            <p className="text-sm text-muted-foreground mt-1">Studying scripture, structuring points, crafting language</p>
          </div>
        </div>
      )}
    </div>
  );
}
