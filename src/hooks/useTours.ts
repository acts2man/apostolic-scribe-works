import { useCallback } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

/**
 * Which guided section tours this member has already been shown (or skipped): profiles.tours_seen,
 * { [tourId]: ISO time }. A copy is kept in this browser too, so a tour never comes back just because
 * the save was slow or failed.
 */
const localKey = (uid: string) => `mos-tours-seen:${uid}`;
const readLocal = (uid: string): Record<string, string> => {
  try { return JSON.parse(localStorage.getItem(localKey(uid)) || "{}") || {}; } catch { return {}; }
};
const writeLocal = (uid: string, v: Record<string, string>) => {
  try { localStorage.setItem(localKey(uid), JSON.stringify(v)); } catch { /* private mode */ }
};

export function useTours() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const uid = user?.id;
  const key = ["tours-seen", uid];

  const { data, isFetched } = useQuery({
    queryKey: key,
    enabled: !!uid,
    staleTime: Infinity,
    queryFn: async (): Promise<Record<string, string>> => {
      const { data: row } = await supabase.from("profiles").select("tours_seen").eq("user_id", uid!).maybeSingle();
      return { ...readLocal(uid!), ...(((row as any)?.tours_seen as Record<string, string>) ?? {}) };
    },
  });

  const save = useCallback(async (next: Record<string, string>) => {
    if (!uid) return;
    qc.setQueryData(key, next);
    writeLocal(uid, next);
    await supabase.from("profiles").update({ tours_seen: next } as any).eq("user_id", uid);
  }, [uid, qc]); // eslint-disable-line react-hooks/exhaustive-deps

  const markSeen = useCallback((id: string) => {
    const current = (qc.getQueryData(key) as Record<string, string> | undefined) ?? (uid ? readLocal(uid) : {});
    return save({ ...current, [id]: new Date().toISOString() });
  }, [qc, save, uid]); // eslint-disable-line react-hooks/exhaustive-deps

  /** Settings → "Show the tours again". */
  const reset = useCallback(() => save({}), [save]);

  return { seen: data ?? (uid ? readLocal(uid) : {}), ready: !!uid && isFetched, markSeen, reset };
}
