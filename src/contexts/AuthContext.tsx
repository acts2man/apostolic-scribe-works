import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { lockVictory } from "@/lib/victoryLock";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { User, Session } from "@supabase/supabase-js";
import {
  setViewAsLog, saveViewAs, readSavedViewAs, clearSavedViewAs, savedViewAsIsFresh,
} from "@/lib/viewAs";

/** The member an admin is viewing as (from get_impersonation_context). */
export interface ViewAsTarget {
  id: string;
  email: string | null;
  full_name: string;
  display_name: string | null;
  avatar_url: string | null;
  role: string | null;
  plan: string | null;
  is_admin: boolean;
  onboarding_completed: boolean;
}

interface AuthContextType {
  /**
   * The EFFECTIVE user: the member being viewed while an admin uses View As,
   * otherwise the person signed in. Every data read keys on this.
   */
  user: User | null;
  /** The person actually signed in. Admin gates, permission to View As and the audit use this. */
  actualUser: User | null;
  /** Always the real sign-in: the JWT never changes during View As. */
  session: Session | null;
  loading: boolean;
  /** True while viewing as another member. Everything is read-only then. */
  isViewingAs: boolean;
  viewAsTarget: ViewAsTarget | null;
  viewAsLogId: string | null;
  /** Whether the signed-in person may use View As (admin or owner, checked by the server). */
  canViewAs: boolean;
  startViewAs: (targetUserId: string) => Promise<void>;
  stopViewAs: () => Promise<void>;
  signUp: (email: string, password: string, displayName?: string) => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const ERRORS: Record<string, string> = {
  not_authorized: "Only an admin can view as another member.",
  cannot_impersonate_self: "You can't view as yourself.",
  target_not_found: "That account was not found.",
};

async function rpc(name: string, args?: Record<string, unknown>) {
  const { data, error } = await (supabase.rpc as any)(name, args);
  if (error) throw new Error(error.message || "Request failed");
  return data as any;
}

/** A User-shaped stand-in for the viewed member, so code that reads user.id reads theirs. */
function asUser(actual: User, t: ViewAsTarget): User {
  return {
    ...actual,
    id: t.id,
    email: t.email ?? undefined,
    phone: undefined,
    user_metadata: { display_name: t.display_name ?? t.full_name },
    app_metadata: { provider: "email", viewed_by: actual.id },
    identities: [],
  } as User;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [actualUser, setActualUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  /** True while the person is signing out on purpose. */
  const leavingRef = useRef(false);
  const [authLoading, setAuthLoading] = useState(true);

  const [canViewAs, setCanViewAs] = useState(false);
  const [viewAsTarget, setViewAsTarget] = useState<ViewAsTarget | null>(null);
  const [viewAsLogId, setViewAsLogId] = useState<string | null>(null);
  // A saved session is being checked after a reload: hold the app until it is decided,
  // so screens do not load the admin's own data first and then flip.
  const [restoring, setRestoring] = useState(() => readSavedViewAs() !== null);
  const restoredFor = useRef<string | null>(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setActualUser(session?.user ?? null);
      setAuthLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      // The session ended by itself (expired, or ended on another device). Without a word the
      // app turns into the empty guest view, which reads as "my work is gone".
      if (event === "SIGNED_OUT") lockVictory();
      if (event === "SIGNED_OUT" && !leavingRef.current && !/^\/(auth|reset-password)/.test(window.location.pathname)) {
        toast.info("You have been signed out. Sign in again to see your work.", {
          id: "session-ended", duration: 30000,
          action: { label: "Sign in", onClick: () => window.location.assign("/auth") },
        });
      }
      setSession(session);
      setActualUser(session?.user ?? null);
      setAuthLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  /** Drop every trace of View As in this tab. Never leaves partial state behind. */
  const clearViewAsState = useCallback(() => {
    setViewAsLog(null);
    clearSavedViewAs();
    setViewAsTarget(null);
    setViewAsLogId(null);
  }, []);

  /** Load the member's identity for a session; clears everything if the server says no. */
  const hydrate = useCallback(async (targetId: string, logId: string) => {
    // The header must be on before anything is read, so the first read is already theirs.
    setViewAsLog(logId);
    try {
      const data = await rpc("get_impersonation_context", { p_target_id: targetId });
      if (!data || data.error || !data.target?.id) throw new Error(ERRORS[data?.error] ?? "Could not load that account.");
      const t = data.target;
      // Clear cached screens so nothing from the admin's own account shows as theirs.
      queryClient.clear();
      setViewAsTarget({
        id: t.id, email: t.email ?? null,
        full_name: t.full_name || t.display_name || t.email || "Member",
        display_name: t.display_name ?? null, avatar_url: t.avatar_url ?? null,
        role: t.role ?? null, plan: t.plan ?? null, is_admin: !!t.is_admin,
        onboarding_completed: !!t.onboarding_completed,
      });
      setViewAsLogId(logId);
    } catch (e) {
      clearViewAsState();
      queryClient.clear();
      throw e;
    }
  }, [clearViewAsState, queryClient]);

  // Who may View As, and restore a recent session after a reload.
  useEffect(() => {
    if (authLoading) return;
    if (!actualUser) {
      setCanViewAs(false);
      if (readSavedViewAs()) clearViewAsState();
      setRestoring(false);
      return;
    }
    if (restoredFor.current === actualUser.id) return;
    restoredFor.current = actualUser.id;
    (async () => {
      let allowed = false;
      try { allowed = (await rpc("_can_impersonate")) === true; } catch { allowed = false; }
      setCanViewAs(allowed);
      const saved = readSavedViewAs();
      if (saved) {
        // Re-checked every time: an admin who was demoted, or a session left too long, does not come back.
        if (allowed && savedViewAsIsFresh(saved) && saved.target_id !== actualUser.id) {
          try { await hydrate(saved.target_id, saved.log_id); } catch { /* cleared */ }
        } else {
          const stale = saved.log_id;
          clearViewAsState();
          rpc("stop_impersonation", { p_log_id: stale }).catch(() => {});
        }
      }
      setRestoring(false);
    })();
  }, [authLoading, actualUser, hydrate, clearViewAsState]);

  const startViewAs = useCallback(async (targetUserId: string) => {
    if (!actualUser) throw new Error("Not signed in.");
    if (!canViewAs) throw new Error(ERRORS.not_authorized);
    if (targetUserId === actualUser.id) throw new Error(ERRORS.cannot_impersonate_self);

    // Close any session already open in this tab first (best effort).
    const previous = viewAsLogId;
    setViewAsLog(null);
    if (previous) await rpc("stop_impersonation", { p_log_id: previous }).catch(() => {});

    const result = await rpc("start_impersonation", { p_target_id: targetUserId });
    if (result?.error) throw new Error(ERRORS[result.error] ?? result.error);
    if (!result?.log_id || !result?.target?.id) throw new Error("Could not start View As.");
    saveViewAs(result.target.id, result.log_id);
    await hydrate(result.target.id, result.log_id);
  }, [actualUser, canViewAs, viewAsLogId, hydrate]);

  const stopViewAs = useCallback(async () => {
    const logId = viewAsLogId ?? readSavedViewAs()?.log_id ?? null;
    // Local exit first: it must work even if the network does not.
    clearViewAsState();
    queryClient.clear();
    if (!logId) return;
    try { await rpc("stop_impersonation", { p_log_id: logId }); } catch { /* the row stays open until its window passes */ }
  }, [viewAsLogId, clearViewAsState, queryClient]);

  const signUp = async (email: string, password: string, displayName?: string) => {
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { display_name: displayName } },
    });
    if (error) throw error;
  };

  const signIn = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
  };

  const signOut = async () => {
    lockVictory(); // Walk in Victory never stays open across a sign-out.
    if (viewAsLogId || readSavedViewAs()) await stopViewAs();
    leavingRef.current = true;
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
    } finally {
      leavingRef.current = false;
    }
  };

  const user = useMemo(
    () => (actualUser && viewAsTarget ? asUser(actualUser, viewAsTarget) : actualUser),
    [actualUser, viewAsTarget],
  );

  return (
    <AuthContext.Provider value={{
      user, actualUser, session, loading: authLoading || restoring,
      isViewingAs: !!viewAsTarget, viewAsTarget, viewAsLogId, canViewAs,
      startViewAs, stopViewAs, signUp, signIn, signOut,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within an AuthProvider");
  return context;
}
