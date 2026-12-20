import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { PLANS, planLabel, planMonthly, type PlanId } from "@/data/plans";

export type UsageEvent = {
  id: string;
  user_id: string | null;
  job_id: string | null;
  function_name: string | null;
  label: string | null;
  model: string | null;
  input_tokens: number | null;
  output_tokens: number | null;
  cache_read_tokens: number | null;
  cache_write_tokens: number | null;
  cost_usd: number | null;
  duration_ms: number | null;
  created_at: string;
};

export type RangeDays = 1 | 7 | 30 | 90;

function sinceIso(days: RangeDays) {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
}

/** Raw usage events for the selected window. Admin RLS returns every user's rows. */
export function useUsageEvents(days: RangeDays) {
  return useQuery({
    queryKey: ["admin-usage-events", days],
    queryFn: async (): Promise<UsageEvent[]> => {
      const { data, error } = await supabase
        .from("ai_usage_events" as any)
        .select("*")
        .gte("created_at", sinceIso(days))
        .order("created_at", { ascending: false })
        .limit(5000);
      if (error) throw error;
      return (data ?? []) as unknown as UsageEvent[];
    },
    staleTime: 60_000,
  });
}

export type PlatformCounts = {
  users: number;
  sermons: number;
  studies: number;
  kbEntries: number;
  voiceProfiles: number;
  jobsFailed: number;
  jobsTotal: number;
};

async function countOf(table: string, build?: (q: any) => any) {
  let q = supabase.from(table as any).select("*", { count: "exact", head: true });
  if (build) q = build(q);
  const { count, error } = await q;
  if (error) return 0;
  return count ?? 0;
}

/** Headline platform counts for the overview tiles. */
export function usePlatformCounts() {
  return useQuery({
    queryKey: ["admin-platform-counts"],
    queryFn: async (): Promise<PlatformCounts> => {
      const [users, sermons, studies, kbEntries, voiceProfiles, jobsFailed, jobsTotal] =
        await Promise.all([
          countOf("profiles"),
          countOf("sermons"),
          countOf("study_notes_v2"),
          countOf("knowledge_base_entries"),
          countOf("voice_profiles"),
          countOf("ai_jobs", (q) => q.eq("status", "failed")),
          countOf("ai_jobs"),
        ]);
      return { users, sermons, studies, kbEntries, voiceProfiles, jobsFailed, jobsTotal };
    },
    staleTime: 60_000,
  });
}

export type AdminUserRow = {
  user_id: string;
  display_name: string | null;
  role: string | null;
  created_at: string | null;
  onboarding_completed: boolean;
  is_admin: boolean;
  sermon_count: number;
  kb_count: number;
  voice_confidence: number | null;
  voice_uploads: number | null;
  plan: string | null;
};

/**
 * Users plus the per-user activity the admin list shows.
 * Note: profiles holds no email address — addresses live in auth.users, which
 * the browser client cannot read. Users are identified by display_name + id.
 */
export function useAdminUsers() {
  return useQuery({
    queryKey: ["admin-users"],
    queryFn: async (): Promise<AdminUserRow[]> => {
      const { data: profiles, error } = await supabase
        .from("profiles" as any)
        .select("user_id, display_name, role, created_at, onboarding_completed")
        .order("created_at", { ascending: false })
        .limit(500);
      if (error) throw error;

      const rows = (profiles ?? []) as any[];
      const [roles, sermons, kb, voices, subs] = await Promise.all([
        supabase.from("user_roles" as any).select("user_id, role").eq("role", "admin"),
        supabase.from("sermons" as any).select("user_id"),
        supabase.from("knowledge_base_entries" as any).select("user_id"),
        supabase
          .from("voice_profiles" as any)
          .select("user_id, overall_confidence, total_uploads_analyzed"),
        supabase.from("subscriptions" as any).select("user_id, plan"),
      ]);

      const adminIds = new Set(((roles.data ?? []) as any[]).map((r) => r.user_id));
      const tally = (list: any[] | null) => {
        const m = new Map<string, number>();
        for (const r of list ?? []) m.set(r.user_id, (m.get(r.user_id) ?? 0) + 1);
        return m;
      };
      const sermonBy = tally(sermons.data as any[]);
      const kbBy = tally(kb.data as any[]);
      const voiceBy = new Map<string, { conf: number | null; uploads: number | null }>();
      for (const v of ((voices.data ?? []) as any[])) {
        voiceBy.set(v.user_id, {
          conf: v.overall_confidence ?? null,
          uploads: v.total_uploads_analyzed ?? null,
        });
      }

      const planBy = new Map<string, string>();
      for (const sb of ((subs.data ?? []) as any[])) planBy.set(sb.user_id, sb.plan);

      return rows.map((p) => ({
        user_id: p.user_id,
        display_name: p.display_name ?? null,
        role: p.role ?? null,
        created_at: p.created_at ?? null,
        onboarding_completed: !!p.onboarding_completed,
        is_admin: adminIds.has(p.user_id),
        sermon_count: sermonBy.get(p.user_id) ?? 0,
        kb_count: kbBy.get(p.user_id) ?? 0,
        voice_confidence: voiceBy.get(p.user_id)?.conf ?? null,
        voice_uploads: voiceBy.get(p.user_id)?.uploads ?? null,
        plan: planBy.get(p.user_id) ?? null,
      }));
    },
    staleTime: 60_000,
  });
}

// Derived from src/data/plans.ts so a price or a name is only ever edited in one place.
// Old names (before 2026-12-14) still arrive from old rows.
const OLD_NAMES: Record<string, PlanId> = { pro: "believer", minister_plus: "minister" };
export const PLAN_LABELS: Record<string, string> = {
  ...Object.fromEntries(PLANS.map((p) => [p.id, p.name])),
  ...Object.fromEntries(Object.entries(OLD_NAMES).map(([k, v]) => [k, planLabel(v)])),
};
/** Monthly price in USD without the Walk in Victory add-on. */
export const PLAN_PRICES: Record<string, number> = {
  ...Object.fromEntries(PLANS.map((p) => [p.id, p.price])),
  ...Object.fromEntries(Object.entries(OLD_NAMES).map(([k, v]) => [k, planMonthly(v, false)])),
};

export type Subscription = {
  user_id: string;
  plan: string;
  sermon_generations_used: number;
  sermon_generations_limit: number;
  current_period_start: string | null;
  current_period_end: string | null;
  stripe_customer_id: string | null;
  stripe_subscription_id: string | null;
};

export type UserDetail = {
  profile: {
    user_id: string;
    display_name: string | null;
    role: string | null;
    roles?: string[] | null;
    experience_level: string | null;
    preaching_style: string | null;
    intent: string | null;
    onboarding_completed: boolean;
    created_at: string | null;
  } | null;
  isAdmin: boolean;
  subscription: Subscription | null;
  counts: { sermons: number; kb: number; studies: number; jobs: number; jobsFailed: number };
  voice: {
    overall_confidence: number | null;
    confidence_stage: string | null;
    total_uploads_analyzed: number | null;
    total_words_analyzed: number | null;
    updated_at: string | null;
  } | null;
  usage: UsageEvent[];
};

/** Everything the admin detail view shows about one account. */
export function useUserDetail(userId: string | undefined) {
  return useQuery({
    queryKey: ["admin-user-detail", userId],
    enabled: !!userId,
    queryFn: async (): Promise<UserDetail> => {
      const id = userId!;
      const one = (t: string, cols: string) =>
        supabase.from(t as any).select(cols).eq("user_id", id).maybeSingle();
      const many = (t: string) =>
        supabase.from(t as any).select("*", { count: "exact", head: true }).eq("user_id", id);

      const [profile, sub, voice, roles, sermons, kb, studies, jobs, jobsFailed, usage] =
        await Promise.all([
          one(
            "profiles",
            "user_id, display_name, role, roles, experience_level, preaching_style, intent, onboarding_completed, created_at",
          ),
          one(
            "subscriptions",
            "user_id, plan, sermon_generations_used, sermon_generations_limit, current_period_start, current_period_end, stripe_customer_id, stripe_subscription_id",
          ),
          one(
            "voice_profiles",
            "overall_confidence, confidence_stage, total_uploads_analyzed, total_words_analyzed, updated_at",
          ),
          supabase.from("user_roles" as any).select("role").eq("user_id", id).eq("role", "admin").maybeSingle(),
          many("sermons"),
          many("knowledge_base_entries"),
          many("study_notes_v2"),
          many("ai_jobs"),
          supabase.from("ai_jobs" as any).select("*", { count: "exact", head: true }).eq("user_id", id).eq("status", "failed"),
          supabase
            .from("ai_usage_events" as any)
            .select("*")
            .eq("user_id", id)
            .order("created_at", { ascending: false })
            .limit(2000),
        ]);

      return {
        profile: (profile.data as any) ?? null,
        isAdmin: !!roles.data,
        subscription: (sub.data as any) ?? null,
        counts: {
          sermons: sermons.count ?? 0,
          kb: kb.count ?? 0,
          studies: studies.count ?? 0,
          jobs: jobs.count ?? 0,
          jobsFailed: jobsFailed.count ?? 0,
        },
        voice: (voice.data as any) ?? null,
        usage: ((usage.data ?? []) as unknown as UsageEvent[]),
      };
    },
    staleTime: 30_000,
  });
}
