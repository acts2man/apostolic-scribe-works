import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import type { UsageEvent } from "@/hooks/useAdminStats";
import { invokeEdgeFunction, TIMEOUT } from "@/lib/invokeEdgeFunction";

export type MyAccount = {
  subscription: {
    plan: string;
    sermon_generations_used: number;
    sermon_generations_limit: number;
    current_period_start: string | null;
    current_period_end: string | null;
    stripe_customer_id: string | null;
  } | null;
  counts: { sermons: number; kb: number; studies: number; jobs: number };
  voice: {
    overall_confidence: number | null;
    confidence_stage: string | null;
    total_uploads_analyzed: number | null;
    total_words_analyzed: number | null;
    updated_at: string | null;
  } | null;
  usage: UsageEvent[];
};

/** Everything the signed-in user sees about their own account. RLS keeps it to their rows. */
export function useMyAccount() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["my-account", user?.id],
    enabled: !!user?.id,
    queryFn: async (): Promise<MyAccount> => {
      const id = user!.id;
      const one = (t: string, cols: string) =>
        supabase.from(t as any).select(cols).eq("user_id", id).maybeSingle();
      const count = (t: string) =>
        supabase.from(t as any).select("*", { count: "exact", head: true }).eq("user_id", id);

      const [sub, voice, sermons, kb, studies, jobs, usage] = await Promise.all([
        one(
          "subscriptions",
          "plan, sermon_generations_used, sermon_generations_limit, current_period_start, current_period_end, stripe_customer_id",
        ),
        one(
          "voice_profiles",
          "overall_confidence, confidence_stage, total_uploads_analyzed, total_words_analyzed, updated_at",
        ),
        count("sermons"),
        count("knowledge_base_entries"),
        count("study_notes_v2"),
        count("ai_jobs"),
        supabase
          .from("ai_usage_events" as any)
          .select("*")
          .eq("user_id", id)
          .order("created_at", { ascending: false })
          .limit(2000),
      ]);

      // A failed read must reach the page as a failure, not as "0 sermons" and "Free".
      const failed = [sub, voice, sermons, kb, studies, jobs, usage].find((r) => r.error);
      if (failed?.error) throw failed.error;

      return {
        subscription: (sub.data as any) ?? null,
        voice: (voice.data as any) ?? null,
        counts: {
          sermons: sermons.count ?? 0,
          kb: kb.count ?? 0,
          studies: studies.count ?? 0,
          jobs: jobs.count ?? 0,
        },
        usage: ((usage.data ?? []) as unknown as UsageEvent[]),
      };
    },
    staleTime: 30_000,
  });
}

export type BillingInfo = {
  billing_configured: boolean;
  invoices: {
    id: string;
    number: string | null;
    created: number;
    status: string | null;
    amount_paid: number;
    amount_due: number;
    currency: string;
    pdf: string | null;
    url: string | null;
  }[];
  total_paid?: number;
  packs: { id: string; label: string }[];
  note?: string;
};

/** Stripe invoice history for the signed-in user, via an edge function. */
export function useBillingInfo() {
  return useQuery({
    queryKey: ["my-billing"],
    queryFn: async (): Promise<BillingInfo> => {
      // Calls Stripe for invoice history, so not instant.
      const { data, error } = await invokeEdgeFunction<any>("account-billing", {}, TIMEOUT.INTERACTIVE);
      if (error) throw error;
      if ((data as any)?.error) throw new Error((data as any).error);
      return data as BillingInfo;
    },
    staleTime: 60_000,
    retry: false,
  });
}
