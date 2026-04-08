import { useState } from "react";
import { Sparkles, Loader2 } from "lucide-react";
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
    <div className="glass-card p-6 space-y-4">
      <div>
        <h2 className="font-display text-lg font-semibold text-foreground mb-1">Quick Build</h2>
        <p className="text-muted-foreground text-sm">All options in one view for experienced builders.</p>
      </div>
      <div className="grid md:grid-cols-2 gap-4">
        <div>
          <label className="text-sm font-medium text-foreground mb-1 block">Topic or Title</label>
          <Input value={topic} onChange={e => setTopic(e.target.value)} placeholder="e.g., Faith in the Fire" />
        </div>
        <div>
          <label className="text-sm font-medium text-foreground mb-1 block">Anchor Scripture</label>
          <Input value={scripture} onChange={e => setScripture(e.target.value)} placeholder="e.g., Daniel 3:16-18" />
        </div>
      </div>
      <div className="grid md:grid-cols-4 gap-4">
        <div>
          <label className="text-sm font-medium text-foreground mb-1 block">Audience</label>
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
        <div>
          <label className="text-sm font-medium text-foreground mb-1 block">Tone</label>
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
        <div>
          <label className="text-sm font-medium text-foreground mb-1 block">Goal</label>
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
        <div>
          <label className="text-sm font-medium text-foreground mb-1 block">Voice</label>
          <Select value={voice} onValueChange={setVoice}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="generic">Generic</SelectItem>
              <SelectItem value="my-voice">My Voice</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
      <div>
        <label className="text-sm font-medium text-foreground mb-1 block">Additional Context</label>
        <Textarea placeholder="Any specific angle, story, or goal..." rows={2} value={context} onChange={e => setContext(e.target.value)} />
      </div>
      <Button
        className="bg-accent text-accent-foreground hover:bg-accent/90"
        onClick={handleGenerate}
        disabled={isGenerating || !topic.trim()}
      >
        {isGenerating ? (
          <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Generating...</>
        ) : (
          <><Sparkles className="h-4 w-4 mr-2" /> Generate Sermon</>
        )}
      </Button>
    </div>
  );
}
