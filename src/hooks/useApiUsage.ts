import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export type ApiUsageDays = 7 | 30 | 90 | 365;

/** One member's API cost against the credits they were charged (admin only; the database checks the role). */
export interface UserApiUsage {
  user_id: string;
  email: string | null;
  display_name: string | null;
  plan: string;
  calls: number;
  input_tokens: number;
  output_tokens: number;
  cost_usd: number;
  credits_spent: number;
  credit_value_usd: number;
  margin_usd: number;
  last_call: string | null;
}

const n = (v: unknown) => Number(v ?? 0);

export function useApiUsageByUser(days: ApiUsageDays) {
  return useQuery({
    queryKey: ["admin-api-usage-by-user", days],
    queryFn: async (): Promise<UserApiUsage[]> => {
      const { data, error } = await supabase.rpc("admin_api_usage_by_user" as any, { p_days: days });
      if (error) throw error;
      return ((data ?? []) as any[]).map((r) => ({
        ...r,
        calls: n(r.calls), input_tokens: n(r.input_tokens), output_tokens: n(r.output_tokens),
        cost_usd: n(r.cost_usd), credits_spent: n(r.credits_spent), credit_value_usd: n(r.credit_value_usd), margin_usd: n(r.margin_usd),
      }));
    },
  });
}

export interface FeatureRow { feature: string; calls: number; cost_usd: number; input_tokens: number; output_tokens: number; credits: number; charges: number; credit_value_usd: number; margin_usd: number }
export interface ModelRow { provider: string; model: string; calls: number; input_tokens: number; output_tokens: number; cache_read_tokens: number; cache_write_tokens: number; cost_usd: number }
export interface FunctionRow { function_name: string; calls: number; cost_usd: number }
export interface CallRow {
  created_at: string; function_name: string; feature: string | null; label: string | null; provider: string; operation: string | null;
  model: string; input_tokens: number; output_tokens: number; cache_read_tokens: number; cache_write_tokens: number;
  units: number | null; units_kind: string | null; cost_usd: number; duration_ms: number | null; status_code: number | null;
}
export interface UserApiBreakdown { by_feature: FeatureRow[]; by_model: ModelRow[]; by_function: FunctionRow[]; recent: CallRow[] }

export function useUserApiBreakdown(userId: string | undefined, days: ApiUsageDays) {
  return useQuery({
    queryKey: ["admin-user-api-breakdown", userId, days],
    enabled: !!userId,
    queryFn: async (): Promise<UserApiBreakdown> => {
      const { data, error } = await supabase.rpc("admin_user_api_breakdown" as any, { p_user: userId, p_days: days });
      if (error) throw error;
      const d = (data ?? {}) as any;
      return {
        by_feature: d.by_feature ?? [], by_model: d.by_model ?? [], by_function: d.by_function ?? [], recent: d.recent ?? [],
      };
    },
  });
}
