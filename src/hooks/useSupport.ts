import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { captureEnvironment, capturePageContext } from "@/lib/supportContext";

// The help desk, member side. Every read is filtered by the member's own user_id
// explicitly: RLS also lets support staff read every ticket, so an admin's own
// "My requests" must not rely on RLS to scope it (see CLAUDE.md, RLS invariant).

// The generated database types do not know these tables yet.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const sb = supabase as any;

export type TicketStatus = "open" | "in_progress" | "waiting_on_user" | "resolved" | "closed";
export type TicketCategory = "problem" | "question" | "billing" | "account" | "idea" | "other";

export interface Ticket {
  id: string;
  ticket_number: string;
  user_id: string;
  reporter_email: string | null;
  reporter_name: string | null;
  category: TicketCategory;
  subject: string;
  description: string;
  status: TicketStatus;
  priority: "low" | "normal" | "high" | "urgent";
  assigned_to: string | null;
  page_context: Record<string, unknown>;
  environment: Record<string, unknown>;
  ai_state: string;
  ai_error: string | null;
  first_response_at: string | null;
  resolved_at: string | null;
  resolution_summary: string | null;
  archived_at: string | null;
  last_reporter_message_at: string;
  last_staff_message_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface TicketMessage {
  id: string;
  ticket_id: string;
  author_kind: "user" | "staff" | "ai" | "system";
  author_id: string | null;
  author_name: string | null;
  kind: "message" | "internal_note" | "status_change" | "resolution";
  body: string;
  metadata: Record<string, unknown>;
  is_internal: boolean;
  created_at: string;
}

export interface TicketAttachment {
  id: string;
  ticket_id: string;
  message_id: string | null;
  path: string;
  file_name: string;
  content_type: string | null;
  size_bytes: number | null;
  created_at: string;
}

export const CATEGORY_LABEL: Record<TicketCategory, string> = {
  problem: "Something isn't working",
  question: "A question",
  billing: "Billing or credits",
  account: "My account",
  idea: "An idea",
  other: "Something else",
};

/** Member-facing words for each status. */
export const STATUS_LABEL: Record<TicketStatus, string> = {
  open: "Received",
  in_progress: "Being worked on",
  waiting_on_user: "Waiting on you",
  resolved: "Resolved",
  closed: "Closed",
};

export const MAX_FILES = 3;
export const MAX_FILE_BYTES = 10 * 1024 * 1024;
export const ACCEPTED = ["image/png", "image/jpeg", "image/webp", "image/gif", "application/pdf"];

/** Upload screenshots into the member's own folder and record them on the ticket. */
export async function uploadAttachments(userId: string, ticketId: string, files: File[], messageId: string | null = null) {
  for (const f of files.slice(0, MAX_FILES)) {
    if (!ACCEPTED.includes(f.type) || f.size > MAX_FILE_BYTES) continue;
    const safe = f.name.replace(/[^A-Za-z0-9._-]+/g, "_").slice(-80) || "file";
    // Flat inside the member's folder, so deleting an account (which lists that folder) removes them.
    const path = `${userId}/${ticketId.slice(0, 8)}-${crypto.randomUUID().slice(0, 8)}-${safe}`;
    const { error: upErr } = await supabase.storage.from("support-attachments").upload(path, f, { contentType: f.type, upsert: false });
    if (upErr) throw upErr;
    const { error } = await sb.from("support_attachments").insert({
      ticket_id: ticketId, message_id: messageId, user_id: userId, path, file_name: f.name.slice(0, 200), content_type: f.type, size_bytes: f.size,
    });
    if (error) throw error;
  }
}

export function useMyTickets() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["my-tickets", user?.id],
    enabled: !!user,
    queryFn: async (): Promise<Ticket[]> => {
      if (!user) return [];
      const { data, error } = await sb.from("support_tickets").select("*").eq("user_id", user.id).order("created_at", { ascending: false }).limit(200);
      if (error) throw error;
      return data ?? [];
    },
  });
}

/** The member's last look at each of their tickets, for the "new reply" dots. */
export function useMySeen() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["my-ticket-seen", user?.id],
    enabled: !!user,
    queryFn: async (): Promise<Record<string, string>> => {
      if (!user) return {};
      const { data, error } = await sb.from("support_ticket_seen").select("ticket_id, last_seen_at").eq("user_id", user.id);
      if (error) throw error;
      return Object.fromEntries((data ?? []).map((r: { ticket_id: string; last_seen_at: string }) => [r.ticket_id, r.last_seen_at]));
    },
  });
}

export function useMyUnreadSupport() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["my-support-unread", user?.id],
    enabled: !!user,
    refetchInterval: 120_000,
    queryFn: async (): Promise<number> => {
      const { data, error } = await sb.rpc("my_support_unread");
      if (error) return 0;
      return Number(data ?? 0);
    },
  });
}

/** One ticket with its messages and attachments. Works for the reporter and for support staff (RLS decides). */
export function useTicket(ticketId: string | undefined, opts: { staff?: boolean } = {}) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["ticket", ticketId, opts.staff ? "staff" : "member"],
    enabled: !!ticketId && !!user,
    refetchInterval: 30_000,
    queryFn: async () => {
      let tq = sb.from("support_tickets").select("*").eq("id", ticketId);
      if (!opts.staff && user) tq = tq.eq("user_id", user.id);
      const [t, m, a] = await Promise.all([
        tq.maybeSingle(),
        sb.from("support_messages").select("*").eq("ticket_id", ticketId).order("created_at"),
        sb.from("support_attachments").select("*").eq("ticket_id", ticketId).order("created_at"),
      ]);
      if (t.error) throw t.error;
      return {
        ticket: (t.data ?? null) as Ticket | null,
        messages: (m.data ?? []) as TicketMessage[],
        attachments: (a.data ?? []) as TicketAttachment[],
      };
    },
  });
}

export async function markTicketSeen(ticketId: string) {
  await sb.rpc("mark_support_ticket_seen", { p_ticket: ticketId });
}

export async function attachmentUrl(path: string): Promise<string | null> {
  const { data } = await supabase.storage.from("support-attachments").createSignedUrl(path, 600);
  return data?.signedUrl ?? null;
}

export function useCreateTicket() {
  const { user } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: { category: TicketCategory; subject: string; description: string; files: File[]; fromPath?: string | null }) => {
      if (!user) throw new Error("Please sign in first.");
      const { data, error } = await sb.from("support_tickets").insert({
        user_id: user.id,
        category: input.category,
        subject: input.subject.trim(),
        description: input.description.trim(),
        page_context: capturePageContext(input.fromPath),
        environment: captureEnvironment(),
      }).select("*").single();
      if (error) throw error;
      const ticket = data as Ticket;
      if (input.files.length) {
        try {
          await uploadAttachments(user.id, ticket.id, input.files);
        } catch {
          // The request itself is filed; a failed screenshot should not lose it.
        }
      }
      return ticket;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["my-tickets"] });
    },
  });
}

export function useReply(ticketId: string | undefined, opts: { staff?: boolean } = {}) {
  const { user } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: { body: string; files?: File[]; internal?: boolean }) => {
      if (!user || !ticketId) throw new Error("Please sign in first.");
      const { data, error } = await sb.from("support_messages").insert({
        ticket_id: ticketId,
        author_kind: opts.staff ? "staff" : "user",
        kind: input.internal ? "internal_note" : "message",
        is_internal: !!input.internal,
        body: input.body.trim(),
      }).select("id").single();
      if (error) throw error;
      if (input.files?.length) await uploadAttachments(user.id, ticketId, input.files, data.id);
      await markTicketSeen(ticketId);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["ticket", ticketId] });
      qc.invalidateQueries({ queryKey: ["my-tickets"] });
      qc.invalidateQueries({ queryKey: ["admin-tickets"] });
    },
  });
}

export const when = (iso: string | null | undefined) => {
  if (!iso) return "";
  const d = new Date(iso);
  const mins = Math.round((Date.now() - d.getTime()) / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  if (mins < 60 * 24) return `${Math.round(mins / 60)} h ago`;
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: d.getFullYear() === new Date().getFullYear() ? undefined : "numeric" });
};
