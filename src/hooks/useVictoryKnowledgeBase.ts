import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { triggerEmbedding } from "@/hooks/useEmbeddings";
import { displayError } from "@/lib/edgeFunctionError";

export interface VictoryKBEntry {
  id: string;
  user_id: string;
  title: string;
  content: string;
  category: string;
  tags: string[];
  created_at: string;
  updated_at: string;
}

const CATEGORIES = [
  { value: "personal_background", label: "Personal Background" },
  { value: "family", label: "Family" },
  { value: "ministry_context", label: "Ministry Context" },
  { value: "testimony", label: "Testimony" },
  { value: "struggle_history", label: "Struggle History" },
  { value: "life_context", label: "Life Context" },
  { value: "relationship", label: "Relationships" },
  { value: "goal", label: "Goals & Vision" },
  { value: "trigger", label: "Known Triggers" },
  { value: "strength", label: "Strengths & Gifts" },
  { value: "spiritual_journey", label: "Spiritual Journey" },
  { value: "values", label: "Core Values & Beliefs" },
  { value: "health", label: "Health & Wellness" },
  { value: "career", label: "Career & Calling" },
];

export { CATEGORIES };

export function useVictoryKnowledgeBase() {
  const { user, loading: authLoading } = useAuth();
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ["victory-kb", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("victory_knowledge_base")
        .select("*")
        .order("updated_at", { ascending: false });
      if (error) throw error;
      return data as unknown as VictoryKBEntry[];
    },
    enabled: !!user,
  });

  const addEntry = useMutation({
    mutationFn: async (params: {
      title: string;
      content?: string;
      category?: string;
      tags?: string[];
    }) => {
      const { data, error } = await supabase
        .from("victory_knowledge_base")
        .insert({
          user_id: user!.id,
          title: params.title,
          content: params.content || "",
          category: params.category || "life_context",
          tags: params.tags || [],
        })
        .select()
        .single();
      if (error) throw error;
      const fullText = `${params.title}\n\n${params.content || ""}`;
      triggerEmbedding("victory_knowledge_base", data.id, fullText);
      // Fire-and-forget: extract structured profile data into victory_profiles
      supabase.functions
        .invoke("victory-profile-builder", {
          body: { input: fullText, entry_type: "profile_update" },
        })
        .catch(() => {});
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["victory-kb"] });
      toast.success("Entry saved to Knowledge Base");
    },
    onError: (err: any) => toast.error(displayError(err, "Failed to save entry")),
  });

  const updateEntry = useMutation({
    mutationFn: async (params: {
      id: string;
      title?: string;
      content?: string;
      category?: string;
      tags?: string[];
    }) => {
      const { id, ...updates } = params;
      const { data, error } = await supabase
        .from("victory_knowledge_base")
        .update(updates)
        .eq("id", id)
        .select()
        .single();
      if (error) throw error;
      if (params.title || params.content) {
        const fullText = `${params.title || data.title}\n\n${params.content || data.content || ""}`;
        triggerEmbedding("victory_knowledge_base", data.id, fullText);
        supabase.functions
          .invoke("victory-profile-builder", {
            body: { input: fullText, entry_type: "profile_update" },
          })
          .catch(() => {});
      }
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["victory-kb"] });
      toast.success("Entry updated");
    },
    onError: (err: any) => toast.error(displayError(err, "Failed to update entry")),
  });

  const deleteEntry = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("victory_knowledge_base").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["victory-kb"] });
      toast.success("Entry removed");
    },
    onError: (err: any) => toast.error(displayError(err, "Failed to delete entry")),
  });

  return {
    entries: query.data ?? [],
    isLoading: authLoading || query.isLoading,
    error: query.error,
    refetch: query.refetch,
    addEntry,
    updateEntry,
    deleteEntry,
  };
}
