import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { BookOpen, Save, Loader2 } from "lucide-react";

interface SaveRecordingDialogProps {
  open: boolean;
  onSave: (title: string, tags: string[]) => Promise<void>;
  onCancel: () => void;
  targetLabel?: string;
}

export default function SaveRecordingDialog({ open, onSave, onCancel, targetLabel = "Knowledge Base" }: SaveRecordingDialogProps) {
  const [title, setTitle] = useState("");
  const [tagsInput, setTagsInput] = useState("");
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    const tags = tagsInput
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);
    await onSave(title || "Voice Recording", tags);
    setSaving(false);
    setTitle("");
    setTagsInput("");
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onCancel()}>
      <DialogContent className="bg-charcoal-black border-warm-white/10 max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-warm-white">
            <BookOpen className="w-5 h-5 text-accent" />
            Save to {targetLabel}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <div className="space-y-2">
            <Label className="text-warm-white/70 text-xs">Title</Label>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Sermon notes on faith"
              className="bg-warm-white/[0.04] border-warm-white/10 text-warm-white placeholder:text-warm-white/25"
            />
          </div>

          <div className="space-y-2">
            <Label className="text-warm-white/70 text-xs">Tags (comma-separated)</Label>
            <Input
              value={tagsInput}
              onChange={(e) => setTagsInput(e.target.value)}
              placeholder="e.g. faith, healing, prayer"
              className="bg-warm-white/[0.04] border-warm-white/10 text-warm-white placeholder:text-warm-white/25"
            />
          </div>

          <p className="text-[11px] text-warm-white/30">
            Your recording will be transcribed and saved to your {targetLabel} for future reference.
          </p>
        </div>

        <DialogFooter className="gap-2">
          <Button variant="ghost" onClick={onCancel} disabled={saving} className="text-warm-white/50">
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={saving} className="bg-accent text-accent-foreground">
            {saving ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin mr-2" />
                Saving…
              </>
            ) : (
              <>
                <Save className="w-4 h-4 mr-2" />
                Save Recording
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
