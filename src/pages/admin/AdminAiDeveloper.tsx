import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Bot, BookOpen, Check, Loader2, Pencil, Play, Plus, Send, X } from "lucide-react";
import { toast } from "sonner";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  AI_STATE_LABEL, REC_LABEL, money, useAdminTickets, useAiDevActions, useAiDevActivity, useAiDevConfig, useAiDevSpend,
  useChat, useKnowledge, usePendingReview, useSaveAiDevConfig, useSaveKnowledge, type AiDevConfig, type KnowledgeEntry,
} from "@/hooks/useAiDeveloper";

/**
 * Admin → AI Developer. The support engineer that works the help desk:
 *   Overview   — the switches, what it has cost, and everything waiting on the owner
 *   Ask        — ask it anything about the app or the tickets; it researches before answering
 *   Knowledge  — the knowledge base it reads (approve its proposals, add or edit entries)
 *   Activity   — what it did, newest first
 * It never changes code, data, credits or billing; fixes are proposals the owner approves.
 */
export default function AdminAiDeveloper() {
  return (
    <div className="space-y-6 max-w-5xl">
      <div>
        <h1 className="font-serif text-2xl flex items-center gap-2"><Bot className="h-5 w-5 text-accent" />AI Developer</h1>
        <p className="text-sm text-muted-foreground">
          Picks up new help requests, researches them against the knowledge base, the member's own account and recent errors,
          drafts the reply and proposes fixes. It never changes code, data or billing; you approve every fix.{" "}
          <Link to="/admin/support" className="text-accent hover:underline">Support queue →</Link>
        </p>
      </div>
      <Tabs defaultValue="overview">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="ask">Ask</TabsTrigger>
          <TabsTrigger value="knowledge">Knowledge</TabsTrigger>
          <TabsTrigger value="activity">Activity</TabsTrigger>
        </TabsList>
        <TabsContent value="overview" className="space-y-6 pt-4"><Overview /></TabsContent>
        <TabsContent value="ask" className="pt-4"><Ask /></TabsContent>
        <TabsContent value="knowledge" className="pt-4"><Knowledge /></TabsContent>
        <TabsContent value="activity" className="pt-4"><Activity /></TabsContent>
      </Tabs>
    </div>
  );
}

function Row({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 py-3">
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium">{label}</p>
        {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}

function Overview() {
  const { data: cfg, isLoading } = useAiDevConfig();
  const save = useSaveAiDevConfig();
  const { data: spend } = useAiDevSpend();
  const { data: pending } = usePendingReview();
  const { data: tickets } = useAdminTickets();
  const { sweep } = useAiDevActions();

  const set = (patch: Partial<AiDevConfig>) =>
    save.mutate(patch, { onSuccess: () => toast.success("Saved."), onError: (e) => toast.error((e as Error).message) });
  const states = useMemo(() => {
    const m: Record<string, number> = {};
    for (const t of tickets ?? []) if (!t.archived_at) m[t.ai_state] = (m[t.ai_state] ?? 0) + 1;
    return m;
  }, [tickets]);

  if (isLoading || !cfg) return <p className="text-sm text-muted-foreground"><Loader2 className="inline h-4 w-4 animate-spin mr-2" />Loading…</p>;

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-4">
        <Card className="p-4"><p className="text-xs text-muted-foreground">Status</p><p className={`text-lg font-semibold ${cfg.enabled ? "text-emerald-300" : "text-muted-foreground"}`}>{cfg.enabled ? "On" : "Off"}</p></Card>
        <Card className="p-4"><p className="text-xs text-muted-foreground">Waiting on you</p><p className="text-lg font-semibold">{pending?.length ?? 0}</p></Card>
        <Card className="p-4"><p className="text-xs text-muted-foreground">Cost, last 24 h / 30 days</p><p className="text-lg font-semibold">{money(spend?.d1)} / {money(spend?.d30)}</p></Card>
        <Card className="p-4"><p className="text-xs text-muted-foreground">Average per ticket</p><p className="text-lg font-semibold">{spend?.perTicket != null ? money(spend.perTicket, 3) : "—"}</p><p className="text-[11px] text-muted-foreground">{spend?.tickets ?? 0} assessments, 30 days</p></Card>
      </div>

      <Card className="p-4">
        <h2 className="font-serif text-lg">Switches</h2>
        <div className="divide-y divide-border">
          <Row label="On: pick up new tickets by itself" hint="Checks every 2 minutes and only runs when a ticket is waiting. Off: it runs only when you press Assess on a ticket.">
            <Switch checked={cfg.enabled} onCheckedChange={(v) => set({ enabled: v })} />
          </Row>
          <Row label="Send confident answers without waiting for me" hint="Only how-to, account and question replies (never fixes, billing or decisions), and only at the confidence below. Off: every reply waits as a draft for you.">
            <Switch checked={cfg.auto_reply} onCheckedChange={(v) => set({ auto_reply: v })} />
          </Row>
          <Row label="Confidence needed to send on its own">
            <select className="h-9 rounded-md border border-border bg-background px-2 text-sm" value={cfg.auto_reply_min_confidence}
              onChange={(e) => set({ auto_reply_min_confidence: e.target.value as "medium" | "high" })}>
              <option value="high">High only</option>
              <option value="medium">Medium or high</option>
            </select>
          </Row>
          <Row label="Most tickets a day it picks up by itself" hint="A spending cap. Assessments you start by hand don't count.">
            <Input type="number" className="w-24 h-9" min={0} max={500} defaultValue={cfg.max_runs_per_day} onBlur={(e) => set({ max_runs_per_day: Math.max(0, Math.min(500, Number(e.target.value) || 0)) })} />
          </Row>
          <Row label="Minutes to wait before picking up a new ticket" hint="Gives the member time to add a screenshot or a second message.">
            <Input type="number" className="w-24 h-9" min={0} max={120} defaultValue={cfg.min_age_minutes} onBlur={(e) => set({ min_age_minutes: Math.max(0, Math.min(120, Number(e.target.value) || 0)) })} />
          </Row>
          <Row label="Model" hint="Sonnet 5.5 is the default: strong at reading code and cheaper than Opus.">
            <select className="h-9 rounded-md border border-border bg-background px-2 text-sm" value={cfg.model} onChange={(e) => set({ model: e.target.value })}>
              <option value="claude-sonnet-5-5">Sonnet 5.5</option>
              <option value="claude-opus-5-5">Opus 5.5 (deepest, about 2× the cost)</option>
              <option value="claude-haiku-5-5">Haiku 5.5 (cheapest, shallower)</option>
            </select>
          </Row>
          <Row label="Email members when support replies"><Switch checked={cfg.email_members} onCheckedChange={(v) => set({ email_members: v })} /></Row>
          <Row label="Email me on new tickets and member replies"><Switch checked={cfg.email_owner} onCheckedChange={(v) => set({ email_owner: v })} /></Row>
        </div>
        <div className="flex flex-wrap items-center gap-3 pt-3">
          <Button size="sm" variant="outline" disabled={!cfg.enabled || sweep.isPending}
            onClick={() => sweep.mutate(undefined, {
              onSuccess: (r) => toast.success(r.skipped ? r.skipped : `Processed ${(r.processed ?? []).length} ticket(s).`),
              onError: (e) => toast.error((e as Error).message),
            })}>
            {sweep.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}Run now
          </Button>
          <span className="text-xs text-muted-foreground">
            Tickets: {Object.entries(states).map(([k, v]) => `${AI_STATE_LABEL[k] ?? k} ${v}`).join(" · ") || "none yet"}
          </span>
        </div>
      </Card>

      <Card className="p-4 space-y-3">
        <h2 className="font-serif text-lg">Waiting on you</h2>
        {!pending?.length ? <p className="text-sm text-muted-foreground">Nothing. Drafted replies and proposed fixes appear here.</p> : (
          <div className="divide-y divide-border">
            {pending.map((a) => (
              <Link key={a.id} to={`/admin/support/${a.ticket_id}`} className="flex flex-wrap items-center gap-2 py-2.5 hover:bg-muted/30 px-1">
                <span className="text-xs text-muted-foreground w-24">{a.support_tickets?.ticket_number}</span>
                <span className="flex-1 min-w-0 truncate text-sm">{a.support_tickets?.subject}</span>
                {a.reply_status === "draft" && <Badge variant="outline" className="border-accent/40 text-accent">reply to send</Badge>}
                {a.fix_status === "proposed" && <Badge variant="outline" className="border-sky-500/40 text-sky-300">fix to decide</Badge>}
                <Badge variant="outline">{REC_LABEL[a.recommendation] ?? a.recommendation} · {a.confidence}</Badge>
              </Link>
            ))}
          </div>
        )}
      </Card>
    </>
  );
}

type ChatLine = { role: "user" | "assistant"; content: string; cost?: number };

function Ask() {
  const chat = useChat();
  const [conv, setConv] = useState<string | null>(null);
  const [lines, setLines] = useState<ChatLine[]>([]);
  const [msg, setMsg] = useState("");
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { end.current?.scrollIntoView({ behavior: "smooth" }); }, [lines.length, chat.isPending]);

  const ask = async () => {
    const m = msg.trim();
    if (!m || chat.isPending) return;
    setLines((l) => [...l, { role: "user", content: m }]);
    setMsg("");
    try {
      const r = await chat.mutateAsync({ conversation_id: conv, message: m });
      setConv(r.conversation_id);
      setLines((l) => [...l, { role: "assistant", content: r.answer, cost: r.cost_usd }]);
    } catch (e) {
      setLines((l) => [...l, { role: "assistant", content: `Could not answer: ${(e as Error).message}` }]);
    }
  };

  return (
    <Card className="p-4 space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">Ask about how any part of the app works, a ticket ("what's going on with MOS-00003?"), error trends, or how to fix something. It searches the knowledge base{" "}and the tickets before it answers.</p>
        {lines.length > 0 && <Button size="sm" variant="ghost" onClick={() => { setConv(null); setLines([]); }}>New conversation</Button>}
      </div>
      <div className="space-y-3 max-h-[60vh] overflow-y-auto">
        {lines.map((l, i) => (
          <div key={i} className={`rounded-md p-3 text-sm whitespace-pre-wrap break-words ${l.role === "user" ? "bg-muted ml-10" : "border border-accent/30 mr-10"}`}>
            {l.content}
            {l.cost != null && <p className="mt-2 text-[11px] text-muted-foreground">{money(l.cost, 3)}</p>}
          </div>
        ))}
        {chat.isPending && <p className="text-xs text-muted-foreground"><Loader2 className="inline h-3.5 w-3.5 animate-spin mr-1" />Researching…</p>}
        <div ref={end} />
      </div>
      <div className="flex gap-2">
        <Textarea rows={2} value={msg} onChange={(e) => setMsg(e.target.value)} placeholder="Ask the AI Developer…"
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); ask(); } }} />
        <Button onClick={ask} disabled={!msg.trim() || chat.isPending}><Send className="h-4 w-4" /></Button>
      </div>
    </Card>
  );
}

const SOURCE_LABEL: Record<string, string> = {
  repo: "app guide", engineering: "engineering notes", code_index: "code index", admin: "written by you", learned: "learned",
};

function Knowledge() {
  const { data, isLoading } = useKnowledge();
  const save = useSaveKnowledge();
  const [q, setQ] = useState("");
  const [area, setArea] = useState("all");
  const [open, setOpen] = useState<string | null>(null);
  const [editing, setEditing] = useState<Partial<KnowledgeEntry> | null>(null);

  const areas = useMemo(() => [...new Set((data ?? []).map((e) => e.area))].sort(), [data]);
  const rows = useMemo(() => {
    const term = q.trim().toLowerCase();
    return (data ?? []).filter((e) => (area === "all" || e.area === area) && (!term || `${e.title} ${e.slug} ${e.body}`.toLowerCase().includes(term)));
  }, [data, q, area]);
  const proposed = rows.filter((e) => e.status === "proposed");
  const active = rows.filter((e) => e.status === "active");

  const decide = (e: KnowledgeEntry, status: "active" | "archived") =>
    save.mutate({ id: e.id, status }, { onSuccess: () => toast.success(status === "active" ? "Approved: it now reads this." : "Rejected."), onError: (x) => toast.error((x as Error).message) });
  const saveEdit = () => {
    if (!editing?.title?.trim() || !editing.body?.trim()) return;
    save.mutate(editing.id ? { id: editing.id, title: editing.title, body: editing.body, area: editing.area } : editing, {
      onSuccess: () => { toast.success("Saved."); setEditing(null); },
      onError: (x) => toast.error((x as Error).message),
    });
  };

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        What the AI Developer knows about the app: the app guides and engineering notes from the repository, the Getting started guides and tours,
        a code index, live plan and credit prices, and what you add here. Repository entries are refreshed by the sync script; edit those in the repository
        (docs/app-knowledge). Entries you write and the ones it learns are kept as they are.
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <Input className="h-9 w-full sm:w-64" placeholder="Search the knowledge base" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className="h-9 rounded-md border border-border bg-background px-2 text-sm" value={area} onChange={(e) => setArea(e.target.value)}>
          <option value="all">Every area</option>
          {areas.map((a) => <option key={a} value={a}>{a}</option>)}
        </select>
        <span className="text-xs text-muted-foreground">{active.length} active</span>
        <Button size="sm" className="ml-auto" onClick={() => setEditing({ area: "general", title: "", body: "" })}><Plus className="h-4 w-4" />Add an entry</Button>
      </div>

      {editing && (
        <Card className="p-4 space-y-2 border-accent/40">
          <div className="flex gap-2">
            <Input placeholder="Title" value={editing.title ?? ""} onChange={(e) => setEditing({ ...editing, title: e.target.value })} />
            <Input className="w-40" placeholder="Area" value={editing.area ?? ""} onChange={(e) => setEditing({ ...editing, area: e.target.value })} />
          </div>
          <Textarea rows={10} value={editing.body ?? ""} onChange={(e) => setEditing({ ...editing, body: e.target.value })} placeholder="How it works, where it is, what it costs, what to tell a member." />
          <div className="flex gap-2">
            <Button size="sm" onClick={saveEdit} disabled={save.isPending}><Check className="h-4 w-4" />Save</Button>
            <Button size="sm" variant="ghost" onClick={() => setEditing(null)}>Cancel</Button>
          </div>
        </Card>
      )}

      {proposed.length > 0 && (
        <Card className="p-4 space-y-3 border-sky-500/40">
          <h2 className="font-serif text-lg">Proposed by the AI Developer</h2>
          {proposed.map((e) => (
            <div key={e.id} className="space-y-2 rounded-md border border-border p-3">
              <div className="flex flex-wrap items-center gap-2"><span className="font-medium">{e.title}</span><Badge variant="outline">{e.area}</Badge></div>
              <p className="text-sm whitespace-pre-wrap">{e.body}</p>
              <div className="flex gap-2">
                <Button size="sm" onClick={() => decide(e, "active")}><Check className="h-4 w-4" />Approve</Button>
                <Button size="sm" variant="outline" onClick={() => setEditing(e)}><Pencil className="h-4 w-4" />Edit</Button>
                <Button size="sm" variant="ghost" onClick={() => decide(e, "archived")}><X className="h-4 w-4" />Reject</Button>
              </div>
            </div>
          ))}
        </Card>
      )}

      {isLoading ? <p className="text-sm text-muted-foreground"><Loader2 className="inline h-4 w-4 animate-spin mr-2" />Loading…</p> : (
        <Card className="divide-y divide-border">
          {active.slice(0, 300).map((e) => (
            <div key={e.id} className="px-4 py-2.5">
              <button type="button" className="flex w-full items-center gap-2 text-left" onClick={() => setOpen(open === e.id ? null : e.id)}>
                <BookOpen className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                <span className="flex-1 min-w-0 truncate text-sm">{e.title}</span>
                <Badge variant="outline" className="text-[10px]">{e.area}</Badge>
                <Badge variant="outline" className="text-[10px]">{SOURCE_LABEL[e.source] ?? e.source}</Badge>
              </button>
              {open === e.id && (
                <div className="mt-2 space-y-2">
                  <p className="text-[11px] text-muted-foreground">{e.slug} · updated {new Date(e.updated_at).toLocaleDateString()}</p>
                  <pre className="max-h-96 overflow-auto whitespace-pre-wrap rounded-md bg-muted p-3 text-xs">{e.body}</pre>
                  {(e.source === "admin" || e.source === "learned") && (
                    <div className="flex gap-2">
                      <Button size="sm" variant="outline" onClick={() => setEditing(e)}><Pencil className="h-4 w-4" />Edit</Button>
                      <Button size="sm" variant="ghost" onClick={() => decide(e, "archived")}><X className="h-4 w-4" />Remove</Button>
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </Card>
      )}
    </div>
  );
}

function Activity() {
  const { data, isLoading } = useAiDevActivity();
  if (isLoading) return <p className="text-sm text-muted-foreground"><Loader2 className="inline h-4 w-4 animate-spin mr-2" />Loading…</p>;
  if (!data?.length) return <p className="text-sm text-muted-foreground">Nothing yet.</p>;
  return (
    <Card className="divide-y divide-border">
      {data.map((r) => (
        <div key={r.id} className="flex flex-wrap items-baseline gap-3 px-4 py-2 text-sm">
          <span className="w-36 shrink-0 text-xs text-muted-foreground">{new Date(r.created_at).toLocaleString()}</span>
          <Badge variant="outline" className="text-[10px]">{r.kind.replace("_", " ")}</Badge>
          <span className="flex-1 min-w-0 break-words">{r.detail}</span>
          {r.ticket_id && <Link to={`/admin/support/${r.ticket_id}`} className="text-xs text-accent hover:underline">ticket</Link>}
        </div>
      ))}
    </Card>
  );
}
