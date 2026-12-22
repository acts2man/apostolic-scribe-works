import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { displayError } from "@/lib/edgeFunctionError";

export type StudyNoteSource = "bible_reader" | "study_engine" | "study_tools" | "manual";

export interface StudyNoteV2 {
  id: string;
  user_id: string;
  title: string | null;
  content: string | null;
  source_type: StudyNoteSource;
  source_reference: string | null;
  source_study_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface CreateStudyNoteInput {
  title?: string;
  content?: string;
  source_type?: StudyNoteSource;
  source_reference?: string;
  source_study_id?: string;
}

export function useStudyNotesV2() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ["study_notes_v2", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("study_notes_v2" as any)
        .select("*")
        // Explicit owner filter — "Admins can view all study notes" exists on this
        // table, so RLS alone would mix other users' notes into this user's list.
        .eq("user_id", user!.id)
        .order("updated_at", { ascending: false })
        .limit(200);
      if (error) throw error;
      return (data as unknown as StudyNoteV2[]) ?? [];
    },
    enabled: !!user,
  });

  const createNote = useMutation({
    mutationFn: async (input: CreateStudyNoteInput): Promise<StudyNoteV2> => {
      if (!user) throw new Error("Not signed in");
      const { data, error } = await supabase
        .from("study_notes_v2" as any)
        .insert({
          user_id: user.id,
          title: input.title ?? null,
          content: input.content ?? null,
          source_type: input.source_type ?? "manual",
          source_reference: input.source_reference ?? null,
          source_study_id: input.source_study_id ?? null,
        } as any)
        .select()
        .single();
      if (error) throw error;
      return data as unknown as StudyNoteV2;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["study_notes_v2"] });
    },
    onError: (e: any) => toast.error(displayError(e, "Failed to save note"), { id: "note-save" }),
  });

  const updateNote = useMutation({
    mutationFn: async ({ id, ...updates }: { id: string } & Partial<CreateStudyNoteInput>) => {
      const { error } = await supabase
        .from("study_notes_v2" as any)
        .update(updates as any)
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["study_notes_v2"] });
    },
    onError: (e: any) => toast.error(displayError(e, "Failed to update note"), { id: "note-save" }),
  });

  const deleteNote = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("study_notes_v2" as any).delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["study_notes_v2"] });
      toast.success("Note removed");
    },
    onError: (e: any) => toast.error(displayError(e, "Failed to delete note")),
  });

  const appendToNote = useMutation({
    mutationFn: async ({ id, additionalContent }: { id: string; additionalContent: string }) => {
      const existing = (query.data || []).find((n) => n.id === id);
      const merged = existing?.content
        ? `${existing.content}\n\n${additionalContent}`
        : additionalContent;
      const { error } = await supabase
        .from("study_notes_v2" as any)
        .update({ content: merged } as any)
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["study_notes_v2"] });
    },
    onError: (e: any) => toast.error(displayError(e, "Failed to append")),
  });

  return {
    notes: query.data ?? [],
    isLoading: query.isLoading,
    error: query.error,
    refetch: query.refetch,
    createNote,
    updateNote,
    deleteNote,
    appendToNote,
  };
}
