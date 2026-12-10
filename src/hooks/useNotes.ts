import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { displayError } from "@/lib/edgeFunctionError";

export interface NoteRow {
  id: string;
  user_id: string;
  title: string;
  content: string | null;
  scripture_ref: string | null;
  sermon_id: string | null;
  created_at: string;
  updated_at: string;
}

export function useNotes() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ["notes", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("notes")
        .select("*")
        .order("updated_at", { ascending: false });
      if (error) throw error;
      return data as unknown as NoteRow[];
    },
    enabled: !!user,
  });

  const addNote = useMutation({
    mutationFn: async (params: { title: string; content?: string; scripture_ref?: string; sermon_id?: string }) => {
      const { data, error } = await supabase
        .from("notes")
        .insert({
          user_id: user!.id,
          title: params.title,
          content: params.content || null,
          scripture_ref: params.scripture_ref || null,
          sermon_id: params.sermon_id || null,
        })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notes"] });
      toast.success("Note saved");
    },
    onError: (err: any) => toast.error(displayError(err, "Failed to save note")),
  });

  const updateNote = useMutation({
    mutationFn: async ({ id, ...updates }: { id: string; title?: string; content?: string; scripture_ref?: string }) => {
      const { error } = await supabase.from("notes").update(updates).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notes"] });
    },
    onError: (err: any) => toast.error(displayError(err, "Failed to update note")),
  });

  const deleteNote = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("notes").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notes"] });
      toast.success("Note deleted");
    },
    onError: (err: any) => toast.error(displayError(err, "Failed to delete note")),
  });

  return { notes: query.data ?? [], isLoading: query.isLoading,
    error: query.error,
    refetch: query.refetch, addNote, updateNote, deleteNote };
}
