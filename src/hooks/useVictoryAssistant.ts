import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { triggerEmbedding } from "@/hooks/useEmbeddings";
import { displayError } from "@/lib/edgeFunctionError";
import { invokeEdgeFunction, TIMEOUT } from "@/lib/invokeEdgeFunction";

export const BATTLE_CATEGORIES = [
  "Fear", "Anxiety", "Lust", "Temptation", "Anger", "Offense", "Bitterness",
  "Shame", "Depression", "Loneliness", "Inconsistency", "Pride", "Confusion",
  "Spiritual Dryness", "Discouragement", "Grief", "Comparison", "Worldliness",
  "Lack of Prayer", "Lack of Discipline", "Identity Struggles", "Family Pressure",
  "Financial Stress", "Ministry Fatigue",
] as const;

export const PRAYER_TYPES = [
  "surrender", "faith", "warfare", "repentance", "thanksgiving", "healing", "identity", "endurance",
] as const;

export const EMOTION_OPTIONS = [
  "Anxious", "Overwhelmed", "Discouraged", "Angry", "Lonely", "Ashamed",
  "Confused", "Numb", "Hopeful", "Grateful", "Peaceful", "Determined",
  "Weak", "Tired", "Frustrated", "Hurt",
] as const;

export function useVictoryCheckins() {
  const { user } = useAuth();
  const qc = useQueryClient();

  const query = useQuery({
    queryKey: ["victory-checkins", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("victory_checkins")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(50);
      if (error) throw error;
      return data;
    },
    enabled: !!user,
  });

  const addCheckin = useMutation({
    mutationFn: async (params: {
      battle_category?: string;
      emotion_tags?: string[];
      trigger_tags?: string[];
      freeform_text: string;
      scripture_referenced?: string[];
      prayer_need?: string;
      self_reported_victory?: boolean;
      victory_note?: string;
      feeling?: string;
    }) => {
      const { data, error } = await supabase
        .from("victory_checkins")
        .insert({ user_id: user!.id, ...params })
        .select()
        .single();
      if (error) throw error;
      // Embed check-in for future pattern detection
      const text = params.freeform_text || "";
      if (text.trim()) {
        triggerEmbedding("victory_checkins", data.id, text);
      }
      // Feed the intelligence foundation so the companion learns from this.
      const learnText = [
        params.battle_category ? `Area: ${params.battle_category}.` : "",
        params.feeling ? `Feeling: ${params.feeling}.` : "",
        params.emotion_tags?.length ? `Emotions: ${params.emotion_tags.join(", ")}.` : "",
        params.trigger_tags?.length ? `Triggers: ${params.trigger_tags.join(", ")}.` : "",
        params.freeform_text || "",
        params.victory_note ? `Victory: ${params.victory_note}` : "",
      ]
        .filter(Boolean)
        .join("\n");
      if (learnText.trim()) {
        supabase.functions
          .invoke("victory-profile-builder", {
            body: { input: learnText, entry_type: "check_in" },
          })
          .catch(() => {});
      }
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["victory-checkins"] });
      qc.invalidateQueries({ queryKey: ["victory-profile"] });
      toast.success("Check-in saved · Your companion is learning from this ✓");
    },
    onError: (e: any) => toast.error(displayError(e, "Could not save your check-in.")),
  });

  return { checkins: query.data ?? [], isLoading: query.isLoading,
    error: query.error,
    refetch: query.refetch, addCheckin };
}

export function useVictoryBattles() {
  const { user } = useAuth();
  const qc = useQueryClient();

  const query = useQuery({
    queryKey: ["victory-battles", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("victory_battles")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
    enabled: !!user,
  });

  const addBattle = useMutation({
    mutationFn: async (params: { category: string; intensity?: number; notes?: string }) => {
      const { data, error } = await supabase
        .from("victory_battles")
        .insert({ user_id: user!.id, ...params })
        .select()
        .single();
      if (error) throw error;
      // Teach the profile a new weakness/battle area.
      const learnText = `I'm starting to track a new battle in the area of ${params.category}.${
        params.intensity ? ` Intensity ${params.intensity}/10.` : ""
      }${params.notes ? ` Notes: ${params.notes}` : ""}`;
      supabase.functions
        .invoke("victory-profile-builder", {
          body: { input: learnText, entry_type: "battle" },
        })
        .catch(() => {});
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["victory-battles"] });
      qc.invalidateQueries({ queryKey: ["victory-profile"] });
      toast.success("Battle tracked · Your companion is learning ✓");
    },
    onError: (e: any) => toast.error(displayError(e, "Could not add that battle.")),
  });

  const updateBattle = useMutation({
    mutationFn: async (params: { id: string; status?: string; intensity?: number; notes?: string; resolved_at?: string; breakthrough_notes?: string }) => {
      const { id, ...updates } = params;
      const { data, error } = await supabase
        .from("victory_battles")
        .update(updates)
        .eq("id", id)
        .select()
        .single();
      if (error) throw error;
      // When a battle is resolved, record the breakthrough as a victory.
      if (params.status === "resolved" && data) {
        const area = data.battle_name || data.battle_area || data.category || "this battle";
        const learnText = `I overcame ${area}.${
          params.breakthrough_notes ? ` Breakthrough: ${params.breakthrough_notes}` : ""
        }`;
        supabase.functions
          .invoke("victory-profile-builder", {
            body: { input: learnText, entry_type: "victory" },
          })
          .catch(() => {});
      }
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["victory-battles"] });
      qc.invalidateQueries({ queryKey: ["victory-profile"] });
      toast.success("Battle updated");
    },
    onError: (e: any) => toast.error(displayError(e, "Could not update that battle.")),
  });

  return {
    battles: query.data ?? [],
    activeBattles: (query.data ?? []).filter((b: any) => b.status === "active"),
    resolvedBattles: (query.data ?? []).filter((b: any) => b.status === "resolved"),
    isLoading: query.isLoading,
    error: query.error,
    refetch: query.refetch,
    addBattle,
    updateBattle,
  };
}

export function useVictoryAI() {
  const getResponse = useMutation({
    mutationFn: async (params: { input: string; battleCategory?: string }) => {
      const { data, error } = await invokeEdgeFunction("orchestrator", { action: "victory-assist", source_feature: "victory", ...params }, TIMEOUT.ANALYSIS);
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      return data;
    },
    onError: (e: any) => toast.error(displayError(e, "Could not get a response right now.")),
  });

  const generatePrayer = useMutation({
    mutationFn: async (params: { prayerType: string; battleCategory?: string; context?: string }) => {
      const { data, error } = await invokeEdgeFunction("orchestrator", { action: "generate-prayer", source_feature: "victory", ...params }, TIMEOUT.ANALYSIS);
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      return data;
    },
    onError: (e: any) => toast.error(displayError(e, "Could not build that prayer right now.")),
  });

  const searchScripture = useMutation({
    mutationFn: async (params: { query: string; battleCategory?: string }) => {
      const { data, error } = await invokeEdgeFunction("orchestrator", { action: "scripture-search", source_feature: "victory", ...params }, TIMEOUT.ANALYSIS);
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      return data;
    },
    onError: (e: any) => toast.error(displayError(e, "Could not search scripture right now.")),
  });

  const detectPatterns = useMutation({
    mutationFn: async () => {
      const { data, error } = await invokeEdgeFunction("orchestrator", { action: "detect-patterns", source_feature: "victory" }, TIMEOUT.ANALYSIS);
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      return data;
    },
    onError: (e: any) => toast.error(displayError(e, "Could not look for patterns right now.")),
  });

  return { getResponse, generatePrayer, searchScripture, detectPatterns };
}

export function useVictoryPrayers() {
  const { user } = useAuth();
  const qc = useQueryClient();

  const query = useQuery({
    queryKey: ["victory-prayers", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("victory_prayers")
        .select("*")
        .eq("saved", true)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
    enabled: !!user,
  });

  const savePrayer = useMutation({
    mutationFn: async (params: {
      prayer_type: string; title: string; prayer_text: string;
      scripture_basis?: string[]; battle_category?: string;
    }) => {
      const { data, error } = await supabase
        .from("victory_prayers")
        .insert({ user_id: user!.id, saved: true, ...params })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["victory-prayers"] });
      toast.success("Prayer saved");
    },
    onError: (e: any) => toast.error(displayError(e, "Could not save that prayer.")),
  });

  return { prayers: query.data ?? [], isLoading: query.isLoading,
    error: query.error,
    refetch: query.refetch, savePrayer };
}

// Convert a journal entry's stored HTML into plain text for the profile-builder
// feed only (the saved entry itself stays full HTML). Strips tags, decodes the
// common entities, and turns block/<br> boundaries into newlines so words don't
// run together.
function htmlToPlainText(html: string): string {
  if (!html) return "";
  return html
    .replace(/<\s*br\s*\/?>/gi, "\n")
    .replace(/<\/(?:p|div|h[1-6]|li|blockquote|pre)>/gi, "\n")
    .replace(/<\s*hr\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/gi, " ")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&apos;/gi, "'")
    .replace(/&amp;/gi, "&")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function useVictoryJournal() {
  const { user } = useAuth();
  const qc = useQueryClient();

  const query = useQuery({
    queryKey: ["victory-journal", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("victory_journal")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
    enabled: !!user,
  });

  const addEntry = useMutation({
    mutationFn: async (params: {
      title: string; content: string; tags?: string[];
      scripture_refs?: string[]; mood?: string;
    }) => {
      const { data, error } = await supabase
        .from("victory_journal")
        .insert({ user_id: user!.id, ...params })
        .select()
        .single();
      if (error) throw error;
      // Feed journal entry into the profile builder.
      const learnText = `${params.title || "Journal"}\n\n${htmlToPlainText(params.content || "")}${
        params.mood ? `\n\nMood: ${params.mood}` : ""
      }`;
      if (learnText.trim()) {
        supabase.functions
          .invoke("victory-profile-builder", {
            body: { input: learnText, entry_type: "journal" },
          })
          .catch(() => {});
      }
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["victory-journal"] });
      qc.invalidateQueries({ queryKey: ["victory-profile"] });
      toast.success("Journal saved · Your companion is learning ✓");
    },
    onError: (e: any) => toast.error(displayError(e, "Could not save that entry.")),
  });

  const deleteEntry = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("victory_journal").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["victory-journal"] });
      toast.success("Entry deleted");
    },
    onError: (e: any) => toast.error(displayError(e, "Could not delete that entry.")),
  });

  return { entries: query.data ?? [], isLoading: query.isLoading,
    error: query.error,
    refetch: query.refetch, addEntry, deleteEntry };
}
