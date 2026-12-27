import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import type { FounderOffer } from "@/lib/founder";

/** The member's founding tester offer, or null (nearly everyone). */
export function useFounder() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["my-founder", user?.id],
    enabled: !!user,
    staleTime: 60_000,
    queryFn: async (): Promise<FounderOffer | null> => {
      const { data, error } = await (supabase.rpc as any)("my_founder");
      if (error) throw error;
      return (data as FounderOffer) ?? null;
    },
  });
}
