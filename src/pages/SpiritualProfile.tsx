import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { User, Save, Plus, X, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { BATTLE_CATEGORIES } from "@/hooks/useVictoryAssistant";
import { cn } from "@/lib/utils";
import HeroPromptScene from "@/components/ui/HeroPromptScene";
import { displayError } from "@/lib/edgeFunctionError";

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
      const { data, error } = await supabase.from("victory_profiles").select("*").eq("user_id", user!.id).maybeSingle();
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
      setStrengths((profile.strengths as unknown as string[]) || []);
      setGrowthAreas(profile.growth_areas || []);
      setIdentityThemes(profile.identity_themes || []);
      setPainPoints(profile.pain_points || []);
      setDisciplines(profile.disciplines || []);
    }
  }, [profile]);

  const saveMutation = useMutation({
    mutationFn: async () => {
      const payload = { user_id: user!.id, battle_areas: battleAreas, strengths, growth_areas: growthAreas, identity_themes: identityThemes, pain_points: painPoints, disciplines };
      if (profile) {
        const { error } = await supabase.from("victory_profiles").update(payload).eq("id", profile.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("victory_profiles").insert(payload);
        if (error) throw error;
      }
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["spiritual-profile"] }); toast.success("Profile saved"); },
    onError: (e: any) => toast.error(displayError(e, "Could not save your profile.")),
  });

  const toggle = (list: string[], setList: (v: string[]) => void, item: string) => {
    setList(list.includes(item) ? list.filter((i) => i !== item) : [...list, item]);
  };

  if (isLoading) {
    return <div className="flex items-center justify-center py-20"><Loader2 className="h-6 w-6 animate-spin text-accent/50" /></div>;
  }

  const sections = [
    { label: "Battle Areas", sublabel: "Where you currently struggle", items: BATTLE_CATEGORIES as unknown as string[], selected: battleAreas, toggle: (item: string) => toggle(battleAreas, setBattleAreas, item) },
    { label: "Spiritual Strengths", sublabel: "Where you feel strongest", items: STRENGTH_OPTIONS, selected: strengths, toggle: (item: string) => toggle(strengths, setStrengths, item) },
    { label: "Growth Areas", sublabel: "Where you want to grow", items: [...STRENGTH_OPTIONS, "Consistency", "Surrender", "Trust", "Obedience", "Holiness"], selected: growthAreas, toggle: (item: string) => toggle(growthAreas, setGrowthAreas, item) },
    { label: "Spiritual Disciplines", sublabel: "Currently practicing", items: DISCIPLINE_OPTIONS, selected: disciplines, toggle: (item: string) => toggle(disciplines, setDisciplines, item) },
  ];

  return (
    <div className="space-y-0">
      {/* ─── HERO ─── */}
      <HeroPromptScene
        headline={<>My Spiritual <span className="text-accent">Profile</span></>}
        subtitle="Track your spiritual patterns, strengths, and growth areas. This helps personalize your guidance."
        className="min-h-[320px] rounded-b-[2rem]"
      >
        <Button onClick={() => saveMutation.mutate()} disabled={saveMutation.isPending}
          className="bg-accent text-accent-foreground hover:bg-accent/90 shadow-[0_4px_16px_hsl(var(--gold)/0.3)] h-12 px-8 rounded-xl text-sm font-medium">
          <Save className="h-4 w-4 mr-2" /> {saveMutation.isPending ? "Saving…" : "Save Profile"}
        </Button>
      </HeroPromptScene>

      <div className="max-w-[800px] mx-auto space-y-5 px-4 pt-8 pb-12">
        {/* Tag selection sections */}
        {sections.map((section, si) => {
          const isGold = si % 2 !== 0;
          return (
            <div key={section.label}
              className={cn(
                "relative overflow-hidden rounded-[1.75rem] border p-6",
                isGold ? "luxury-gradient border-charcoal-black/85" : "bg-charcoal-black border-accent/15"
              )}
              style={{
                boxShadow: isGold
                  ? "0 16px 40px -20px hsl(var(--charcoal-black) / 0.3), inset 0 1px 0 hsl(var(--warm-white) / 0.35)"
                  : "0 16px 40px -20px hsl(var(--gold) / 0.12), inset 0 1px 0 hsl(var(--warm-white) / 0.04)",
              }}
            >
              <div className="pointer-events-none absolute inset-0" style={{ background: isGold ? "linear-gradient(180deg, hsl(var(--warm-white) / 0.18) 0%, transparent 100%)" : "linear-gradient(180deg, transparent 0%, hsl(var(--gold) / 0.04) 100%)" }} />
              <div className="relative space-y-3">
                <div>
                  <h3 className={cn("text-sm font-semibold", isGold ? "text-charcoal-black" : "text-warm-white")}>{section.label}</h3>
                  <p className={cn("text-xs", isGold ? "text-charcoal-black/50" : "text-warm-white/35")}>{section.sublabel}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {section.items.map((item) => (
                    <button key={item} onClick={() => section.toggle(item)}
                      className={cn(
                        "px-3.5 py-1.5 rounded-full text-xs font-medium border transition-all duration-200",
                        section.selected.includes(item)
                          ? isGold
                            ? "bg-charcoal-black/15 border-charcoal-black/30 text-charcoal-black shadow-sm"
                            : "bg-accent/15 border-accent/40 text-accent shadow-[0_2px_8px_hsl(var(--gold)/0.12)]"
                          : isGold
                            ? "border-charcoal-black/10 text-charcoal-black/40 hover:border-charcoal-black/25"
                            : "border-warm-white/10 text-warm-white/40 hover:border-accent/20 hover:text-warm-white/60"
                      )}
                    >
                      {item}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          );
        })}

        {/* Pain Points — custom input section */}
        <div className="relative overflow-hidden rounded-[1.75rem] bg-charcoal-black border border-accent/15 p-6"
          style={{ boxShadow: "0 16px 40px -20px hsl(var(--gold) / 0.12), inset 0 1px 0 hsl(var(--warm-white) / 0.04)" }}>
          <div className="pointer-events-none absolute inset-0" style={{ background: "linear-gradient(180deg, transparent 0%, hsl(var(--gold) / 0.04) 100%)" }} />
          <div className="relative space-y-3">
            <div>
              <h3 className="text-sm font-semibold text-warm-white">Pain Points</h3>
              <p className="text-xs text-warm-white/35">Areas of ongoing pain or difficulty</p>
            </div>
            {painPoints.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {painPoints.map((p) => (
                  <span key={p} className="text-xs px-3 py-1.5 rounded-full bg-accent/15 border border-accent/25 text-accent flex items-center gap-1.5">
                    {p} <X className="h-3 w-3 cursor-pointer hover:text-destructive" onClick={() => setPainPoints(painPoints.filter(x => x !== p))} />
                  </span>
                ))}
              </div>
            )}
            <div className="flex gap-2">
              <Input placeholder="Add a pain point…" value={newPainPoint} onChange={(e) => setNewPainPoint(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter" && newPainPoint.trim()) { setPainPoints([...painPoints, newPainPoint.trim()]); setNewPainPoint(""); } }}
                className="bg-charcoal-black/60 border-accent/15 text-warm-white placeholder:text-warm-white/25" />
              <Button size="icon" variant="outline" className="border-accent/20 text-warm-white/50 hover:text-accent"
                onClick={() => { if (newPainPoint.trim()) { setPainPoints([...painPoints, newPainPoint.trim()]); setNewPainPoint(""); } }}>
                <Plus className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>

        {/* Identity Themes */}
        <div className="relative overflow-hidden rounded-[1.75rem] luxury-gradient border border-charcoal-black/85 p-6"
          style={{ boxShadow: "0 16px 40px -20px hsl(var(--charcoal-black) / 0.3), inset 0 1px 0 hsl(var(--warm-white) / 0.35)" }}>
          <div className="pointer-events-none absolute inset-0" style={{ background: "linear-gradient(180deg, hsl(var(--warm-white) / 0.18) 0%, transparent 100%)" }} />
          <div className="relative space-y-3">
            <div>
              <h3 className="text-sm font-semibold text-charcoal-black">Identity Themes</h3>
              <p className="text-xs text-charcoal-black/50">Key identity truths you're learning</p>
            </div>
            {identityThemes.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {identityThemes.map((t) => (
                  <span key={t} className="text-xs px-3 py-1.5 rounded-full bg-charcoal-black/10 border border-charcoal-black/15 text-charcoal-black/70 flex items-center gap-1.5">
                    {t} <X className="h-3 w-3 cursor-pointer hover:text-destructive" onClick={() => setIdentityThemes(identityThemes.filter(x => x !== t))} />
                  </span>
                ))}
              </div>
            )}
            <div className="flex gap-2">
              <Input placeholder="e.g. I am accepted in Christ…" value={newIdentity} onChange={(e) => setNewIdentity(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter" && newIdentity.trim()) { setIdentityThemes([...identityThemes, newIdentity.trim()]); setNewIdentity(""); } }}
                className="bg-charcoal-black/5 border-charcoal-black/15 text-charcoal-black placeholder:text-charcoal-black/30" />
              <Button size="icon" variant="outline" className="border-charcoal-black/20 text-charcoal-black/50"
                onClick={() => { if (newIdentity.trim()) { setIdentityThemes([...identityThemes, newIdentity.trim()]); setNewIdentity(""); } }}>
                <Plus className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>

        {/* Save button */}
        <Button className="w-full h-12 rounded-xl bg-charcoal-black text-warm-white hover:bg-charcoal-black/90 shadow-[0_8px_24px_hsl(var(--gold)/0.2)] border border-accent/15"
          onClick={() => saveMutation.mutate()} disabled={saveMutation.isPending}>
          <Save className="h-4 w-4 mr-2" /> {saveMutation.isPending ? "Saving…" : "Save Spiritual Profile"}
        </Button>
      </div>
    </div>
  );
}
