import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { displayError } from "@/lib/edgeFunctionError";

/**
 * Standing rules — instructions the preacher writes about HOW to write for him,
 * which go into every generation.
 *
 * These are stored in voice_preferences under preference_type "standing_rule",
 * and that type is the whole point. The builder used to be wired to read
 * anything in that table that was not explicitly conversational, which swept in
 * rows the system had captured off a single message. One vine-and-fruit note
 * from a John 15 sermon would have been handed to every future message as a
 * permanent rule. A rule only counts if it was written here, on purpose.
 */
export const MAX_RULES = 20;
export const MAX_RULE_LENGTH = 320;

export interface VoiceRule {
  id: string;
  content: string;
  is_preferred: boolean;
  created_at: string;
}

export function useVoiceRules() {
  const { user } = useAuth();
  const qc = useQueryClient();

  const { data: rules = [], isLoading, error, refetch } = useQuery({
    queryKey: ["voice-rules", user?.id],
    enabled: !!user,
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase
        .from("voice_preferences")
        .select("id, content, is_preferred, created_at")
        .eq("user_id", user.id)
        .eq("preference_type", "standing_rule")
        .order("created_at", { ascending: true });
      if (error) throw error;
      return (data ?? []) as VoiceRule[];
    },
  });

  const addRule = useMutation({
    mutationFn: async ({ content, isPreferred }: { content: string; isPreferred: boolean }) => {
      if (!user) throw new Error("Not signed in");
      const text = content.trim();
      if (!text) throw new Error("Write the rule first.");
      if (text.length > MAX_RULE_LENGTH) {
        throw new Error(`Keep a rule under ${MAX_RULE_LENGTH} characters — it has to fit in every prompt.`);
      }
      if (rules.length >= MAX_RULES) {
        throw new Error(`${MAX_RULES} rules is the cap. Remove one to add another.`);
      }
      const { error } = await supabase.from("voice_preferences").insert({
        user_id: user.id,
        preference_type: "standing_rule",
        content: text,
        is_preferred: isPreferred,
        strength: 1,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["voice-rules", user?.id] });
      toast.success("Rule saved — it goes into every message from now on.");
    },
    onError: (e: unknown) => toast.error(displayError(e, "Could not save that rule")),
  });

  const removeRule = useMutation({
    mutationFn: async (id: string) => {
      if (!user) throw new Error("Not signed in");
      const { error } = await supabase
        .from("voice_preferences")
        .delete()
        .eq("id", id)
        .eq("user_id", user.id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["voice-rules", user?.id] });
    },
    onError: (e: unknown) => toast.error(displayError(e, "Could not remove that rule")),
  });

  return { rules, isLoading, error, refetch, addRule, removeRule };
}
