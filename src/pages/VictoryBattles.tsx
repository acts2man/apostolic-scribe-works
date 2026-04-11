import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Slider } from "@/components/ui/slider";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Plus, CheckCircle2, Swords } from "lucide-react";
import { useVictoryBattles, BATTLE_CATEGORIES } from "@/hooks/useVictoryAssistant";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import VictoryHero from "@/components/victory/VictoryHero";

export default function VictoryBattles() {
  const navigate = useNavigate();
  const { activeBattles, resolvedBattles, addBattle, updateBattle } = useVictoryBattles();
  const [newCategory, setNewCategory] = useState("");
  const [newIntensity, setNewIntensity] = useState([5]);
  const [newNotes, setNewNotes] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);

  const handleAdd = async () => {
    if (!newCategory) return;
    await addBattle.mutateAsync({ category: newCategory, intensity: newIntensity[0], notes: newNotes || undefined });
    setNewCategory(""); setNewIntensity([5]); setNewNotes(""); setDialogOpen(false);
  };

  const handleResolve = async (id: string) => {
    await updateBattle.mutateAsync({ id, status: "resolved", resolved_at: new Date().toISOString() });
  };

  return (
    <div className="max-w-[1200px] mx-auto space-y-12">
      <div className="pt-4">
        <VictoryHero
          title="Current Battles"
          subtitle="Track and overcome what you're facing."
          warriorState={activeBattles.length > 0 ? "engaged" : "idle"}
          onBack={() => navigate("/victory")}
          warriorHeight="h-[380px]"
          brightness={1.1}
          scale={1}
          cta={
            <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
              <DialogTrigger asChild>
                <Button className="bg-charcoal-black text-warm-white border border-accent/20 hover:bg-accent/10 gap-1.5 shadow-[0_4px_16px_hsl(var(--gold)/0.15)]">
                  <Plus className="h-4 w-4" /> Track Battle
                </Button>
              </DialogTrigger>
              <DialogContent className="bg-charcoal-black border-accent/20 text-warm-white">
                <DialogHeader>
                  <DialogTitle className="text-warm-white">Track a New Battle</DialogTitle>
                </DialogHeader>
                <div className="space-y-5">
                  <div className="space-y-2">
                    <label className="text-[10px] font-medium uppercase tracking-[0.15em] text-accent/60">Category</label>
                    <div className="flex flex-wrap gap-2">
                      {BATTLE_CATEGORIES.map((cat) => (
                        <button key={cat} onClick={() => setNewCategory(cat)}
                          className={cn(
                            "px-3.5 py-1.5 rounded-full text-xs font-medium border transition-all duration-200",
                            newCategory === cat
                              ? "bg-accent/15 border-accent/40 text-accent"
                              : "border-warm-white/10 text-warm-white/40 hover:border-accent/25"
                          )}
                        >{cat}</button>
                      ))}
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-medium uppercase tracking-[0.15em] text-accent/60">Intensity: {newIntensity[0]}/10</label>
                    <Slider value={newIntensity} onValueChange={setNewIntensity} min={1} max={10} step={1} />
                  </div>
                  <Textarea placeholder="Notes (optional)" value={newNotes} onChange={(e) => setNewNotes(e.target.value)} rows={2}
                    className="bg-charcoal-black/60 border-accent/15 text-warm-white placeholder:text-warm-white/25" />
                  <Button onClick={handleAdd} disabled={!newCategory || addBattle.isPending}
                    className="w-full bg-accent text-accent-foreground hover:bg-accent/90">
                    {addBattle.isPending ? "Saving…" : "Track This Battle"}
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          }
        />
      </div>

      <Tabs defaultValue="active" className="space-y-6">
        <TabsList className="mx-auto flex w-fit bg-charcoal-black/80 border border-accent/15">
          <TabsTrigger value="active" className="data-[state=active]:bg-accent/15 data-[state=active]:text-accent">Active ({activeBattles.length})</TabsTrigger>
          <TabsTrigger value="resolved" className="data-[state=active]:bg-accent/15 data-[state=active]:text-accent">Resolved ({resolvedBattles.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="active" className="space-y-3">
          {activeBattles.length === 0 ? (
            <div className="relative overflow-hidden rounded-[1.75rem] bg-charcoal-black border border-accent/15 p-12 text-center"
              style={{ boxShadow: "0 16px 40px -20px hsl(var(--gold) / 0.12)" }}>
              <Swords className="h-10 w-10 text-accent/20 mx-auto mb-3" />
              <p className="text-sm text-warm-white/40">No active battles tracked. Click "Track Battle" to begin.</p>
            </div>
          ) : (
            activeBattles.map((b: any, i: number) => {
              const isGold = i % 2 !== 0;
              return (
                <div key={b.id}
                  className={cn(
                    "relative overflow-hidden rounded-[1.75rem] border p-5 transition-all duration-300 hover:-translate-y-0.5",
                    isGold ? "luxury-gradient border-charcoal-black/85 text-charcoal-black" : "bg-charcoal-black border-accent/20 text-warm-white"
                  )}
                  style={{
                    boxShadow: isGold
                      ? "0 16px 40px -20px hsl(var(--charcoal-black) / 0.3), inset 0 1px 0 hsl(var(--warm-white) / 0.35)"
                      : "0 16px 40px -20px hsl(var(--gold) / 0.2), inset 0 1px 0 hsl(var(--warm-white) / 0.04)",
                  }}
                >
                  <div className="pointer-events-none absolute inset-0" style={{ background: isGold ? "linear-gradient(180deg, hsl(var(--warm-white) / 0.18) 0%, transparent 100%)" : "linear-gradient(180deg, transparent 0%, hsl(var(--gold) / 0.04) 100%)" }} />
                  <div className="relative flex items-center justify-between">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2.5">
                        <Swords className={cn("h-4 w-4", isGold ? "text-charcoal-black/40" : "text-destructive/60")} />
                        <span className="font-medium text-sm">{b.category}</span>
                        <span className={cn("text-[10px] px-2 py-0.5 rounded-full", isGold ? "bg-charcoal-black/10 text-charcoal-black/60" : "bg-destructive/10 text-destructive/70")}>{b.intensity}/10</span>
                      </div>
                      {b.notes && <p className={cn("text-xs", isGold ? "text-charcoal-black/50" : "text-warm-white/40")}>{b.notes}</p>}
                      <p className={cn("text-[10px]", isGold ? "text-charcoal-black/35" : "text-warm-white/25")}>Since {format(new Date(b.started_at), "MMM d, yyyy")}</p>
                    </div>
                    <Button variant="outline" size="sm" onClick={() => handleResolve(b.id)}
                      className={cn("gap-1.5", isGold ? "border-charcoal-black/20 text-charcoal-black hover:bg-charcoal-black/5" : "border-accent/20 text-accent hover:bg-accent/10")}>
                      <CheckCircle2 className="h-3.5 w-3.5" /> Resolved
                    </Button>
                  </div>
                </div>
              );
            })
          )}
        </TabsContent>

        <TabsContent value="resolved" className="space-y-3">
          {resolvedBattles.length === 0 ? (
            <div className="relative overflow-hidden rounded-[1.75rem] bg-charcoal-black border border-accent/15 p-12 text-center"
              style={{ boxShadow: "0 16px 40px -20px hsl(var(--gold) / 0.12)" }}>
              <p className="text-sm text-warm-white/40">No resolved battles yet. Keep pressing forward.</p>
            </div>
          ) : (
            resolvedBattles.map((b: any, i: number) => {
              const isGold = i % 2 === 0;
              return (
                <div key={b.id}
                  className={cn(
                    "relative overflow-hidden rounded-[1.75rem] border p-5",
                    isGold ? "luxury-gradient border-charcoal-black/85 text-charcoal-black" : "bg-charcoal-black border-accent/20 text-warm-white"
                  )}
                  style={{
                    boxShadow: isGold
                      ? "0 16px 40px -20px hsl(var(--charcoal-black) / 0.3), inset 0 1px 0 hsl(var(--warm-white) / 0.35)"
                      : "0 16px 40px -20px hsl(var(--gold) / 0.2), inset 0 1px 0 hsl(var(--warm-white) / 0.04)",
                  }}
                >
                  <div className="pointer-events-none absolute inset-0" style={{ background: isGold ? "linear-gradient(180deg, hsl(var(--warm-white) / 0.18) 0%, transparent 100%)" : "linear-gradient(180deg, transparent 0%, hsl(var(--gold) / 0.04) 100%)" }} />
                  <div className="relative flex items-center justify-between">
                    <div className="space-y-1">
                      <span className="font-medium text-sm">{b.category}</span>
                      <p className={cn("text-[10px]", isGold ? "text-charcoal-black/40" : "text-warm-white/30")}>
                        {format(new Date(b.started_at), "MMM d")} → {b.resolved_at ? format(new Date(b.resolved_at), "MMM d, yyyy") : ""}
                      </p>
                    </div>
                    <span className="text-[10px] px-2.5 py-1 rounded-full bg-accent/15 border border-accent/25 text-accent font-medium">Victory</span>
                  </div>
                </div>
              );
            })
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
