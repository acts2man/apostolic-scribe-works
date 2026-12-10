import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { invokeEdgeFunction, TIMEOUT } from "@/lib/invokeEdgeFunction";

type EntryType =
  | "check_in"
  | "journal"
  | "battle"
  | "victory"
  | "profile_update"
  | "teaching";

interface LearnOptions {
  /** Free-form text the user shared. */
  input: string;
  /** Logical entry type. Maps to victory_entries.entry_type. */
  entryType: EntryType;
  /** Optional silent mode — no toast shown. */
  silent?: boolean;
  /** Optional toast override. */
  toastMessage?: string;
}

/**
 * Sends a piece of user-shared text to the profile builder so the companion
 * can learn from it. Fire-and-forget by design — the caller's primary save
 * has already happened. We only surface an unobtrusive confirmation.
 */
export function useProfileLearning() {
  const qc = useQueryClient();

  async function learn({ input, entryType, silent, toastMessage }: LearnOptions) {
    const text = input.trim();
    if (!text) return;
    try {
      const { data, error } = await invokeEdgeFunction<any>(
        "victory-profile-builder",
        { input: text, entry_type: entryType },
        TIMEOUT.INTERACTIVE,
      );
      if (error) throw error;
      if (data?.error) throw new Error(data.error);

      // Refresh profile + recent teachings so depth/focus update immediately.
      qc.invalidateQueries({ queryKey: ["victory-profile"] });
      qc.invalidateQueries({ queryKey: ["victory-teachings"] });
      qc.invalidateQueries({ queryKey: ["victory-entries"] });

      if (!silent) {
        toast.success(toastMessage ?? "Your companion is learning from this ✓", {
          duration: 2400,
        });
      }
      return data;
    } catch {
      // Quiet failure — never block the user's primary action.
    }
  }

  return { learn };
}
