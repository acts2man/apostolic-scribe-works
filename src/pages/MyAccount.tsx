import { useMemo, useState } from "react";
import { Loader2, Zap, Mic, FileText, Upload, ExternalLink, AlertTriangle, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { displayError, messageFromFunctionError } from "@/lib/edgeFunctionError";
import { useAuth } from "@/contexts/AuthContext";
import { TitleField, cleanTitle } from "@/components/profile/TitleField";
import { useProfile } from "@/hooks/useProfile";
import { useMyAccount, useBillingInfo } from "@/hooks/useMyAccount";
import { PLAN_LABELS, PLAN_PRICES } from "@/hooks/useAdminStats";
import { useCredits } from "@/hooks/useCredits";
import { useSubscription } from "@/hooks/useSubscription";
import { useCreditUsage, usageLabel } from "@/hooks/useCreditUsage";
import { normalizePlan, VICTORY_ADDON, planMonthly, money as usd } from "@/data/plans";
import { invokeEdgeFunction, TIMEOUT } from "@/lib/invokeEdgeFunction";
import { ByoPanel } from "@/components/account/ByoPanel";
import { useByo } from "@/hooks/useByo";
import { TopUpDialog } from "@/components/credits/TopUpDialog";
import { useCreditStatus } from "@/hooks/useCreditStatus";
import "@/styles/app/settings.css";

const money = (cents: number, ccy = "usd") =>
  new Intl.NumberFormat(undefined, { style: "currency", currency: ccy.toUpperCase() }).format(
    cents / 100,
  );
const num = (n: number) => n.toLocaleString();
const date = (s: string | null | undefined) =>
  s ? new Date(s).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" }) : "—";

const BASE_TABS = [["usage", "Usage"], ["content", "My content"], ["billing", "Billing"], ["profile", "Profile"]] as const;
type Tab = (typeof BASE_TABS)[number][0] | "byo";

/** Up to two initials, for the photo's place when there is no photo. */
const initialsOf = (name: string) => name.split(/\s+/).filter(Boolean).map((w) => w[0]).join("").slice(0, 2).toUpperCase();

/** One of the three figures at the top of the page. */
function Figure({ label, value, sub }: { label: string; value: React.ReactNode; sub?: string }) {
  return (
    <div className="mx-f">
      <strong>{value}</strong>
      <span>{label}</span>
      {sub && <small>{sub}</small>}
    </div>
  );
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="mos-pages-acct-row">
      <span>{label}</span>
      <span>{value}</span>
    </div>
  );
}

export default function MyAccount() {
  const { user, signOut, isViewingAs } = useAuth();
  const { profile, uploadAvatar, updateProfile } = useProfile();
  const { data, isLoading } = useMyAccount();
  const { data: billing, isLoading: billingLoading, error: billingError } = useBillingInfo();

  const [uploading, setUploading] = useState(false);
  const [savingName, setSavingName] = useState(false);
  const [displayName, setDisplayName] = useState<string | null>(null);
  const [title, setTitle] = useState<string | null | undefined>(undefined);
  const [busy, setBusy] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("usage");
  const [deleteText, setDeleteText] = useState("");
  const [deleting, setDeleting] = useState(false);

  async function deleteAccount() {
    if (deleteText !== "DELETE") return;
    setDeleting(true);
    try {
      const { data, error } = await invokeEdgeFunction<any>("delete-account", { confirm: "DELETE" }, TIMEOUT.INTERACTIVE);
      if (error) throw error;
      if (!(data as any)?.deleted) throw new Error((data as any)?.error || "Your account was not deleted.");
      toast.success("Your account and everything in it have been deleted.");
      try { await signOut(); } catch { /* the account is already gone */ }
      window.location.href = "/";
    } catch (e: any) {
      toast.error(await messageFromFunctionError(e, "Your account was not deleted. Please try again."));
      setDeleting(false);
    }
  }

  // The billing function answers with both lists every time it succeeds. Should a
  // reply ever arrive without one, treat it as empty rather than let the page fall over.
  const packs = billing?.packs ?? [];
  const invoices = billing?.invoices ?? [];

  const sub = data?.subscription;
  // Plan, add-on and credits come from the same sources as the rail, Settings and the plan page.
  const { plan: livePlan, subscription: liveSub } = useSubscription();
  const plan = normalizePlan(livePlan ?? sub?.plan);
  // Credits, as the server counts them. The monthly bar is the plan's allowance.
  const { data: credits } = useCredits();
  const status = useCreditStatus();
  const { data: byo } = useByo();
  const TABS: readonly (readonly [Tab, string])[] = byo?.eligible ? [BASE_TABS[0], ["byo", "Own key"], ...BASE_TABS.slice(1)] : BASE_TABS;
  const [topUp, setTopUp] = useState(false);
  const renews = credits ? (credits.trial > 0 ? credits.trial_ends_at : credits.plan_period_end) : null;
  const limit = credits && !credits.exempt && !credits.unlimited ? credits.plan_allowance : 0;
  const used = credits ? Math.max(0, credits.plan_allowance - credits.plan_credits) : 0;
  const pct = limit > 0 ? Math.min(100, (used / limit) * 100) : 0;
  const creditsSub = !credits ? undefined
    : credits.exempt ? "owner account: not charged"
    : credits.unlimited ? "exempt account: no limit"
    : [credits.trial > 0 ? `${num(credits.trial)} trial` : null, credits.plan_credits > 0 ? `${num(credits.plan_credits)} this month` : null, credits.pack > 0 ? `${num(credits.pack)} from packs` : null].filter(Boolean).join(" · ") || "none left";

  // Credit usage: what the credits went to, from the member's own ledger. A refunded spend
  // (a failed job) is not counted, because those credits came back.
  const { data: ledger } = useCreditUsage();
  const [range, setRange] = useState<7 | 30 | 0>(30);
  const usage = useMemo(() => {
    const since = range ? Date.now() - range * 86400000 : 0;
    const rows = (ledger?.rows ?? []).filter((r) => new Date(r.created_at).getTime() >= since);
    const live = rows.filter((r) => !r.refunded_at);
    const by = new Map<string, { credits: number; runs: number }>();
    let total = 0;
    for (const r of live) {
      const name = usageLabel(r.feature, ledger?.labels ?? {});
      const row = by.get(name) ?? { credits: 0, runs: 0 };
      const c = Math.max(0, -r.delta);
      row.credits += c; row.runs += 1; total += c;
      by.set(name, row);
    }
    return {
      total,
      runs: live.length,
      byFeature: [...by.entries()].sort((a, b) => b[1].credits - a[1].credits),
      recent: rows.slice(0, 20),
    };
  }, [ledger, range]);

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
    if (displayName === null && title === undefined) return;
    const fullName = (displayName ?? profile?.display_name ?? "").trim();
    if (!fullName) { toast.error("Please enter your full name."); return; }
    setSavingName(true);
    try {
      await updateProfile.mutateAsync({
        display_name: fullName,
        ministerial_title: cleanTitle(title === undefined ? profile?.ministerial_title : title),
      });
      toast.success("Name updated.");
      setDisplayName(null);
      setTitle(undefined);
    } catch (e: any) {
      toast.error(displayError(e, "Could not save your name."));
    } finally {
      setSavingName(false);
    }
  }

  if (isLoading)
    return (
      <div className="mx mx-main">
        <div className="mos-pages-acct-wait" role="status"><Loader2 className="mos-pages-spin" /> Loading your account…</div>
      </div>
    );

  const planName = PLAN_LABELS[plan] ?? plan;
  const victoryOn = !!(credits?.victory_addon ?? liveSub.victoryAddon ?? (sub as any)?.victory_addon);
  const planPrice = planMonthly(plan, victoryOn) > 0 ? `${usd(planMonthly(plan, victoryOn))} / month${victoryOn ? ", with Walk in Victory" : ""}` : "Free";
  const shownName = profile?.display_name || "Minister";

  return (
    <div className="mx mx-main">
      <div className="mx-ecol mx-enter mos-pages-set mos-pages-acct">
        <div>
          <p className="mx-eyebrow">Plan and usage</p>
          <h1 className="mx-v">My Account</h1>
          <p className="mx-lede">Your plan, what you have built, and how much you have used.</p>

          <div className="mx-sledger">
            <div className="mx-fs">
              {/* On the free plan the price would only repeat the plan's name. */}
              <Figure label="Plan" value={planName} sub={credits?.unlimited ? "exempt: not billed" : planMonthly(plan, victoryOn) > 0 ? planPrice : undefined} />
              <Figure
                label="Credits left"
                value={!credits ? "…" : credits.exempt || credits.unlimited ? "∞" : num(credits.total)}
                sub={creditsSub}
              />
              <Figure
                label="Billed to date"
                // A failed read is not the same as nothing billed: show a dash, not $0.00.
                value={billingLoading ? "…" : billingError ? "—" : billing?.total_paid != null ? money(billing.total_paid) : "$0.00"}
                sub={sub?.current_period_end ? `Renews ${date(sub.current_period_end)}` : undefined}
              />
            </div>
          </div>

          {limit > 0 && (
            <div className="mx-stcard">
              <div className="mos-pages-acct-period">
                <h3>This month's credits</h3>
                <span>{num(used)} / {num(limit)}</span>
              </div>
              <div className="mos-pages-acct-bar" data-near={pct >= 90}><i style={{ width: `${Math.max(2, pct)}%` }} /></div>
              {pct >= 90 && <p className="mos-pages-acct-warn">You have nearly used this month's credits. A pack below tops you up.</p>}
            </div>
          )}

          <div className="mx-etabs" role="group" aria-label="My account">
            {TABS.map(([k, label]) => (
              <button key={k} type="button" aria-pressed={tab === k} onClick={() => setTab(k)}>{label}</button>
            ))}
          </div>
        </div>

        <div>
          {/* USAGE */}
          {tab === "usage" && (
            <>
              <div className="mx-stcard">
                {credits && !credits.exempt && status.visible && (
                  <p className="mos-pages-acct-lead"><b>{num(status.total)}</b> {status.total === 1 ? "credit" : "credits"} left{renews ? <>, {credits.trial > 0 ? "trial ends" : "renews"} {date(renews)}</> : null}.</p>
                )}
                <div className="mos-pages-acct-period">
                  <h3>Where your credits went</h3>
                  <div className="mos-pages-acct-range" role="group" aria-label="Time range">
                    {([[7, "7 days"], [30, "30 days"], [0, "All time"]] as const).map(([d, label]) => (
                      <button key={d} type="button" aria-pressed={range === d} onClick={() => setRange(d)}>{label}</button>
                    ))}
                  </div>
                </div>
                {usage.runs === 0 ? (
                  <p className="mos-pages-acct-text">
                    {credits?.exempt ? "Your owner account is not charged credits."
                      : credits?.unlimited ? "Your account has no credit limit."
                      : "Nothing used in this time. Run a study or build a message and it will appear here."}
                  </p>
                ) : (
                  <>
                    <p className="mos-pages-acct-lead">
                      <b>{num(usage.total)}</b> {usage.total === 1 ? "credit" : "credits"} across {num(usage.runs)} {usage.runs === 1 ? "use" : "uses"}.
                      {usage.byFeature[0] && usage.total > 0 && <> Most went to <b>{usage.byFeature[0][0]}</b> ({Math.round((usage.byFeature[0][1].credits / usage.total) * 100)}%).</>}
                    </p>
                    <div className="mos-pages-acct-uses">
                      {usage.byFeature.map(([name, r]) => (
                        <div key={name}>
                          <div className="mos-pages-acct-use">
                            <b>{name}</b>
                            <span>{num(r.credits)} {r.credits === 1 ? "credit" : "credits"} · {num(r.runs)} {r.runs === 1 ? "use" : "uses"}{usage.total > 0 ? ` · ${Math.round((r.credits / usage.total) * 100)}%` : ""}</span>
                          </div>
                          <div className="mos-pages-acct-bar mos-pages-thin"><i style={{ width: `${Math.max(2, usage.total > 0 ? (r.credits / usage.total) * 100 : 0)}%` }} /></div>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </div>

              {!credits?.exempt && !credits?.unlimited && (ledger?.catalog?.length ?? 0) > 0 && (() => {
                const open = (g: string) => g === "any" || (g === "study" && plan !== "free") || (g === "sermon" && plan === "minister") || (g === "victory" && !!credits?.victory_addon);
                const rows = ledger!.catalog.filter((c) => open(c.grp) && c.credits > 0);
                return rows.length === 0 ? null : (
                  <div className="mx-stcard">
                    <h3>What each action costs</h3>
                    <ul className="mos-pages-acct-recent">
                      {rows.map((c) => (
                        <li key={c.feature}><span>{c.label}</span><b>{num(c.credits)} {c.credits === 1 ? "credit" : "credits"}</b></li>
                      ))}
                    </ul>
                    <p className="mx-hint">Looking up verses, reading, and your notes never cost credits. A credit is about five cents of the work behind it.</p>
                  </div>
                );
              })()}

              {usage.recent.length > 0 && (
                <div className="mx-stcard">
                  <h3>Recent activity</h3>
                  <ul className="mos-pages-acct-recent">
                    {usage.recent.map((r) => (
                      <li key={r.id}>
                        <span>{usageLabel(r.feature, ledger?.labels ?? {})}</span>
                        <time>{new Date(r.created_at).toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}</time>
                        <b data-refunded={!!r.refunded_at}>{r.refunded_at ? "Refunded" : `−${num(Math.max(0, -r.delta))}`}</b>
                      </li>
                    ))}
                  </ul>
                  <p className="mx-hint">Credits from a job that failed are returned and shown as refunded.</p>
                </div>
              )}

              <div className="mx-stcard" id="top-up">
                <h3>Need more?</h3>
                {status.visible && status.level !== "ok" && <p className="mos-pages-acct-lead"><b>{status.level === "empty" ? "You are out of credits." : `Only ${num(status.total)} credits left.`}</b> A top-up pack restores spending right away.</p>}
                <p className="mx-hint">{plan === "free"
                  ? "Credit packs add credits to a plan's tools. Choose Believer or Minister first; each starts with a 7-day free trial."
                  : "Upgrade for a larger monthly allowance, or buy a one-off pack."}</p>
                {(plan !== "minister" || packs.length > 0) && (
                  <div className="mx-row">
                    {plan !== "minister" && (
                      <Link className="mx-btn mx-sm" to="/account/plan">
                        <Sparkles />
                        {plan === "free" ? "Choose a plan" : "Move up a plan"}
                      </Link>
                    )}
                    {plan !== "free" && status.visible && <button type="button" className="mx-btn mx-sm" onClick={() => setTopUp(true)}><Zap />Top up credits</button>}
                    {plan !== "free" && packs.map((p) => (
                      <button key={p.id} type="button" className="mx-btn mx-ghost mx-sm" onClick={() => buy({ topup: p.id }, `topup-${p.id}`)} disabled={busy === `topup-${p.id}`}>
                        {busy === `topup-${p.id}` ? <Loader2 className="mos-pages-spin" /> : <Zap />}
                        {p.label}
                      </button>
                    ))}
                  </div>
                )}
                {billing && plan !== "free" && packs.length === 0 && <p className="mx-hint">One-off packs are not on sale at the moment.</p>}
              </div>
            </>
          )}

          {/* OWN KEY (invite-only) */}
          {tab === "byo" && <ByoPanel />}

          {/* CONTENT */}
          {tab === "content" && (
            <div className="mos-pages-acct-two">
              <div className="mx-stcard">
                <h3><FileText /> What you have built</h3>
                <div className="mos-pages-acct-rows">
                  <Row label="Sermons" value={num(data?.counts.sermons ?? 0)} />
                  <Row label="Studies" value={num(data?.counts.studies ?? 0)} />
                  <Row label="Knowledge base entries" value={num(data?.counts.kb ?? 0)} />
                  <Row label="Total generations run" value={num(data?.counts.jobs ?? 0)} />
                </div>
              </div>

              <div className="mx-stcard">
                <h3><Mic /> Your voice profile</h3>
                {data?.voice ? (
                  <div className="mos-pages-acct-rows">
                    <Row label="Confidence" value={data.voice.overall_confidence != null ? `${Math.round(data.voice.overall_confidence)}%` : "—"} />
                    <Row label="Stage" value={data.voice.confidence_stage ?? "—"} />
                    <Row label="Messages analyzed" value={num(data.voice.total_uploads_analyzed ?? 0)} />
                    <Row label="Words analyzed" value={num(data.voice.total_words_analyzed ?? 0)} />
                    <Row label="Last updated" value={date(data.voice.updated_at)} />
                  </div>
                ) : (
                  <p className="mos-pages-acct-text">
                    No voice profile yet. Upload a few messages in Voice Profile and the system will
                    start learning how you preach.
                  </p>
                )}
              </div>
            </div>
          )}

          {/* BILLING */}
          {tab === "billing" && (
            <>
              <div className="mx-stcard">
                <h3>Subscription</h3>
                <div className="mos-pages-acct-rows">
                  <Row label="Plan" value={planName} />
                  <Row label="Price" value={planPrice} />
                  <Row label="Current period" value={
                    sub?.current_period_start || sub?.current_period_end
                      ? `${date(sub?.current_period_start)} – ${date(sub?.current_period_end)}`
                      : "—"
                  } />
                </div>
                <div className="mx-row">
                  <Link className="mx-btn mx-lamp mx-sm" to="/account/plan"><Sparkles /> Change, add Walk in Victory or cancel</Link>
                  <button type="button" className="mx-btn mx-ghost mx-sm" onClick={openPortal} disabled={busy === "portal"}>
                    {busy === "portal" ? <Loader2 className="mos-pages-spin" /> : <ExternalLink />}
                    Card and invoices
                  </button>
                </div>
                <p className="mx-hint">
                  Plans are changed under Your plan. A cancelled plan stays active until the end of the month you have paid for.
                </p>
              </div>

              <div className="mx-stcard">
                <h3>Billing history</h3>
                {billingLoading && <p className="mos-pages-acct-text mos-pages-busy"><Loader2 className="mos-pages-spin" /> Loading…</p>}
                {billingError && <p className="mos-pages-acct-text">Billing history is unavailable right now.</p>}
                {billing && invoices.length === 0 && (
                  <p className="mos-pages-acct-text">{billing.note ?? "Nothing has been billed to this account yet."}</p>
                )}
                {billing && invoices.length > 0 && (
                  <div className="mos-pages-acct-scroll">
                    <table className="mos-pages-acct-table">
                      <thead>
                        <tr>
                          <th>Date</th>
                          <th>Invoice</th>
                          <th>Status</th>
                          <th className="mos-pages-num">Amount</th>
                          <th><span className="sr-only">Download</span></th>
                        </tr>
                      </thead>
                      <tbody>
                        {invoices.map((i) => (
                          <tr key={i.id}>
                            <td className="mos-pages-dim">{new Date(i.created * 1000).toLocaleDateString()}</td>
                            <td className="mos-pages-mono">{i.number ?? "—"}</td>
                            <td><span className="mx-kc">{i.status ?? "—"}</span></td>
                            <td className="mos-pages-num">{money(i.amount_paid || i.amount_due, i.currency)}</td>
                            <td>
                              {i.pdf && (
                                <a href={i.pdf} target="_blank" rel="noreferrer">PDF <ExternalLink /></a>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </>
          )}

          {/* PROFILE */}
          {tab === "profile" && (
            <>
              <div className="mx-stcard">
                <h3>Your details</h3>
                <div className="mx-sthead">
                  <div className="mos-pages-avwrap">
                    <span className="mx-stav">
                      {uploading ? <Loader2 className="mos-pages-spin" /> : profile?.avatar_url ? <img src={profile.avatar_url} alt="" /> : initialsOf(shownName)}
                    </span>
                    <label className="mos-pages-up" title="Upload a photo">
                      <Upload aria-hidden="true" />
                      <span className="sr-only">Upload a photo</span>
                      <input type="file" accept="image/*" onChange={onAvatar} />
                    </label>
                  </div>
                  <div>
                    <h3>{shownName}</h3>
                    <small>{user?.email}</small>
                  </div>
                </div>

                <div className="mx-kf">
                  <label htmlFor="acct-name">Full name</label>
                  <input
                    className="mx-field"
                    id="acct-name"
                    value={displayName ?? profile?.display_name ?? ""}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="First and last name"
                    autoComplete="name"
                  />
                </div>
                <div className="mx-kf">
                  <label htmlFor="acct-title">Ministerial title</label>
                  <div className="mx-with">
                    <TitleField id="acct-title" value={title === undefined ? profile?.ministerial_title ?? null : title} onChange={setTitle} selectClassName="mx-field" inputClassName="mx-field" />
                    <button type="button" className="mx-btn" onClick={saveName} disabled={(displayName === null && title === undefined) || savingName}>
                      {savingName ? <Loader2 className="mos-pages-spin" /> : "Save"}
                    </button>
                  </div>
                </div>

                <div className="mos-pages-acct-rows">
                  <Row label="Role" value={profile?.role ?? "—"} />
                  <Row label="Experience" value={profile?.experience_level ?? "—"} />
                  <Row label="Preaching style" value={profile?.preaching_style ?? "—"} />
                  <Row label="Member since" value={date(profile?.created_at)} />
                </div>
              </div>

              <div className="mx-stcard mos-pages-danger">
                <h3><AlertTriangle /> Closing your account</h3>
                <p className="mos-pages-acct-text">
                  To stop being billed, cancel your subscription under Billing — that takes effect at
                  the end of the period you have paid for, and your sermons and study notes stay where
                  they are.
                </p>
                <p className="mos-pages-acct-text">
                  Deleting your account removes it and everything in it for good: sermons, studies,
                  notes, your voice profile, Walk in Victory, files you uploaded. Any subscription is
                  cancelled at once, with no further charges. This cannot be undone.
                </p>
                <div className="mx-with">
                  <input
                    className="mx-field"
                    value={deleteText}
                    onChange={(e) => setDeleteText(e.target.value)}
                    placeholder="Type DELETE to confirm"
                    aria-label="Type DELETE to confirm deleting your account"
                    autoComplete="off"
                    disabled={deleting}
                  />
                  <button
                    type="button"
                    className="mx-btn mos-pages-delete"
                    onClick={deleteAccount}
                    disabled={deleteText !== "DELETE" || deleting}
                  >
                    {deleting ? <Loader2 className="animate-spin" /> : null} Delete my account
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
      <TopUpDialog open={topUp} onOpenChange={setTopUp} />
    </div>
  );
}
