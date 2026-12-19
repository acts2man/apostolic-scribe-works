import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { invokeEdgeFunction } from "@/lib/invokeEdgeFunction";

/** What my_referrals() returns (see migration 20261217010000_referral_program.sql). */
export interface ReferralSettings {
  enabled: boolean; cash_rate_pct: number; credit_rate_pct: number; hold_days: number;
  min_payout_cents: number; window_days: number; gift_credits: number; staff: boolean;
}
export interface ReferralPerson { name: string; plan: string | null; status: string; since: string; first_paid_at: string | null; ended_at?: string | null }
export interface ReferralReward { at: string; reward: "cash" | "credits"; cash_cents: number; credits: number; status: string; available_at: string | null; name: string }
export interface MyReferrals {
  settings: ReferralSettings;
  joined: boolean;
  invited_by: { name: string | null } | null;
  affiliate?: { code: string; reward: "cash" | "credits"; show_name: boolean; status: string; payouts_ready: boolean; joined_at: string };
  totals?: {
    clicks: number; signed_up: number; trialing: number; paying: number; ended?: number;
    cash_held_cents: number; cash_payable_cents: number; cash_paid_cents: number; credits_earned: number;
    this_month_cash_cents: number; this_month_credits: number;
  };
  people?: ReferralPerson[];
  recent?: ReferralReward[];
}

/** my_affiliate_dashboard(): my_referrals() plus the dashboard (migration 20261219060000). */
export interface AffiliateDashboard extends MyReferrals {
  agreement_current_version: number;
  my_plan: string;
  payout_rules: { enabled: boolean; day: number; next_date: string; tax_form_cents: number };
  agreement?: { version: number | null; current_version: number; needs_signature: boolean; legal_name: string | null; country: string; accepted_at: string | null };
  payouts_setup?: { ready: boolean; status: string | null; has_account: boolean };
  ytd?: { year: number; cash_cents: number; credits: number; paid_cents: number; payments: number; reversed_cents: number };
  lifetime?: { cash_cents: number; credits: number; ended: number };
  monthly_base_cents?: number;
  monthly?: { month: string; cash_cents: number; credits: number; new_paying: number; cancelled?: number }[];
  daily?: { day: string; clicks: number; signups: number; paying: number }[];
  channels?: { channel: string; clicks: number; signups: number; paying: number }[];
  payout?: {
    next_date: string; min_cents: number; payable_now_cents: number; due_next_cents: number;
    held_schedule: { available_on: string; cash_cents: number; paid_on: string }[];
  };
  payouts?: { at: string; amount_cents: number; status: string; period: string | null }[];
  tax?: { year: number; paid_cents: number; threshold_cents: number; form_due: boolean };
}

const rpc = (fn: string, args?: Record<string, unknown>) => (supabase.rpc as any)(fn, args);
const KEY = "affiliate-dashboard";

export function useAffiliateDashboard() {
  const { user } = useAuth();
  return useQuery({
    queryKey: [KEY, user?.id],
    enabled: !!user,
    staleTime: 30_000,
    queryFn: async (): Promise<AffiliateDashboard> => {
      const { data, error } = await rpc("my_affiliate_dashboard");
      if (error) throw error;
      return data as AffiliateDashboard;
    },
  });
}

export interface JoinInput { signedName: string; version: number; country: string; adult: boolean }

export function useReferralActions() {
  const qc = useQueryClient();
  const { user } = useAuth();
  const put = (data: unknown) => qc.setQueryData([KEY, user?.id], data);
  /** Signs the affiliate agreement: joins the program, or re-signs a newer version. */
  const join = useMutation({
    mutationFn: async (v: JoinInput) => {
      const { data, error } = await rpc("referral_join", {
        p_signed_name: v.signedName, p_version: v.version, p_country: v.country, p_adult: v.adult,
      });
      if (error) throw error;
      return data as AffiliateDashboard;
    },
    onSuccess: put,
  });
  const update = useMutation({
    mutationFn: async (v: { reward?: "cash" | "credits"; show_name?: boolean }) => {
      const { data, error } = await rpc("referral_settings_update", { p_reward: v.reward ?? null, p_show_name: v.show_name ?? null });
      if (error) throw error;
      return data as AffiliateDashboard;
    },
    onSuccess: put,
  });
  return { join, update };
}

/** Stripe Connect payout account (edge function affiliate-payouts). Answers carry ok/code/error. */
export async function payoutsCall(action: "status" | "onboard" | "dashboard") {
  return invokeEdgeFunction<{ ok: boolean; url?: string; ready?: boolean; status?: string | null; code?: string; error?: string }>(
    "affiliate-payouts", { action },
  );
}

/** Credits for one payment at a credit rate (30% -> 30 per dollar, a credit valued at 1 cent). Matches the server's rounding. */
export const creditsFor = (price: number, ratePct: number) => Math.round((Math.round(price * 100) * ratePct) / 100);
/** Cash for one month of a plan at a cash rate, in dollars. */
export const cashFor = (price: number, ratePct: number) => Math.round(Math.round(price * 100) * ratePct / 100) / 100;
