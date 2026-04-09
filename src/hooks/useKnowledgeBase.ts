import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

export interface KBEntry {
  id: string;
  user_id: string;
  title: string;
  content: string | null;
  tags: string[];
  scripture_refs: string[];
  tone: string | null;
  date_preached: string | null;
  created_at: string;
  updated_at: string;
}

export function useKnowledgeBase() {
  const { user, loading: authLoading } = useAuth();
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ["knowledge-base", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("knowledge_base_entries")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as unknown as KBEntry[];
    },
    enabled: !!user,
  });

  const addEntry = useMutation({
    mutationFn: async (params: {
      title: string;
      content?: string;
      tags?: string[];
      scripture_refs?: string[];
      tone?: string;
      date_preached?: string;
    }) => {
      const { data, error } = await supabase
        .from("knowledge_base_entries")
        .insert({
          user_id: user!.id,
          title: params.title,
          content: params.content || null,
          tags: params.tags || [],
          scripture_refs: params.scripture_refs || [],
          tone: params.tone || null,
          date_preached: params.date_preached || null,
        })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["knowledge-base"] });
      toast.success("Entry saved to Knowledge Base");
    },
    onError: (err: any) => toast.error(err.message || "Failed to save entry"),
  });

  const updateEntry = useMutation({
    mutationFn: async (params: {
      id: string;
      title?: string;
      content?: string;
      tags?: string[];
      scripture_refs?: string[];
      tone?: string | null;
      date_preached?: string | null;
    }) => {
      const { id, ...updates } = params;
      const { data, error } = await supabase
        .from("knowledge_base_entries")
        .update(updates)
        .eq("id", id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["knowledge-base"] });
      toast.success("Entry updated");
    },
    onError: (err: any) => toast.error(err.message || "Failed to update entry"),
  });

  const deleteEntry = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("knowledge_base_entries").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["knowledge-base"] });
      toast.success("Entry removed");
    },
    onError: (err: any) => toast.error(err.message || "Failed to delete entry"),
  });

  return {
    entries: query.data ?? [],
    isLoading: authLoading || query.isLoading,
    addEntry,
    updateEntry,
    deleteEntry,
  };
}
