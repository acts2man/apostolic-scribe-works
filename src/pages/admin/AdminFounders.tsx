import { useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Copy, Loader2, Plus } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { displayError } from "@/lib/edgeFunctionError";
import { daysLeft } from "@/lib/founder";

type Plan = "believer" | "minister";
interface Invite {
  id: string; code: string; name: string | null; plan: Plan; victory: boolean; free_days: number;
  status: "ready" | "free" | "ended" | "subscribed" | "closed" | "deleted";
  user_id: string | null; email: string | null; member_name: string | null; last_sign_in_at: string | null;
  redeemed_at: string | null; free_until: string | null; video_received_at: string | null;
}

const rpc = async (fn: string, args?: Record<string, unknown>) => {
  const { data, error } = await (supabase.rpc as any)(fn, args);
  if (error) throw error;
  return data;
};
const day = (s: string | null) => (s ? new Date(s).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" }) : "—");
const linkOf = (i: Invite) => `https://getministryos.com/founder/${i.code}`;
const planWords = (i: Invite) => `${i.plan === "minister" ? "Minister" : "Believer"}${i.victory ? " + Walk in Victory" : ""}`;
const STATUS: Record<Invite["status"], string> = {
  ready: "Ready to send", free: "In free month", ended: "Free month ended", subscribed: "Subscribed", closed: "Closed", deleted: "Account deleted",
};

/**
 * Admin → Founding testers (owner, 2026-12-27). One private link per person: 30 days free with
 * no card. Marking the video as received opens half price for life on that person's account.
 */
export default function AdminFounders() {
  const qc = useQueryClient();
  const { data, isLoading, error } = useQuery({
    queryKey: ["admin-founders"],
    queryFn: () => rpc("admin_founder_invites") as Promise<Invite[]>,
  });
  const run = useMutation({
    mutationFn: (v: { fn: string; args: Record<string, unknown>; done: string }) => rpc(v.fn, v.args),
    onSuccess: (_, v) => { toast.success(v.done); void qc.invalidateQueries({ queryKey: ["admin-founders"] }); },
    onError: (e) => toast.error(displayError(e, "That was not saved.")),
  });
  const save = (i: Invite, change: Partial<Pick<Invite, "name" | "plan" | "victory">>) => {
    const n = { name: i.name, plan: i.plan, victory: i.victory, ...change };
    run.mutate({ fn: "admin_save_founder_invite", args: { p_id: i.id, p_name: n.name ?? "", p_plan: n.plan, p_victory: n.victory }, done: "Invite updated." });
  };
  const act = (i: Invite, action: string, done: string) => run.mutate({ fn: "admin_founder_action", args: { p_id: i.id, p_action: action }, done });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="max-w-2xl">
          <h1 className="font-serif text-2xl">Founding testers</h1>
          <p className="text-sm text-muted-foreground">
            Copy a link and send it to one person. It works once and gives them 30 days free with no card. When their video
            reaches you, press Video received, and their account offers them half price for life.
          </p>
        </div>
        <Button size="sm" disabled={run.isPending}
          onClick={() => run.mutate({ fn: "admin_save_founder_invite", args: { p_id: null, p_name: "", p_plan: "minister", p_victory: true }, done: "New invite added at the end of the list." })}>
          <Plus className="h-4 w-4" /> Add an invite
        </Button>
      </div>

      {isLoading && <p className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /> Loading…</p>}
      {error && <Card className="p-4 border-destructive/40 text-sm">Could not load the invites: {displayError(error, "please try again.")}</Card>}
      {data?.length === 0 && <p className="text-sm text-muted-foreground">No invites yet.</p>}

      <div className="grid gap-3 lg:grid-cols-2">
        {data?.map((i) => <InviteCard key={i.id} i={i} busy={run.isPending} save={save} act={act} />)}
      </div>
    </div>
  );
}

function InviteCard({ i, busy, save, act }: {
  i: Invite; busy: boolean;
  save: (i: Invite, c: Partial<Pick<Invite, "name" | "plan" | "victory">>) => void;
  act: (i: Invite, action: string, done: string) => void;
}) {
  const [name, setName] = useState(i.name ?? "");
  const open = i.status === "ready";
  const copy = async () => {
    try { await navigator.clipboard.writeText(linkOf(i)); toast.success("Link copied. Send it to one person."); }
    catch { toast.error("Could not copy. Select the link and copy it by hand."); }
  };
  return (
    <Card className="p-4 space-y-3 text-sm">
      <div className="flex items-center justify-between gap-3">
        <strong className="truncate">{i.member_name || i.name || "Not named yet"}</strong>
        <Badge variant={i.status === "free" || i.status === "subscribed" ? "default" : "outline"}>{STATUS[i.status]}</Badge>
      </div>

      {open ? (
        <>
          <Input value={name} maxLength={120} placeholder="Who is it for? (they see this name)" aria-label="Who is it for"
            onChange={(e) => setName(e.target.value)} onBlur={() => { if (name.trim() !== (i.name ?? "")) save(i, { name }); }} />
          <div className="flex flex-wrap items-center gap-3">
            <select className="border rounded px-2 py-1 bg-background" aria-label="Plan" value={i.plan} disabled={busy} onChange={(e) => save(i, { name, plan: e.target.value as Plan })}>
              <option value="minister">Minister</option>
              <option value="believer">Believer</option>
            </select>
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={i.victory} disabled={busy} onChange={(e) => save(i, { name, victory: e.target.checked })} /> Walk in Victory
            </label>
          </div>
          <p className="break-all rounded bg-muted px-2 py-1.5 text-xs select-all">{linkOf(i)}</p>
          <div className="flex gap-2">
            <Button size="sm" onClick={copy}><Copy className="h-4 w-4" /> Copy link</Button>
            <Button size="sm" variant="outline" disabled={busy} onClick={() => act(i, "close", "Closed. The link no longer works.")}>Close it</Button>
          </div>
        </>
      ) : i.status === "closed" ? (
        <Button size="sm" variant="outline" disabled={busy} onClick={() => act(i, "reopen", "Open again. The same link works.")}>Open it again</Button>
      ) : (
        <>
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
            <dt className="text-muted-foreground">Account</dt>
            <dd className="truncate">{i.user_id ? <Link className="text-accent underline" to={`/admin/users/${i.user_id}`}>{i.email}</Link> : "—"}</dd>
            <dt className="text-muted-foreground">Invited to</dt><dd>{planWords(i)}</dd>
            <dt className="text-muted-foreground">Started</dt><dd>{day(i.redeemed_at)}</dd>
            <dt className="text-muted-foreground">Day {i.free_days}</dt>
            <dd>{day(i.free_until)}{i.status === "free" && i.free_until ? ` (${daysLeft(i.free_until)} days left)` : ""}</dd>
            <dt className="text-muted-foreground">Last signed in</dt><dd>{day(i.last_sign_in_at)}</dd>
          </dl>
          {i.user_id && (i.video_received_at ? (
            <p className="flex flex-wrap items-center gap-2"><Check className="h-4 w-4 text-accent" /> Video received {day(i.video_received_at)}
              {i.status !== "subscribed" && <Button size="sm" variant="ghost" disabled={busy} onClick={() => act(i, "video_undo", "Undone. The half price is closed again.")}>Undo</Button>}
            </p>
          ) : (
            <Button size="sm" disabled={busy} onClick={() => act(i, "video_received", "Saved. Their half price for life is open in their account.")}>Video received</Button>
          ))}
        </>
      )}
    </Card>
  );
}
