import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { User, ArrowLeft, Save, Plus, X, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { BATTLE_CATEGORIES } from "@/hooks/useVictoryAssistant";

const STRENGTH_OPTIONS = [
  "Prayer", "Worship", "Bible Study", "Fasting", "Evangelism", "Teaching",
  "Faith", "Patience", "Generosity", "Hospitality", "Encouragement", "Intercession",
];

const DISCIPLINE_OPTIONS = [
  "Daily Prayer", "Bible Reading", "Fasting", "Journaling", "Memorizing Scripture",
  "Church Attendance", "Small Group", "Accountability", "Serving", "Giving",
];

export default function SpiritualProfile() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const qc = useQueryClient();

  const { data: profile, isLoading } = useQuery({
    queryKey: ["spiritual-profile", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("spiritual_profiles")
        .select("*")
        .eq("user_id", user!.id)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
    enabled: !!user,
  });

  const [battleAreas, setBattleAreas] = useState<string[]>([]);
  const [strengths, setStrengths] = useState<string[]>([]);
  const [growthAreas, setGrowthAreas] = useState<string[]>([]);
  const [identityThemes, setIdentityThemes] = useState<string[]>([]);
  const [painPoints, setPainPoints] = useState<string[]>([]);
  const [disciplines, setDisciplines] = useState<string[]>([]);
  const [newPainPoint, setNewPainPoint] = useState("");
  const [newIdentity, setNewIdentity] = useState("");

  useEffect(() => {
    if (profile) {
      setBattleAreas(profile.battle_areas || []);
      setStrengths(profile.strengths || []);
      setGrowthAreas(profile.growth_areas || []);
      setIdentityThemes(profile.identity_themes || []);
      setPainPoints(profile.pain_points || []);
      setDisciplines(profile.disciplines || []);
    }
  }, [profile]);

  const saveMutation = useMutation({
    mutationFn: async () => {
      const payload = {
        user_id: user!.id,
        battle_areas: battleAreas,
        strengths,
        growth_areas: growthAreas,
        identity_themes: identityThemes,
        pain_points: painPoints,
        disciplines,
      };

      if (profile) {
        const { error } = await supabase
          .from("spiritual_profiles")
          .update(payload)
          .eq("id", profile.id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("spiritual_profiles")
          .insert(payload);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["spiritual-profile"] });
      toast.success("Spiritual profile saved");
    },
    onError: (e: any) => toast.error(e.message),
  });

  const toggle = (list: string[], setList: (v: string[]) => void, item: string) => {
    setList(list.includes(item) ? list.filter((i) => i !== item) : [...list, item]);
  };

  if (isLoading) {
    return <div className="flex items-center justify-center py-20"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>;
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate("/victory")}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="font-display text-xl font-bold flex items-center gap-2">
              <User className="h-5 w-5 text-accent" /> My Spiritual Profile
            </h1>
            <p className="text-sm text-muted-foreground">Track your spiritual patterns, strengths, and growth areas.</p>
          </div>
        </div>
        <Button size="sm" onClick={() => saveMutation.mutate()} disabled={saveMutation.isPending}>
          <Save className="h-4 w-4 mr-1" /> {saveMutation.isPending ? "Saving…" : "Save"}
        </Button>
      </div>

      {/* Battle Areas */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">Battle Areas</CardTitle>
          <p className="text-xs text-muted-foreground">Select the areas where you currently struggle.</p>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-1.5">
            {BATTLE_CATEGORIES.map((cat) => (
              <Badge key={cat} variant={battleAreas.includes(cat) ? "default" : "outline"} className="cursor-pointer text-xs"
                onClick={() => toggle(battleAreas, setBattleAreas, cat)}>
                {cat}
              </Badge>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Strengths */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">Spiritual Strengths</CardTitle>
          <p className="text-xs text-muted-foreground">Where do you feel strongest in your walk?</p>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-1.5">
            {STRENGTH_OPTIONS.map((s) => (
              <Badge key={s} variant={strengths.includes(s) ? "default" : "outline"} className="cursor-pointer text-xs"
                onClick={() => toggle(strengths, setStrengths, s)}>
                {s}
              </Badge>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Growth Areas */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">Growth Areas</CardTitle>
          <p className="text-xs text-muted-foreground">Where do you want to grow?</p>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-1.5">
            {[...STRENGTH_OPTIONS, "Consistency", "Surrender", "Trust", "Obedience", "Holiness"].map((g) => (
              <Badge key={g} variant={growthAreas.includes(g) ? "default" : "outline"} className="cursor-pointer text-xs"
                onClick={() => toggle(growthAreas, setGrowthAreas, g)}>
                {g}
              </Badge>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Disciplines */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">Spiritual Disciplines</CardTitle>
          <p className="text-xs text-muted-foreground">Which disciplines are you currently practicing?</p>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-1.5">
            {DISCIPLINE_OPTIONS.map((d) => (
              <Badge key={d} variant={disciplines.includes(d) ? "default" : "outline"} className="cursor-pointer text-xs"
                onClick={() => toggle(disciplines, setDisciplines, d)}>
                {d}
              </Badge>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Pain Points */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">Pain Points</CardTitle>
          <p className="text-xs text-muted-foreground">Areas of ongoing pain or difficulty.</p>
        </CardHeader>
        <CardContent className="space-y-2">
          <div className="flex flex-wrap gap-1.5">
            {painPoints.map((p) => (
              <Badge key={p} variant="default" className="text-xs">
                {p} <X className="h-3 w-3 ml-1 cursor-pointer" onClick={() => setPainPoints(painPoints.filter((x) => x !== p))} />
              </Badge>
            ))}
          </div>
          <div className="flex gap-2">
            <Input placeholder="Add a pain point…" value={newPainPoint} onChange={(e) => setNewPainPoint(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && newPainPoint.trim()) { setPainPoints([...painPoints, newPainPoint.trim()]); setNewPainPoint(""); } }} />
            <Button size="icon" variant="outline" onClick={() => { if (newPainPoint.trim()) { setPainPoints([...painPoints, newPainPoint.trim()]); setNewPainPoint(""); } }}>
              <Plus className="h-4 w-4" />
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Identity Themes */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">Identity Themes</CardTitle>
          <p className="text-xs text-muted-foreground">Key identity truths you're learning or need to reinforce.</p>
        </CardHeader>
        <CardContent className="space-y-2">
          <div className="flex flex-wrap gap-1.5">
            {identityThemes.map((t) => (
              <Badge key={t} variant="default" className="text-xs">
                {t} <X className="h-3 w-3 ml-1 cursor-pointer" onClick={() => setIdentityThemes(identityThemes.filter((x) => x !== t))} />
              </Badge>
            ))}
          </div>
          <div className="flex gap-2">
            <Input placeholder="e.g. I am accepted in Christ…" value={newIdentity} onChange={(e) => setNewIdentity(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && newIdentity.trim()) { setIdentityThemes([...identityThemes, newIdentity.trim()]); setNewIdentity(""); } }} />
            <Button size="icon" variant="outline" onClick={() => { if (newIdentity.trim()) { setIdentityThemes([...identityThemes, newIdentity.trim()]); setNewIdentity(""); } }}>
              <Plus className="h-4 w-4" />
            </Button>
          </div>
        </CardContent>
      </Card>

      <Button className="w-full" onClick={() => saveMutation.mutate()} disabled={saveMutation.isPending}>
        <Save className="h-4 w-4 mr-2" /> {saveMutation.isPending ? "Saving…" : "Save Spiritual Profile"}
      </Button>
    </div>
  );
}
