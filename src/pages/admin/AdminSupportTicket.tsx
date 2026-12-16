import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Archive, Bot, Loader2, Lock, Paperclip, Send, UserCheck } from "lucide-react";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/contexts/AuthContext";
import {
  CATEGORY_LABEL, attachmentUrl, markTicketSeen, sb, useReply, useTicket, when, type TicketAttachment,
} from "@/hooks/useSupport";
import { AI_STATE_LABEL, useAiDevActions, useAssessments, useUpdateTicket } from "@/hooks/useAiDeveloper";
import { AssessmentCard } from "@/components/support/AssessmentCard";
import { ADMIN_STATUS } from "./AdminSupport";

function Att({ a }: { a: TicketAttachment }) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => { attachmentUrl(a.path).then(setUrl); }, [a.path]);
  if (!url) return <span className="text-xs text-muted-foreground"><Paperclip className="inline h-3 w-3" /> {a.file_name}</span>;
  return (a.content_type ?? "").startsWith("image/")
    ? <a href={url} target="_blank" rel="noreferrer"><img src={url} alt={a.file_name} className="max-h-40 rounded border border-border" /></a>
    : <a href={url} target="_blank" rel="noreferrer" className="text-xs text-accent hover:underline"><Paperclip className="inline h-3 w-3" /> {a.file_name}</a>;
}

/** Admin → Support → one ticket: the conversation, internal notes, the AI Developer's work, and every control. */
export default function AdminSupportTicket() {
  const { ticketId } = useParams();
  const { user } = useAuth();
  const qc = useQueryClient();
  const { data, isLoading } = useTicket(ticketId, { staff: true });
  const { data: assessments } = useAssessments(ticketId);
  const reply = useReply(ticketId, { staff: true });
  const update = useUpdateTicket(ticketId);
  const ai = useAiDevActions(ticketId);
  const [body, setBody] = useState("");
  const [internal, setInternal] = useState(false);
  const [summary, setSummary] = useState("");

  useEffect(() => {
    if (!ticketId || !data?.ticket) return;
    markTicketSeen(ticketId).then(() => {
      qc.invalidateQueries({ queryKey: ["admin-support-unread"] });
      qc.invalidateQueries({ queryKey: ["admin-ticket-seen"] });
    });
  }, [ticketId, data?.ticket?.last_reporter_message_at, data?.ticket, qc]);

  const byMessage = useMemo(() => {
    const m = new Map<string, TicketAttachment[]>();
    for (const a of data?.attachments ?? []) m.set(a.message_id ?? "opening", [...(m.get(a.message_id ?? "opening") ?? []), a]);
    return m;
  }, [data?.attachments]);

  if (isLoading) return <p className="text-sm text-muted-foreground"><Loader2 className="inline h-4 w-4 animate-spin mr-2" />Loading…</p>;
  const t = data?.ticket;
  if (!t) return <p className="text-sm">Ticket not found. <Link to="/admin/support" className="text-accent">Back to Support</Link></p>;

  const send = async () => {
    if (!body.trim()) return;
    try {
      await reply.mutateAsync({ body, internal });
      setBody("");
      if (!internal && t.status === "open") await update.mutateAsync({ status: "in_progress" });
      toast.success(internal ? "Note added." : "Reply sent.");
    } catch (e) { toast.error((e as Error).message); }
  };

  const resolve = async () => {
    try {
      if (summary.trim()) {
        const { error } = await sb.from("support_messages").insert({ ticket_id: t.id, author_kind: "staff", kind: "resolution", body: summary.trim() });
        if (error) throw error;
      }
      await update.mutateAsync({ status: "resolved", resolution_summary: summary.trim() || t.resolution_summary || "Resolved." });
      setSummary("");
      toast.success("Resolved.");
    } catch (e) { toast.error((e as Error).message); }
  };

  const runAi = async () => {
    try {
      const r = await ai.assess.mutateAsync(t.id);
      toast.success(`Assessed: ${r.recommendation}, ${r.confidence} confidence ($${Number(r.cost_usd).toFixed(3)}).`);
    } catch (e) { toast.error((e as Error).message); }
  };

  const ctx = t.page_context as Record<string, unknown>;
  const env = t.environment as Record<string, unknown>;

  return (
    <div className="space-y-6 max-w-5xl">
      <Link to="/admin/support" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" />Support</Link>

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs text-muted-foreground">{t.ticket_number} · {CATEGORY_LABEL[t.category]} · filed {new Date(t.created_at).toLocaleString()}</p>
          <h1 className="font-serif text-2xl break-words">{t.subject}</h1>
          <p className="text-sm text-muted-foreground">
            {t.reporter_name} · {t.reporter_email} · <Link to={`/admin/users/${t.user_id}`} className="text-accent hover:underline">member page</Link>
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Badge variant="outline">{ADMIN_STATUS[t.status]}</Badge>
          <Badge variant="outline">AI: {AI_STATE_LABEL[t.ai_state] ?? t.ai_state}</Badge>
          {t.archived_at && <Badge variant="outline">archived</Badge>}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
        <div className="space-y-4 min-w-0">
          <Card className="p-4 space-y-2">
            <p className="text-xs font-semibold text-muted-foreground">{t.reporter_name} <span className="font-normal">{when(t.created_at)}</span></p>
            <p className="text-sm whitespace-pre-wrap break-words">{t.description}</p>
            {(byMessage.get("opening") ?? []).length > 0 && <div className="flex flex-wrap gap-2">{byMessage.get("opening")!.map((a) => <Att key={a.id} a={a} />)}</div>}
          </Card>
          {(data?.messages ?? []).map((m) => (
            <Card key={m.id} className={`p-4 space-y-2 ${m.is_internal ? "border-dashed bg-muted/30" : m.author_kind === "user" ? "" : "border-accent/30"}`}>
              <p className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5">
                {m.is_internal && <Lock className="h-3 w-3" />}
                {m.author_kind === "user" ? t.reporter_name : m.author_name ?? (m.author_kind === "ai" ? "AI Developer" : "Support")}
                {m.author_kind === "ai" && !m.is_internal && <Badge variant="outline" className="text-[10px] py-0">sent by the AI Developer</Badge>}
                {m.kind === "resolution" && <Badge variant="outline" className="text-[10px] py-0">resolution</Badge>}
                <span className="font-normal">{when(m.created_at)}{m.is_internal ? " · internal, the member can't see this" : ""}</span>
              </p>
              <p className="text-sm whitespace-pre-wrap break-words">{m.body}</p>
              {(byMessage.get(m.id) ?? []).length > 0 && <div className="flex flex-wrap gap-2">{byMessage.get(m.id)!.map((a) => <Att key={a.id} a={a} />)}</div>}
            </Card>
          ))}

          <Card className="p-4 space-y-3">
            <div className="flex gap-2">
              <Button size="sm" variant={internal ? "outline" : "default"} onClick={() => setInternal(false)}>Reply to member</Button>
              <Button size="sm" variant={internal ? "default" : "outline"} onClick={() => setInternal(true)}><Lock className="h-3.5 w-3.5" />Internal note</Button>
            </div>
            <Textarea rows={5} value={body} onChange={(e) => setBody(e.target.value)} placeholder={internal ? "Only admins see this." : "The member sees this and gets an email."} />
            <Button size="sm" onClick={send} disabled={!body.trim() || reply.isPending}>
              {reply.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}{internal ? "Add note" : "Send reply"}
            </Button>
          </Card>

          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-serif text-lg flex items-center gap-2"><Bot className="h-4 w-4 text-accent" />AI Developer</h2>
              <Button size="sm" variant="outline" onClick={runAi} disabled={ai.assess.isPending || t.ai_state === "working"}>
                {ai.assess.isPending || t.ai_state === "working" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Bot className="h-4 w-4" />}
                {assessments?.length ? "Assess again" : "Assess now"}
              </Button>
            </div>
            {ai.assess.isPending && <p className="text-xs text-muted-foreground">Researching the knowledge base, the member's account and recent errors. This takes about a minute.</p>}
            {t.ai_error && <p className="text-xs text-red-300">Last run: {t.ai_error}</p>}
            {!assessments?.length && !ai.assess.isPending && <p className="text-sm text-muted-foreground">No assessment yet. It runs by itself when the AI Developer is on, or press Assess now.</p>}
            {(assessments ?? []).map((a, i) => <AssessmentCard key={a.id} a={a} ticketId={t.id} latest={i === 0} />)}
          </div>
        </div>

        <div className="space-y-4">
          <Card className="p-4 space-y-3">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Ticket</p>
            <label className="block text-xs text-muted-foreground">Status
              <select className="mt-1 block w-full h-9 rounded-md border border-border bg-background px-2 text-sm text-foreground" value={t.status}
                onChange={(e) => update.mutate({ status: e.target.value as typeof t.status })}>
                {Object.entries(ADMIN_STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </label>
            <label className="block text-xs text-muted-foreground">Priority
              <select className="mt-1 block w-full h-9 rounded-md border border-border bg-background px-2 text-sm text-foreground" value={t.priority}
                onChange={(e) => update.mutate({ priority: e.target.value as typeof t.priority })}>
                {["low", "normal", "high", "urgent"].map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
            </label>
            <div className="flex flex-wrap gap-2">
              {t.assigned_to !== user?.id && <Button size="sm" variant="outline" onClick={() => update.mutate({ assigned_to: user?.id ?? null })}><UserCheck className="h-4 w-4" />Assign to me</Button>}
              <Button size="sm" variant="outline" onClick={() => update.mutate({ archived_at: t.archived_at ? null : new Date().toISOString() })}>
                <Archive className="h-4 w-4" />{t.archived_at ? "Unarchive" : "Archive"}
              </Button>
            </div>
          </Card>

          <Card className="p-4 space-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Resolve</p>
            <Textarea rows={4} value={summary} onChange={(e) => setSummary(e.target.value)} placeholder="What was wrong and what was done. The member sees this." />
            <Button size="sm" onClick={resolve} disabled={update.isPending}>Resolve</Button>
            {t.resolution_summary && <p className="text-xs text-muted-foreground whitespace-pre-wrap">Last summary: {t.resolution_summary}</p>}
          </Card>

          <Card className="p-4 space-y-2 text-xs">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Where they were</p>
            <p><span className="text-muted-foreground">Page: </span>{String(ctx.page ?? "—")}</p>
            {ctx.previous_page ? <p><span className="text-muted-foreground">Before that: </span>{String(ctx.previous_page)}</p> : null}
            {ctx.params && Object.keys(ctx.params as object).length > 0 ? <p><span className="text-muted-foreground">Details: </span>{JSON.stringify(ctx.params)}</p> : null}
            <p><span className="text-muted-foreground">Device: </span>{env.mobile ? "phone" : "computer"} · {String(env.viewport ?? "")} · {String(env.time_zone ?? "")}</p>
            <p className="break-words text-muted-foreground">{String(env.user_agent ?? "")}</p>
            {env.release ? <p><span className="text-muted-foreground">Release: </span>{String(env.release)}</p> : null}
          </Card>
        </div>
      </div>
    </div>
  );
}
