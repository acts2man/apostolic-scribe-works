import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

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
      const [roles, sermons, kb, voices] = await Promise.all([
        supabase.from("user_roles" as any).select("user_id, role").eq("role", "admin"),
        supabase.from("sermons" as any).select("user_id"),
        supabase.from("knowledge_base_entries" as any).select("user_id"),
        supabase
          .from("voice_profiles" as any)
          .select("user_id, overall_confidence, total_uploads_analyzed"),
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
      }));
    },
    staleTime: 60_000,
  });
}
