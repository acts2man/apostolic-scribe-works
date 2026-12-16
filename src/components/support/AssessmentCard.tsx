import { useEffect, useState } from "react";
import { Bot, Check, Copy, ExternalLink, Loader2, ShieldAlert, X } from "lucide-react";
import { toast } from "sonner";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { REC_LABEL, money, useAiDevActions, type Assessment } from "@/hooks/useAiDeveloper";

const confTone = (c: string) => (c === "high" ? "border-emerald-500/40 text-emerald-300" : c === "medium" ? "border-amber-500/40 text-amber-300" : "border-red-500/40 text-red-300");

function List({ title, items }: { title: string; items?: string[] | null }) {
  if (!items?.length) return null;
  return (
    <div>
      <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mb-1">{title}</p>
      <ul className="list-disc pl-5 space-y-0.5 text-sm">{items.map((x, i) => <li key={i} className="break-words">{x}</li>)}</ul>
    </div>
  );
}

/**
 * One AI Developer assessment: what it found, the reply it drafted (edit, then send or discard),
 * and a proposed fix (approve, reject, mark done). Nothing reaches the member, and nothing in the
 * app changes, until an admin presses a button here (or auto-reply is on for confident answers).
 */
export function AssessmentCard({ a, ticketId, latest = true }: { a: Assessment; ticketId: string; latest?: boolean }) {
  const actions = useAiDevActions(ticketId);
  const [draft, setDraft] = useState(a.draft_reply ?? "");
  const [prompt, setPrompt] = useState<string | null>(a.proposed_fix?.claude_code_prompt && a.fix_status === "approved" ? a.proposed_fix.claude_code_prompt : null);
  useEffect(() => setDraft(a.draft_reply ?? ""), [a.id, a.draft_reply]);
  const fix = a.proposed_fix;

  const send = async (status?: string) => {
    try {
      await actions.sendReply.mutateAsync({ assessment_id: a.id, body: draft, status });
      toast.success("Reply sent to the member.");
    } catch (e) {
      toast.error((e as Error).message);
    }
  };
  const decide = async (decision: "approve" | "reject" | "done") => {
    try {
      const r = await actions.decideFix.mutateAsync({ assessment_id: a.id, decision });
      if (decision === "approve") {
        setPrompt(r.prompt ?? null);
        toast.success(r.issue_url ? "Approved. A GitHub issue was opened." : "Approved. Copy the prompt into a Claude Code session to build it.");
        if (r.note) toast.info(r.note);
      } else toast.success(decision === "reject" ? "Fix rejected." : "Marked done.");
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  return (
    <Card className={`p-4 space-y-4 ${latest ? "border-accent/40" : "opacity-80"}`}>
      <div className="flex flex-wrap items-center gap-2">
        <Bot className="h-4 w-4 text-accent" />
        <span className="font-medium">AI Developer</span>
        <Badge variant="outline">{a.classification.replace("_", " ")}</Badge>
        <Badge variant="outline" className="border-accent/40 text-accent">{REC_LABEL[a.recommendation] ?? a.recommendation}</Badge>
        <Badge variant="outline" className={confTone(a.confidence)}>{a.confidence} confidence</Badge>
        <span className="ml-auto text-xs text-muted-foreground">
          {new Date(a.created_at).toLocaleString()} · {a.trigger === "auto" ? "on its own" : "run by an admin"} · {money(a.cost_usd, 3)} · {a.tool_calls} lookups
        </span>
      </div>

      {a.error && <p className="text-sm text-red-300">{a.error}</p>}
      {a.intent && <p className="text-sm"><span className="text-muted-foreground">The member wants: </span>{a.intent}</p>}
      {a.summary && <p className="text-sm whitespace-pre-wrap">{a.summary}</p>}
      <div className="grid gap-3 sm:grid-cols-2">
        <List title="Questions only the member can answer" items={a.questions} />
        <List title="Evidence" items={a.evidence} />
        <List title="Knowledge it used" items={a.knowledge_used} />
        {a.knowledge_gap && <List title="Missing from the knowledge base" items={[a.knowledge_gap]} />}
      </div>

      {(a.draft_reply || a.reply_status !== "none") && (
        <div className="space-y-2 rounded-md border border-border p-3">
          <div className="flex items-center gap-2">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Reply to the member</p>
            <Badge variant="outline" className="ml-auto">{a.reply_status === "draft" ? "draft, not sent" : a.reply_status}</Badge>
          </div>
          {a.reply_status === "draft" && latest ? (
            <>
              <Textarea rows={8} value={draft} onChange={(e) => setDraft(e.target.value)} />
              <div className="flex flex-wrap gap-2">
                <Button size="sm" onClick={() => send()} disabled={!draft.trim() || actions.sendReply.isPending}>
                  {actions.sendReply.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}Send
                </Button>
                <Button size="sm" variant="outline" onClick={() => send("resolved")} disabled={!draft.trim() || actions.sendReply.isPending}>Send and resolve</Button>
                <Button size="sm" variant="outline" onClick={() => send("waiting_on_user")} disabled={!draft.trim() || actions.sendReply.isPending}>Send and wait for the member</Button>
                <Button size="sm" variant="ghost" onClick={() => actions.discardReply.mutate(a.id)} disabled={actions.discardReply.isPending}><X className="h-4 w-4" />Discard</Button>
              </div>
            </>
          ) : (
            <p className="text-sm whitespace-pre-wrap text-muted-foreground">{a.draft_reply}</p>
          )}
        </div>
      )}

      {fix && (
        <div className="space-y-3 rounded-md border border-border p-3">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Proposed fix</p>
            {fix.risk && <Badge variant="outline">{fix.risk} risk</Badge>}
            {fix.touches_protected_area && <Badge variant="outline" className="border-red-500/40 text-red-300"><ShieldAlert className="h-3 w-3 mr-1" />billing / auth / credits</Badge>}
            <Badge variant="outline" className="ml-auto">{a.fix_status}</Badge>
          </div>
          {fix.title && <p className="font-medium">{fix.title}</p>}
          {fix.problem && <p className="text-sm whitespace-pre-wrap">{fix.problem}</p>}
          {fix.root_cause && <p className="text-sm whitespace-pre-wrap"><span className="text-muted-foreground">Root cause: </span>{fix.root_cause}</p>}
          <div className="grid gap-3 sm:grid-cols-2">
            <List title="Files" items={fix.files} />
            <List title="Steps" items={fix.steps} />
            <List title="Done when" items={fix.acceptance_criteria} />
          </div>
          {a.fix_status === "proposed" && latest && (
            <div className="flex flex-wrap gap-2">
              <Button size="sm" onClick={() => decide("approve")} disabled={actions.decideFix.isPending}>
                {actions.decideFix.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}Approve fix
              </Button>
              <Button size="sm" variant="ghost" onClick={() => decide("reject")} disabled={actions.decideFix.isPending}><X className="h-4 w-4" />Reject</Button>
            </div>
          )}
          {a.fix_status === "approved" && (
            <div className="space-y-2">
              {fix.github_issue_url && (
                <a href={fix.github_issue_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-sm text-accent hover:underline">
                  GitHub issue <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
              {(prompt ?? fix.claude_code_prompt) && (
                <>
                  <p className="text-xs text-muted-foreground">Paste this into a Claude Code session on the repository to build the fix:</p>
                  <pre className="max-h-64 overflow-auto whitespace-pre-wrap rounded-md bg-muted p-3 text-xs">{prompt ?? fix.claude_code_prompt}</pre>
                  <div className="flex gap-2">
                    <Button size="sm" variant="outline" onClick={() => { navigator.clipboard.writeText(prompt ?? fix.claude_code_prompt ?? ""); toast.success("Copied."); }}>
                      <Copy className="h-4 w-4" />Copy prompt
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => decide("done")}>Mark fix done</Button>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      )}
    </Card>
  );
}
