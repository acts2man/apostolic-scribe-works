import { useMemo, useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Loader2, CreditCard, Zap, Mic, FileText, Upload, ExternalLink, Camera,
  AlertTriangle, Sparkles, Receipt,
} from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { displayError, messageFromFunctionError } from "@/lib/edgeFunctionError";
import { useAuth } from "@/contexts/AuthContext";
import { useProfile } from "@/hooks/useProfile";
import { useMyAccount, useBillingInfo } from "@/hooks/useMyAccount";
import { PLAN_LABELS, PLAN_PRICES } from "@/hooks/useAdminStats";
import { invokeEdgeFunction, TIMEOUT } from "@/lib/invokeEdgeFunction";

const money = (cents: number, ccy = "usd") =>
  new Intl.NumberFormat(undefined, { style: "currency", currency: ccy.toUpperCase() }).format(
    cents / 100,
  );
const num = (n: number) => n.toLocaleString();
const date = (s: string | null | undefined) =>
  s ? new Date(s).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" }) : "—";

function Tile({
  icon: Icon, label, value, sub,
}: { icon: React.ElementType; label: string; value: React.ReactNode; sub?: string }) {
  return (
    <Card className="p-4">
      <div className="flex items-center gap-2 text-muted-foreground mb-2">
        <Icon className="h-4 w-4 text-accent" />
        <span className="text-xs uppercase tracking-wide">{label}</span>
      </div>
      <p className="text-2xl font-semibold tabular-nums">{value}</p>
      {sub && <p className="text-xs text-muted-foreground mt-1">{sub}</p>}
    </Card>
  );
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-2 border-b border-border/50 last:border-0">
      <span className="text-xs uppercase tracking-wide text-muted-foreground shrink-0">{label}</span>
      <span className="text-sm text-right min-w-0 break-words">{value}</span>
    </div>
  );
}

export default function MyAccount() {
  const { user } = useAuth();
  const { profile, uploadAvatar, updateProfile } = useProfile();
  const { data, isLoading } = useMyAccount();
  const { data: billing, isLoading: billingLoading, error: billingError } = useBillingInfo();

  const [uploading, setUploading] = useState(false);
  const [savingName, setSavingName] = useState(false);
  const [displayName, setDisplayName] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const sub = data?.subscription;
  const plan = sub?.plan ?? "free";
  const used = sub?.sermon_generations_used ?? 0;
  const limit = sub?.sermon_generations_limit ?? 0;
  const remaining = Math.max(0, limit - used);
  const pct = limit > 0 ? Math.min(100, (used / limit) * 100) : 0;

  const usage = useMemo(() => {
    const events = data?.usage ?? [];
    const byFeature = new Map<string, { calls: number; tokens: number }>();
    const FRIENDLY: Record<string, string> = {
      "generate-direct": "Message Builder",
      "job-worker": "Study Engine",
      "study-chat": "Study chat",
      "victory-teach": "Victory teaching",
      "simple-generate": "Message Builder",
      "sermon-chat": "Sermon chat",
      "extract-phrasebook-v2": "Voice analysis",
      "victory-profile-builder": "Victory profile",
    };
    let tokens = 0;
    for (const e of events) {
      const key = FRIENDLY[e.function_name ?? ""] ?? e.function_name ?? "Other";
      const row = byFeature.get(key) ?? { calls: 0, tokens: 0 };
      const t = (e.input_tokens ?? 0) + (e.output_tokens ?? 0);
      row.calls += 1;
      row.tokens += t;
      tokens += t;
      byFeature.set(key, row);
    }
    return {
      calls: events.length,
      tokens,
      byFeature: [...byFeature.entries()].sort((a, b) => b[1].calls - a[1].calls),
    };
  }, [data]);

  async function openPortal() {
    setBusy("portal");
    try {
      const { data, error } = await invokeEdgeFunction<any>("customer-portal", {}, TIMEOUT.INTERACTIVE);
      if (error) throw error;
      const url = (data as any)?.url;
      if (!url) throw new Error("No portal URL returned.");
      window.location.href = url;
    } catch (e: any) {
      toast.error(await messageFromFunctionError(e, "Could not open the billing portal."));
      setBusy(null);
    }
  }

  async function buy(body: Record<string, string>, key: string) {
    setBusy(key);
    try {
      const { data, error } = await invokeEdgeFunction<any>("create-checkout", body, TIMEOUT.INTERACTIVE);
      if (error) throw error;
      const url = (data as any)?.url;
      if (!url) throw new Error("No checkout URL returned.");
      window.location.href = url;
    } catch (e: any) {
      toast.error(await messageFromFunctionError(e, "Could not start checkout."));
      setBusy(null);
    }
  }

  async function onAvatar(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      await uploadAvatar(file);
      toast.success("Photo updated.");
    } catch (err: any) {
      toast.error(displayError(err, "Could not upload that photo."));
    } finally {
      setUploading(false);
    }
  }

  async function saveName() {
    if (displayName === null) return;
    setSavingName(true);
    try {
      await updateProfile.mutateAsync({ display_name: displayName });
      toast.success("Name updated.");
      setDisplayName(null);
    } catch (e: any) {
      toast.error(displayError(e, "Could not save your name."));
    } finally {
      setSavingName(false);
    }
  }

  if (isLoading)
    return (
      <div className="flex items-center gap-2 text-sm text-muted-foreground py-20 justify-center">
        <Loader2 className="h-4 w-4 animate-spin" /> Loading your account…
      </div>
    );

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div>
        <h1 className="font-serif text-2xl text-accent">My Account</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Your plan, what you have built, and how much you have used.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Tile
          icon={CreditCard}
          label="Plan"
          value={PLAN_LABELS[plan] ?? plan}
          sub={PLAN_PRICES[plan] ? `$${PLAN_PRICES[plan].toFixed(2)} / month` : "Free"}
        />
        <Tile
          icon={Zap}
          label="Generations left"
          value={limit > 0 ? num(remaining) : "—"}
          sub={limit > 0 ? `${num(used)} of ${num(limit)} used` : "no quota set"}
        />
        <Tile
          icon={Receipt}
          label="Billed to date"
          value={
            billingLoading ? "…" : billing?.total_paid != null ? money(billing.total_paid) : "$0.00"
          }
          sub={sub?.current_period_end ? `Renews ${date(sub.current_period_end)}` : undefined}
        />
      </div>

      {limit > 0 && (
        <Card className="p-5">
          <div className="flex items-baseline justify-between mb-2">
            <h3 className="font-serif text-lg">This period</h3>
            <span className="text-sm tabular-nums text-muted-foreground">
              {num(used)} / {num(limit)}
            </span>
          </div>
          <div className="h-2 rounded-full bg-muted overflow-hidden">
            <div
              className={`h-full rounded-full ${pct >= 90 ? "bg-destructive" : "bg-accent"}`}
              style={{ width: `${Math.max(2, pct)}%` }}
            />
          </div>
          {pct >= 90 && (
            <p className="text-xs text-destructive mt-2">
              You are close to your limit for this period.
            </p>
          )}
        </Card>
      )}

      <Tabs defaultValue="usage">
        <TabsList className="bg-muted/50">
          <TabsTrigger value="usage">Usage</TabsTrigger>
          <TabsTrigger value="content">My content</TabsTrigger>
          <TabsTrigger value="billing">Billing</TabsTrigger>
          <TabsTrigger value="profile">Profile</TabsTrigger>
        </TabsList>

        {/* USAGE */}
        <TabsContent value="usage" className="mt-6 space-y-4">
          <Card className="p-5">
            <h3 className="font-serif text-lg mb-1">Where your usage went</h3>
            <p className="text-xs text-muted-foreground mb-4">
              Counted from when usage tracking was switched on, so earlier work is not included.
            </p>
            {usage.calls === 0 ? (
              <p className="text-sm text-muted-foreground">
                Nothing recorded yet. Generate a message or run a study and it will appear here.
              </p>
            ) : (
              <div className="space-y-3">
                {usage.byFeature.map(([name, r]) => {
                  const max = Math.max(...usage.byFeature.map(([, x]) => x.calls), 1);
                  return (
                    <div key={name}>
                      <div className="flex items-baseline justify-between gap-3 text-sm mb-1">
                        <span className="truncate">{name}</span>
                        <span className="shrink-0 tabular-nums text-muted-foreground text-xs">
                          {num(r.calls)} {r.calls === 1 ? "run" : "runs"} · {num(r.tokens)} tokens
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-muted overflow-hidden">
                        <div
                          className="h-full rounded-full bg-accent"
                          style={{ width: `${Math.max(2, (r.calls / max) * 100)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>

          <Card className="p-5">
            <h3 className="font-serif text-lg mb-1">Need more?</h3>
            <p className="text-xs text-muted-foreground mb-4">
              Upgrade for a larger monthly allowance, or buy a one-off pack.
            </p>
            <div className="flex flex-wrap gap-2">
              {plan !== "minister_plus" && (
                <Button
                  onClick={() => buy({ plan: plan === "free" ? "pro" : "minister_plus" }, "upgrade")}
                  disabled={busy === "upgrade"}
                  size="sm"
                >
                  {busy === "upgrade" ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5" />
                  )}
                  Upgrade to {plan === "free" ? "Pro" : "Minister+"}
                </Button>
              )}
              {(billing?.packs ?? []).map((p) => (
                <Button
                  key={p.id}
                  variant="outline"
                  size="sm"
                  onClick={() => buy({ topup: p.id }, `topup-${p.id}`)}
                  disabled={busy === `topup-${p.id}`}
                >
                  {busy === `topup-${p.id}` ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Zap className="h-3.5 w-3.5" />
                  )}
                  {p.label}
                </Button>
              ))}
            </div>
            {billing && billing.packs.length === 0 && (
              <p className="text-xs text-muted-foreground mt-3">
                One-off packs are not on sale at the moment.
              </p>
            )}
          </Card>
        </TabsContent>

        {/* CONTENT */}
        <TabsContent value="content" className="mt-6 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Card className="p-5">
              <div className="flex items-center gap-2 mb-3">
                <FileText className="h-4 w-4 text-accent" />
                <h3 className="font-serif text-lg">What you have built</h3>
              </div>
              <Row label="Sermons" value={num(data?.counts.sermons ?? 0)} />
              <Row label="Studies" value={num(data?.counts.studies ?? 0)} />
              <Row label="Knowledge base entries" value={num(data?.counts.kb ?? 0)} />
              <Row label="Total generations run" value={num(data?.counts.jobs ?? 0)} />
            </Card>

            <Card className="p-5">
              <div className="flex items-center gap-2 mb-3">
                <Mic className="h-4 w-4 text-accent" />
                <h3 className="font-serif text-lg">Your voice profile</h3>
              </div>
              {data?.voice ? (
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
                  <Row label="Messages analyzed" value={num(data.voice.total_uploads_analyzed ?? 0)} />
                  <Row label="Words analyzed" value={num(data.voice.total_words_analyzed ?? 0)} />
                  <Row label="Last updated" value={date(data.voice.updated_at)} />
                </>
              ) : (
                <p className="text-sm text-muted-foreground">
                  No voice profile yet. Upload a few messages in Voice Profile and the system will
                  start learning how you preach.
                </p>
              )}
            </Card>
          </div>
        </TabsContent>

        {/* BILLING */}
        <TabsContent value="billing" className="mt-6 space-y-4">
          <Card className="p-5">
            <h3 className="font-serif text-lg mb-3">Subscription</h3>
            <Row label="Plan" value={PLAN_LABELS[plan] ?? plan} />
            <Row
              label="Price"
              value={PLAN_PRICES[plan] ? `$${PLAN_PRICES[plan].toFixed(2)} / month` : "Free"}
            />
            <Row label="Current period" value={
              sub?.current_period_start || sub?.current_period_end
                ? `${date(sub?.current_period_start)} – ${date(sub?.current_period_end)}`
                : "—"
            } />
            <div className="mt-4 flex flex-wrap gap-2">
              <Button variant="outline" size="sm" onClick={openPortal} disabled={busy === "portal"}>
                {busy === "portal" ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <ExternalLink className="h-3.5 w-3.5" />
                )}
                Manage or cancel subscription
              </Button>
            </div>
            <p className="text-xs text-muted-foreground mt-3">
              Cancelling is handled by Stripe, our payment provider. You keep access until the end
              of the period you have already paid for.
            </p>
          </Card>

          <Card className="p-5">
            <h3 className="font-serif text-lg mb-3">Billing history</h3>
            {billingLoading && (
              <p className="text-sm text-muted-foreground flex items-center gap-2">
                <Loader2 className="h-3.5 w-3.5 animate-spin" /> Loading…
              </p>
            )}
            {billingError && (
              <p className="text-sm text-muted-foreground">
                Billing history is unavailable right now.
              </p>
            )}
            {billing && billing.invoices.length === 0 && (
              <p className="text-sm text-muted-foreground">
                {billing.note ?? "Nothing has been billed to this account yet."}
              </p>
            )}
            {billing && billing.invoices.length > 0 && (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
                      <th className="py-2 pr-4 font-medium">Date</th>
                      <th className="py-2 pr-4 font-medium">Invoice</th>
                      <th className="py-2 pr-4 font-medium">Status</th>
                      <th className="py-2 pr-4 font-medium text-right">Amount</th>
                      <th className="py-2 font-medium"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {billing.invoices.map((i) => (
                      <tr key={i.id} className="border-b border-border/50 last:border-0">
                        <td className="py-2 pr-4 whitespace-nowrap text-muted-foreground">
                          {new Date(i.created * 1000).toLocaleDateString()}
                        </td>
                        <td className="py-2 pr-4 font-mono text-xs">{i.number ?? "—"}</td>
                        <td className="py-2 pr-4">
                          <Badge variant="outline" className="text-muted-foreground">
                            {i.status ?? "—"}
                          </Badge>
                        </td>
                        <td className="py-2 pr-4 text-right tabular-nums">
                          {money(i.amount_paid || i.amount_due, i.currency)}
                        </td>
                        <td className="py-2 text-right">
                          {i.pdf && (
                            <a
                              href={i.pdf}
                              target="_blank"
                              rel="noreferrer"
                              className="text-accent hover:underline text-xs inline-flex items-center gap-1"
                            >
                              PDF <ExternalLink className="h-3 w-3" />
                            </a>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </TabsContent>

        {/* PROFILE */}
        <TabsContent value="profile" className="mt-6 space-y-4">
          <Card className="p-5">
            <h3 className="font-serif text-lg mb-4">Your details</h3>
            <div className="flex items-center gap-4 mb-6">
              <div className="relative">
                <div className="h-20 w-20 rounded-full bg-muted overflow-hidden flex items-center justify-center">
                  {uploading ? (
                    <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                  ) : profile?.avatar_url ? (
                    <img src={profile.avatar_url} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <Camera className="h-6 w-6 text-muted-foreground" />
                  )}
                </div>
                <label className="absolute -bottom-1 -right-1 h-7 w-7 rounded-full bg-accent text-accent-foreground grid place-items-center cursor-pointer hover:opacity-90">
                  <Upload className="h-3.5 w-3.5" />
                  <input type="file" accept="image/*" className="hidden" onChange={onAvatar} />
                </label>
              </div>
              <div className="min-w-0">
                <p className="font-medium">{profile?.display_name || "Minister"}</p>
                <p className="text-sm text-muted-foreground truncate">{user?.email}</p>
              </div>
            </div>

            <label className="text-xs uppercase tracking-wide text-muted-foreground">
              Display name
            </label>
            <div className="flex gap-2 mt-1.5 mb-4">
              <Input
                value={displayName ?? profile?.display_name ?? ""}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="How your name appears in the app"
              />
              <Button onClick={saveName} disabled={displayName === null || savingName} size="sm">
                {savingName ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "Save"}
              </Button>
            </div>

            <Row label="Role" value={profile?.role ?? "—"} />
            <Row label="Experience" value={profile?.experience_level ?? "—"} />
            <Row label="Preaching style" value={profile?.preaching_style ?? "—"} />
            <Row label="Member since" value={date(profile?.created_at)} />
          </Card>

          <Card className="p-5 border-destructive/30">
            <div className="flex items-center gap-2 mb-2">
              <AlertTriangle className="h-4 w-4 text-destructive" />
              <h3 className="font-serif text-lg">Closing your account</h3>
            </div>
            <p className="text-sm text-muted-foreground mb-3">
              To stop being billed, cancel your subscription under Billing — that takes effect at
              the end of the period you have paid for, and your sermons and study notes stay where
              they are.
            </p>
            <p className="text-sm text-muted-foreground">
              If you want your account and everything in it deleted permanently, email us and we
              will remove it. Deletion cannot be undone, so it is deliberately not a button here.
            </p>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
