import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { invokeEdgeFunction, TIMEOUT } from "@/lib/invokeEdgeFunction";
import { sb, type Ticket } from "@/hooks/useSupport";

// Admin side of the help desk and the AI Developer. Every table here is staff-only
// (RLS: is_support_admin()); writes that matter (sending a reply, deciding a fix,
// running an assessment, the chat) go through the ai-developer function.

export interface AiDevConfig {
  enabled: boolean;
  auto_reply: boolean;
  auto_reply_min_confidence: "medium" | "high";
  max_runs_per_day: number;
  max_attempts: number;
  min_age_minutes: number;
  model: string;
  max_tool_turns: number;
  email_members: boolean;
  email_owner: boolean;
  updated_at: string;
}

export interface ProposedFix {
  title?: string;
  problem?: string;
  root_cause?: string;
  files?: string[];
  steps?: string[];
  acceptance_criteria?: string[];
  risk?: "low" | "medium" | "high";
  touches_protected_area?: boolean;
  claude_code_prompt?: string;
  github_issue_url?: string | null;
}

export interface Assessment {
  id: string;
  ticket_id: string;
  created_at: string;
  trigger: "auto" | "admin";
  classification: string;
  recommendation: string;
  confidence: "low" | "medium" | "high";
  intent: string | null;
  summary: string | null;
  draft_reply: string | null;
  questions: string[];
  proposed_fix: ProposedFix | null;
  evidence: string[];
  knowledge_used: string[];
  knowledge_gap: string | null;
  reply_status: "draft" | "sent" | "discarded" | "superseded" | "none";
  reply_sent_at: string | null;
  fix_status: "none" | "proposed" | "approved" | "rejected" | "done";
  fix_note: string | null;
  model: string | null;
  input_tokens: number;
  output_tokens: number;
  cost_usd: number;
  tool_calls: number;
  run_ms: number | null;
  error: string | null;
}

export interface KnowledgeEntry {
  id: string;
  slug: string;
  area: string;
  title: string;
  body: string;
  source: "repo" | "engineering" | "code_index" | "admin" | "learned";
  status: "active" | "proposed" | "archived";
  proposed_from_ticket: string | null;
  updated_at: string;
}

export const REC_LABEL: Record<string, string> = {
  answer: "Can answer",
  ask_reporter: "Needs the member",
  code_fix: "Code fix",
  data_fix: "Data fix",
  billing_action: "Billing action",
  owner_decision: "Your decision",
  no_action: "No action",
};

export const AI_STATE_LABEL: Record<string, string> = {
  new: "Waiting",
  working: "Working",
  drafted: "Draft ready",
  replied: "Answered",
  waiting: "Asked the member",
  needs_owner: "Needs you",
  done: "Done",
  skipped: "Skipped",
  failed: "Failed",
};

async function call<T = Record<string, unknown>>(body: Record<string, unknown>, timeout: number = TIMEOUT.INTERACTIVE): Promise<T> {
  const { data, error } = await invokeEdgeFunction<T>("ai-developer", body, timeout);
  if (error) throw new Error(error.message);
  return data as T;
}

export function useAdminTickets() {
  return useQuery({
    queryKey: ["admin-tickets"],
    refetchInterval: 60_000,
    queryFn: async (): Promise<Ticket[]> => {
      const { data, error } = await sb.from("support_tickets").select("*").order("created_at", { ascending: false }).limit(500);
      if (error) throw error;
      return data ?? [];
    },
  });
}

export function useAdminSupportUnread() {
  return useQuery({
    queryKey: ["admin-support-unread"],
    refetchInterval: 120_000,
    queryFn: async (): Promise<number> => {
      const { data, error } = await sb.rpc("admin_support_unread");
      return error ? 0 : Number(data ?? 0);
    },
  });
}

/** My own last look at each ticket (admin), for the queue's "new" dots. */
export function useAdminSeen(userId: string | undefined) {
  return useQuery({
    queryKey: ["admin-ticket-seen", userId],
    enabled: !!userId,
    queryFn: async (): Promise<Record<string, string>> => {
      const { data } = await sb.from("support_ticket_seen").select("ticket_id, last_seen_at").eq("user_id", userId);
      return Object.fromEntries((data ?? []).map((r: { ticket_id: string; last_seen_at: string }) => [r.ticket_id, r.last_seen_at]));
    },
  });
}

export function useUpdateTicket(ticketId: string | undefined) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (patch: Partial<Pick<Ticket, "status" | "priority" | "assigned_to" | "resolution_summary" | "archived_at">>) => {
      const { error } = await sb.from("support_tickets").update(patch).eq("id", ticketId);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["ticket", ticketId] });
      qc.invalidateQueries({ queryKey: ["admin-tickets"] });
    },
  });
}

export function useAssessments(ticketId: string | undefined) {
  return useQuery({
    queryKey: ["ai-dev-assessments", ticketId],
    enabled: !!ticketId,
    refetchInterval: 20_000,
    queryFn: async (): Promise<Assessment[]> => {
      const { data, error } = await sb.from("ai_dev_assessments").select("*").eq("ticket_id", ticketId).order("created_at", { ascending: false }).limit(20);
      if (error) throw error;
      return data ?? [];
    },
  });
}

/** Everything waiting on the owner: drafts to send and fixes to decide. */
export function usePendingReview() {
  return useQuery({
    queryKey: ["ai-dev-pending"],
    refetchInterval: 60_000,
    queryFn: async () => {
      const { data, error } = await sb.from("ai_dev_assessments")
        .select("id, ticket_id, created_at, classification, recommendation, confidence, summary, reply_status, fix_status, cost_usd, proposed_fix, support_tickets(ticket_number, subject, status)")
        .or("reply_status.eq.draft,fix_status.eq.proposed")
        .order("created_at", { ascending: false }).limit(100);
      if (error) throw error;
      return (data ?? []) as (Assessment & { support_tickets: { ticket_number: string; subject: string; status: string } | null })[];
    },
  });
}

export function useAiDevConfig() {
  return useQuery({
    queryKey: ["ai-dev-config"],
    queryFn: async (): Promise<AiDevConfig | null> => {
      const { data, error } = await sb.from("ai_dev_config").select("*").eq("id", true).maybeSingle();
      if (error) throw error;
      return data;
    },
  });
}

export function useSaveAiDevConfig() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (patch: Partial<AiDevConfig>) => {
      const { error } = await sb.from("ai_dev_config").update({ ...patch, updated_at: new Date().toISOString() }).eq("id", true);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["ai-dev-config"] }),
  });
}

export function useAiDevActivity() {
  return useQuery({
    queryKey: ["ai-dev-activity"],
    refetchInterval: 60_000,
    queryFn: async () => {
      const { data, error } = await sb.from("ai_dev_activity").select("*").order("created_at", { ascending: false }).limit(200);
      if (error) throw error;
      return (data ?? []) as { id: number; created_at: string; ticket_id: string | null; kind: string; detail: string | null; meta: Record<string, unknown> }[];
    },
  });
}

/** What the AI Developer has cost, from the metering table (feature ai_developer). */
export function useAiDevSpend() {
  return useQuery({
    queryKey: ["ai-dev-spend"],
    refetchInterval: 120_000,
    queryFn: async () => {
      const since30 = new Date(Date.now() - 30 * 86_400_000).toISOString();
      const { data, error } = await sb.from("ai_usage_events").select("cost_usd, created_at, label").eq("feature", "ai_developer").gte("created_at", since30).limit(5000);
      if (error) return { d30: 0, d1: 0, calls: 0 };
      const day = Date.now() - 86_400_000;
      let d30 = 0, d1 = 0;
      for (const r of (data ?? []) as { cost_usd: number; created_at: string }[]) {
        d30 += Number(r.cost_usd ?? 0);
        if (new Date(r.created_at).getTime() > day) d1 += Number(r.cost_usd ?? 0);
      }
      const { data: runs } = await sb.from("ai_dev_assessments").select("cost_usd").gte("created_at", since30).limit(2000);
      const costs = ((runs ?? []) as { cost_usd: number }[]).map((r) => Number(r.cost_usd ?? 0)).filter((c) => c > 0);
      return { d30, d1, calls: (data ?? []).length, perTicket: costs.length ? costs.reduce((a, b) => a + b, 0) / costs.length : null, tickets: costs.length };
    },
  });
}

export function useKnowledge() {
  return useQuery({
    queryKey: ["app-knowledge"],
    queryFn: async (): Promise<KnowledgeEntry[]> => {
      const { data, error } = await sb.from("app_knowledge").select("id, slug, area, title, body, source, status, proposed_from_ticket, updated_at")
        .neq("status", "archived").order("status", { ascending: false }).order("area").order("slug").limit(1000);
      if (error) throw error;
      return data ?? [];
    },
  });
}

export function useSaveKnowledge() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (e: Partial<KnowledgeEntry> & { id?: string }) => {
      if (e.id) {
        const { id, ...patch } = e;
        const { error } = await sb.from("app_knowledge").update(patch).eq("id", id);
        if (error) throw error;
      } else {
        const slug = `admin/${(e.title ?? "entry").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60)}-${crypto.randomUUID().slice(0, 6)}`;
        const { error } = await sb.from("app_knowledge").insert({ slug, area: e.area ?? "general", title: e.title, body: e.body, source: "admin", status: "active" });
        if (error) throw error;
      }
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["app-knowledge"] }),
  });
}

export function useAiDevActions(ticketId?: string) {
  const qc = useQueryClient();
  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["ai-dev-assessments", ticketId] });
    qc.invalidateQueries({ queryKey: ["ticket", ticketId] });
    qc.invalidateQueries({ queryKey: ["admin-tickets"] });
    qc.invalidateQueries({ queryKey: ["ai-dev-pending"] });
    qc.invalidateQueries({ queryKey: ["ai-dev-activity"] });
  };
  return {
    assess: useMutation({
      mutationFn: (id: string) => call<{ recommendation: string; confidence: string; cost_usd: number }>({ action: "assess", ticket_id: id }, TIMEOUT.GENERATION),
      onSettled: refresh,
    }),
    sendReply: useMutation({
      mutationFn: (v: { assessment_id: string; body: string; status?: string }) => call({ action: "send_reply", ...v }),
      onSettled: refresh,
    }),
    discardReply: useMutation({
      mutationFn: (assessment_id: string) => call({ action: "discard_reply", assessment_id }),
      onSettled: refresh,
    }),
    decideFix: useMutation({
      mutationFn: (v: { assessment_id: string; decision: "approve" | "reject" | "done"; note?: string }) =>
        call<{ prompt?: string; issue_url?: string | null; note?: string | null }>({ action: "decide_fix", ...v }),
      onSettled: refresh,
    }),
    sweep: useMutation({
      mutationFn: () => call<{ processed?: unknown[]; skipped?: string }>({ action: "sweep", wait: true }, TIMEOUT.GENERATION),
      onSettled: refresh,
    }),
  };
}

export function useChat() {
  return useMutation({
    mutationFn: (v: { conversation_id: string | null; message: string }) =>
      call<{ conversation_id: string; answer: string; cost_usd: number; tool_calls: number }>({ action: "chat", ...v }, TIMEOUT.GENERATION),
  });
}

export const money = (n: number | null | undefined, digits = 2) => `$${Number(n ?? 0).toFixed(digits)}`;
