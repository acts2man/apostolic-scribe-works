import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { triggerEmbedding } from "@/hooks/useEmbeddings";
import { displayError } from "@/lib/edgeFunctionError";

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
        // Not "*": that also downloads the 768-number embedding of every message.
        .select("id, user_id, title, content, tags, scripture_refs, tone, date_preached, created_at, updated_at, voice_rank")
        // Explicit owner filter — see the note in useSermons. An admin SELECT policy
        // exists on this table, so RLS alone would mix other users' entries into
        // this user's own corpus (and into the Voice Profile training view).
        .eq("user_id", user!.id)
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
      // Trigger embedding generation in background
      const text = `${params.title}\n\n${params.content || ""}`;
      triggerEmbedding("knowledge_base_entries", data.id, text);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["knowledge-base"] });
      toast.success("Entry saved to Knowledge Base");
    },
    // The knowledge base limit is enforced by a database trigger (see
    // 20261212_kb_entry_limit...), which raises check_violation with a message
    // already written for the preacher. Show THAT rather than burying it under a
    // generic "Failed to save entry" — otherwise a full library looks like a bug.
    onError: (err: any) => {
      const isLimit = err?.code === "23514" ||
        /knowledge base is full/i.test(err?.message ?? "");
      toast.error(
        isLimit
          ? (err.message ?? "Your knowledge base is full. Remove a message before adding another.")
          : displayError(err, "Failed to save entry"),
      );
    },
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
      // Re-embed on update
      if (params.title || params.content) {
        const text = `${params.title || data.title}\n\n${params.content || data.content || ""}`;
        triggerEmbedding("knowledge_base_entries", data.id, text);
      }
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["knowledge-base"] });
      toast.success("Entry updated");
    },
    onError: (err: any) => toast.error(displayError(err, "Failed to update entry")),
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
