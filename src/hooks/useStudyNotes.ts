import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { displayError } from "@/lib/edgeFunctionError";

export type HighlightColor = "gold" | "blue" | "green" | "red";
export type NoteType = "highlight" | "note";

export interface StudyNote {
  id: string;
  note_type: NoteType;
  content: string;
  highlighted_text: string;
  highlight_color: HighlightColor;
  source_verse: string | null;
  source_study_mode: string | null;
  source_study_id: string | null;
  session_id: string | null;
  metadata: Record<string, any>;
  created_at: string;
  updated_at: string;
}

const MARK_LABEL: Record<HighlightColor, string> = { gold: "Revelation", blue: "Doctrine", green: "Application", red: "Conviction" };

/**
 * @param onView Opens My highlights. When given, the "saved" message carries a
 *   View button so the member can see where the mark went.
 */
export function useStudyNotes(sessionId?: string, onView?: () => void) {
  const { user } = useAuth();
  const [notes, setNotes] = useState<StudyNote[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchNotes = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const query = supabase
        .from("study_notes" as any)
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(100);

      const { data, error } = await query as any;
      if (error) throw error;
      setNotes(data || []);
    } catch (e: any) {
      console.error("Failed to fetch notes:", e);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchNotes();
  }, [fetchNotes]);

  const addHighlight = useCallback(async (
    text: string,
    color: HighlightColor,
    sourceVerse?: string,
    studyMode?: string,
    noteContent?: string
  ) => {
    if (!user) { toast.error("Sign in to save highlights"); return null; }
    try {
      const { data, error } = await supabase.from("study_notes" as any).insert({
        user_id: user.id,
        note_type: noteContent ? "note" : "highlight",
        content: noteContent || "",
        highlighted_text: text,
        highlight_color: color,
        source_verse: sourceVerse || null,
        source_study_mode: studyMode || null,
        session_id: sessionId || null,
      } as any).select().single();
      if (error) throw error;
      setNotes(prev => [data as any, ...prev]);
      toast.success(
        noteContent ? `Comment saved, marked ${MARK_LABEL[color]}` : `Marked ${MARK_LABEL[color]}`,
        {
          description: "Saved to My highlights in the Study Engine.",
          duration: 6000,
          action: onView ? { label: "View", onClick: onView } : undefined,
        },
      );
      return data;
    } catch (e: any) {
      toast.error(displayError(e, "Failed to save"));
      return null;
    }
  }, [user, sessionId, onView]);

  const addNote = useCallback(async (
    content: string,
    sourceVerse?: string,
    studyMode?: string,
    highlightedText?: string
  ) => {
    if (!user) { toast.error("Sign in to save notes"); return null; }
    try {
      const { data, error } = await supabase.from("study_notes" as any).insert({
        user_id: user.id,
        note_type: "note",
        content,
        highlighted_text: highlightedText || "",
        highlight_color: "gold",
        source_verse: sourceVerse || null,
        source_study_mode: studyMode || null,
        session_id: sessionId || null,
      } as any).select().single();
      if (error) throw error;
      setNotes(prev => [data as any, ...prev]);

      // Mirror to the main notes table so it appears in Notes tab
      const noteTitle = highlightedText
        ? `Study Note: ${highlightedText.slice(0, 60)}`
        : `Study Note: ${content.slice(0, 60)}`;
      await supabase.from("notes").insert({
        user_id: user.id,
        title: noteTitle,
        content,
        scripture_ref: sourceVerse || null,
      }).then(({ error: mirrorError }) => {
        if (mirrorError) console.error("Failed to mirror note:", mirrorError);
      });

      toast.success("Note saved");
      return data;
    } catch (e: any) {
      toast.error(displayError(e, "Failed to save note"));
      return null;
    }
  }, [user, sessionId]);

  const updateNote = useCallback(async (id: string, content: string) => {
    try {
      const { error } = await supabase.from("study_notes" as any).update({ content } as any).eq("id", id);
      if (error) throw error;
      setNotes(prev => prev.map(n => n.id === id ? { ...n, content } : n));
      toast.success("Note updated");
    } catch (e: any) {
      toast.error(displayError(e, "Failed to update"));
    }
  }, []);

  const deleteNote = useCallback(async (id: string) => {
    try {
      const { error } = await supabase.from("study_notes" as any).delete().eq("id", id);
      if (error) throw error;
      setNotes(prev => prev.filter(n => n.id !== id));
      toast.success("Removed");
    } catch (e: any) {
      toast.error(displayError(e, "Failed to delete"));
    }
  }, []);

  return { notes, loading, addHighlight, addNote, updateNote, deleteNote, refetch: fetchNotes };
}
