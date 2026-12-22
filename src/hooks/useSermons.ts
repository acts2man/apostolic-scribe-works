import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { dismissSermonJob, type GeneratedSermon } from "./useSermonGeneration";
import { displayError } from "@/lib/edgeFunctionError";

export interface SermonRow {
  id: string;
  user_id: string;
  title: string;
  topic: string | null;
  scripture: string | null;
  audience: string | null;
  tone: string | null;
  goal: string | null;
  /** Only on a message opened with loadSermon: the list leaves it out (about 65 KB each). */
  content?: GeneratedSermon;
  status: string;
  prep_stage: string | null;
  use_voice: boolean;
  // Not a column in the database (checked live 2026-12-22): the style is in content.preaching_style.
  preaching_style?: string | null;
  created_at: string;
  updated_at: string;
}

/**
 * The list is read on the Overview, Notes, the Message Builder and My Sermons, and again after
 * every save. With `*` that was every message in full each time: 2 MB for 35 messages, and
 * nearly half of the database's work under load. The text is read when a message is opened.
 */
const LIST_COLUMNS = "id, user_id, title, topic, scripture, audience, tone, goal, status, prep_stage, use_voice, created_at, updated_at";

export function useSermons() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ["sermons", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("sermons")
        .select(LIST_COLUMNS)
        // Explicit owner filter. RLS alone is no longer sufficient here: the admin
        // dashboard added an "Admins can view all sermons" SELECT policy, so for an
        // admin RLS returns every user's rows and this personal list would show them.
        .eq("user_id", user!.id)
        .order("updated_at", { ascending: false });
      if (error) throw error;
      return data as unknown as SermonRow[];
    },
    enabled: !!user,
  });

  /** One message in full. */
  const loadSermon = async (id: string): Promise<SermonRow> => {
    const { data, error } = await supabase.from("sermons").select("*").eq("id", id).eq("user_id", user!.id).single();
    if (error) throw error;
    return data as unknown as SermonRow;
  };

  const saveSermon = useMutation({
    mutationFn: async (params: {
      title: string;
      topic?: string;
      scripture?: string;
      audience?: string;
      tone?: string;
      goal?: string;
      content: GeneratedSermon;
      useVoice?: boolean;
    }) => {
      const { data, error } = await supabase
        .from("sermons")
        .insert({
          user_id: user!.id,
          title: params.title,
          topic: params.topic || null,
          scripture: params.scripture || null,
          audience: params.audience || null,
          tone: params.tone || null,
          goal: params.goal || null,
          content: params.content as any,
          use_voice: params.useVoice ?? false,
          // NOTE: preaching_style is intentionally NOT written here — it lives in
          // content.preaching_style (JSONB) while PostgREST's cache is stale. See
          // SermonBuilder.buildPersistedSermonContent.
        })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["sermons"] });
      toast.success("Sermon saved successfully");
    },
    onError: (err: any) => toast.error(displayError(err, "Failed to save sermon")),
  });

  const updateSermonFn = async ({ id, ...updates }: { id: string; title?: string; content?: GeneratedSermon; status?: string }) => {
    // .eq("user_id") is defense-in-depth on top of RLS; .select("id") returns the
    // affected rows so we can detect a zero-row no-op. A Supabase UPDATE that
    // matches no rows resolves with error === null, so without this check a stale
    // id or an RLS rejection would look identical to a successful save (autosave
    // would set "Saved" though nothing was written). Treat 0 rows as a failure.
    const query = supabase.from("sermons").update(updates as any).eq("id", id);
    const { data, error } = await (user ? query.eq("user_id", user.id) : query).select("id");
    if (error) throw error;
    if (!data || data.length === 0) {
      throw new Error("Update affected 0 rows — the message was not saved (it may have been removed, or you may not have access).");
    }
  };

  const updateSermon = useMutation({
    mutationFn: updateSermonFn,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["sermons"] });
      toast.success("Sermon updated");
    },
    onError: (err: any) => toast.error(displayError(err, "Failed to update sermon")),
  });

  /** Silent update for autosave — no toast, just invalidates cache */
  const silentUpdateSermon = useMutation({
    mutationFn: updateSermonFn,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["sermons"] });
    },
    onError: () => {},
  });

  const deleteSermon = useMutation({
    mutationFn: async (id: string) => {
      const { data, error } = await supabase.from("sermons").delete().eq("id", id).eq("user_id", user!.id).select("jobId:content->>jobId" as "id");
      if (error) throw error;
      // A deleted message must not come back as "a build you have not seen yet".
      dismissSermonJob((data?.[0] as unknown as { jobId?: string } | undefined)?.jobId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["sermons"] });
      toast.success("Sermon deleted");
    },
    onError: (err: any) => toast.error(displayError(err, "Failed to delete sermon")),
  });

  return { sermons: query.data ?? [], isLoading: query.isLoading,
    error: query.error,
    refetch: query.refetch, loadSermon, saveSermon, updateSermon, silentUpdateSermon, deleteSermon };
}
