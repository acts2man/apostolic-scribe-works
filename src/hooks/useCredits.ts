import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

/** The signed-in member's credits, as the server counts them (public.my_credits). */
export interface Credits {
  exempt: boolean;
  plan: string;
  victory_addon: boolean;
  trial: number;
  trial_ends_at: string | null;
  plan_credits: number;
  plan_allowance: number;
  plan_period_end: string | null;
  pack: number;
  pack_expires_at: string | null;
  total: number;
}

export function useCredits() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["my-credits", user?.id],
    enabled: !!user,
    staleTime: 15_000,
    queryFn: async (): Promise<Credits | null> => {
      const { data, error } = await (supabase.rpc as any)("my_credits");
      if (error) throw error;
      return (data as Credits) ?? null;
    },
  });
}
