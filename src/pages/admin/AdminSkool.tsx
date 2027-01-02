import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Copy, Loader2, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter,
  AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { supabase } from "@/integrations/supabase/client";
import { displayError } from "@/lib/edgeFunctionError";
import { invokeEdgeFunction, TIMEOUT } from "@/lib/invokeEdgeFunction";
import { missingFrom, skoolPrice } from "@/lib/skool";
import { money } from "@/data/plans";

interface Member {
  id: string; user_id: string | null; email: string; name: string | null; skool_name: string; skool_email: string;
  status: "active" | "ending" | "ended"; started_at: string | null; full_price_on: string | null; ended_at: string | null;
  plan: string | null; victory: boolean; subscribed: boolean;
}
interface Overview { code: string | null; members: Member[] }

const day = (s: string | null) => (s ? new Date(s).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" }) : "—");
const KEY = ["admin-skool"];

/**
 * Admin → Skool members (owner, 2027-01-02): the private link, who has the 30%, the monthly check
 * against Skool's own list, and ending or restoring a discount. Nothing here ends by itself.
 */
export default function AdminSkool() {
  const qc = useQueryClient();
  const [pasted, setPasted] = useState("");
  const [ticked, setTicked] = useState<string[]>([]);
  const [ask, setAsk] = useState<{ kind: "end"; ids: string[] } | { kind: "new" } | { kind: "close" } | null>(null);
  const { data, isLoading, error } = useQuery({
    queryKey: KEY,
    queryFn: async (): Promise<Overview> => {
      const { data: d, error: e } = await (supabase.rpc as any)("admin_skool_overview");
      if (e) throw e;
      return d as Overview;
    },
  });
  const members = data?.members ?? [];
  const active = members.filter((m) => m.status === "active");
  const missing = useMemo(() => (pasted.trim() ? missingFrom(pasted, active) : null), [pasted, data]); // eslint-disable-line react-hooks/exhaustive-deps
  const link = data?.code ? `https://getministryos.com/skool/${data.code}` : null;

  const setLink = useMutation({
    mutationFn: async (action: "new" | "close") => {
      const { error: e } = await (supabase.rpc as any)("admin_skool_link", { p_action: action });
      if (e) throw e;
      return action;
    },
    onSuccess: (a) => { toast.success(a === "new" ? "New link ready. The old one no longer works." : "The link is closed. Nobody new can join with it."); void qc.invalidateQueries({ queryKey: KEY }); },
    onError: (e) => toast.error(displayError(e, "That was not saved.")),
  });
  const change = useMutation({
    mutationFn: async ({ action, ids }: { action: "end" | "restore"; ids: string[] }) => {
      const problems: string[] = [];
      for (const id of ids) {
        const { data: ok, error: e } = await invokeEdgeFunction("skool-discount", { action, id }, TIMEOUT.INTERACTIVE);
        if (!ok) problems.push(`${members.find((m) => m.id === id)?.skool_name ?? "Member"}: ${e?.message ?? "not done"}`);
      }
      return { action, done: ids.length - problems.length, problems };
    },
    onSuccess: ({ action, done, problems }) => {
      if (done) toast.success(action === "end" ? `${done} ended. Anyone with another bill coming has been emailed.` : "Restored. Let them know, because no email is sent for this.");
      problems.forEach((p) => toast.error(p, { duration: 12000 }));
      setTicked([]);
      void qc.invalidateQueries({ queryKey: KEY });
    },
  });
  const busy = setLink.isPending || change.isPending;
  const copy = async () => {
    try { await navigator.clipboard.writeText(link!); toast.success("Link copied."); } catch { toast.error("Could not copy. Select the link and copy it by hand."); }
  };

  return (
    <div className="space-y-6">
      <div className="max-w-2xl">
        <h1 className="font-serif text-2xl">Skool members</h1>
        <p className="text-sm text-muted-foreground">
          Paid members of your Skool community get 30% off a monthly plan: Believer {money(skoolPrice("believer", false))}, Minister {money(skoolPrice("minister", false))}.
          Post the link where only paid members can see it.
        </p>
      </div>

      {isLoading && <p className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /> Loading…</p>}
      {error && <Card className="p-4 border-destructive/40 text-sm">Could not load the list: {displayError(error, "please try again.")}</Card>}

      {data && (
        <>
          <Card className="p-4 space-y-3 text-sm">
            <strong>The member link</strong>
            {link ? <p className="break-all rounded bg-muted px-2 py-1.5 text-xs select-all">{link}</p> : <p className="text-muted-foreground">The link is closed. Make a new one when you want people to join again.</p>}
            <div className="flex flex-wrap gap-2">
              {link && <Button size="sm" onClick={copy}><Copy className="h-4 w-4" /> Copy link</Button>}
              <Button size="sm" variant="outline" disabled={busy} onClick={() => (link ? setAsk({ kind: "new" }) : setLink.mutate("new"))}><RefreshCw className="h-4 w-4" /> {link ? "Replace it" : "Make a new link"}</Button>
              {link && <Button size="sm" variant="outline" disabled={busy} onClick={() => setAsk({ kind: "close" })}>Close it</Button>}
            </div>
          </Card>

          <Card className="p-4 space-y-3 text-sm">
            <strong>Monthly check</strong>
            <p className="text-muted-foreground">Paste your paid member list from Skool (the downloaded file's contents, or the names from the Members page). Anyone with the discount who isn't on it shows below.</p>
            <Textarea rows={5} value={pasted} onChange={(e) => { setPasted(e.target.value); setTicked([]); }} placeholder="Paste names and emails here" aria-label="Skool member list" />
            {missing && missing.length === 0 && <p role="status">{active.length ? "Everyone with the discount is on that list." : "Nobody has the discount yet."}</p>}
            {missing && missing.length > 0 && (
              <>
                <p role="status"><b>{missing.length} of {active.length} not found.</b> They may use another name or email now, so check each one on Skool, then tick the ones who left.</p>
                <ul className="space-y-2">
                  {missing.map((m) => (
                    <li key={m.id}><label className="flex items-start gap-2">
                      <input type="checkbox" className="mt-1" checked={ticked.includes(m.id)} disabled={busy}
                        onChange={(e) => setTicked((t) => (e.target.checked ? [...t, m.id] : t.filter((x) => x !== m.id)))} />
                      <span>{m.skool_name} <span className="text-muted-foreground">({m.skool_email})</span></span>
                    </label></li>
                  ))}
                </ul>
                <Button size="sm" disabled={!ticked.length || busy} onClick={() => setAsk({ kind: "end", ids: ticked })}>{change.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null} End discount{ticked.length > 1 ? ` for ${ticked.length}` : ""}</Button>
              </>
            )}
          </Card>

          <div className="space-y-3">
            <h2 className="font-serif text-lg">Everyone with the member price ({active.length})</h2>
            {members.length === 0 && <p className="text-sm text-muted-foreground">Nobody has joined through the link yet.</p>}
            <div className="grid gap-3 lg:grid-cols-2">
              {members.map((m) => (
                <Card key={m.id} className="p-4 space-y-3 text-sm">
                  <div className="flex items-center justify-between gap-3">
                    <strong className="truncate">{m.skool_name}</strong>
                    <Badge variant={m.status === "active" ? "default" : "outline"}>{m.status === "active" ? "30% off" : m.status === "ending" ? "Ending" : "Ended"}</Badge>
                  </div>
                  <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
                    <dt className="text-muted-foreground">Skool email</dt><dd className="truncate">{m.skool_email}</dd>
                    <dt className="text-muted-foreground">Account</dt>
                    <dd className="truncate">{m.user_id ? <Link className="text-accent underline" to={`/admin/users/${m.user_id}`}>{m.email}</Link> : `${m.email} (has not finished signing up)`}</dd>
                    <dt className="text-muted-foreground">Plan</dt>
                    <dd>{m.subscribed ? `${m.plan === "minister" ? "Minister" : "Believer"}${m.victory ? " + Walk in Victory" : ""}` : m.user_id ? "No plan now" : "—"}</dd>
                    <dt className="text-muted-foreground">Since</dt><dd>{day(m.started_at)}</dd>
                    {m.status === "ending" && <><dt className="text-muted-foreground">Full price from</dt><dd>{day(m.full_price_on)}</dd></>}
                    {m.status === "ended" && <><dt className="text-muted-foreground">Ended</dt><dd>{day(m.ended_at)}</dd></>}
                  </dl>
                  {m.status === "active"
                    ? <Button size="sm" variant="outline" disabled={busy} onClick={() => setAsk({ kind: "end", ids: [m.id] })}>End discount</Button>
                    : <Button size="sm" variant="outline" disabled={busy} onClick={() => change.mutate({ action: "restore", ids: [m.id] })}>Restore</Button>}
                </Card>
              ))}
            </div>
          </div>
        </>
      )}

      <AlertDialog open={!!ask} onOpenChange={(o) => { if (!o) setAsk(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{ask?.kind === "end" ? `End the discount for ${ask.ids.length === 1 ? members.find((m) => m.id === ask.ids[0])?.skool_name : `${ask.ids.length} people`}?` : ask?.kind === "new" ? "Replace the member link?" : "Close the member link?"}</AlertDialogTitle>
            <AlertDialogDescription>
              {ask?.kind === "end" ? "They are emailed now with the new price and date. They keep their plan, and pay the normal price from their first bill at least 7 days away. You can restore it."
                : ask?.kind === "new" ? "The old link stops working at once, so you will need to post the new one in Skool and in the course. People who already have the discount keep it."
                : "Nobody new can join with it. People who already have the discount keep it."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Not now</AlertDialogCancel>
            <AlertDialogAction onClick={() => { if (ask?.kind === "end") change.mutate({ action: "end", ids: ask.ids }); else if (ask) setLink.mutate(ask.kind); setAsk(null); }}>
              {ask?.kind === "end" ? "End and email them" : ask?.kind === "new" ? "Replace it" : "Close it"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
