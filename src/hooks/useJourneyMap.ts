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

  const { data: timeline, isLoading: timelineLoading, error } = useQuery({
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
    error,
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

/* ── Emphasis theme detection ── */

const THEME_KEYWORDS: Record<string, string[]> = {
  "Faith": ["faith", "believe", "trust", "believing"],
  "Consistency": ["consistent", "consistency", "daily", "routine", "habit", "showing up", "discipline"],
  "Discipline": ["discipline", "disciplined", "self-control", "temperance", "restraint"],
  "Growth": ["grow", "growth", "growing", "maturity", "mature", "develop"],
  "Holiness": ["holy", "holiness", "sanctification", "pure", "purity", "set apart"],
  "Identity": ["identity", "who i am", "in christ", "new creation", "purpose"],
  "Obedience": ["obey", "obedience", "obedient", "submit", "surrender"],
  "Overcoming": ["overcome", "victory", "battle", "struggle", "temptation", "fight"],
  "Clarity": ["clarity", "direction", "purpose", "vision", "focus", "clear"],
  "Prayer": ["prayer", "pray", "praying", "intercession"],
};

interface RawStudy { title: string; tags: string[]; scripture_refs: string[] }
interface RawSermon { title: string; topic: string | null; scripture: string | null }
interface RawNote { title: string; scripture_ref: string | null }
interface RawCheckin { battle_category: string | null; emotion_tags: string[]; trigger_tags: string[] }
interface RawBattle { category: string }

function detectEmphasisThemes(
  studies: RawStudy[],
  sermons: RawSermon[],
  notes: RawNote[],
  checkins: RawCheckin[],
  battles: RawBattle[],
): EmphasisTheme[] {
  // Collect all text tokens
  const corpus: { text: string; source: string }[] = [];

  studies.forEach(s => {
    corpus.push({ text: s.title, source: "study" });
    s.tags.forEach(t => corpus.push({ text: t, source: "study" }));
  });
  sermons.forEach(s => {
    corpus.push({ text: s.title, source: "sermon" });
    if (s.topic) corpus.push({ text: s.topic, source: "sermon" });
  });
  notes.forEach(n => corpus.push({ text: n.title, source: "note" }));
  checkins.forEach(c => {
    if (c.battle_category) corpus.push({ text: c.battle_category, source: "checkin" });
    c.emotion_tags.forEach(t => corpus.push({ text: t, source: "checkin" }));
    c.trigger_tags.forEach(t => corpus.push({ text: t, source: "checkin" }));
  });
  battles.forEach(b => corpus.push({ text: b.category, source: "battle" }));

  if (corpus.length < 3) return [];

  // Score each theme
  const scored: { theme: string; count: number; sources: Set<string>; signals: string[] }[] = [];

  for (const [theme, keywords] of Object.entries(THEME_KEYWORDS)) {
    const matches = corpus.filter(c => keywords.some(kw => c.text.toLowerCase().includes(kw)));
    if (matches.length >= 2) {
      const sources = new Set(matches.map(m => m.source));
      const signals: string[] = [];
      if (sources.has("study")) signals.push("Recurring in your studies");
      if (sources.has("sermon")) signals.push("Appearing in your message topics");
      if (sources.has("note")) signals.push("Captured in your notes");
      if (sources.has("checkin") || sources.has("battle")) signals.push("Showing up in your check-ins and battles");
      scored.push({ theme, count: matches.length, sources, signals });
    }
  }

  scored.sort((a, b) => b.count - a.count);

  const insightTemplates: Record<string, string> = {
    "Faith": "You've been returning often to themes around faith and trust.",
    "Consistency": "Consistency has been showing up repeatedly across your activity.",
    "Discipline": "Themes of discipline and self-control keep appearing in your engagement.",
    "Growth": "Growth and spiritual maturity have been a consistent thread recently.",
    "Holiness": "You've been drawn toward themes of holiness and purity.",
    "Identity": "Questions and reflections around identity have been surfacing consistently.",
    "Obedience": "Obedience and surrender have been recurring themes in your study and reflection.",
    "Overcoming": "You've been actively engaging with themes of overcoming and spiritual battle.",
    "Clarity": "You've been focusing on finding clarity and direction.",
    "Prayer": "Prayer and intercession have been a consistent part of your recent activity.",
  };

  return scored.slice(0, 4).map(s => ({
    title: s.theme,
    insight: insightTemplates[s.theme] ?? `${s.theme} has been consistently showing up in your recent activity.`,
    signals: s.signals,
  }));
}
