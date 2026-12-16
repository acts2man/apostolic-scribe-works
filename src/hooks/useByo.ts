import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

export interface ByoState { eligible: boolean; has_key: boolean; last4: string | null; active: boolean; key_added_at: string | null }

/** The member's own-key plan state. Never carries the key: only whether one is saved and its last four characters. */
export function useByo() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["my-byo", user?.id],
    enabled: !!user,
    staleTime: 15_000,
    queryFn: async (): Promise<ByoState> => {
      const { data, error } = await supabase.rpc("my_byo" as any);
      if (error) throw error;
      return data as unknown as ByoState;
    },
  });
}
