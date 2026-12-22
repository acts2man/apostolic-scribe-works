import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

// Voice-training curation, extracted from the old standalone panel so My Library
// can BE the voice training rather than sit next to a separate tab for it.
//
// Ten messages teach the voice. Which ten is the preacher's choice, and it
// belongs on the same list as the messages themselves — a separate tab meant the
// library showed 25 entries with no sign that only 10 reach the engine.
export const MAX_SELECTED = 10;

export interface TrainingRow {
  id: string;
  title: string;
  chars: number;
  score: number;
  voice_rank: number | null;
}

/** Bands from the observed spread: preached manuscripts 3.6-5.1, mixed 2.0-3.6, notes 0.6-1.7. */
export function voiceStrength(score: number): { label: string; tone: string } {
  if (score >= 3.5) return { label: "Strong voice", tone: "text-accent" };
  if (score >= 2.0) return { label: "Some voice", tone: "text-muted-foreground" };
  return { label: "Mostly notes", tone: "text-muted-foreground/60" };
}

export interface BuildInputCounts {
  messages: number;
  phrases: number;
  rules: number;
}

export function useVoiceTraining() {
  const [rows, setRows] = useState<TrainingRow[] | null>(null);
  const [counts, setCounts] = useState<BuildInputCounts | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [choosing, setChoosing] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    const { data, error } = await supabase.rpc("voice_corpus_overview" as never);
    if (error) {
      setError(error.message);
      setRows([]);
      return;
    }
    setRows(
      ((data ?? []) as unknown as Array<Record<string, unknown>>).map((r) => ({
        id: String(r.id),
        title: String(r.title ?? ""),
        chars: Number(r.chars ?? 0),
        score: Number(r.score ?? 0),
        voice_rank: r.voice_rank == null ? null : Number(r.voice_rank),
      })),
    );
  }, []);

  // The four numbers the Message Builder actually reads. Deliberately NOT the
  // voice profile's confidence percentage: generate-direct never reads
  // voice_profiles, so showing that beside the messages would claim the system
  // learns from something it does not look at.
  const loadCounts = useCallback(async () => {
    const { data: auth } = await supabase.auth.getUser();
    const uid = auth?.user?.id;
    if (!uid) return;
    const head = { count: "exact" as const, head: true };
    const [messages, phrases, prefs, corrections] = await Promise.all([
      supabase.from("knowledge_base_entries").select("*", head)
        .eq("user_id", uid).not("voice_rank", "is", null),
      supabase.from("phrasebook_v2").select("*", head).eq("user_id", uid),
      supabase.from("voice_preferences").select("*", head).eq("user_id", uid),
      // "conversational" rows are the old indiscriminate auto-capture — chat
      // transcript, not rules. Generation excludes them, so this count must too.
      supabase.from("correction_memory").select("*", head)
        .eq("user_id", uid).eq("active", true).neq("correction_type", "conversational"),
    ]);
    // "0 of 10 messages teaching your voice" must never be said because a read failed.
    if ([messages, phrases, prefs, corrections].some((r) => r.error)) return;
    setCounts({
      messages: messages.count ?? 0,
      phrases: phrases.count ?? 0,
      rules: (prefs.count ?? 0) + (corrections.count ?? 0),
    });
  }, []);

  const refresh = useCallback(async () => {
    await Promise.all([load(), loadCounts()]);
  }, [load, loadCounts]);

  useEffect(() => { void refresh(); }, [refresh]);

  const chooseForMe = useCallback(async () => {
    setChoosing(true);
    try {
      const { data, error } = await supabase.rpc("rank_voice_corpus" as never);
      if (error) throw error;
      const picked = (data ?? []) as unknown as unknown[];
      await refresh();
      toast.success(
        picked.length === 1
          ? "Selected 1 message to teach your voice"
          : `Selected ${picked.length} messages to teach your voice`,
      );
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not choose your messages");
    } finally {
      setChoosing(false);
    }
  }, [refresh]);

  const add = useCallback(async (id: string) => {
    setBusyId(id);
    try {
      const { data, error } = await supabase.rpc(
        "add_to_voice_training" as never, { p_entry_id: id } as never,
      );
      if (error) throw error;
      if (data === null) {
        toast.error(`All ${MAX_SELECTED} slots are full — remove one first.`);
        return;
      }
      await refresh();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not add this message");
    } finally {
      setBusyId(null);
    }
  }, [refresh]);

  const remove = useCallback(async (id: string) => {
    setBusyId(id);
    try {
      const { error } = await supabase.rpc(
        "remove_from_voice_training" as never, { p_entry_id: id } as never,
      );
      if (error) throw error;
      await refresh();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not remove this message");
    } finally {
      setBusyId(null);
    }
  }, [refresh]);

  const byId = new Map((rows ?? []).map((r) => [r.id, r]));
  const selectedCount = (rows ?? []).filter((r) => r.voice_rank != null).length;

  return {
    rows, byId, counts, error, choosing, busyId, selectedCount,
    chooseForMe, add, remove, refresh,
  };
}
