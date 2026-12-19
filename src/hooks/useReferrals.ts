import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

/** What my_referrals() returns (see migration 20261217010000_referral_program.sql). */
export interface ReferralSettings {
  enabled: boolean; cash_rate_pct: number; credit_rate_pct: number; hold_days: number;
  min_payout_cents: number; window_days: number; gift_credits: number; staff: boolean;
}
export interface ReferralPerson { name: string; plan: string | null; status: string; since: string; first_paid_at: string | null }
export interface ReferralReward { at: string; reward: "cash" | "credits"; cash_cents: number; credits: number; status: string; available_at: string | null; name: string }
export interface MyReferrals {
  settings: ReferralSettings;
  joined: boolean;
  invited_by: { name: string | null } | null;
  affiliate?: { code: string; reward: "cash" | "credits"; show_name: boolean; status: string; payouts_ready: boolean; joined_at: string };
  totals?: {
    clicks: number; signed_up: number; trialing: number; paying: number;
    cash_held_cents: number; cash_payable_cents: number; cash_paid_cents: number; credits_earned: number;
    this_month_cash_cents: number; this_month_credits: number;
  };
  people?: ReferralPerson[];
  recent?: ReferralReward[];
}

const rpc = (fn: string, args?: Record<string, unknown>) => (supabase.rpc as any)(fn, args);

export function useMyReferrals() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["my-referrals", user?.id],
    enabled: !!user,
    staleTime: 30_000,
    queryFn: async (): Promise<MyReferrals> => {
      const { data, error } = await rpc("my_referrals");
      if (error) throw error;
      return data as MyReferrals;
    },
  });
}

export function useReferralActions() {
  const qc = useQueryClient();
  const { user } = useAuth();
  const put = (data: unknown) => qc.setQueryData(["my-referrals", user?.id], data);
  const join = useMutation({
    mutationFn: async () => {
      const { data, error } = await rpc("referral_join");
      if (error) throw error;
      return data as MyReferrals;
    },
    onSuccess: put,
  });
  const update = useMutation({
    mutationFn: async (v: { reward?: "cash" | "credits"; show_name?: boolean }) => {
      const { data, error } = await rpc("referral_settings_update", { p_reward: v.reward ?? null, p_show_name: v.show_name ?? null });
      if (error) throw error;
      return data as MyReferrals;
    },
    onSuccess: put,
  });
  return { join, update };
}

/** Credits for one payment at a credit rate (30% -> 30 per dollar, a credit valued at 1 cent). Matches the server's rounding. */
export const creditsFor = (price: number, ratePct: number) => Math.round((Math.round(price * 100) * ratePct) / 100);
/** Cash for one month of a plan at a cash rate, in dollars. */
export const cashFor = (price: number, ratePct: number) => Math.round(Math.round(price * 100) * ratePct / 100) / 100;
