import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useFormation } from "@/hooks/useFormation";

export interface JourneyEvent {
  type: "study" | "sermon" | "note" | "checkin" | "victory" | "battle";
  label: string;
  timestamp: string;
}

export interface ActiveChallenge {
  category: string;
  intensity: number;
  startedAt: string;
}

export interface EmphasisTheme {
  title: string;
  insight: string;
  signals: string[];
}

export function useJourneyMap() {
  const { user } = useAuth();
  const formation = useFormation();

  const { data: timeline, isLoading: timelineLoading } = useQuery({
    queryKey: ["journey-timeline", user?.id],
    enabled: !!user,
    staleTime: 5 * 60 * 1000,
    queryFn: async (): Promise<JourneyEvent[]> => {
      const uid = user!.id;
      const since = new Date();
      since.setDate(since.getDate() - 14);
      const sinceStr = since.toISOString();

      const [studies, sermons, notes, checkins, battles] = await Promise.all([
        supabase.from("study_entries").select("title, created_at").eq("user_id", uid).gte("created_at", sinceStr).order("created_at", { ascending: false }).limit(10),
        supabase.from("sermons").select("title, created_at").eq("user_id", uid).gte("created_at", sinceStr).order("created_at", { ascending: false }).limit(10),
        supabase.from("notes").select("title, created_at").eq("user_id", uid).gte("created_at", sinceStr).order("created_at", { ascending: false }).limit(10),
        supabase.from("victory_checkins").select("battle_category, created_at, self_reported_victory").eq("user_id", uid).gte("created_at", sinceStr).order("created_at", { ascending: false }).limit(10),
        supabase.from("victory_battles").select("category, created_at, status").eq("user_id", uid).gte("created_at", sinceStr).order("created_at", { ascending: false }).limit(5),
      ]);

      const events: JourneyEvent[] = [];

      studies.data?.forEach(s => events.push({ type: "study", label: `Studied "${s.title}"`, timestamp: s.created_at }));
      sermons.data?.forEach(s => events.push({ type: "sermon", label: `Built message "${s.title}"`, timestamp: s.created_at }));
      notes.data?.forEach(n => events.push({ type: "note", label: `Captured notes: "${n.title}"`, timestamp: n.created_at }));
      checkins.data?.forEach(c => events.push({
        type: c.self_reported_victory ? "victory" : "checkin",
        label: c.self_reported_victory
          ? `Reported victory${c.battle_category ? ` in ${c.battle_category}` : ""}`
          : `Checked in${c.battle_category ? ` on ${c.battle_category}` : ""}`,
        timestamp: c.created_at,
      }));
      battles.data?.forEach(b => events.push({ type: "battle", label: `Engaged battle: ${b.category}`, timestamp: b.created_at }));

      return events.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()).slice(0, 15);
    },
  });

  const { data: activeChallenges } = useQuery({
    queryKey: ["journey-challenges", user?.id],
    enabled: !!user,
    staleTime: 10 * 60 * 1000,
    queryFn: async (): Promise<ActiveChallenge[]> => {
      const { data } = await supabase
        .from("victory_battles")
        .select("category, intensity, started_at")
        .eq("user_id", user!.id)
        .eq("status", "active")
        .order("intensity", { ascending: false })
        .limit(5);
      return (data ?? []).map(b => ({ category: b.category, intensity: b.intensity, startedAt: b.started_at }));
    },
  });

  // Derive current focus from formation
  const currentFocus = deriveCurrentFocus(formation.snapshot?.categories as unknown as Record<string, number> ?? null);

  // Detect emphasis themes from recent activity
  const { data: emphasisThemes } = useQuery({
    queryKey: ["journey-emphasis", user?.id],
    enabled: !!user,
    staleTime: 10 * 60 * 1000,
    queryFn: async (): Promise<EmphasisTheme[]> => {
      const uid = user!.id;
      const since = new Date();
      since.setDate(since.getDate() - 30);
      const sinceStr = since.toISOString();

      const [studies, sermons, notes, checkins, battles] = await Promise.all([
        supabase.from("study_entries").select("title, tags, scripture_refs").eq("user_id", uid).gte("created_at", sinceStr).limit(50),
        supabase.from("sermons").select("title, topic, scripture").eq("user_id", uid).gte("created_at", sinceStr).limit(30),
        supabase.from("notes").select("title, scripture_ref").eq("user_id", uid).gte("created_at", sinceStr).limit(50),
        supabase.from("victory_checkins").select("battle_category, emotion_tags, trigger_tags").eq("user_id", uid).gte("created_at", sinceStr).limit(30),
        supabase.from("victory_battles").select("category").eq("user_id", uid).gte("created_at", sinceStr).limit(20),
      ]);

      return detectEmphasisThemes(
        studies.data ?? [],
        sermons.data ?? [],
        notes.data ?? [],
        checkins.data ?? [],
        battles.data ?? [],
      );
    },
  });

  return {
    formation,
    timeline: timeline ?? [],
    timelineLoading,
    activeChallenges: activeChallenges ?? [],
    currentFocus,
    emphasisThemes: emphasisThemes ?? [],
  };
}

function deriveCurrentFocus(categories: Record<string, number> | null): string {
  if (!categories) return "Begin your journey with intention.";

  const sorted = Object.entries(categories).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);
  if (sorted.length === 0) return "Start engaging and watch your growth take shape.";

  const focusMap: Record<string, string> = {
    consistency: "Growing in consistency",
    depth: "Deepening in study and insight",
    clarity: "Building clarity in communication",
    discipline: "Strengthening discipline",
    victory: "Working through challenges",
    understanding: "Deepening understanding of scripture",
    application: "Developing spiritual application",
  };

  return focusMap[sorted[0][0]] ?? "Growing in your walk";
}
