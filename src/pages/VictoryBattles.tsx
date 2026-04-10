import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Slider } from "@/components/ui/slider";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Swords, Plus, ArrowLeft, Shield, CheckCircle2 } from "lucide-react";
import { useVictoryBattles, BATTLE_CATEGORIES } from "@/hooks/useVictoryAssistant";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { format } from "date-fns";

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
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate("/victory")}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="font-display text-xl font-bold flex items-center gap-2">
              <Swords className="h-5 w-5 text-destructive" /> Current Battles
            </h1>
            <p className="text-sm text-muted-foreground">Track and overcome the battles you're facing.</p>
          </div>
        </div>

        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button size="sm"><Plus className="h-4 w-4 mr-1" /> Track Battle</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Track a New Battle</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <p className="text-sm font-medium mb-2">Select category</p>
                <div className="flex flex-wrap gap-1.5 max-h-40 overflow-y-auto">
                  {BATTLE_CATEGORIES.map((cat) => (
                    <Badge key={cat} variant={newCategory === cat ? "default" : "outline"} className="cursor-pointer text-xs" onClick={() => setNewCategory(cat)}>
                      {cat}
                    </Badge>
                  ))}
                </div>
              </div>
              <div>
                <p className="text-sm font-medium mb-2">Intensity: {newIntensity[0]}/10</p>
                <Slider value={newIntensity} onValueChange={setNewIntensity} min={1} max={10} step={1} />
              </div>
              <Textarea placeholder="Notes (optional)" value={newNotes} onChange={(e) => setNewNotes(e.target.value)} rows={2} />
              <Button onClick={handleAdd} disabled={!newCategory || addBattle.isPending} className="w-full">
                {addBattle.isPending ? "Saving…" : "Track This Battle"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <Tabs defaultValue="active">
        <TabsList>
          <TabsTrigger value="active">Active ({activeBattles.length})</TabsTrigger>
          <TabsTrigger value="resolved">Resolved ({resolvedBattles.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="active" className="space-y-3 mt-4">
          {activeBattles.length === 0 ? (
            <Card><CardContent className="py-8 text-center text-sm text-muted-foreground">No active battles tracked. Click "Track Battle" to begin.</CardContent></Card>
          ) : (
            activeBattles.map((b: any) => (
              <Card key={b.id}>
                <CardContent className="py-4 flex items-center justify-between">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-sm">{b.category}</span>
                      <Badge variant="destructive" className="text-[10px]">Intensity {b.intensity}/10</Badge>
                    </div>
                    {b.notes && <p className="text-xs text-muted-foreground">{b.notes}</p>}
                    <p className="text-xs text-muted-foreground">Since {format(new Date(b.started_at), "MMM d, yyyy")}</p>
                  </div>
                  <Button variant="outline" size="sm" onClick={() => handleResolve(b.id)}>
                    <CheckCircle2 className="h-3.5 w-3.5 mr-1" /> Mark Resolved
                  </Button>
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>

        <TabsContent value="resolved" className="space-y-3 mt-4">
          {resolvedBattles.length === 0 ? (
            <Card><CardContent className="py-8 text-center text-sm text-muted-foreground">No resolved battles yet. Keep fighting — victory is coming.</CardContent></Card>
          ) : (
            resolvedBattles.map((b: any) => (
              <Card key={b.id} className="border-green-500/20">
                <CardContent className="py-4 flex items-center justify-between">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Shield className="h-4 w-4 text-green-500" />
                      <span className="font-medium text-sm">{b.category}</span>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {format(new Date(b.started_at), "MMM d")} → {b.resolved_at ? format(new Date(b.resolved_at), "MMM d, yyyy") : ""}
                    </p>
                  </div>
                  <Badge variant="secondary" className="text-[10px] text-green-600">Victory</Badge>
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
