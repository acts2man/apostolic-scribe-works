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
  // Distinct from isRestored: isSettled means "the load finished" regardless of
  // whether a row was found. isRestored is only true when a row WAS found and
  // restored. Consumers that need to act once loading is done — even on an empty
  // workspace with no row (e.g. mount-time job recovery) — must gate on isSettled,
  // not isRestored, which would never flip true and block them forever.
  const [isSettled, setIsSettled] = useState(false);
  const saveTimer = useRef<ReturnType<typeof setTimeout>>();
  const pendingPayload = useRef<Record<string, any> | null>(null);
  // Guards the create path against concurrent inserts (see saveSession).
  const creatingRef = useRef(false);

  const loadFailedRef = useRef(false);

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
      setIsSettled(false);
      setIsLoading(true);
    }
    loadedKeyRef.current = workspaceKey;

    let cancelled = false;

    (async () => {
      try {
        // A read that fails once must not look like "no saved work": the page would open blank
        // over work that is still there. Three tries, then remember that the load failed.
        const read = () => supabase.from("workspace_sessions" as any)
          .select("*")
          .eq("user_id", user.id)
          .eq("workspace_key", workspaceKey)
          .eq("status", "active")
          .order("last_active_at", { ascending: false })
          .limit(1)
          .maybeSingle() as any;
        loadFailedRef.current = false;
        let { data, error } = await read();
        for (let wait = 700; error && wait <= 1400 && !cancelled; wait *= 2) {
          await new Promise((r) => setTimeout(r, wait));
          if (!cancelled) ({ data, error } = await read());
        }

        if (cancelled) return;
        if (error) { loadFailedRef.current = true; console.error("Session load error:", error); }
        if (data) {
          setSession(data as WorkspaceSessionData);
          setIsRestored(true);
        }
      } catch (e) {
        console.error("Failed to load workspace session:", e);
      } finally {
        // isSettled flips true whether or not a row was found — this is the
        // reliable "load finished" signal. (isRestored above only flips when a
        // row was actually restored.)
        if (!cancelled) { setIsLoading(false); setIsSettled(true); }
      }
    })();

    return () => { cancelled = true; };
  }, [user, workspaceKey]);

  // Flush pending save on unmount
  useEffect(() => {
    return () => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
      if (pendingPayload.current && session?.id && user) {
        // Fire-and-forget save (we're unmounting) — but surface a failure or a
        // zero-row no-op instead of swallowing it, so a lost last edit is visible.
        (supabase.from("workspace_sessions" as any) as any)
          .update({ ...pendingPayload.current, last_active_at: new Date().toISOString() })
          .eq("id", session.id)
          .select("id")
          .then((res: any) => {
            if (res?.error) {
              console.error("[useWorkspaceSession] unmount flush failed:", res.error.message);
            } else if (!res?.data || res.data.length === 0) {
              console.error(`[useWorkspaceSession] unmount flush matched 0 rows (id ${session.id}) — last edit not persisted.`);
            }
          });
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
          // .select("id") returns affected rows: a Supabase UPDATE that matches no
          // rows resolves with error === null, so without this a stale/removed row
          // would look like a successful save. Mirror the sermons save-path check.
          const { data, error } = await (supabase.from("workspace_sessions" as any) as any)
            .update(payload)
            .eq("id", session.id)
            .select("id");
          if (error) {
            console.error("[useWorkspaceSession] session update failed:", error.message);
          } else if (!data || data.length === 0) {
            // The row is gone (deleted/archived elsewhere). Drop our stale handle so
            // the next save recreates the session instead of silently no-op'ing.
            console.error(`[useWorkspaceSession] session update matched 0 rows (id ${session.id}) — recreating on next save.`);
            setSession(null);
          } else {
            setLastSaved(new Date());
            setSession(prev => prev ? { ...prev, ...updates } as WorkspaceSessionData : prev);
            pendingPayload.current = null;
          }
        } finally {
          setIsSaving(false);
        }
      }, debounceMs);
    } else {
      // Create new session. Guard against concurrent inserts: two saveSession calls
      // that both fire before `session` state updates would each take this branch and
      // insert a SECOND row (duplicate voice_coach:* / sermon_builder_current rows —
      // the exact failure the load path then has to paper over with newest-wins).
      // A create already in flight? Skip — the latest payload is already held in
      // pendingPayload, and the next debounced save persists it via the update path
      // once session.id exists.
      if (creatingRef.current) return;
      creatingRef.current = true;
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

        if (error?.code === "23505") {
          // An active row already exists: another tab made it first, or it could not be read when
          // this page opened. Every later insert would be refused too, so nothing more would be
          // saved. After a failed read its work was never shown here, so it is set aside
          // (archived), not written over; otherwise carry on saving to that row.
          const mine = () => (supabase.from("workspace_sessions" as any) as any);
          if (loadFailedRef.current) {
            const { error: aside } = await mine()
              .update({ status: "archived", archived_at: new Date().toISOString() })
              .eq("user_id", user.id).eq("workspace_key", workspaceKey).eq("status", "active");
            if (!aside) {
              loadFailedRef.current = false;
              const again = await mine().insert(newSession).select().single();
              if (again.data) { setSession(again.data as WorkspaceSessionData); setLastSaved(new Date()); }
            }
          } else {
            const { data: row } = await mine()
              .update({ ...payload, status: "active" })
              .eq("user_id", user.id).eq("workspace_key", workspaceKey).eq("status", "active")
              .select().maybeSingle();
            if (row) { setSession(row as WorkspaceSessionData); setLastSaved(new Date()); }
          }
        } else if (error) {
          // Do NOT clear pendingPayload — leaving it set lets a later save retry
          // rather than losing the thread. session stays null, so the next save
          // re-enters create (guarded again by creatingRef).
          console.error("[useWorkspaceSession] session create failed:", error.message);
        } else if (data) {
          setSession(data as WorkspaceSessionData);
          setLastSaved(new Date());
          pendingPayload.current = null;
        }
      } finally {
        setIsSaving(false);
        creatingRef.current = false;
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
    isSettled,
    saveSession,
    clearSession,
    archiveSession,
  };
}
