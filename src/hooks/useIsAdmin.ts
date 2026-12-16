import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

// Reads the caller's own admin role from user_roles (RLS allows reading own roles).
// Always the person actually signed in, never the member being viewed with View As:
// admin gates follow the real login (user_roles is left out of the View As filter).
export function useIsAdmin() {
  const { actualUser: user } = useAuth();

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["is-admin", user?.id],
    queryFn: async () => {
      if (!user) return false;
      const { data, error } = await supabase
        .from("user_roles" as any)
        .select("role")
        .eq("user_id", user.id)
        .eq("role", "admin")
        .maybeSingle();
      // Rethrow rather than reporting "not an admin". Swallowing it meant the
      // query never surfaced an error, so a failed role check was
      // indistinguishable from a genuine denial — and AdminGuard's error
      // branch could never fire for the case it exists to handle.
      if (error) throw error;
      return !!data;
    },
    enabled: !!user,
  });

  return { error, refetch, isAdmin: !!data, isLoading };
}
