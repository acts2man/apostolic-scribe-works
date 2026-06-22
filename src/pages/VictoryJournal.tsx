import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import RichTextField from "@/components/ui/RichTextField";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { PenTool, ArrowLeft, Plus, Trash2 } from "lucide-react";
import { useVictoryJournal } from "@/hooks/useVictoryAssistant";
import { format } from "date-fns";
import { cn } from "@/lib/utils";

// TipTap always wraps content in block tags, so detect those rather than any
// stray "<". Anything without them is treated as a legacy plain-text entry.
const RICH_HTML_RE = /<(?:p|h[1-6]|ul|ol|blockquote|pre|hr)\b/i;

// True when the (possibly-HTML) content has any visible text.
function contentHasText(html: string): boolean {
  return html.replace(/<[^>]+>/g, "").replace(/&nbsp;/gi, "").trim().length > 0;
}

// Render-time backward compatibility: rich HTML passes through untouched; a
// legacy plain-text entry is escaped and its line breaks preserved. Storage is
// never migrated — this is purely how old entries display.
function toRenderableHtml(content: string): string {
  const c = content ?? "";
  if (RICH_HTML_RE.test(c)) return c;
  const escaped = c
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
  return `<p>${escaped.replace(/\r?\n/g, "<br>")}</p>`;
}

export default function VictoryJournal() {
  const navigate = useNavigate();
  const { entries, addEntry, deleteEntry } = useVictoryJournal();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [scriptureRef, setScriptureRef] = useState("");

  const handleAdd = async () => {
    if (!contentHasText(content)) return;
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
            <Button size="sm" className="bg-accent text-accent-foreground hover:bg-accent/90"><Plus className="h-4 w-4 mr-1" /> New Entry</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Journal Entry</DialogTitle>
            </DialogHeader>
            <div className="space-y-3">
              <Input placeholder="Title (optional)" value={title} onChange={(e) => setTitle(e.target.value)} />
              <RichTextField value={content} onChange={setContent} placeholder="Write what's on your heart…" />
              <Input placeholder="Scripture reference (optional)" value={scriptureRef} onChange={(e) => setScriptureRef(e.target.value)} />
              <Button onClick={handleAdd} disabled={!contentHasText(content) || addEntry.isPending} className="w-full bg-accent text-accent-foreground hover:bg-accent/90">
                {addEntry.isPending ? "Saving…" : "Save Entry"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {entries.length === 0 ? (
        <div className="bg-white rounded-2xl border border-accent/15 p-12 text-center shadow-sm">
          <PenTool className="h-10 w-10 text-muted-foreground/30 mx-auto mb-3" />
          <h3 className="font-display text-lg font-semibold text-charcoal-black mb-1">Your journal is empty</h3>
          <p className="text-sm text-muted-foreground">Start writing to process your spiritual walk.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {entries.map((e: any, i: number) => {
            const isGold = i % 2 !== 0;
            return (
              <div
                key={e.id}
                className={cn(
                  "relative overflow-hidden rounded-[1.75rem] border p-6 transition-all duration-300 hover:-translate-y-0.5",
                  isGold
                    ? "luxury-gradient border-charcoal-black/85 text-charcoal-black"
                    : "bg-charcoal-black border-accent/28 text-warm-white"
                )}
                style={{
                  boxShadow: isGold
                    ? "0 22px 52px -30px hsl(var(--charcoal-black) / 0.35), inset 0 1px 0 hsl(var(--warm-white) / 0.35)"
                    : "0 22px 52px -30px hsl(var(--gold) / 0.4), inset 0 1px 0 hsl(var(--warm-white) / 0.04)",
                }}
              >
                <div
                  className="pointer-events-none absolute inset-0"
                  style={{
                    background: isGold
                      ? "linear-gradient(180deg, hsl(var(--warm-white) / 0.18) 0%, transparent 100%)"
                      : "linear-gradient(180deg, transparent 0%, hsl(var(--gold) / 0.06) 100%)",
                  }}
                />
                <div className="relative flex items-start justify-between">
                  <div className="flex-1 space-y-2">
                    <h3 className={cn("font-semibold text-sm", isGold ? "text-charcoal-black" : "text-warm-white")}>{e.title || "Untitled"}</h3>
                    <p className={cn("text-[11px]", isGold ? "text-charcoal-black/50" : "text-warm-white/40")}>{format(new Date(e.created_at), "MMMM d, yyyy · h:mm a")}</p>
                    <div
                      className={cn(
                        "prose prose-sm max-w-none leading-relaxed",
                        isGold
                          ? "prose-headings:text-charcoal-black prose-p:text-charcoal-black/70 prose-strong:text-charcoal-black prose-em:text-charcoal-black/70 prose-li:text-charcoal-black/70"
                          : "prose-headings:text-warm-white prose-p:text-warm-white/60 prose-strong:text-warm-white prose-em:text-warm-white/60 prose-li:text-warm-white/60",
                      )}
                      dangerouslySetInnerHTML={{ __html: toRenderableHtml(e.content) }}
                    />
                    {e.scripture_refs?.length > 0 && (
                      <div className="flex flex-wrap gap-1 pt-1">
                        {e.scripture_refs.map((r: string, idx: number) => (
                          <span key={idx} className={cn("text-[10px] px-2 py-0.5 rounded-full border", isGold ? "border-charcoal-black/15 text-charcoal-black/60" : "border-accent/20 text-accent/70")}>{r}</span>
                        ))}
                      </div>
                    )}
                  </div>
                  <Button variant="ghost" size="icon" className={cn("h-7 w-7 shrink-0", isGold ? "text-charcoal-black/30 hover:text-destructive" : "text-warm-white/30 hover:text-destructive")} onClick={() => deleteEntry.mutateAsync(e.id)}>
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
