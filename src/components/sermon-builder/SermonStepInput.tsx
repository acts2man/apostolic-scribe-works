import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

interface Props {
  topic: string;
  setTopic: (v: string) => void;
  scripture: string;
  setScripture: (v: string) => void;
  context: string;
  setContext: (v: string) => void;
}

export default function SermonStepInput({ topic, setTopic, scripture, setScripture, context, setContext }: Props) {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-xl font-semibold text-foreground mb-1">What's on your heart?</h2>
        <p className="text-muted-foreground text-sm mb-4">Enter a topic, scripture, story, or burden to build your message around.</p>
      </div>
      <div className="space-y-4">
        <div>
          <label className="text-sm font-medium text-foreground mb-1.5 block">Topic or Title</label>
          <Input value={topic} onChange={e => setTopic(e.target.value)} placeholder="e.g., Faith in the Fire" className="h-11" />
        </div>
        <div>
          <label className="text-sm font-medium text-foreground mb-1.5 block">Anchor Scripture</label>
          <Input value={scripture} onChange={e => setScripture(e.target.value)} placeholder="e.g., Daniel 3:16-18" className="h-11" />
        </div>
        <div>
          <label className="text-sm font-medium text-foreground mb-1.5 block">Additional Context <span className="text-muted-foreground font-normal">(optional)</span></label>
          <Textarea value={context} onChange={e => setContext(e.target.value)} placeholder="Any specific angle, story, or goal for this message..." rows={3} />
        </div>
      </div>
    </div>
  );
}
