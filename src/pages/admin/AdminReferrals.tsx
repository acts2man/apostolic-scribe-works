import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Gift, Loader2, RefreshCw, X } from "lucide-react";
import { toast } from "sonner";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { invokeEdgeFunction } from "@/lib/invokeEdgeFunction";

type Affiliate = {
  user_id: string; email: string | null; name: string | null; code: string; reward: "cash" | "credits"; status: string;
  joined_at: string; custom_cash_rate_pct: number | null; custom_credit_rate_pct: number | null; payouts_ready: boolean; payouts_status: string | null;
  legal_name: string | null; country: string; agreement_version: number | null; agreement_at: string | null;
  clicks: number; referred: number; paying: number; cash_owed_cents: number; cash_payable_cents: number; credits_earned: number;
};
type Referral = {
  id: string; referrer_id: string; referrer_code: string; referrer_email: string | null; member_id: string | null; member_email: string | null;
  plan: string | null; status: string; reject_reason: string | null; source: string; channel: string | null; created_at: string; first_paid_at: string | null;
  earned_cash_cents: number; earned_credits: number;
};
type Overview = {
  settings: Record<string, number>;
  totals: Record<string, number>;
  affiliates: Affiliate[];
  referrals: Referral[];
  next_payout_date: string;
  payouts: { id: number; user_id: string; email: string | null; amount_cents: number; status: string; period: string | null; at: string; transfer: string | null }[];
};

const money = (c: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format((c || 0) / 100);
const day = (s: string | null) => (s ? new Date(s).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" }) : "—");
const rpc = (fn: string, args?: Record<string, unknown>) => (supabase.rpc as any)(fn, args);

const SETTINGS: { key: string; label: string; hint: string; cents?: boolean }[] = [
  { key: "referral_cash_rate_pct", label: "Cash rate (%)", hint: "Share of each payment paid in cash" },
  { key: "referral_credit_rate_pct", label: "Credit rate (%)", hint: "Share of each payment as credits, at 1 cent a credit" },
  { key: "referral_gift_credits", label: "Gift for the invited member (credits)", hint: "Once, with their first paid month" },
  { key: "referral_hold_days", label: "Cash hold (days)", hint: "Before cash becomes payable" },
  { key: "referral_min_payout_cents", label: "Payout minimum ($)", hint: "Cash is paid once this much is ready", cents: true },
  { key: "referral_window_days", label: "Link remembered (days)", hint: "How long a referral link counts in a browser" },
  { key: "referral_payout_day", label: "Payout day of the month", hint: "1 to 28. Shown to affiliates as when they are paid" },
  { key: "referral_tax_form_cents", label: "1099 threshold ($)", hint: "Cash paid in a year that needs a 1099-NEC ($2,000 from 2026)", cents: true },
];

/**
 * Admin → Referrals. The program's switch and rates, what it costs, every referrer and referral,
 * and the review queue (a member who paid with the referrer's own card). Every write goes through
 * admin_referral_action; commissions themselves are only ever written by the Stripe webhook.
 */
export default function AdminReferrals() {
  const qc = useQueryClient();
  const { data, isLoading, error, refetch, isFetching } = useQuery({
    queryKey: ["admin-referrals"],
    queryFn: async (): Promise<Overview> => {
      const { data, error } = await rpc("admin_referral_overview");
      if (error) throw error;
      return data as Overview;
    },
  });
  const act = useMutation({
    mutationFn: async (v: { action: string; args: Record<string, unknown> }) => {
      const { error } = await rpc("admin_referral_action", { p_action: v.action, p_args: v.args });
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Saved."); qc.invalidateQueries({ queryKey: ["admin-referrals"] }); },
    onError: (e) => toast.error(e instanceof Error ? e.message : "That was not saved."),
  });

  const t = data?.totals ?? {};
  const review = (data?.referrals ?? []).filter((r) => r.status === "review");
  const enabled = Number(data?.settings?.referral_enabled ?? 0) === 1;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl">Affiliate program</h1>
          <p className="text-sm text-muted-foreground">Members who share MinistryOS, the people they bring, and what it costs.</p>
        </div>
        <div className="flex items-center gap-2">
          {data && (
            <Button size="sm" variant={enabled ? "outline" : "default"} disabled={act.isPending}
              onClick={() => act.mutate({ action: "set_setting", args: { key: "referral_enabled", value: enabled ? 0 : 1 } })}>
              {enabled ? "Switch the program off" : "Switch the program on"}
            </Button>
          )}
          <Button size="sm" variant="outline" onClick={() => refetch()} disabled={isFetching}>
            {isFetching ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
          </Button>
        </div>
      </div>

      {isLoading && <p className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /> Loading…</p>}
      {error && <Card className="p-4 border-destructive/40 text-sm">Could not load referrals: {(error as Error).message}</Card>}

      {data && (
        <>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <Tile label="Program" value={enabled ? "On" : "Off"} />
            <Tile label="Referrers" value={t.affiliates} />
            <Tile label="Referred members paying" value={t.paying} sub={`${t.referred} referred in all`} />
            <Tile label="Waiting for review" value={t.review} />
            <Tile label="Credits granted (rewards)" value={t.credits_granted} sub={`${t.month_credits} this month`} />
            <Tile label="Gift credits granted" value={t.gift_credits} />
            <Tile label="Cash held / ready" value={`${money(t.cash_held_cents)} / ${money(t.cash_payable_cents)}`} sub={`${money(t.month_cash_cents)} earned this month`} />
            <Tile label="Cash paid" value={money(t.cash_paid_cents)} sub={`Next payout day ${day(data.next_payout_date)}`} />
            <Tile label="Affiliates who signed" value={data.affiliates.filter((a) => a.agreement_version != null).length} sub={`${data.affiliates.filter((a) => a.payouts_ready).length} with payouts set up`} />
            <Tile label="Owed to affiliates now" value={money((t.cash_held_cents ?? 0) + (t.cash_payable_cents ?? 0))} sub="held + ready, not yet paid" />
            <Tile label={`Paid out in ${new Date().getFullYear()}`} value={money(data.payouts.filter((p) => p.status === "paid" && new Date(p.at).getFullYear() === new Date().getFullYear()).reduce((s, p) => s + p.amount_cents, 0))} sub={`${data.payouts.filter((p) => p.status === "failed").length} failed transfers`} />
            <Tile label="Affiliates over the 1099 line" value={new Set(data.payouts.filter((p) => p.status === "paid" && new Date(p.at).getFullYear() === new Date().getFullYear()).map((p) => p.user_id)).size === 0 ? 0 : [...data.payouts.filter((p) => p.status === "paid" && new Date(p.at).getFullYear() === new Date().getFullYear()).reduce((m, p) => m.set(p.user_id, (m.get(p.user_id) ?? 0) + p.amount_cents), new Map<string, number>()).values()].filter((c) => c >= Number(data.settings?.referral_tax_form_cents ?? 200000)).length} sub="Stripe files their 1099-NEC" />
          </div>

          {review.length > 0 && (
            <Card className="p-4 space-y-3 border-amber-500/50">
              <h2 className="font-semibold">Waiting for review</h2>
              <p className="text-sm text-muted-foreground">These members paid with a card the referrer also uses. Nothing is paid or credited until you approve.</p>
              {review.map((r) => (
                <div key={r.id} className="flex flex-wrap items-center justify-between gap-2 border-t pt-3 text-sm">
                  <div><b>{r.member_email ?? "Unknown member"}</b> referred by <b>{r.referrer_email}</b> ({r.referrer_code}) · {r.reject_reason}</div>
                  <div className="flex gap-2">
                    <Button size="sm" onClick={() => act.mutate({ action: "approve", args: { referral_id: r.id } })} disabled={act.isPending}><Check className="h-4 w-4" />Approve</Button>
                    <Button size="sm" variant="outline" onClick={() => act.mutate({ action: "reject", args: { referral_id: r.id, reason: "self-referral" } })} disabled={act.isPending}><X className="h-4 w-4" />Reject</Button>
                  </div>
                </div>
              ))}
            </Card>
          )}

          <PayoutsCard data={data} busy={act.isPending} toggle={(on) => act.mutate({ action: "set_setting", args: { key: "referral_payouts_enabled", value: on ? 1 : 0 } })} />

          <SettingsCard settings={data.settings} busy={act.isPending} save={(key, value) => act.mutate({ action: "set_setting", args: { key, value } })} />

          <Card className="p-4 space-y-3">
            <h2 className="font-semibold">Affiliates</h2>
            {data.affiliates.length === 0 ? <p className="text-sm text-muted-foreground flex items-center gap-2"><Gift className="h-4 w-4" />Nobody has joined the affiliate program yet.</p> : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="text-left text-muted-foreground"><tr>
                    <th className="py-2 pr-3">Member</th><th className="pr-3">Code</th><th className="pr-3">Reward</th><th className="pr-3">Visits</th>
                    <th className="pr-3">Referred</th><th className="pr-3">Paying</th><th className="pr-3">Credits</th><th className="pr-3">Cash owed</th><th className="pr-3">Status</th><th />
                  </tr></thead>
                  <tbody>
                    {data.affiliates.map((a) => <AffiliateRow key={a.user_id} a={a} busy={act.isPending} act={(args) => act.mutate({ action: "affiliate", args: { user_id: a.user_id, ...args } })} />)}
                  </tbody>
                </table>
              </div>
            )}
          </Card>

          <Card className="p-4 space-y-3">
            <h2 className="font-semibold">Referred members</h2>
            {data.referrals.length === 0 ? <p className="text-sm text-muted-foreground">No referrals yet.</p> : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="text-left text-muted-foreground"><tr>
                    <th className="py-2 pr-3">Member</th><th className="pr-3">Referred by</th><th className="pr-3">Plan</th><th className="pr-3">Status</th>
                    <th className="pr-3">Since</th><th className="pr-3">First paid</th><th className="pr-3">Earned</th><th />
                  </tr></thead>
                  <tbody>
                    {data.referrals.map((r) => (
                      <tr key={r.id} className="border-t">
                        <td className="py-2 pr-3">{r.member_email ?? "—"}</td>
                        <td className="pr-3">{r.referrer_email} <span className="text-muted-foreground">({r.referrer_code}, {r.source}{r.channel ? `, via ${r.channel}` : ""})</span></td>
                        <td className="pr-3">{r.plan ?? "—"}</td>
                        <td className="pr-3"><Badge variant={r.status === "active" ? "default" : "secondary"}>{r.status}</Badge>{r.reject_reason && <span className="ml-1 text-xs text-muted-foreground">{r.reject_reason}</span>}</td>
                        <td className="pr-3">{day(r.created_at)}</td>
                        <td className="pr-3">{day(r.first_paid_at)}</td>
                        <td className="pr-3">{r.earned_credits ? `${r.earned_credits} cr` : ""}{r.earned_credits && r.earned_cash_cents ? " · " : ""}{r.earned_cash_cents ? money(r.earned_cash_cents) : ""}</td>
                        <td>{r.status !== "rejected" && (
                          <Button size="sm" variant="ghost" disabled={act.isPending}
                            onClick={() => { if (window.confirm("Reject this referral? Nothing more is earned from it, and unpaid cash from it is cancelled.")) act.mutate({ action: "reject", args: { referral_id: r.id, reason: "rejected by admin" } }); }}>Reject</Button>
                        )}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </>
      )}
    </div>
  );
}

function Tile({ label, value, sub }: { label: string; value: unknown; sub?: string }) {
  return (
    <Card className="p-4">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="text-xl font-semibold">{String(value ?? 0)}</p>
      {sub && <p className="text-xs text-muted-foreground">{sub}</p>}
    </Card>
  );
}

function SettingsCard({ settings, busy, save }: { settings: Record<string, number>; busy: boolean; save: (key: string, value: number) => void }) {
  const [draft, setDraft] = useState<Record<string, string>>({});
  return (
    <Card className="p-4 space-y-3">
      <h2 className="font-semibold">Rates and rules</h2>
      <div className="grid gap-3 md:grid-cols-3">
        {SETTINGS.map((s) => {
          const stored = Number(settings?.[s.key] ?? 0);
          const shown = draft[s.key] ?? String(s.cents ? stored / 100 : stored);
          const value = Math.round(Number(shown) * (s.cents ? 100 : 1));
          const changed = Number.isFinite(value) && value >= 0 && value !== stored;
          return (
            <label key={s.key} className="grid gap-1 text-sm">
              <span className="font-medium">{s.label}</span>
              <span className="flex gap-2">
                <Input value={shown} inputMode="decimal" onChange={(e) => setDraft({ ...draft, [s.key]: e.target.value })} />
                <Button size="sm" variant="outline" disabled={!changed || busy} onClick={() => { save(s.key, value); setDraft((d) => { const n = { ...d }; delete n[s.key]; return n; }); }}>Save</Button>
              </span>
              <span className="text-xs text-muted-foreground">{s.hint}</span>
            </label>
          );
        })}
      </div>
    </Card>
  );
}

function AffiliateRow({ a, busy, act }: { a: Affiliate; busy: boolean; act: (args: Record<string, unknown>) => void }) {
  const custom = a.custom_cash_rate_pct != null || a.custom_credit_rate_pct != null;
  const setRates = () => {
    const cash = window.prompt(`Cash rate for ${a.email} (%). Leave empty to keep the program rate.`, a.custom_cash_rate_pct?.toString() ?? "");
    if (cash === null) return;
    const credit = window.prompt(`Credit rate for ${a.email} (%). Leave empty to keep the program rate.`, a.custom_credit_rate_pct?.toString() ?? "");
    if (credit === null) return;
    if (!cash.trim() && !credit.trim()) return act({ clear_rates: true });
    act({ ...(cash.trim() ? { cash_rate: Number(cash) } : {}), ...(credit.trim() ? { credit_rate: Number(credit) } : {}) });
  };
  return (
    <tr className="border-t">
      <td className="py-2 pr-3">{a.name ?? "—"}<div className="text-xs text-muted-foreground">{a.email}</div>
        <div className="text-xs text-muted-foreground">{a.legal_name ? `Signed v${a.agreement_version} as "${a.legal_name}" ${day(a.agreement_at)}` : "Has not signed the agreement"} · {a.country} · payouts {a.payouts_ready ? "ready" : a.payouts_status ?? "not set up"}</div></td>
      <td className="pr-3 font-mono">{a.code}</td>
      <td className="pr-3">{a.reward}{custom && <span className="block text-xs text-muted-foreground">custom {a.custom_cash_rate_pct ?? "–"}% / {a.custom_credit_rate_pct ?? "–"}%</span>}</td>
      <td className="pr-3">{a.clicks}</td>
      <td className="pr-3">{a.referred}</td>
      <td className="pr-3">{a.paying}</td>
      <td className="pr-3">{a.credits_earned}</td>
      <td className="pr-3">{money(a.cash_owed_cents)}</td>
      <td className="pr-3"><Badge variant={a.status === "active" ? "default" : "secondary"}>{a.status}</Badge></td>
      <td className="whitespace-nowrap">
        {a.status === "active"
          ? <Button size="sm" variant="ghost" disabled={busy} onClick={() => act({ status: "paused" })}>Pause</Button>
          : <Button size="sm" variant="ghost" disabled={busy} onClick={() => act({ status: "active" })}>Resume</Button>}
        {a.status !== "banned" && <Button size="sm" variant="ghost" disabled={busy}
          onClick={() => { if (window.confirm(`Ban ${a.email}? Their link stops working and their unpaid cash is cancelled.`)) act({ status: "banned" }); }}>Ban</Button>}
        <Button size="sm" variant="ghost" disabled={busy} onClick={setRates}>Rates</Button>
      </td>
    </tr>
  );
}

function PayoutsCard({ data, busy, toggle }: { data: Overview; busy: boolean; toggle: (on: boolean) => void }) {
  const qc = useQueryClient();
  const on = Number(data.settings?.referral_payouts_enabled ?? 0) === 1;
  const run = useMutation({
    mutationFn: async () => {
      const { data: r, error } = await invokeEdgeFunction<{ ok: boolean; results: { cents: number; paid?: boolean; skipped?: string; error?: string }[] }>("affiliate-payouts", { action: "run" });
      if (error) throw new Error(error.message);
      return r!.results;
    },
    onSuccess: (results) => {
      const paid = results.filter((x) => x.paid);
      const failed = results.filter((x) => x.paid === false);
      toast.success(`${paid.length} paid (${money(paid.reduce((s, x) => s + x.cents, 0))}), ${results.length - paid.length - failed.length} carried over, ${failed.length} failed.`);
      qc.invalidateQueries({ queryKey: ["admin-referrals"] });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Payouts did not run."),
  });
  return (
    <Card className="p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-semibold">Affiliate payouts</h2>
          <p className="text-sm text-muted-foreground">
            Cash that is ready goes out once a month through Stripe Connect (affiliates connect their own bank and tax details with Stripe).
            Next payout day: <b>{day(data.next_payout_date)}</b>. Ready now: <b>{money(data.totals?.cash_payable_cents ?? 0)}</b>.
          </p>
        </div>
        <div className="flex gap-2">
          <Button size="sm" variant={on ? "outline" : "default"} disabled={busy}
            onClick={() => { if (on || window.confirm("Switch payouts on? Stripe Connect must be enabled in your Stripe account first.")) toggle(!on); }}>
            {on ? "Switch payouts off" : "Switch payouts on"}
          </Button>
          <Button size="sm" disabled={!on || run.isPending}
            onClick={() => { if (window.confirm("Send this month's payouts now? Each affiliate with at least the minimum ready, a connected bank account and the current agreement signed is paid by Stripe transfer.")) run.mutate(); }}>
            {run.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}Pay affiliates now
          </Button>
        </div>
      </div>
      {data.payouts.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-muted-foreground"><tr><th className="py-2 pr-3">When</th><th className="pr-3">Affiliate</th><th className="pr-3">Amount</th><th className="pr-3">Status</th><th>Stripe</th></tr></thead>
            <tbody>
              {data.payouts.map((p) => (
                <tr key={p.id} className="border-t">
                  <td className="py-2 pr-3">{day(p.at)}</td><td className="pr-3">{p.email ?? "—"}</td><td className="pr-3">{money(p.amount_cents)}</td>
                  <td className="pr-3"><Badge variant={p.status === "paid" ? "default" : "secondary"}>{p.status}</Badge></td>
                  <td className="font-mono text-xs">{p.transfer ?? ""}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}
