import { useState } from "react";
import { Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

interface Props {
  onGenerate: () => void;
}

export default function QuickBuildMode({ onGenerate }: Props) {
  const [topic, setTopic] = useState("Faith in the Fire");
  const [scripture, setScripture] = useState("Daniel 3:16-18");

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
          <Select defaultValue="general">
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
          <Select defaultValue="teaching">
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
          <Select defaultValue="faith">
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
          <Select defaultValue="generic">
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
        <Textarea placeholder="Any specific angle, story, or goal..." rows={2} />
      </div>
      <Button className="bg-accent text-accent-foreground hover:bg-accent/90" onClick={onGenerate}>
        <Sparkles className="h-4 w-4 mr-2" /> Generate Sermon
      </Button>
    </div>
  );
}
