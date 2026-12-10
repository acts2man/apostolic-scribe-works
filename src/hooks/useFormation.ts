import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

/* ── Category types ── */
export interface FormationCategories {
  consistency: number;   // 0–100
  depth: number;
  clarity: number;
  discipline: number;
  victory: number;
  understanding: number;
  application: number;
}

export interface FormationSignal {
  category: keyof FormationCategories;
  label: string;
  direction: "growing" | "steady" | "emerging";
}

export interface FormationSnapshot {
  categories: FormationCategories;
  signals: FormationSignal[];
  insights: string[];
  summaryText: string | null;
  suggestedNextStep: string | null;
  weekStart: string;
}

/* ── Directional labels (not scores) ── */
export function getDirectionLabel(value: number): string {
  if (value >= 75) return "Strengthening";
  if (value >= 50) return "Growing";
  if (value >= 25) return "Developing";
  if (value > 0) return "Emerging";
  return "Not yet active";
}

/* ── Main hook ── */
export function useFormation() {
  const { user } = useAuth();
  const qc = useQueryClient();

  const weekStart = getWeekStart();

  // Fetch or compute this week's snapshot
  const { data: snapshot, isLoading, error } = useQuery({
    queryKey: ["formation-snapshot", user?.id, weekStart],
    enabled: !!user,
    staleTime: 5 * 60 * 1000,
    queryFn: async (): Promise<FormationSnapshot> => {
      const uid = user!.id;

      // Check for existing snapshot
      const { data: existing } = await supabase
        .from("formation_snapshots")
        .select("*")
        .eq("user_id", uid)
        .eq("week_start", weekStart)
        .maybeSingle();

      if (existing) {
        return {
          categories: existing.categories as unknown as FormationCategories,
          signals: existing.signals as unknown as FormationSignal[],
          insights: existing.insights ?? [],
          summaryText: existing.summary_text,
          suggestedNextStep: existing.suggested_next_step,
          weekStart: existing.week_start,
        };
      }

      // Compute from activity
      return await computeFormation(uid, weekStart);
    },
  });

  // Refresh / recompute
  const refreshMutation = useMutation({
    mutationFn: async () => {
      if (!user) return;
      return computeFormation(user.id, weekStart, true);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["formation-snapshot"] }),
  });

  // Fetch previous week for comparison
  const { data: previousSnapshot } = useQuery({
    queryKey: ["formation-prev", user?.id],
    enabled: !!user,
    staleTime: 30 * 60 * 1000,
    queryFn: async () => {
      const prevWeek = getPreviousWeekStart();
      const { data } = await supabase
        .from("formation_snapshots")
        .select("categories")
        .eq("user_id", user!.id)
        .eq("week_start", prevWeek)
        .maybeSingle();
      return data?.categories as unknown as FormationCategories | null;
    },
  });

  return {
    error,
    snapshot: snapshot ?? null,
    previousCategories: previousSnapshot ?? null,
    isLoading,
    refresh: refreshMutation,
  };
}

/* ── Post-action feedback messages ── */
export function getPostActionFeedback(action: "study" | "sermon" | "victory" | "notes"): string {
  const messages: Record<string, string[]> = {
    study: [
      "This is building your understanding.",
      "Each study deepens your foundation.",
      "You're growing in how you engage with scripture.",
    ],
    sermon: [
      "You're strengthening clarity in how you communicate.",
      "Structure brings power to your message.",
      "Your ability to build with purpose is growing.",
    ],
    victory: [
      "You're confronting patterns and building consistency.",
      "Engaging with what's real — that takes strength.",
      "Every check-in moves you toward transformation.",
    ],
    notes: [
      "Capturing what you receive is part of growth.",
      "Your notes are building a foundation for future clarity.",
      "Writing it down strengthens understanding.",
    ],
  };

  const pool = messages[action] ?? messages.study;
  return pool[Math.floor(Math.random() * pool.length)];
}

/* ═══════════════════════════════════════════════
   Internal computation
   ═══════════════════════════════════════════════ */

async function computeFormation(
  uid: string,
  weekStart: string,
  persist = true
): Promise<FormationSnapshot> {
  const weekEnd = getWeekEnd(weekStart);

  // Gather activity counts for this week
  const [studies, sermons, notes, checkins, battles, victoryCheckins] = await Promise.all([
    countRows("study_entries", uid, weekStart, weekEnd),
    countRows("sermons", uid, weekStart, weekEnd),
    countRows("notes", uid, weekStart, weekEnd),
    countRows("daily_checkins", uid, weekStart, weekEnd, "checkin_date"),
    countRows("victory_battles", uid, weekStart, weekEnd),
    countRows("victory_checkins", uid, weekStart, weekEnd),
  ]);

  // Also get total historical counts for depth
  const [totalStudies, totalSermons, totalNotes] = await Promise.all([
    totalCount("study_entries", uid),
    totalCount("sermons", uid),
    totalCount("notes", uid),
  ]);

  // Compute categories
  const categories: FormationCategories = {
    consistency: clamp(checkins * 15), // 7 days = 100+
    depth: clamp(studies * 20 + Math.min(totalStudies, 10) * 3),
    clarity: clamp(sermons * 25 + Math.min(totalSermons, 10) * 3),
    discipline: clamp(checkins * 10 + (victoryCheckins + battles) * 10),
    victory: clamp((victoryCheckins + battles) * 20),
    understanding: clamp(studies * 15 + notes * 10),
    application: clamp(victoryCheckins * 15 + sermons * 10 + battles * 10),
  };

  // Generate signals
  const signals: FormationSignal[] = [];
  if (studies > 0) signals.push({ category: "depth", label: "Engaging with scripture", direction: studies >= 3 ? "growing" : "emerging" });
  if (sermons > 0) signals.push({ category: "clarity", label: "Building structured messages", direction: sermons >= 2 ? "growing" : "emerging" });
  if (checkins >= 3) signals.push({ category: "consistency", label: "Showing up regularly", direction: checkins >= 5 ? "growing" : "emerging" });
  if (victoryCheckins > 0 || battles > 0) signals.push({ category: "victory", label: "Confronting real struggles", direction: victoryCheckins >= 3 ? "growing" : "emerging" });
  if (notes > 0) signals.push({ category: "understanding", label: "Capturing insight", direction: notes >= 3 ? "growing" : "emerging" });

  // Generate insights
  const insights: string[] = [];
  if (checkins >= 5) insights.push("You've been consistent this week — that's building real discipline.");
  else if (checkins >= 3) insights.push("You're showing up. Consistency is forming in your walk.");
  if (studies >= 3) insights.push("You're engaging more intentionally with scripture.");
  else if (studies > 0) insights.push("Each study builds depth. Keep going.");
  if (sermons >= 2) insights.push("You're building clarity in how you structure messages.");
  else if (sermons > 0) insights.push("You're developing your ability to communicate truth.");
  if (victoryCheckins >= 2) insights.push("You're actively working through challenges — that's real growth.");
  if (notes >= 3) insights.push("You're capturing what you're receiving. That strengthens understanding.");

  if (insights.length === 0) {
    insights.push("Start engaging this week and watch your growth take shape.");
  }

  // Summary
  const topCategory = (Object.entries(categories) as [keyof FormationCategories, number][])
    .filter(([, v]) => v > 0)
    .sort((a, b) => b[1] - a[1])[0];

  const summaryText = topCategory
    ? `Your strongest area this week is ${topCategory[0]}. ${insights[0]}`
    : "Begin your week with intention — every action shapes who you're becoming.";

  // Suggested next step
  const weakest = (Object.entries(categories) as [keyof FormationCategories, number][])
    .sort((a, b) => a[1] - b[1])[0];

  const nextStepMap: Record<string, string> = {
    consistency: "Try checking in daily this week.",
    depth: "Open the Study Engine and explore a passage.",
    clarity: "Start building a new message.",
    discipline: "Set your weekly focus and commit to it.",
    victory: "Check in with the Victory Assistant.",
    understanding: "Take notes during your next study.",
    application: "Apply one truth you've learned this week.",
  };

  const suggestedNextStep = nextStepMap[weakest[0]] ?? "Keep building — you're growing.";

  const result: FormationSnapshot = {
    categories,
    signals,
    insights,
    summaryText,
    suggestedNextStep,
    weekStart,
  };

  // Persist
  if (persist) {
    await supabase.from("formation_snapshots").upsert({
      user_id: uid,
      week_start: weekStart,
      signals: signals as any,
      insights,
      categories: categories as any,
      summary_text: summaryText,
      suggested_next_step: suggestedNextStep,
    }, { onConflict: "user_id,week_start" });
  }

  return result;
}

async function countRows(
  table: "study_entries" | "sermons" | "notes" | "daily_checkins" | "victory_battles" | "victory_checkins",
  uid: string,
  weekStart: string,
  weekEnd: string,
  dateCol = "created_at"
) {
  const { count } = await supabase
    .from(table)
    .select("id", { count: "exact", head: true })
    .eq("user_id", uid)
    .gte(dateCol, weekStart)
    .lte(dateCol, weekEnd);
  return count ?? 0;
}

async function totalCount(table: "study_entries" | "sermons" | "notes", uid: string) {
  const { count } = await supabase
    .from(table)
    .select("id", { count: "exact", head: true })
    .eq("user_id", uid);
  return count ?? 0;
}

function clamp(v: number) {
  return Math.min(100, Math.max(0, Math.round(v)));
}

function getWeekStart() {
  const d = new Date();
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  return new Date(d.getFullYear(), d.getMonth(), diff).toISOString().split("T")[0];
}

function getPreviousWeekStart() {
  const d = new Date();
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1) - 7;
  return new Date(d.getFullYear(), d.getMonth(), diff).toISOString().split("T")[0];
}

function getWeekEnd(weekStart: string) {
  const d = new Date(weekStart);
  d.setDate(d.getDate() + 6);
  return d.toISOString().split("T")[0];
}
