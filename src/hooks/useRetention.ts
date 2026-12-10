import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

export interface UserStats {
  totalSermons: number;
  totalStudies: number;
  totalNotes: number;
  totalBattles: number;
  totalCheckins: number;
  currentStreak: number;
  longestStreak: number;
  totalActiveDays: number;
  weeklyFocus: string | null;
  todayCheckin: { mood: string } | null;
  lastSermon: { title: string; updated_at: string } | null;
  lastStudy: { title: string; updated_at: string } | null;
  lastCheckinDate: string | null;
  daysSinceLastVisit: number | null;
}

export function useRetention() {
  const { user } = useAuth();
  const qc = useQueryClient();

  const { data: stats, isLoading, error } = useQuery({
    queryKey: ["retention-stats", user?.id],
    enabled: !!user,
    queryFn: async (): Promise<UserStats> => {
      const uid = user!.id;
      const today = new Date().toISOString().split("T")[0];
      const weekStart = getWeekStart();

      const [
        sermonsRes, studiesRes, notesRes, battlesRes, checkinsRes,
        streakRes, todayCheckinRes, weeklyFocusRes,
        lastSermonRes, lastStudyRes,
      ] = await Promise.all([
        supabase.from("sermons").select("id", { count: "exact", head: true }).eq("user_id", uid),
        supabase.from("study_entries").select("id", { count: "exact", head: true }).eq("user_id", uid),
        supabase.from("notes").select("id", { count: "exact", head: true }).eq("user_id", uid),
        supabase.from("victory_battles").select("id", { count: "exact", head: true }).eq("user_id", uid),
        supabase.from("victory_checkins").select("id", { count: "exact", head: true }).eq("user_id", uid),
        supabase.from("engagement_streaks").select("*").eq("user_id", uid).maybeSingle(),
        supabase.from("daily_checkins").select("mood").eq("user_id", uid).eq("checkin_date", today).maybeSingle(),
        supabase.from("weekly_focus").select("focus_area").eq("user_id", uid).eq("week_start", weekStart).maybeSingle(),
        supabase.from("sermons").select("title, updated_at").eq("user_id", uid).order("updated_at", { ascending: false }).limit(1).maybeSingle(),
        supabase.from("study_entries").select("title, updated_at").eq("user_id", uid).order("updated_at", { ascending: false }).limit(1).maybeSingle(),
      ]);

      const streak = streakRes.data;
      const daysSince = streak?.last_active_date
        ? Math.floor((Date.now() - new Date(streak.last_active_date).getTime()) / 86400000)
        : null;

      return {
        totalSermons: sermonsRes.count ?? 0,
        totalStudies: studiesRes.count ?? 0,
        totalNotes: notesRes.count ?? 0,
        totalBattles: battlesRes.count ?? 0,
        totalCheckins: checkinsRes.count ?? 0,
        currentStreak: streak?.current_streak ?? 0,
        longestStreak: streak?.longest_streak ?? 0,
        totalActiveDays: streak?.total_active_days ?? 0,
        weeklyFocus: weeklyFocusRes.data?.focus_area ?? null,
        todayCheckin: todayCheckinRes.data,
        lastSermon: lastSermonRes.data,
        lastStudy: lastStudyRes.data,
        lastCheckinDate: streak?.last_active_date ?? null,
        daysSinceLastVisit: daysSince,
      };
    },
  });

  const dailyCheckinMutation = useMutation({
    mutationFn: async (mood: string) => {
      const uid = user!.id;
      const today = new Date().toISOString().split("T")[0];

      const actionMap: Record<string, string> = {
        focused: "study",
        struggling: "victory",
        distracted: "study",
        need_direction: "sermons",
      };

      // Upsert daily checkin
      await supabase.from("daily_checkins").upsert({
        user_id: uid,
        mood,
        suggested_action: actionMap[mood] || "study",
        checkin_date: today,
      }, { onConflict: "user_id,checkin_date" });

      // Update streak
      const { data: existing } = await supabase
        .from("engagement_streaks")
        .select("*")
        .eq("user_id", uid)
        .maybeSingle();

      if (!existing) {
        await supabase.from("engagement_streaks").insert({
          user_id: uid,
          current_streak: 1,
          longest_streak: 1,
          last_active_date: today,
          total_active_days: 1,
        });
      } else {
        const lastDate = existing.last_active_date;
        const yesterday = new Date(Date.now() - 86400000).toISOString().split("T")[0];
        const isConsecutive = lastDate === yesterday;
        const isToday = lastDate === today;

        if (!isToday) {
          const newStreak = isConsecutive ? existing.current_streak + 1 : 1;
          await supabase.from("engagement_streaks").update({
            current_streak: newStreak,
            longest_streak: Math.max(newStreak, existing.longest_streak),
            last_active_date: today,
            total_active_days: existing.total_active_days + 1,
          }).eq("user_id", uid);
        }
      }
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["retention-stats"] }),
  });

  const setWeeklyFocusMutation = useMutation({
    mutationFn: async (focus: string) => {
      const uid = user!.id;
      const weekStart = getWeekStart();
      await supabase.from("weekly_focus").upsert({
        user_id: uid,
        focus_area: focus,
        week_start: weekStart,
      }, { onConflict: "user_id,week_start" });
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["retention-stats"] }),
  });

  return { error, stats: stats ?? null, isLoading, dailyCheckin: dailyCheckinMutation, setWeeklyFocus: setWeeklyFocusMutation };
}

function getWeekStart() {
  const d = new Date();
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  return new Date(d.setDate(diff)).toISOString().split("T")[0];
}
