import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

/** One row of the member's own credit ledger (RLS: owner only). Spends carry a negative delta. */
export interface LedgerRow {
  id: number;
  kind: "spend" | "refund" | "grant_trial" | "grant_plan" | "grant_pack" | "adjust";
  delta: number;
  feature: string | null;
  refunded_at: string | null;
  created_at: string;
}

/** One row of the public price list: what an action costs, and which plan group it belongs to. */
export interface PriceRow { feature: string; label: string; credits: number; grp: "any" | "study" | "sermon" | "victory" }

/** What each tool is called to the member. The server's credit_prices.label is the fallback. */
const FRIENDLY: Record<string, string> = {
  sermon: "Sermon drafts",
  sermon_chat: "Sermon Assistant",
  sermon_edit: "Section rewrites and topic ideas",
  sermon_style: "Your bold and highlight",
  notes_build: "Notes to message",
  notes_step: "Notes to message",
  voice_analysis: "Voice profile and coaching",
  voice_coach: "Voice profile and coaching",
  voice_studio: "Voice profile and coaching",
  study: "Full studies",
  study_outline: "Study Builder: outline",
  study_lesson: "Study Builder: one week written",
  study_chat: "Study assistant",
  study_guide: "Guided study",
  study_tool: "Reader and study tools",
  victory_chat: "Michael messages",
  read_aloud: "Read aloud",
  transcription: "Transcription",
};

const pretty = (f: string) => f.replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase());

export function usageLabel(feature: string | null, prices: Record<string, string>): string {
  if (!feature) return "Other";
  return FRIENDLY[feature] ?? prices[feature] ?? pretty(feature);
}

/** The member's recent credit spending and the tool names, newest first. */
export function useCreditUsage() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["credit-usage", user?.id],
    enabled: !!user,
    staleTime: 30_000,
    queryFn: async () => {
      const [ledger, prices] = await Promise.all([
        supabase.from("credit_ledger" as any)
          .select("id, kind, delta, feature, refunded_at, created_at")
          .eq("user_id", user!.id)
          .eq("kind", "spend")
          .order("created_at", { ascending: false })
          .limit(1000),
        supabase.from("credit_prices" as any).select("feature, label, credits, grp"),
      ]);
      if (ledger.error) throw ledger.error;
      const labels: Record<string, string> = {};
      for (const p of ((prices.data ?? []) as unknown as PriceRow[])) labels[p.feature] = p.label;
      const catalog = ((prices.data ?? []) as unknown as PriceRow[]).map((p) => ({ ...p, credits: Number(p.credits) }));
      return { rows: ((ledger.data ?? []) as unknown as LedgerRow[]), labels, catalog };
    },
  });
}
