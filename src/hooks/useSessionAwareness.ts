import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

export type SessionType =
  | "sermon_build"
  | "study_session"
  | "notes_to_message"
  | "doctrinal_refinement"
  | "smart_insight_refinement"
  | "victory_guidance";

export interface LiveSession {
  id: string;
  session_type: SessionType;
  active: boolean;
  active_burden: string | null;
  active_scripture_refs: string[];
  current_goal: string | null;
  established_governing_truth: string | null;
  established_main_tension: string | null;
  established_doctrinal_center: string | null;
  established_formation_goal: string | null;
  accepted_patterns: any[];
  rejected_patterns: any[];
  correction_history: any[];
  session_confidence: Record<string, number>;
  drift_flags: any[];
  turn_count: number;
  sermon_id: string | null;
  study_entry_id: string | null;
  created_at: string;
  updated_at: string;
}

export function useSessionAwareness(sessionType?: SessionType) {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  // Fetch active session for the given type
  const { data: activeSession, isLoading, error } = useQuery({
    queryKey: ["live-session", user?.id, sessionType],
    queryFn: async () => {
      if (!user?.id || !sessionType) return null;
      const { data, error } = await supabase
        .from("live_sessions")
        .select("*")
        .eq("user_id", user.id)
        .eq("active", true)
        .eq("session_type", sessionType)
        .order("updated_at", { ascending: false })
        .limit(1);
      if (error) throw error;
      return (data?.[0] as unknown as LiveSession) || null;
    },
    enabled: !!user?.id && !!sessionType,
  });

  // Start a new session (closes any existing active ones of same type)
  const startSession = useMutation({
    mutationFn: async (params: {
      sessionType: SessionType;
      sermonId?: string;
      studyEntryId?: string;
      initialBurden?: string;
      initialScripture?: string[];
    }) => {
      if (!user?.id) throw new Error("Not authenticated");

      // Close existing active sessions of this type
      await supabase
        .from("live_sessions")
        .update({ active: false } as any)
        .eq("user_id", user.id)
        .eq("session_type", params.sessionType)
        .eq("active", true);

      // Create new session
      const { data, error } = await supabase
        .from("live_sessions")
        .insert({
          user_id: user.id,
          session_type: params.sessionType,
          active_burden: params.initialBurden || null,
          active_scripture_refs: params.initialScripture || [],
          sermon_id: params.sermonId || null,
          study_entry_id: params.studyEntryId || null,
        } as any)
        .select()
        .single();

      if (error) throw error;
      return data as unknown as LiveSession;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["live-session"] });
    },
  });

  // Send a session correction (highest priority in current session)
  const sendCorrection = useMutation({
    mutationFn: async (correction: string) => {
      if (!activeSession?.id) throw new Error("No active session");
      const history = [...(activeSession.correction_history || []), {
        text: correction,
        turn: activeSession.turn_count + 1,
        timestamp: Date.now(),
      }];
      const { error } = await supabase
        .from("live_sessions")
        .update({ correction_history: history } as any)
        .eq("id", activeSession.id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["live-session"] });
    },
  });

  // Mark a pattern as accepted or rejected
  const markPattern = useMutation({
    mutationFn: async (params: { pattern: string; accepted: boolean }) => {
      if (!activeSession?.id) throw new Error("No active session");
      const entry = { pattern: params.pattern, turn: activeSession.turn_count + 1 };
      const field = params.accepted ? "accepted_patterns" : "rejected_patterns";
      const existing = params.accepted ? activeSession.accepted_patterns : activeSession.rejected_patterns;
      const { error } = await supabase
        .from("live_sessions")
        .update({ [field]: [...(existing || []), entry] } as any)
        .eq("id", activeSession.id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["live-session"] });
    },
  });

  // End the current session
  const endSession = useMutation({
    mutationFn: async () => {
      if (!activeSession?.id) return;
      const { error } = await supabase
        .from("live_sessions")
        .update({ active: false } as any)
        .eq("id", activeSession.id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["live-session"] });
    },
  });

  return {
    error,
    activeSession,
    isLoading,
    startSession,
    sendCorrection,
    markPattern,
    endSession,
    hasActiveSession: !!activeSession,
    sessionTurn: activeSession?.turn_count || 0,
    sessionBurden: activeSession?.active_burden,
    sessionDriftFlags: activeSession?.drift_flags || [],
  };
}
