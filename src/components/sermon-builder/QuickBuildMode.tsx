import { useState } from "react";
import { Sparkles, Loader2, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

interface Props {
  onGenerate: (prompt: string) => Promise<void>;
  isGenerating: boolean;
}

export default function QuickBuildMode({ onGenerate, isGenerating }: Props) {
  const [topic, setTopic] = useState("");
  const [scripture, setScripture] = useState("");
  const [audience, setAudience] = useState("general");
  const [tone, setTone] = useState("teaching");
  const [goal, setGoal] = useState("faith");
  const [voice, setVoice] = useState("generic");
  const [context, setContext] = useState("");

  const handleGenerate = () => {
    const prompt = [
      topic && `Topic: ${topic}`,
      scripture && `Scripture: ${scripture}`,
      `Audience: ${audience}`,
      `Tone: ${tone}`,
      `Goal: ${goal}`,
      voice === "my-voice" && "Use my preaching voice and style",
      context && `Additional context: ${context}`,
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
          <p className="text-muted-foreground text-sm leading-relaxed">All options in one view for experienced builders.</p>
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label className="text-sm font-medium text-foreground">Topic or Title</label>
          <Input value={topic} onChange={e => setTopic(e.target.value)} placeholder="e.g., Faith in the Fire" className="transition-shadow focus:shadow-md focus:shadow-accent/10" />
        </div>
        <div className="space-y-1.5">
          <label className="text-sm font-medium text-foreground">Anchor Scripture</label>
          <Input value={scripture} onChange={e => setScripture(e.target.value)} placeholder="e.g., Daniel 3:16-18" className="transition-shadow focus:shadow-md focus:shadow-accent/10" />
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="space-y-1.5">
          <label className="text-sm font-medium text-foreground">Audience</label>
          <Select value={audience} onValueChange={setAudience}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="general">General</SelectItem>
              <SelectItem value="youth">Youth</SelectItem>
              <SelectItem value="new-converts">New Converts</SelectItem>
              <SelectItem value="leaders">Leaders</SelectItem>
              <SelectItem value="evangelistic">Evangelistic</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <label className="text-sm font-medium text-foreground">Tone</label>
          <Select value={tone} onValueChange={setTone}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="teaching">Teaching</SelectItem>
              <SelectItem value="revival">Revival</SelectItem>
              <SelectItem value="evangelistic">Evangelistic</SelectItem>
              <SelectItem value="pastoral">Pastoral</SelectItem>
              <SelectItem value="prophetic">Prophetic</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <label className="text-sm font-medium text-foreground">Goal</label>
          <Select value={goal} onValueChange={setGoal}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="faith">Faith</SelectItem>
              <SelectItem value="repentance">Repentance</SelectItem>
              <SelectItem value="doctrine">Doctrine</SelectItem>
              <SelectItem value="strengthening">Strengthening</SelectItem>
              <SelectItem value="holiness">Holiness</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <label className="text-sm font-medium text-foreground">Voice</label>
          <Select value={voice} onValueChange={setVoice}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="generic">Generic</SelectItem>
              <SelectItem value="my-voice">My Voice</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-1.5">
        <label className="text-sm font-medium text-foreground">Additional Context <span className="text-muted-foreground font-normal">(optional)</span></label>
        <Textarea placeholder="Any specific angle, story, or goal..." rows={2} value={context} onChange={e => setContext(e.target.value)} className="transition-shadow focus:shadow-md focus:shadow-accent/10" />
      </div>

      <Button
        className="bg-accent text-accent-foreground hover:bg-accent/90 gap-2 px-6 shadow-md shadow-accent/20 hover:shadow-lg hover:shadow-accent/30 transition-all"
        onClick={handleGenerate}
        disabled={isGenerating || !topic.trim()}
        size="lg"
      >
        {isGenerating ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            <span>Building your message…</span>
          </>
        ) : (
          <>
            <Sparkles className="h-4 w-4" /> Generate Sermon
          </>
        )}
      </Button>

      {/* Generation loading overlay */}
      {isGenerating && (
        <div className="glass-card p-8 text-center space-y-4 animate-fade-in">
          <div className="relative mx-auto w-16 h-16">
            <div className="absolute inset-0 rounded-full bg-accent/20 pulse-soft" />
            <div className="absolute inset-2 rounded-full bg-accent/10 flex items-center justify-center">
              <Sparkles className="h-6 w-6 text-accent animate-pulse" />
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
