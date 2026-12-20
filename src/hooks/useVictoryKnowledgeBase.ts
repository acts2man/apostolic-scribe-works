import { useEffect, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { triggerEmbedding, triggerBatchEmbedding } from "@/hooks/useEmbeddings";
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
      // Owner-filtered explicitly (RLS is the backstop, not the scope — see CLAUDE.md),
      // and without the embedding column: 768 numbers per entry the page never shows.
      if (!user?.id) return [];
      const { data, error } = await supabase
        .from("victory_knowledge_base")
        .select("id, user_id, title, content, category, tags, created_at, updated_at")
        .eq("user_id", user.id)
        .order("updated_at", { ascending: false });
      if (error) throw error;
      return data as unknown as VictoryKBEntry[];
    },
    enabled: !!user,
  });

  // Entries saved without an embedding (the save's embedding call failed, or they
  // predate it) can't be found by search. Once per visit, embed whatever is missing.
  const backfilled = useRef<string | null>(null);
  useEffect(() => {
    if (!user?.id || backfilled.current === user.id) return;
    backfilled.current = user.id;
    void (async () => {
      const { count, error } = await supabase
        .from("victory_knowledge_base")
        .select("id", { count: "exact", head: true })
        .eq("user_id", user.id)
        .is("embedding", null);
      if (!error && (count ?? 0) > 0) await triggerBatchEmbedding("victory_knowledge_base");
    })();
  }, [user?.id]);

  const addEntry = useMutation({
    mutationFn: async (params: {
      title: string;
      content?: string;
      category?: string;
      tags?: string[];
    }) => {
      if (!user?.id) throw new Error("Not signed in");
      const { data, error } = await supabase
        .from("victory_knowledge_base")
        .insert({
          user_id: user.id,
          title: params.title,
          content: params.content || "",
          category: params.category || "life_context",
          tags: params.tags || [],
        })
        .select("id, user_id, title, content, category, tags, created_at, updated_at")
        .single();
      if (error) throw error;
      const fullText = `${params.title}\n\n${params.content || ""}`;
      triggerEmbedding("victory_knowledge_base", data.id, fullText);
      // Fire-and-forget: extract structured profile data into victory_profiles
      supabase.functions
        .invoke("victory-profile-builder", {
          body: { input: fullText, entry_type: "profile_update" },
        })
        // What Michael knows is read from the profile this builds: refresh it once it lands.
        .then(() => queryClient.invalidateQueries({ queryKey: ["victory-profile"] }))
        .catch(() => {});
      return data;
    },
    onSuccess: () => {
      // The page says where it went (with a button there), so no toast here.
      queryClient.invalidateQueries({ queryKey: ["victory-kb"] });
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
      if (!user?.id) throw new Error("Not signed in");
      const { data, error } = await supabase
        .from("victory_knowledge_base")
        .update(updates)
        .eq("id", id)
        .eq("user_id", user.id)
        .select("id, user_id, title, content, category, tags, created_at, updated_at")
        .single();
      if (error) throw error;
      if (params.title || params.content) {
        const fullText = `${params.title || data.title}\n\n${params.content || data.content || ""}`;
        triggerEmbedding("victory_knowledge_base", data.id, fullText);
        supabase.functions
          .invoke("victory-profile-builder", {
            body: { input: fullText, entry_type: "profile_update" },
          })
          .then(() => queryClient.invalidateQueries({ queryKey: ["victory-profile"] }))
          .catch(() => {});
      }
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["victory-kb"] });
    },
    onError: (err: any) => toast.error(displayError(err, "Failed to update entry")),
  });

  const deleteEntry = useMutation({
    mutationFn: async (id: string) => {
      if (!user?.id) throw new Error("Not signed in");
      const { error } = await supabase.from("victory_knowledge_base").delete().eq("id", id).eq("user_id", user.id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["victory-kb"] });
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
