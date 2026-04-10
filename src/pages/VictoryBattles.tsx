import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Slider } from "@/components/ui/slider";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Plus, ArrowLeft, CheckCircle2, Sun } from "lucide-react";
import { useVictoryBattles, BATTLE_CATEGORIES } from "@/hooks/useVictoryAssistant";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import WarriorVisual from "@/components/victory/WarriorVisual";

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
    setNewCategory("");
    setNewIntensity([5]);
    setNewNotes("");
    setDialogOpen(false);
  };

  const handleResolve = async (id: string) => {
    await updateBattle.mutateAsync({ id, status: "resolved", resolved_at: new Date().toISOString() });
  };

  return (
    <div className="relative max-w-[1000px] mx-auto space-y-10">
      {/* Warrior — right side, mid-height, angled toward center */}
      <div className="fixed top-1/2 -translate-y-1/2 right-4 xl:right-12 w-[300px] h-[480px] pointer-events-none hidden lg:block">
        <WarriorVisual state={activeBattles.length > 0 ? "engaged" : "idle"} height="h-full" opacity={0.7} />
      </div>

      {/* Header */}
      <div className="text-center space-y-2 pt-4 animate-fade-in">
        <Button variant="ghost" size="sm" onClick={() => navigate("/victory")} className="mb-4">
          <ArrowLeft className="h-4 w-4 mr-1" /> Back
        </Button>
        <div className="inline-flex items-center gap-2 text-[10px] font-medium uppercase tracking-[0.2em] text-muted-foreground/50">
          <Sun className="h-3.5 w-3.5" /> Battles
        </div>
        <h1 className="font-display text-2xl md:text-3xl font-medium text-foreground tracking-tight">
          Current Battles
        </h1>
        <p className="text-sm text-muted-foreground max-w-sm mx-auto leading-relaxed">
          Track and overcome what you're facing.
        </p>
      </div>

      <div className="flex justify-center">
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button variant="accent" size="sm" className="gap-1.5"><Plus className="h-4 w-4" /> Track Battle</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Track a New Battle</DialogTitle>
            </DialogHeader>
            <div className="space-y-5">
              <div className="space-y-2">
                <label className="text-[10px] font-medium uppercase tracking-[0.15em] text-muted-foreground/60">Category</label>
                <div className="flex flex-wrap gap-2">
                  {BATTLE_CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      onClick={() => setNewCategory(cat)}
                      className={cn(
                        "px-3 py-1.5 rounded-full text-xs border transition-all duration-200",
                        newCategory === cat
                          ? "bg-accent/10 border-accent/40 text-accent"
                          : "border-border/40 text-muted-foreground hover:border-accent/25"
                      )}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-medium uppercase tracking-[0.15em] text-muted-foreground/60">Intensity: {newIntensity[0]}/10</label>
                <Slider value={newIntensity} onValueChange={setNewIntensity} min={1} max={10} step={1} />
              </div>
              <Textarea placeholder="Notes (optional)" value={newNotes} onChange={(e) => setNewNotes(e.target.value)} rows={2} />
              <Button onClick={handleAdd} disabled={!newCategory || addBattle.isPending} variant="accent" className="w-full">
                {addBattle.isPending ? "Saving…" : "Track This Battle"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <Tabs defaultValue="active" className="space-y-6">
        <TabsList className="mx-auto flex w-fit">
          <TabsTrigger value="active">Active ({activeBattles.length})</TabsTrigger>
          <TabsTrigger value="resolved">Resolved ({resolvedBattles.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="active" className="space-y-3">
          {activeBattles.length === 0 ? (
            <div className="surface-sunken p-12 text-center rounded-2xl">
              <p className="text-sm text-muted-foreground/60">No active battles tracked. Click "Track Battle" to begin.</p>
            </div>
          ) : (
            activeBattles.map((b: any) => (
              <div key={b.id} className="flex items-center justify-between p-5 rounded-2xl border border-border/30 bg-card/50">
                <div className="space-y-1">
                  <div className="flex items-center gap-2.5">
                    <span className="font-medium text-sm text-foreground">{b.category}</span>
                    <span className="text-[10px] text-destructive/70 bg-destructive/10 px-2 py-0.5 rounded-full">{b.intensity}/10</span>
                  </div>
                  {b.notes && <p className="text-xs text-muted-foreground/60">{b.notes}</p>}
                  <p className="text-[10px] text-muted-foreground/40">Since {format(new Date(b.started_at), "MMM d, yyyy")}</p>
                </div>
                <Button variant="outline" size="sm" onClick={() => handleResolve(b.id)} className="gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5" /> Resolved
                </Button>
              </div>
            ))
          )}
        </TabsContent>

        <TabsContent value="resolved" className="space-y-3">
          {resolvedBattles.length === 0 ? (
            <div className="surface-sunken p-12 text-center rounded-2xl">
              <p className="text-sm text-muted-foreground/60">No resolved battles yet. Keep pressing forward.</p>
            </div>
          ) : (
            resolvedBattles.map((b: any) => (
              <div key={b.id} className="flex items-center justify-between p-5 rounded-2xl border border-accent/15 bg-accent/5">
                <div className="space-y-1">
                  <span className="font-medium text-sm text-foreground">{b.category}</span>
                  <p className="text-[10px] text-muted-foreground/50">
                    {format(new Date(b.started_at), "MMM d")} → {b.resolved_at ? format(new Date(b.resolved_at), "MMM d, yyyy") : ""}
                  </p>
                </div>
                <Badge variant="accent" className="text-[10px]">Victory</Badge>
              </div>
            ))
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
