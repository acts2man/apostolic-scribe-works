import { useState, useEffect, useCallback, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

export type SessionType = "voice_studio" | "sermon_builder" | "notes_to_message" | "study_session" | "refinement_session";
export type SessionStatus = "active" | "paused" | "archived" | "completed";

export interface WorkspaceSessionData {
  id: string;
  session_type: SessionType;
  workspace_key: string;
  title: string;
  status: SessionStatus;
  active_payload: Record<string, any>;
  ui_state: Record<string, any>;
  conversation_history: any[];
  generated_artifacts: any[];
  current_focus: string | null;
  last_active_at: string;
  created_at: string;
  archived_at: string | null;
}

interface UseWorkspaceSessionOptions {
  sessionType: SessionType;
  workspaceKey: string;
  /** Debounce interval for auto-save in ms (default 2000) */
  debounceMs?: number;
}

export function useWorkspaceSession({ sessionType, workspaceKey, debounceMs = 2000 }: UseWorkspaceSessionOptions) {
  const { user } = useAuth();
  const [session, setSession] = useState<WorkspaceSessionData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [lastSaved, setLastSaved] = useState<Date | null>(null);
  const [isRestored, setIsRestored] = useState(false);
  const saveTimer = useRef<ReturnType<typeof setTimeout>>();
  const pendingPayload = useRef<Record<string, any> | null>(null);

  // Load active session on mount
  const loadedKeyRef = useRef<string | null>(null);
  useEffect(() => {
    if (!user) { setIsLoading(false); return; }

    // Reset load state when the workspace key changes on an already-mounted hook.
    // A cold page load resolves activeSermonId asynchronously, so CoachPanel's key
    // flips voice_coach:unbound → voice_coach:<id> after mount. Without this reset
    // `session` still describes the OLD key while the new row loads, and that null/
    // stale session slips past the consumer's key-match guard — letting the panel
    // lock itself into an empty state before the real conversation row arrives.
    // Clearing session/isRestored and re-raising isLoading makes the consumer's
    // `if (isLoading) return` gate hold through the transition. No-op for
    // constant-key consumers (SermonBuilder, StudyEngine, VoiceStudio) whose key
    // never changes, so this branch never runs for them.
    if (loadedKeyRef.current !== null && loadedKeyRef.current !== workspaceKey) {
      if (saveTimer.current) clearTimeout(saveTimer.current); // abandon the old key's pending save
      pendingPayload.current = null;
      setSession(null);
      setIsRestored(false);
      setIsLoading(true);
    }
    loadedKeyRef.current = workspaceKey;

    let cancelled = false;

    (async () => {
      try {
        const { data, error } = await (supabase.from("workspace_sessions" as any)
          .select("*")
          .eq("user_id", user.id)
          .eq("workspace_key", workspaceKey)
          .eq("status", "active")
          .order("last_active_at", { ascending: false })
          .limit(1)
          .maybeSingle() as any);

        if (cancelled) return;
        if (error) { console.error("Session load error:", error); }
        if (data) {
          setSession(data as WorkspaceSessionData);
          setIsRestored(true);
        }
      } catch (e) {
        console.error("Failed to load workspace session:", e);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    })();

    return () => { cancelled = true; };
  }, [user, workspaceKey]);

  // Flush pending save on unmount
  useEffect(() => {
    return () => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
      if (pendingPayload.current && session?.id && user) {
        // Fire-and-forget save
        (supabase.from("workspace_sessions" as any) as any)
          .update({ ...pendingPayload.current, last_active_at: new Date().toISOString() })
          .eq("id", session.id)
          .then(() => {});
      }
    };
  }, [session?.id, user]);

  const saveSession = useCallback(async (updates: Partial<Pick<WorkspaceSessionData, "active_payload" | "ui_state" | "conversation_history" | "generated_artifacts" | "current_focus" | "title">>) => {
    if (!user) return;

    const payload = {
      ...updates,
      last_active_at: new Date().toISOString(),
    };

    // Bug 2c — Track the latest payload for BOTH paths. Previously only the update
    // path set this, so a brand-new thread's first messages were held only in the
    // debounced timer / in-flight insert and could be lost on a fast unmount. Once
    // the create resolves and a session.id exists, the unmount flush can persist
    // this pending payload.
    pendingPayload.current = payload;

    if (session?.id) {
      // Update existing
      if (saveTimer.current) clearTimeout(saveTimer.current);
      saveTimer.current = setTimeout(async () => {
        setIsSaving(true);
        try {
          const { error } = await (supabase.from("workspace_sessions" as any) as any)
            .update(payload)
            .eq("id", session.id);
          if (!error) {
            setLastSaved(new Date());
            setSession(prev => prev ? { ...prev, ...updates } as WorkspaceSessionData : prev);
          }
        } finally {
          setIsSaving(false);
          pendingPayload.current = null;
        }
      }, debounceMs);
    } else {
      // Create new session
      setIsSaving(true);
      try {
        const newSession = {
          user_id: user.id,
          session_type: sessionType,
          workspace_key: workspaceKey,
          title: updates.title || "Untitled Session",
          status: "active",
          active_payload: updates.active_payload || {},
          ui_state: updates.ui_state || {},
          conversation_history: updates.conversation_history || [],
          generated_artifacts: updates.generated_artifacts || [],
          current_focus: updates.current_focus || null,
          last_active_at: new Date().toISOString(),
        };

        const { data, error } = await (supabase.from("workspace_sessions" as any) as any)
          .insert(newSession)
          .select()
          .single();

        if (!error && data) {
          setSession(data as WorkspaceSessionData);
          setLastSaved(new Date());
        }
      } finally {
        setIsSaving(false);
        pendingPayload.current = null;
      }
    }
  }, [user, session?.id, sessionType, workspaceKey, debounceMs]);

  const clearSession = useCallback(async () => {
    if (!session?.id) { setSession(null); return; }
    try {
      await (supabase.from("workspace_sessions" as any) as any)
        .update({ status: "completed", archived_at: new Date().toISOString() })
        .eq("id", session.id);
    } catch {}
    setSession(null);
    setIsRestored(false);
    setLastSaved(null);
  }, [session?.id]);

  const archiveSession = useCallback(async () => {
    if (!session?.id) return;
    try {
      await (supabase.from("workspace_sessions" as any) as any)
        .update({ status: "archived", archived_at: new Date().toISOString() })
        .eq("id", session.id);
    } catch {}
    setSession(null);
    setIsRestored(false);
  }, [session?.id]);

  return {
    session,
    isLoading,
    isSaving,
    lastSaved,
    isRestored,
    saveSession,
    clearSession,
    archiveSession,
  };
}
