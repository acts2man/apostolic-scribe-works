import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

export interface VictoryProfile {
  id: string;
  user_id: string;
  background_summary: string | null;
  spiritual_journey: string | null;
  strengths: any;
  weakness_areas: any;
  current_season: string | null;
  life_themes: any;
  baptized_in_jesus_name: boolean | null;
  filled_with_holy_ghost: boolean | null;
  church_connected: boolean | null;
  church_name: string | null;
  profile_depth: number;
  raw_context: string | null;
  created_at: string;
  updated_at: string;
}

export function useVictoryProfile() {
  const { user } = useAuth();

  const query = useQuery({
    queryKey: ["victory-profile", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("victory_profiles")
        .select("*")
        .eq("user_id", user!.id)
        .maybeSingle();
      if (error) throw error;
      return data as unknown as VictoryProfile | null;
    },
    enabled: !!user,
  });

  return {
    profile: query.data ?? null,
    depth: query.data?.profile_depth ?? 0,
    isLoading: query.isLoading,
    error: query.error,
    refetch: query.refetch,
  };
}

export function useVictoryTeachings() {
  const { user } = useAuth();

  const query = useQuery({
    queryKey: ["victory-teachings", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("victory_teachings")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(20);
      if (error) throw error;
      return data ?? [];
    },
    enabled: !!user,
  });

  return {
    teachings: query.data ?? [],
    isLoading: query.isLoading,
    error: query.error,
    refetch: query.refetch,
  };
}
