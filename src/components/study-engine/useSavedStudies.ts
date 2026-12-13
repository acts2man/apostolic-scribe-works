import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

export interface SavedStudy {
  id: string;
  title: string;
  study_mode: string;
  created_at: string;
  input_text: string;
}

/**
 * The signed-in user's saved studies, newest first.
 *
 * This is the query and the delete the Study Engine's sidebar used to keep to
 * itself, moved here unchanged so the page can list the same studies under
 * "Your recent studies" without asking for them twice.
 */
export function useSavedStudies() {
  const { user } = useAuth();
  const [studies, setStudies] = useState<SavedStudy[]>([]);

  const refetch = useCallback(async () => {
    if (!user) return;
    const { data } = await supabase
      .from("study_entries" as any)
      .select("id, title, study_mode, created_at, input_text")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(100) as any;
    if (data) setStudies(data);
  }, [user]);

  useEffect(() => {
    refetch();
  }, [refetch]);

  const remove = useCallback(async (studyId: string) => {
    try {
      const { error } = await supabase
        .from("study_entries" as any)
        .delete()
        .eq("id", studyId) as any;
      if (error) throw error;
      setStudies(prev => prev.filter(s => s.id !== studyId));
      toast.success("Study deleted");
    } catch {
      toast.error("Failed to delete study");
    }
  }, []);

  return { studies, refetch, remove };
}
