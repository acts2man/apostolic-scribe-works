import { useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase as _supabase } from "@/integrations/supabase/client";
import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * The Victory Wall tables exist in the production database but are not in the
 * auto-generated Supabase types (src/integrations/supabase/types.ts is machine-owned
 * and the backend it is generated from has no such tables). Casting the client once
 * keeps these calls type-checking without hand-editing generated code — the same
 * convention already used in src/hooks/useProfile.ts.
 */
const supabase = _supabase as unknown as SupabaseClient<any>;
import { useAuth } from "@/contexts/AuthContext";
import { displayError } from "@/lib/edgeFunctionError";
import type { DayGates, FastDetail, PrayerDetail, WordDetail } from "@/lib/victoryDay";
import { toManual, toWatch, type Drill, type GateKey, type Manual, type Mark, type Watch, type When } from "@/lib/victoryWall";

/**
 * Walk in Victory — the Wall's data. Every read is owner-filtered explicitly
 * (CLAUDE.md, "RLS Invariant"): RLS is the backstop, not the scoping.
 * Nothing derived is stored; src/lib/victoryWall.ts computes the wall from these rows.
 */

/* ───────────── the nightly watches ───────────── */

export function useVictoryWatches() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const key = ["victory-watches", user?.id];

  const query = useQuery({
    queryKey: key,
    queryFn: async (): Promise<Watch[]> => {
      if (!user) return [];
      const { data, error } = await supabase
        .from("victory_watches")
        .select("*")
        .eq("user_id", user.id)
        .order("watch_date", { ascending: true })
        .limit(1000);
      if (error) throw error;
      return (data ?? []).map((r) => toWatch(r as Record<string, unknown>));
    },
    enabled: !!user,
  });

  /** Writes part of a day's row — the morning prayer, the Word — without sealing it. */
  const saveDay = useMutation({
    mutationFn: async (p: { watch_date: string } & Partial<{
      prayer_minutes: number | null; prayer_when: When | null; prayed_in_spirit: boolean; prayer_note: string | null;
      word_read: string | null; word_answers: Record<string, string>;
      prayer_detail: PrayerDetail; word_detail: WordDetail; fasted: boolean; fast_detail: FastDetail;
    }>) => {
      if (!user) throw new Error("Not signed in");
      const { error } = await supabase
        .from("victory_watches")
        .upsert({ user_id: user.id, ...p }, { onConflict: "user_id,watch_date" });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: key }),
    onError: (e) => toast.error(displayError(e, "Couldn’t save that. Try again.")),
  });

  /** Seals tonight's watch: the stones go in. */
  const seal = useMutation({
    mutationFn: async (w: {
      watch_date: string; marks: Mark[]; nothing_came: boolean; thanks: string | null;
      prayer_minutes: number; prayer_when: When | null; prayed_in_spirit: boolean;
      word_read: string | null; word_said: string | null; fasted: boolean; sealed_line: string | null;
    }) => {
      if (!user) throw new Error("Not signed in");
      const sealed_at = new Date().toISOString();
      const { error } = await supabase
        .from("victory_watches")
        .upsert({ user_id: user.id, ...w, marks: w.marks as never, sealed_at }, { onConflict: "user_id,watch_date" });
      if (error) throw error;
      return sealed_at;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: key }),
    onError: (e) => toast.error(displayError(e, "The watch didn’t seal. Try again.")),
  });

  /** The daily check-in (2026-12-18): each gate held / slipped / not tested, with notes. Any time
   *  of day, and it can be opened and changed again; the first check-in stamps sealed_at. */
  const checkIn = useMutation({
    mutationFn: async (p: { watch_date: string; gates: DayGates; day_note: string | null; sealed_at?: string | null }) => {
      if (!user) throw new Error("Not signed in");
      const sealed_at = p.sealed_at ?? new Date().toISOString();
      const nothing_came = Object.values(p.gates).every((g) => !g || g.v === "none");
      const { error } = await supabase
        .from("victory_watches")
        .upsert({ user_id: user.id, watch_date: p.watch_date, gates: p.gates as never, day_note: p.day_note, nothing_came, sealed_at },
          { onConflict: "user_id,watch_date" });
      if (error) throw error;
      return sealed_at;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: key }),
    onError: (e) => toast.error(displayError(e, "Your check-in didn’t save. Try again.")),
  });

  return {
    checkIn,
    watches: query.data ?? [],
    isLoading: query.isLoading,
    error: query.error,
    refetch: query.refetch,
    saveDay,
    seal,
  };
}

/* ───────────── a fast set against a gate ───────────── */

export interface VictoryFast { id: string; kind: string; days: string[]; gate: GateKey | null; started_on: string; ended_on: string | null }

export function useVictoryFast() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const key = ["victory-fast", user?.id];
  const query = useQuery({
    queryKey: key,
    queryFn: async (): Promise<VictoryFast | null> => {
      if (!user) return null;
      const { data, error } = await supabase
        .from("victory_fasts")
        .select("id, kind, days, gate, started_on, ended_on")
        .eq("user_id", user.id)
        .is("ended_on", null)
        .order("started_on", { ascending: false })
        .limit(1);
      if (error) throw error;
      return ((data ?? [])[0] as VictoryFast | undefined) ?? null;
    },
    enabled: !!user,
  });

  const setFast = useMutation({
    mutationFn: async (p: { kind: string; days: string[]; gate: GateKey }) => {
      if (!user) throw new Error("Not signed in");
      const current = query.data;
      if (current) {
        const { error } = await supabase.from("victory_fasts").update(p).eq("id", current.id).eq("user_id", user.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("victory_fasts").insert({ user_id: user.id, ...p });
        if (error) throw error;
      }
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: key }),
    onError: (e) => toast.error(displayError(e, "Couldn’t set the fast. Try again.")),
  });

  const endFast = useMutation({
    mutationFn: async (today: string) => {
      if (!user || !query.data) return;
      const { error } = await supabase.from("victory_fasts").update({ ended_on: today }).eq("id", query.data.id).eq("user_id", user.id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: key }),
    onError: (e) => toast.error(displayError(e, "Couldn’t end the fast. Try again.")),
  });

  return { fast: query.data ?? null, isLoading: query.isLoading, setFast, endFast };
}

/* ───────────── the armory: approved manuals and the sword drill ───────────── */

export function useFieldManuals() {
  const { user } = useAuth();
  const query = useQuery({
    queryKey: ["victory-field-manuals"],
    queryFn: async (): Promise<Manual[]> => {
      const { data, error } = await supabase
        .from("victory_field_manuals")
        .select("enemy, gate, is_written, lie, practice, verses, display_order")
        .eq("is_published", true)
        .order("display_order", { ascending: true });
      if (error) throw error;
      return (data ?? []).map((r) => toManual(r as Record<string, unknown>));
    },
    enabled: !!user,
    staleTime: 10 * 60 * 1000,
  });
  const byEnemy = useMemo(() => new Map((query.data ?? []).map((m) => [m.enemy, m])), [query.data]);
  return { manuals: query.data ?? [], byEnemy, isLoading: query.isLoading, error: query.error, refetch: query.refetch };
}

export function useSwordDrill() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const key = ["victory-drill", user?.id];
  const query = useQuery({
    queryKey: key,
    queryFn: async (): Promise<Drill[]> => {
      if (!user) return [];
      const { data, error } = await supabase
        .from("victory_drill_progress")
        .select("enemy, verse_ref, times_said, last_said_at")
        .eq("user_id", user.id);
      if (error) throw error;
      return (data ?? []) as Drill[];
    },
    enabled: !!user,
  });

  /** "I can say it" — one more time said from memory. */
  const said = useMutation({
    mutationFn: async (p: { enemy: string; verse_ref: string }) => {
      if (!user) throw new Error("Not signed in");
      const prev = (query.data ?? []).find((d) => d.enemy === p.enemy && d.verse_ref === p.verse_ref)?.times_said ?? 0;
      const { error } = await supabase
        .from("victory_drill_progress")
        .upsert({ user_id: user.id, ...p, times_said: prev + 1, last_said_at: new Date().toISOString() }, { onConflict: "user_id,enemy,verse_ref" });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: key }),
    onError: (e) => toast.error(displayError(e, "Couldn’t record that. Try again.")),
  });

  return { drills: query.data ?? [], isLoading: query.isLoading, said };
}

/* ───────────── the monthly assembly ───────────── */

export interface Assembly {
  month: string; serving: string | null; fruit: string | null;
  to_god: string | null; to_authority: string | null; to_body: string | null; closed_at: string | null;
}

export function useVictoryAssembly(month: string) {
  const { user } = useAuth();
  const qc = useQueryClient();
  const key = ["victory-assembly", user?.id, month];
  const query = useQuery({
    queryKey: key,
    queryFn: async (): Promise<Assembly | null> => {
      if (!user) return null;
      const { data, error } = await supabase
        .from("victory_assemblies")
        .select("month, serving, fruit, to_god, to_authority, to_body, closed_at")
        .eq("user_id", user.id)
        .eq("month", month)
        .maybeSingle();
      if (error) throw error;
      return (data as Assembly | null) ?? null;
    },
    enabled: !!user,
  });

  const close = useMutation({
    mutationFn: async (p: Omit<Assembly, "month" | "closed_at">) => {
      if (!user) throw new Error("Not signed in");
      const { error } = await supabase
        .from("victory_assemblies")
        .upsert({ user_id: user.id, month, ...p, closed_at: new Date().toISOString() }, { onConflict: "user_id,month" });
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: key }); toast.success("The month is closed."); },
    onError: (e) => toast.error(displayError(e, "Couldn’t close the month. Try again.")),
  });

  return { assembly: query.data ?? null, isLoading: query.isLoading, error: query.error, close };
}
