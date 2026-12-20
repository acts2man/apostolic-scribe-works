import { useMemo, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  ArrowLeft, Loader2, ShieldCheck, CreditCard, DollarSign, Mic, FileText,
  AlertTriangle, ExternalLink, Save, Eye,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useStartViewAs } from "@/components/viewas/ViewAs";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useUserDetail, PLAN_LABELS, PLAN_PRICES } from "@/hooks/useAdminStats";
import { displayError } from "@/lib/edgeFunctionError";
import { ByoSwitch } from "@/components/admin/ByoSwitch";
import { ExemptSwitch } from "@/components/admin/ExemptSwitch";
import { UserApiBreakdown } from "@/components/admin/UserApiBreakdown";

const PLANS = ["free", "believer", "minister"] as const;

const usd = (n: number) => (n >= 1 ? `$${n.toFixed(2)}` : n > 0 ? `$${n.toFixed(4)}` : "$0.00");
const num = (n: number) => n.toLocaleString();
const date = (s: string | null | undefined) =>
  s ? new Date(s).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" }) : "—";

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-2 border-b border-border/50 last:border-0">
      <span className="text-xs uppercase tracking-wide text-muted-foreground shrink-0">{label}</span>
      <span className="text-sm text-right min-w-0 break-words">{value}</span>
    </div>
  );
}

export default function AdminUserDetail() {
  const { userId } = useParams<{ userId: string }>();
  const { data, isLoading, error } = useUserDetail(userId);
  const qc = useQueryClient();
  const [saving, setSaving] = useState(false);
  const [pendingPlan, setPendingPlan] = useState<string | null>(null);
  const { actualUser, canViewAs } = useAuth();
  const { start: startViewAs, busyId: viewAsBusy } = useStartViewAs();

  const spend = useMemo(() => {
    const events = data?.usage ?? [];
    let total = 0, tokens = 0;
    const byModel = new Map<string, number>();
    for (const e of events) {
      const c = Number(e.cost_usd ?? 0);
      total += c;
      tokens += (e.input_tokens ?? 0) + (e.output_tokens ?? 0);
      byModel.set(e.model ?? "unknown", (byModel.get(e.model ?? "unknown") ?? 0) + c);
    }
    return {
      total,
      tokens,
      calls: events.length,
      byModel: [...byModel.entries()].sort((a, b) => b[1] - a[1]),
    };
  }, [data]);

  async function savePlan(plan: string) {
    if (!userId) return;
    setSaving(true);
    try {
      const { error } = await supabase
        .from("subscriptions" as any)
        .update({ plan })
        .eq("user_id", userId);
      if (error) throw error;
      toast.success(`Plan changed to ${PLAN_LABELS[plan] ?? plan}. This changes app access only — Stripe billing is unchanged.`);
      setPendingPlan(null);
      qc.invalidateQueries({ queryKey: ["admin-user-detail", userId] });
      qc.invalidateQueries({ queryKey: ["admin-users"] });
    } catch (e: any) {
      toast.error(displayError(e, "Could not change the plan."));
    } finally {
      setSaving(false);
    }
  }

  if (isLoading)
    return (
      <div className="flex items-center gap-2 text-sm text-muted-foreground py-16 justify-center">
        <Loader2 className="h-4 w-4 animate-spin" /> Loading account…
      </div>
    );

  if (error || !data?.profile)
    return (
      <div className="space-y-4">
        <Link to="/admin/users" className="inline-flex items-center gap-2 text-sm text-accent hover:underline">
          <ArrowLeft className="h-4 w-4" /> Back to users
        </Link>
        <Card className="p-5 border-destructive/40">
          <p className="text-sm">No profile found for this account.</p>
        </Card>
      </div>
    );

  const p = data.profile;
  const sub = data.subscription;
  const plan = sub?.plan ?? "free";
  const price = PLAN_PRICES[plan] ?? 0;
  const margin = price - spend.total;

  return (
    <div className="space-y-6">
      <Link to="/admin/users" className="inline-flex items-center gap-2 text-sm text-accent hover:underline">
        <ArrowLeft className="h-4 w-4" /> Back to users
      </Link>

      <div className="flex flex-wrap items-center gap-3">
        <h1 className="font-serif text-2xl text-accent">{p.display_name || "(no name set)"}</h1>
        {data.isAdmin && (
          <Badge variant="outline" className="gap-1 border-accent/50 text-accent">
            <ShieldCheck className="h-3 w-3" /> admin
          </Badge>
        )}
        <Badge variant="outline" className="text-muted-foreground">
          {PLAN_LABELS[plan] ?? plan}
        </Badge>
        {canViewAs && p.user_id !== actualUser?.id && (
          <Button size="sm" variant="outline" className="ml-auto gap-2" disabled={!!viewAsBusy}
            onClick={() => startViewAs(p.user_id)} title="See the app exactly as this member sees it, read-only. The visit is logged.">
            {viewAsBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Eye className="h-4 w-4" />} View as this member
          </Button>
        )}
      </div>
      <p className="font-mono text-xs text-muted-foreground -mt-4">{p.user_id}</p>

      {/* Money */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="p-4">
          <div className="flex items-center gap-2 text-muted-foreground mb-2">
            <CreditCard className="h-4 w-4 text-accent" />
            <span className="text-xs uppercase tracking-wide">Paying</span>
          </div>
          <p className="text-2xl font-semibold tabular-nums">
            {price > 0 ? `$${price.toFixed(2)}` : "$0.00"}
            <span className="text-sm text-muted-foreground font-normal"> / mo</span>
          </p>
          <p className="text-xs text-muted-foreground mt-1">{PLAN_LABELS[plan] ?? plan}</p>
        </Card>
        <Card className="p-4">
          <div className="flex items-center gap-2 text-muted-foreground mb-2">
            <DollarSign className="h-4 w-4 text-accent" />
            <span className="text-xs uppercase tracking-wide">Their API cost</span>
          </div>
          <p className="text-2xl font-semibold tabular-nums">{usd(spend.total)}</p>
          <p className="text-xs text-muted-foreground mt-1">
            {num(spend.calls)} calls · {num(spend.tokens)} tokens
          </p>
        </Card>
        <Card className="p-4">
          <div className="flex items-center gap-2 text-muted-foreground mb-2">
            <AlertTriangle className={`h-4 w-4 ${margin < 0 ? "text-destructive" : "text-accent"}`} />
            <span className="text-xs uppercase tracking-wide">Margin</span>
          </div>
          <p className={`text-2xl font-semibold tabular-nums ${margin < 0 ? "text-destructive" : ""}`}>
            {margin < 0 ? "−" : ""}${Math.abs(margin).toFixed(2)}
          </p>
          <p className="text-xs text-muted-foreground mt-1">
            {spend.total === 0 ? "no tracked usage yet" : "price minus their API cost"}
          </p>
        </Card>
      </div>

      {/* Plan control */}
      <Card className="p-5">
        <h3 className="font-serif text-lg mb-1">Plan</h3>
        <p className="text-xs text-muted-foreground mb-4">
          Changing this turns features on or off inside the app. It does{" "}
          <strong>not</strong> create, change or cancel anything in Stripe — no charge, no refund,
          no cancellation. Do that in the Stripe dashboard.
        </p>
        <div className="flex flex-wrap gap-2 mb-4">
          {PLANS.map((o) => {
            const current = o === plan;
            const selected = pendingPlan ? o === pendingPlan : current;
            return (
              <button
                key={o}
                onClick={() => setPendingPlan(o === plan ? null : o)}
                disabled={saving || !sub}
                className={`px-4 py-2 rounded-md border text-sm transition-colors disabled:opacity-50 ${
                  selected
                    ? "border-accent bg-accent/15 text-accent"
                    : "border-border text-muted-foreground hover:text-foreground"
                }`}
              >
                {PLAN_LABELS[o]}
                <span className="block text-xs opacity-70">
                  {PLAN_PRICES[o] ? `$${PLAN_PRICES[o].toFixed(2)}/mo` : "free"}
                </span>
              </button>
            );
          })}
        </div>
        {!sub && (
          <p className="text-sm text-muted-foreground">
            This account has no subscription row, so there is no plan to change.
          </p>
        )}
        {pendingPlan && (
          <div className="flex items-center gap-3">
            <Button onClick={() => savePlan(pendingPlan)} disabled={saving} size="sm">
              {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
              Change to {PLAN_LABELS[pendingPlan]}
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setPendingPlan(null)} disabled={saving}>
              Cancel
            </Button>
          </div>
        )}
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* Billing */}
        <Card className="p-5">
          <h3 className="font-serif text-lg mb-3">Billing</h3>
          <Row label="Plan" value={PLAN_LABELS[plan] ?? plan} />
          <Row label="Price" value={price > 0 ? `$${price.toFixed(2)} / month` : "Free"} />
          <Row
            label="Generations"
            value={
              sub
                ? `${num(sub.sermon_generations_used)} of ${num(sub.sermon_generations_limit)} used`
                : "—"
            }
          />
          <Row label="Period start" value={date(sub?.current_period_start)} />
          <Row label="Period end" value={date(sub?.current_period_end)} />
          <Row
            label="Stripe customer"
            value={
              sub?.stripe_customer_id ? (
                <a
                  href={`https://dashboard.stripe.com/customers/${sub.stripe_customer_id}`}
                  target="_blank"
                  rel="noreferrer"
                  className="font-mono text-xs text-accent hover:underline inline-flex items-center gap-1"
                >
                  {sub.stripe_customer_id} <ExternalLink className="h-3 w-3" />
                </a>
              ) : (
                <span className="text-muted-foreground">none</span>
              )
            }
          />
          <Row
            label="Stripe subscription"
            value={
              sub?.stripe_subscription_id ? (
                <span className="font-mono text-xs">{sub.stripe_subscription_id}</span>
              ) : (
                <span className="text-muted-foreground">none</span>
              )
            }
          />
        </Card>

        {/* Account */}
        <Card className="p-5">
          <h3 className="font-serif text-lg mb-3">Account</h3>
          <Row label="Joined" value={date(p.created_at)} />
          <Row label="Role" value={p.roles?.length ? p.roles.join(", ") : p.role ?? "—"} />
          <Row label="Experience" value={p.experience_level ?? "—"} />
          <Row label="Preaching style" value={p.preaching_style ?? "—"} />
          <Row label="Intent" value={p.intent ?? "—"} />
          <Row
            label="Onboarding"
            value={p.onboarding_completed ? "Complete" : "Not finished"}
          />
        </Card>

        {/* Content */}
        <Card className="p-5">
          <div className="flex items-center gap-2 mb-3">
            <FileText className="h-4 w-4 text-accent" />
            <h3 className="font-serif text-lg">Content</h3>
          </div>
          <Row label="Sermons" value={num(data.counts.sermons)} />
          <Row label="Knowledge base entries" value={num(data.counts.kb)} />
          <Row label="Studies" value={num(data.counts.studies)} />
          <Row
            label="Jobs"
            value={
              <>
                {num(data.counts.jobs)}
                {data.counts.jobsFailed > 0 && (
                  <span className="text-destructive text-xs ml-2">
                    {num(data.counts.jobsFailed)} failed
                  </span>
                )}
              </>
            }
          />
        </Card>

        {/* Voice */}
        <Card className="p-5">
          <div className="flex items-center gap-2 mb-3">
            <Mic className="h-4 w-4 text-accent" />
            <h3 className="font-serif text-lg">Voice profile</h3>
          </div>
          {data.voice ? (
            <>
              <Row
                label="Confidence"
                value={
                  data.voice.overall_confidence != null
                    ? `${Math.round(data.voice.overall_confidence)}%`
                    : "—"
                }
              />
              <Row label="Stage" value={data.voice.confidence_stage ?? "—"} />
              <Row label="Uploads analyzed" value={num(data.voice.total_uploads_analyzed ?? 0)} />
              <Row label="Words analyzed" value={num(data.voice.total_words_analyzed ?? 0)} />
              <Row label="Last analyzed" value={date(data.voice.updated_at)} />
            </>
          ) : (
            <p className="text-sm text-muted-foreground">No voice profile built yet.</p>
          )}
        </Card>
      </div>

      {/* Usage: every call, by feature, model and function, with credits against real cost */}
      {userId && <ExemptSwitch userId={userId} />}
      {userId && <ByoSwitch userId={userId} />}
      {userId && <UserApiBreakdown userId={userId} />}
    </div>
  );
}
