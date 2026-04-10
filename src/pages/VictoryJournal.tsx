import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { PenTool, ArrowLeft, Plus, Trash2 } from "lucide-react";
import { useVictoryJournal } from "@/hooks/useVictoryAssistant";
import { format } from "date-fns";

export default function VictoryJournal() {
  const navigate = useNavigate();
  const { entries, addEntry, deleteEntry } = useVictoryJournal();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [scriptureRef, setScriptureRef] = useState("");

  const handleAdd = async () => {
    if (!content.trim()) return;
    await addEntry.mutateAsync({
      title: title || "Untitled Entry",
      content,
      scripture_refs: scriptureRef ? [scriptureRef] : [],
    });
    setTitle("");
    setContent("");
    setScriptureRef("");
    setDialogOpen(false);
  };

  return (
    <div className="max-w-[1200px] mx-auto space-y-8">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate("/victory")}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="font-display text-xl font-bold flex items-center gap-2">
              <PenTool className="h-5 w-5 text-accent" /> Victory Journal
            </h1>
            <p className="text-sm text-muted-foreground">Process your walk with God through writing.</p>
          </div>
        </div>

        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button size="sm"><Plus className="h-4 w-4 mr-1" /> New Entry</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Journal Entry</DialogTitle>
            </DialogHeader>
            <div className="space-y-3">
              <Input placeholder="Title (optional)" value={title} onChange={(e) => setTitle(e.target.value)} />
              <Textarea placeholder="Write what's on your heart…" value={content} onChange={(e) => setContent(e.target.value)} rows={6} />
              <Input placeholder="Scripture reference (optional)" value={scriptureRef} onChange={(e) => setScriptureRef(e.target.value)} />
              <Button onClick={handleAdd} disabled={!content.trim() || addEntry.isPending} className="w-full">
                {addEntry.isPending ? "Saving…" : "Save Entry"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {entries.length === 0 ? (
        <Card><CardContent className="py-12 text-center text-sm text-muted-foreground">Your journal is empty. Start writing to process your spiritual walk.</CardContent></Card>
      ) : (
        <div className="space-y-3">
          {entries.map((e: any) => (
            <Card key={e.id}>
              <CardContent className="pt-5 space-y-2">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-medium text-sm">{e.title || "Untitled"}</h3>
                    <p className="text-xs text-muted-foreground">{format(new Date(e.created_at), "MMMM d, yyyy · h:mm a")}</p>
                  </div>
                  <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground" onClick={() => deleteEntry.mutateAsync(e.id)}>
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
                <p className="text-sm text-foreground/80 whitespace-pre-line">{e.content}</p>
                {e.scripture_refs?.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {e.scripture_refs.map((r: string, i: number) => (
                      <Badge key={i} variant="outline" className="text-[10px]">{r}</Badge>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
