import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import {
  Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import {
  BadgeCheck, Banknote, CalendarClock, Check, CircleAlert, Copy, ExternalLink, FileSignature, Gift, Loader2, Mail,
  MessageSquare, RefreshCw, Share2, Users,
} from "lucide-react";
import { toast } from "sonner";
import { PLANS } from "@/data/plans";
import { useAuth } from "@/contexts/AuthContext";
import {
  cashFor, creditsFor, payoutsCall, useAffiliateDashboard, useReferralActions, type AffiliateDashboard,
} from "@/hooks/useReferrals";
import { AFFILIATE_AGREEMENT_VERSION, type AgreementTerms } from "@/data/affiliateAgreement";
import { AgreementText } from "@/components/affiliate/AgreementText";
import { EarningsCalculator } from "@/components/affiliate/EarningsCalculator";
import { normalizeChannel } from "@/lib/referral";
import "@/styles/app/settings.css";
import "@/styles/app/referrals.css";

const money = (cents: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format((cents || 0) / 100);
const day = (s: string | null | undefined) => (s ? new Date(s.length === 10 ? `${s}T12:00:00` : s).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "");
const num = (n: number | undefined) => Number(n || 0).toLocaleString("en-US");
const pct = (a: number, b: number) => (b > 0 ? `${Math.round((a / b) * 1000) / 10}%` : "—");
const price = (id: "believer" | "minister") => PLANS.find((p) => p.id === id)?.price ?? 0;
const GOLD = "#c9952b";
const INK = "#1a2332";

const PERSON_STATUS: Record<string, string> = {
  signed_up: "Signed up", trialing: "In free trial", active: "Paying", ended: "Cancelled", review: "Being checked",
};
const REWARD_STATUS: Record<string, string> = {
  credited: "Added to your credits", held: "Held", payable: "Ready to pay", paid: "Paid", reversed: "Reversed", void: "Cancelled",
};
const PAYOUT_STATUS: Record<string, string> = { pending: "Sending", paid: "Paid", failed: "Failed, will retry" };

async function copy(text: string, what: string) {
  try { await navigator.clipboard.writeText(text); toast.success(`${what} copied.`); }
  catch { toast.error("Copying is blocked in this browser. Select the text and copy it."); }
}

const termsOf = (d: AffiliateDashboard): AgreementTerms => ({
  cashRate: d.settings.cash_rate_pct, creditRate: d.settings.credit_rate_pct, holdDays: d.settings.hold_days,
  minPayout: money(d.settings.min_payout_cents), windowDays: d.settings.window_days, payoutDay: d.payout_rules?.day ?? 15,
  taxForm: money(d.payout_rules?.tax_form_cents ?? 200000).replace(".00", ""),
});

/**
 * The affiliate dashboard (/account/referrals). Anyone with a MinistryOS account can join, paid
 * plan or not, by signing the affiliate agreement. Everything is read through
 * my_affiliate_dashboard(); rewards are written only by the server, from Stripe; bank and tax
 * details are held by Stripe Connect (affiliate-payouts), never by us.
 */
export default function ReferralsPage() {
  const { data, isLoading, error } = useAffiliateDashboard();
  const signed = !!data?.joined && !data.agreement?.needs_signature;
  return (
    <div className="mx mx-main">
      <div className="mx-ecol mx-enter mos-pages-set mos-pages-acct mos-ref">
        <div>
          <p className="mx-eyebrow">Affiliate program</p>
          <h1 className="mx-v">{signed ? "Your affiliate dashboard" : "Share MinistryOS and earn"}</h1>
          {data && <Lede s={data.settings} />}
        </div>
        {isLoading && <div className="mos-pages-acct-wait" role="status"><Loader2 className="mos-pages-spin" /> Loading…</div>}
        {error && <div className="mos-ref-note" role="alert"><Gift /><div>This page could not be loaded. Please refresh to try again.</div></div>}
        {data && (signed ? <Dashboard d={data} /> : <Join d={data} />)}
      </div>
    </div>
  );
}

function Lede({ s }: { s: AffiliateDashboard["settings"] }) {
  return (
    <p className="mx-lede">
      When someone you invite subscribes, you earn every month they stay: {s.cash_rate_pct}% of what they pay in cash,
      or {s.credit_rate_pct}% as credits. They get {num(s.gift_credits)} bonus credits with their first paid month. You don't need a paid plan to join.
    </p>
  );
}

// ── joining: sign the agreement ─────────────────────────────────────────────
const COUNTRIES = ["US", "CA", "GB", "IE", "AU", "NZ", "ZA", "NG", "GH", "KE", "UG", "ZM", "ZW", "JM", "TT", "BS", "BB", "PH", "IN", "MX", "BR", "CO", "PE", "DE", "NL", "FR", "ES", "IT", "SE", "NO"];
function countryName(code: string) {
  try { return new Intl.DisplayNames(["en"], { type: "region" }).of(code) ?? code; } catch { return code; }
}

function Join({ d }: { d: AffiliateDashboard }) {
  const { isViewingAs } = useAuth();
  const { join } = useReferralActions();
  const resign = d.joined && d.agreement?.needs_signature;
  const [name, setName] = useState(d.agreement?.legal_name ?? "");
  const [country, setCountry] = useState(d.agreement?.country ?? "US");
  const [adult, setAdult] = useState(false);
  const [agree, setAgree] = useState(false);
  const s = d.settings;
  const versionOk = d.agreement_current_version === AFFILIATE_AGREEMENT_VERSION;
  const nameOk = name.trim().length >= 3 && /\p{L}.*\p{L}/u.test(name);
  if (!s.enabled) return <div className="mos-ref-note" role="status"><Gift /><div><b>The affiliate program opens soon.</b> Your link will be here.</div></div>;
  const submit = () => join.mutate(
    { signedName: name.trim(), version: AFFILIATE_AGREEMENT_VERSION, country, adult },
    {
      onSuccess: () => toast.success(resign ? "Signed. Thank you." : "Welcome to the affiliate program. Your link is ready below."),
      onError: (e) => toast.error(e instanceof Error ? e.message : "That did not work. Please try again."),
    },
  );
  return (
    <>
      {s.staff && <div className="mos-ref-note" role="status"><Gift /><div>Owner and admin accounts don't earn affiliate rewards. You can still look around.</div></div>}
      {resign && <div className="mos-ref-note" role="status"><FileSignature /><div><b>The affiliate agreement has changed.</b> Please read and sign the new version. Your link keeps working and your earnings are kept; payouts wait until you sign.</div></div>}
      {!resign && (
        <div className="mx-stcard">
          <h3>How it works</h3>
          <ol className="mos-ref-steps">
            <li><b>Sign the affiliate agreement below.</b> Any MinistryOS account can join, free or paid. You must be 18 or older.</li>
            <li><b>Share your link or code.</b> Anyone who opens your link and subscribes within {s.window_days} days, or types your code at checkout, counts as yours.</li>
            <li><b>They subscribe.</b> The {num(s.gift_credits)} bonus credits are theirs with the first paid month. The free trial itself earns nothing.</li>
            <li><b>You earn every month they stay.</b> Credits arrive the day they pay. Cash is held {s.hold_days} days, then paid to your bank on the {d.payout_rules.day}th of each month once you have {money(s.min_payout_cents)} ready.</li>
          </ol>
        </div>
      )}
      <div className="mx-stcard">
        <h3>Affiliate agreement</h3>
        <p className="mx-hint">Please read it all. It is also on its own page: <Link to="/affiliate-agreement" target="_blank">open the agreement</Link>.</p>
        <div className="mos-agree-box" tabIndex={0} aria-label="Affiliate agreement text">
          <AgreementText terms={termsOf(d)} compact />
        </div>
        {!versionOk && <div className="mos-ref-note" role="alert"><CircleAlert /><div>This page is out of date. Please refresh it before signing.</div></div>}
        <div className="mos-agree-form">
          <label className="mos-agree-field">
            <span>Your full legal name (this is your signature)</span>
            <input className="mx-field" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" maxLength={120} placeholder="First and last name" />
          </label>
          <label className="mos-agree-field">
            <span>Country you live in</span>
            <select className="mx-field" value={country} onChange={(e) => setCountry(e.target.value)}>
              {COUNTRIES.map((c) => <option key={c} value={c}>{countryName(c)}</option>)}
            </select>
            {country !== "US" && <small>Cash is paid to US bank accounts only for now, so you will earn credits.</small>}
          </label>
        </div>
        <label className="mos-ref-agree">
          <input type="checkbox" checked={adult} onChange={(e) => setAdult(e.target.checked)} />
          <span>I am 18 or older.</span>
        </label>
        <label className="mos-ref-agree">
          <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
          <span>I have read and agree to the MinistryOS Affiliate Agreement (version {AFFILIATE_AGREEMENT_VERSION}), including telling people that I earn a reward when I recommend MinistryOS. Typing my name is my electronic signature.</span>
        </label>
        <div className="mx-row">
          <button type="button" className="mx-btn mx-lamp" disabled={!agree || !adult || !nameOk || !versionOk || join.isPending || isViewingAs} onClick={submit}>
            {join.isPending ? <Loader2 className="mos-pages-spin" /> : <FileSignature />}{resign ? "Sign the new version" : "Sign and join"}
          </button>
        </div>
      </div>
    </>
  );
}

// ── the dashboard ───────────────────────────────────────────────────────────
type Tab = "overview" | "traffic" | "earnings" | "promote" | "settings";
const TABS: [Tab, string][] = [["overview", "Overview"], ["traffic", "Traffic"], ["earnings", "Earnings & payouts"], ["promote", "Share & promote"], ["settings", "Settings & agreement"]];

function Dashboard({ d }: { d: AffiliateDashboard }) {
  const [params, setParams] = useSearchParams();
  const qc = useQueryClient();
  const [tab, setTab] = useState<Tab>(() => (TABS.find(([k]) => k === params.get("tab"))?.[0] ?? "overview"));
  const a = d.affiliate!;

  // Back from Stripe's onboarding: ask Stripe where the account stands, then show the payouts tab.
  useEffect(() => {
    const back = params.get("payouts");
    if (!back) return;
    setTab("earnings");
    payoutsCall("status").finally(() => qc.invalidateQueries({ queryKey: ["affiliate-dashboard"] }));
    params.delete("payouts");
    setParams(params, { replace: true });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <>
      {a.status !== "active" && <div className="mos-ref-note" role="status"><Gift /><div>Your affiliate link is paused. Please contact us through <Link to="/help">Help</Link>.</div></div>}
      {d.settings.staff && <div className="mos-ref-note" role="status"><Gift /><div>Owner and admin accounts don't earn affiliate rewards.</div></div>}
      <LinkCard d={d} />
      <div className="mx-etabs" role="group" aria-label="Affiliate dashboard">
        {TABS.map(([k, label]) => <button key={k} type="button" aria-pressed={tab === k} onClick={() => setTab(k)}>{label}</button>)}
      </div>
      {tab === "overview" && <Overview d={d} go={setTab} />}
      {tab === "traffic" && <Traffic d={d} />}
      {tab === "earnings" && <Earnings d={d} />}
      {tab === "promote" && <Promote d={d} />}
      {tab === "settings" && <SettingsTab d={d} />}
    </>
  );
}

function LinkCard({ d }: { d: AffiliateDashboard }) {
  const a = d.affiliate!;
  const link = `${window.location.origin}/r/${a.code}`;
  return (
    <div className="mx-stcard mos-ref-link">
      <p className="mx-eyebrow">Your affiliate link</p>
      <div className="mos-ref-url"><span>{link}</span><button type="button" className="mx-btn mx-ghost mx-sm" onClick={() => copy(link, "Link")}><Copy />Copy</button></div>
      <p className="mx-hint">Or give people your code: <b className="mos-ref-code">{a.code}</b> <button type="button" className="mos-ref-mini" onClick={() => copy(a.code, "Code")}>Copy</button></p>
    </div>
  );
}

function Overview({ d, go }: { d: AffiliateDashboard; go: (t: Tab) => void }) {
  const t = d.totals!;
  const y = d.ytd!;
  const a = d.affiliate!;
  const rate = a.reward === "cash" ? d.settings.cash_rate_pct : d.settings.credit_rate_pct;
  const monthly = Math.round(((d.monthly_base_cents ?? 0) * rate) / 100);
  const ready = d.payout!.due_next_cents >= d.payout!.min_cents;
  return (
    <>
      <div className="mos-ref-stats">
        <Stat big={money(y.cash_cents)} label={`Cash earned in ${y.year}`} />
        <Stat big={num(y.credits)} label={`Credits earned in ${y.year}`} />
        <Stat big={a.reward === "cash" ? money(monthly) : num(monthly)} label={`Coming in each month${a.reward === "cash" ? "" : " (credits)"}`} />
        <Stat big={num(t.paying)} label="Paying members now" />
      </div>

      <div className="mx-stcard">
        <h3><CalendarClock className="mos-ref-ic" />When you'll be paid</h3>
        {a.reward === "credits" && t.cash_held_cents + t.cash_payable_cents === 0 ? (
          <p className="mx-hint">You're earning credits. They are added to your balance the day each payment is made, so there is nothing to wait for. You can switch to cash in Settings.</p>
        ) : (
          <>
            <p className="mx-hint">
              Next payout day: <b>{day(d.payout!.next_date)}</b>. Due then: <b>{money(d.payout!.due_next_cents)}</b>
              {ready ? "." : ` (under the ${money(d.payout!.min_cents)} minimum, so it carries over to the next month).`}
            </p>
            <PayoutChecklist d={d} />
          </>
        )}
        <div className="mx-row"><button type="button" className="mx-btn mx-ghost mx-sm" onClick={() => go("earnings")}>See earnings and payouts</button></div>
      </div>

      <div className="mx-stcard">
        <h3>Your funnel, all time</h3>
        <dl className="mos-ref-sums">
          <div><dt>Link visits</dt><dd>{num(t.clicks)}</dd></div>
          <div><dt>Signed up</dt><dd>{num(t.signed_up)}</dd><small>{pct(t.signed_up, t.clicks)} of visits</small></div>
          <div><dt>In free trial</dt><dd>{num(t.trialing)}</dd></div>
          <div><dt>Paying</dt><dd>{num(t.paying)}</dd><small>{pct(t.paying, t.signed_up)} of sign-ups</small></div>
          <div><dt>Cancelled</dt><dd>{num(t.ended)}</dd><small>{pct(t.ended ?? 0, (t.ended ?? 0) + t.paying)} of those who paid</small></div>
        </dl>
      </div>

      <People d={d} />

      <Projection d={d} />
    </>
  );
}

function Projection({ d }: { d: AffiliateDashboard }) {
  const people = d.people ?? [];
  const paying = people.filter((p) => p.status === "active" || p.status === "review");
  const ministers = paying.filter((p) => p.plan === "minister").length;
  return (
    <div className="mx-stcard">
      <h3>What you could earn</h3>
      <p className="mx-hint">Starts from the members paying through you now. Move the sliders to see what more referrals would bring each month.</p>
      <div className="mos-ref-calc">
        <EarningsCalculator rates={{ cash: d.settings.cash_rate_pct, credits: d.settings.credit_rate_pct }}
          start={{ believer: paying.length - ministers, minister: ministers }} />
      </div>
    </div>
  );
}

function PayoutChecklist({ d }: { d: AffiliateDashboard }) {
  const us = d.agreement?.country === "US";
  const steps: [boolean, string][] = [
    [!d.agreement?.needs_signature, "Current affiliate agreement signed"],
    [us, us ? "US bank account (cash is US-only for now)" : "Cash is paid to US bank accounts only for now"],
    [!!d.payouts_setup?.ready, d.payouts_setup?.ready ? "Payout account connected with Stripe" : "Connect your bank account with Stripe (Earnings & payouts)"],
    [d.payout!.due_next_cents >= d.payout!.min_cents, `At least ${money(d.payout!.min_cents)} ready`],
    [!!d.payout_rules.enabled, d.payout_rules.enabled ? "Monthly payouts are running" : "Bank payouts are being switched on; your earnings are recorded and kept"],
  ];
  return (
    <ul className="mos-ref-check">
      {steps.map(([ok, text]) => <li key={text} data-ok={ok || undefined}>{ok ? <Check /> : <CircleAlert />}{text}</li>)}
    </ul>
  );
}

const PEOPLE_FILTERS: [string, string, (s: string) => boolean][] = [
  ["all", "Everyone", () => true], ["paying", "Paying", (s) => s === "active" || s === "review"], ["trial", "In free trial", (s) => s === "trialing"],
  ["signed", "Signed up", (s) => s === "signed_up"], ["ended", "Cancelled", (s) => s === "ended"],
];
function People({ d }: { d: AffiliateDashboard }) {
  const [f, setF] = useState("all");
  const test = PEOPLE_FILTERS.find(([k]) => k === f)![2];
  const shown = (d.people ?? []).filter((p) => test(p.status));
  return (
    <div className="mx-stcard">
      <div className="mos-ref-head">
        <h3>People you invited</h3>
        <div className="mx-seg" role="group" aria-label="Show">
          {PEOPLE_FILTERS.map(([k, l, t]) => <button key={k} type="button" aria-pressed={f === k} onClick={() => setF(k)}>{l} {(d.people ?? []).filter((p) => t(p.status)).length}</button>)}
        </div>
      </div>
      <p className="mx-hint">Shown by initials to keep their privacy. When someone cancels, they move to Cancelled with the date, and you stop earning from them.</p>
      {shown.length === 0 && (d.people ?? []).length > 0 && <p className="mx-hint">Nobody here.</p>}
      {(d.people ?? []).length === 0 ? (
        <p className="mx-hint"><Users className="mos-ref-ic" /> Nobody yet. When someone signs up through your link, they appear here by their initials.</p>
      ) : (
        <ul className="mos-ref-list">
          {shown.map((p, i) => (
            <li key={i} data-ended={p.status === "ended" || undefined}><b>{p.name}</b><span>{p.plan && p.plan !== "free" ? `${p.plan[0].toUpperCase()}${p.plan.slice(1)}` : ""}</span><span>{PERSON_STATUS[p.status] ?? p.status}{p.status === "ended" && p.ended_at ? ` ${day(p.ended_at)}` : ""}</span><small>joined {day(p.since)}</small></li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Traffic({ d }: { d: AffiliateDashboard }) {
  const [range, setRange] = useState<30 | 90>(30);
  const rows = useMemo(() => (d.daily ?? []).slice(-range).map((r) => ({ ...r, label: day(r.day).replace(/, \d{4}$/, "") })), [d.daily, range]);
  const sum = (k: "clicks" | "signups" | "paying") => rows.reduce((s, r) => s + r[k], 0);
  return (
    <>
      <div className="mx-stcard">
        <div className="mos-ref-head">
          <h3>Visits and sign-ups</h3>
          <div className="mx-seg" role="group" aria-label="Range">
            {[30, 90].map((n) => <button key={n} type="button" aria-pressed={range === n} onClick={() => setRange(n as 30 | 90)}>{n} days</button>)}
          </div>
        </div>
        <dl className="mos-ref-sums">
          <div><dt>Link visits</dt><dd>{num(sum("clicks"))}</dd></div>
          <div><dt>Sign-ups</dt><dd>{num(sum("signups"))}</dd><small>{pct(sum("signups"), sum("clicks"))} of visits</small></div>
          <div><dt>First payments</dt><dd>{num(sum("paying"))}</dd><small>{pct(sum("paying"), sum("signups"))} of sign-ups</small></div>
          <div><dt>Paying now</dt><dd>{num(d.totals!.paying)}</dd></div>
        </dl>
        <div className="mos-ref-chart" aria-label={`Link visits and sign-ups over the last ${range} days`}>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={rows} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
              <CartesianGrid vertical={false} stroke="#0000000f" />
              <XAxis dataKey="label" tick={{ fontSize: 11 }} interval={range === 30 ? 6 : 14} tickLine={false} axisLine={false} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
              <Tooltip cursor={{ fill: "#c9952b14" }} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="clicks" name="Visits" fill={GOLD} radius={[3, 3, 0, 0]} />
              <Bar dataKey="signups" name="Sign-ups" fill={INK} radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <p className="mx-hint">A visit is one opening of your link. We count visits only; we never record who opened it.</p>
      </div>

      <div className="mx-stcard">
        <h3>New paying members and cancellations, by month</h3>
        <div className="mos-ref-chart" aria-label="New paying members and cancellations by month">
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={(d.monthly ?? []).map((m) => ({ ...m, label: new Date(`${m.month}-15T12:00:00`).toLocaleDateString("en-US", { month: "short" }) }))} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
              <CartesianGrid vertical={false} stroke="#0000000f" />
              <XAxis dataKey="label" tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
              <Tooltip cursor={{ fill: "#c9952b14" }} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="new_paying" name="Started paying" fill={GOLD} radius={[3, 3, 0, 0]} />
              <Bar dataKey="cancelled" name="Cancelled" fill="#9a4a3a" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="mx-stcard">
        <h3>Where your visits come from</h3>
        {(d.channels ?? []).length === 0 ? (
          <p className="mx-hint">Add a channel to your link to see which places work best, for example <b>/r/{d.affiliate!.code}?via=facebook</b>. Make one in <i>Share & promote</i>.</p>
        ) : (
          <table className="mos-ref-table">
            <thead><tr><th>Channel</th><th>Visits</th><th>Sign-ups</th><th>Paying</th></tr></thead>
            <tbody>{d.channels!.map((c) => <tr key={c.channel}><td>{c.channel}</td><td>{num(c.clicks)}</td><td>{num(c.signups)}</td><td>{num(c.paying)}</td></tr>)}</tbody>
          </table>
        )}
      </div>
    </>
  );
}

function Earnings({ d }: { d: AffiliateDashboard }) {
  const t = d.totals!;
  const y = d.ytd!;
  const l = d.lifetime!;
  const p = d.payout!;
  const rows = (d.monthly ?? []).map((m) => ({ ...m, label: new Date(`${m.month}-15T12:00:00`).toLocaleDateString("en-US", { month: "short" }), cash: m.cash_cents / 100 }));
  const showCredits = rows.some((r) => r.credits > 0);
  return (
    <>
      <div className="mos-ref-stats">
        <Stat big={money(y.cash_cents)} label={`Cash earned in ${y.year}`} />
        <Stat big={money(y.paid_cents)} label={`Cash paid out in ${y.year}`} />
        <Stat big={money(t.cash_payable_cents)} label="Ready to pay" />
        <Stat big={money(t.cash_held_cents)} label="Held (30-day hold)" />
      </div>

      <div className="mx-stcard">
        <h3>The last 12 months</h3>
        <div className="mos-ref-chart" aria-label="Earnings by month">
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={rows} margin={{ top: 8, right: 8, left: -6, bottom: 0 }}>
              <CartesianGrid vertical={false} stroke="#0000000f" />
              <XAxis dataKey="label" tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
              <YAxis yAxisId="cash" tick={{ fontSize: 11 }} tickLine={false} axisLine={false} tickFormatter={(v) => `$${v}`} />
              {showCredits && <YAxis yAxisId="credits" orientation="right" tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />}
              <Tooltip formatter={(v: number, n: string) => (n === "Cash" ? `$${v.toFixed(2)}` : `${v} credits`)} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar yAxisId="cash" dataKey="cash" name="Cash" fill={GOLD} radius={[3, 3, 0, 0]} />
              {showCredits && <Bar yAxisId="credits" dataKey="credits" name="Credits" fill={INK} radius={[3, 3, 0, 0]} />}
            </BarChart>
          </ResponsiveContainer>
        </div>
        <dl className="mos-ref-sums">
          <div><dt>Cash, all time</dt><dd>{money(l.cash_cents)}</dd></div>
          <div><dt>Credits, all time</dt><dd>{num(l.credits)}</dd></div>
          <div><dt>Payments that earned, {y.year}</dt><dd>{num(y.payments)}</dd></div>
          <div><dt>Reversed, {y.year}</dt><dd>{money(y.reversed_cents)}</dd><small>refunds and disputes</small></div>
        </dl>
      </div>

      <div className="mx-stcard">
        <h3><CalendarClock className="mos-ref-ic" />Payout schedule</h3>
        <p className="mx-hint">
          Cash is held {d.settings.hold_days} days after each payment, then paid on the {d.payout_rules.day}th of the month once at least {money(p.min_cents)} is ready.
          Next payout day: <b>{day(p.next_date)}</b>, with <b>{money(p.due_next_cents)}</b> due{p.due_next_cents < p.min_cents ? " (under the minimum, so it carries over)" : ""}.
        </p>
        <PayoutChecklist d={d} />
        {p.held_schedule.length > 0 && (
          <table className="mos-ref-table">
            <thead><tr><th>Amount</th><th>Ready on</th><th>Paid on</th></tr></thead>
            <tbody>{p.held_schedule.map((h) => <tr key={h.available_on}><td>{money(h.cash_cents)}</td><td>{day(h.available_on)}</td><td>{day(h.paid_on)}*</td></tr>)}</tbody>
          </table>
        )}
        {p.held_schedule.length > 0 && <p className="mx-hint">* If the minimum is reached and your payout account is ready by then.</p>}
      </div>

      <PayoutAccount d={d} />

      <div className="mx-stcard">
        <h3>Payout history</h3>
        {(d.payouts ?? []).length === 0 ? <p className="mx-hint">No payouts yet.</p> : (
          <table className="mos-ref-table">
            <thead><tr><th>Date</th><th>Amount</th><th>Status</th></tr></thead>
            <tbody>{d.payouts!.map((x, i) => <tr key={i}><td>{day(x.at)}</td><td>{money(x.amount_cents)}</td><td>{PAYOUT_STATUS[x.status] ?? x.status}</td></tr>)}</tbody>
          </table>
        )}
      </div>

      {(d.recent ?? []).length > 0 && (
        <div className="mx-stcard">
          <h3>Every reward</h3>
          <ul className="mos-ref-list">
            {d.recent!.map((r, i) => (
              <li key={i}>
                <b>{r.reward === "credits" ? `${num(r.credits)} credits` : money(r.cash_cents)}</b>
                <span>{r.name}</span>
                <span>{REWARD_STATUS[r.status] ?? r.status}{r.status === "held" && r.available_at ? ` until ${day(r.available_at)}` : ""}</span>
                <small>{day(r.at)}</small>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="mx-stcard">
        <h3>Taxes</h3>
        <p className="mx-hint">
          You are responsible for tax on what you earn. Stripe collects your tax details (a W-9) when you connect your payout account; we never see or keep your tax number.
          A Form 1099 is issued when the cash paid to you in a year reaches {money(d.tax!.threshold_cents).replace(".00", "")}.
          Paid to you so far in {d.tax!.year}: <b>{money(d.tax!.paid_cents)}</b>.{d.tax!.form_due ? " You will receive a 1099 for this year." : ""} Credits are not cash and are not reported.
        </p>
      </div>
    </>
  );
}

function PayoutAccount({ d }: { d: AffiliateDashboard }) {
  const { isViewingAs } = useAuth();
  const qc = useQueryClient();
  const [busy, setBusy] = useState<string | null>(null);
  const s = d.payouts_setup!;
  const us = d.agreement?.country === "US";
  const go = async (action: "onboard" | "dashboard" | "status") => {
    setBusy(action);
    const { data, error } = await payoutsCall(action);
    setBusy(null);
    if (error) {
      if (error.code === "connect_not_ready" || error.code === "payments_not_ready") toast.message("Bank payouts are being switched on. Your earnings are recorded and kept for you.");
      else toast.error(error.message);
      return;
    }
    if (data?.url) { window.location.href = data.url; return; }
    qc.invalidateQueries({ queryKey: ["affiliate-dashboard"] });
    toast.success(data?.ready ? "Your payout account is ready." : "Stripe still needs some details from you.");
  };
  const STATUS: Record<string, string> = { ready: "Ready to receive payouts", onboarding: "Not finished", needs_info: "Stripe needs more details", pending: "Stripe is checking your details" };
  return (
    <div className="mx-stcard">
      <h3><Banknote className="mos-ref-ic" />Payout account</h3>
      {!us ? (
        <p className="mx-hint">Cash is paid to US bank accounts only for now, so your rewards come as credits.</p>
      ) : (
        <>
          <p className="mx-hint">
            Payouts go to your bank through Stripe, the payment company MinistryOS uses. Stripe asks for your bank account and tax details on its own secure pages; MinistryOS never sees them.
            {s.has_account && <> Status: <b>{s.ready ? STATUS.ready : STATUS[s.status ?? "onboarding"] ?? s.status}</b>.</>}
          </p>
          <div className="mx-row mos-ref-share">
            {!s.ready && <button type="button" className="mx-btn mx-lamp mx-sm" disabled={!!busy || isViewingAs} onClick={() => go("onboard")}>{busy === "onboard" ? <Loader2 className="mos-pages-spin" /> : <BadgeCheck />}{s.has_account ? "Finish setting up payouts" : "Set up payouts"}</button>}
            {s.has_account && <button type="button" className="mx-btn mx-ghost mx-sm" disabled={!!busy || isViewingAs} onClick={() => go("dashboard")}>{busy === "dashboard" ? <Loader2 className="mos-pages-spin" /> : <ExternalLink />}Open my Stripe account</button>}
            {s.has_account && <button type="button" className="mx-btn mx-ghost mx-sm" disabled={!!busy} onClick={() => go("status")}>{busy === "status" ? <Loader2 className="mos-pages-spin" /> : <RefreshCw />}Check status</button>}
          </div>
        </>
      )}
    </div>
  );
}

// ── share & promote ─────────────────────────────────────────────────────────
const CHANNELS: [string, string][] = [
  ["", "No channel"], ["text", "Text message"], ["email", "Email"], ["facebook", "Facebook"], ["instagram", "Instagram"],
  ["youtube", "YouTube"], ["x", "X (Twitter)"], ["bulletin", "Church bulletin"], ["pulpit", "Announced in service"], ["smallgroup", "Small group or class"], ["website", "My website"],
];

function Promote({ d }: { d: AffiliateDashboard }) {
  const a = d.affiliate!;
  const [via, setVia] = useState("");
  const [custom, setCustom] = useState("");
  const channel = normalizeChannel(via === "other" ? custom : via);
  const link = `${window.location.origin}/r/${a.code}${channel ? `?via=${channel}` : ""}`;
  const gift = num(d.settings.gift_credits);
  const disclosure = "If you subscribe through my link, I earn a reward.";
  const templates: { title: string; text: string }[] = [
    { title: "A personal text", text: `I've been using MinistryOS for my Bible study and it has helped me a lot. Take a look: ${link} (If you subscribe through my link, I earn a reward, and you get ${gift} bonus credits.)` },
    { title: "An email to a fellow minister", text: `Subject: A tool I use for sermon preparation\n\nI wanted to pass along something that has been a real help to me. MinistryOS brings a KJV Bible reader with Strong's, a study engine and a message builder that works from your own past sermons into one place. It doesn't replace prayer or study; it helps me organize what God is already showing me.\n\nThere's a free trial: ${link}\n\nIn the open: if you subscribe through my link I earn a reward, and you get ${gift} bonus credits with your first paid month.` },
    { title: "A social post", text: `Study tip: I keep my Bible study, word studies and notes in one place with MinistryOS. KJV, Strong's Greek and Hebrew, cross-references. Free trial here: ${link}\n\n#BibleStudy #KJV (I earn a reward if you subscribe through my link.)` },
    { title: "A church bulletin or announcement", text: `Growing in the Word: MinistryOS is a Bible study tool for every believer, with a KJV reader, Strong's Greek and Hebrew and a guided study engine. Try it free at ${link}. (The person sharing this link earns a reward if you subscribe.)` },
  ];
  return (
    <>
      <div className="mx-stcard">
        <h3>Make a link for each place you share</h3>
        <p className="mx-hint">Adding a channel lets you see in <i>Traffic</i> which places bring visitors. It's the same link and the same rewards.</p>
        <div className="mos-agree-form">
          <label className="mos-agree-field">
            <span>Where will you share it?</span>
            <select className="mx-field" value={via} onChange={(e) => setVia(e.target.value)}>
              {CHANNELS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
              <option value="other">Something else…</option>
            </select>
          </label>
          {via === "other" && (
            <label className="mos-agree-field">
              <span>Name it (letters and numbers)</span>
              <input className="mx-field" value={custom} onChange={(e) => setCustom(e.target.value)} maxLength={24} placeholder="for example: mensretreat" />
            </label>
          )}
        </div>
        <div className="mos-ref-url"><span>{link}</span><button type="button" className="mx-btn mx-ghost mx-sm" onClick={() => copy(link, "Link")}><Copy />Copy</button></div>
        <div className="mx-row mos-ref-share">
          <button type="button" className="mx-btn mx-lamp mx-sm" onClick={async () => {
            const text = `${templates[0].text}`;
            if (navigator.share) { try { await navigator.share({ title: "MinistryOS", text }); } catch { /* closed */ } } else void copy(text, "Message");
          }}><Share2 />Share</button>
          <a className="mx-btn mx-ghost mx-sm" href={`mailto:?subject=${encodeURIComponent("A tool I use for Bible study")}&body=${encodeURIComponent(templates[1].text.replace(/^Subject:.*\n\n/, ""))}`}><Mail />Email</a>
          <a className="mx-btn mx-ghost mx-sm" href={`sms:?&body=${encodeURIComponent(templates[0].text)}`}><MessageSquare />Text</a>
          <a className="mx-btn mx-ghost mx-sm" href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(link)}`} target="_blank" rel="noreferrer"><ExternalLink />Facebook</a>
        </div>
      </div>

      <div className="mx-stcard">
        <h3>Ready-to-use messages</h3>
        <p className="mx-hint">Change the words so they sound like you. Keep the line that says you earn a reward.</p>
        {templates.map((m) => (
          <div key={m.title} className="mos-ref-tpl">
            <div className="mos-ref-head"><b>{m.title}</b><button type="button" className="mx-btn mx-ghost mx-sm" onClick={() => copy(m.text, "Message")}><Copy />Copy</button></div>
            <p>{m.text}</p>
          </div>
        ))}
      </div>

      <div className="mx-stcard">
        <h3>How to share it well</h3>
        <ul className="mos-ref-tips">
          <li><b>Share what you actually use.</b> A minister who prepares sermons in it, or a believer who studies with it, is the best recommendation there is.</li>
          <li><b>Match the person to the plan.</b> Preachers and teachers want Minister (the Message Builder). Every believer can start with Believer (Reader, Study Engine and the study assistant).</li>
          <li><b>Mention the free trial.</b> Both paid plans start with a 7-day free trial, and they get {gift} bonus credits with the first paid month through your link.</li>
          <li><b>Show it.</b> Open a study on your phone after service or in a small group. Seeing a word study in Greek or Hebrew does more than any post.</li>
          <li><b>Use a channel for each place</b> and check <i>Traffic</i> after a week to see what works.</li>
        </ul>
        <h3 className="mos-ref-sub">Please don't</h3>
        <ul className="mos-ref-tips">
          <li>Send messages to people who didn't ask, or to lists you bought.</li>
          <li>Promise what MinistryOS doesn't do, or say it prays, preaches or receives revelation for anyone.</li>
          <li>Run ads on the name MinistryOS, or post your code on coupon or deal sites.</li>
          <li>Pay people or give gifts of your own to sign up.</li>
        </ul>
        <p className="mx-hint">The full rules are in the <Link to="/affiliate-agreement" target="_blank">affiliate agreement</Link>.</p>
      </div>

      <div className="mx-stcard">
        <h3>Say that you earn a reward</h3>
        <p className="mx-hint">The law (the FTC's endorsement rules) and the agreement ask you to say so whenever you share your link: in a sermon, a post, a video or a message. One line is enough:</p>
        <div className="mos-ref-url"><span>{disclosure}</span><button type="button" className="mx-btn mx-ghost mx-sm" onClick={() => copy(disclosure, "Line")}><Copy />Copy</button></div>
      </div>
    </>
  );
}

// ── settings & agreement ────────────────────────────────────────────────────
function SettingsTab({ d }: { d: AffiliateDashboard }) {
  const { isViewingAs } = useAuth();
  const { update } = useReferralActions();
  const a = d.affiliate!;
  const s = d.settings;
  const us = d.agreement?.country === "US";
  const freePlan = d.my_plan === "free" || !d.my_plan;
  const set = (v: { reward?: "cash" | "credits"; show_name?: boolean }) =>
    update.mutate(v, { onError: (e) => toast.error(e instanceof Error ? e.message : "That was not saved."), onSuccess: () => toast.success("Saved.") });
  const locked = isViewingAs || update.isPending;
  return (
    <>
      <div className="mx-stcard">
        <h3>How you're rewarded</h3>
        <p className="mx-hint">Applies to payments from now on. Earlier rewards stay as they were.</p>
        {freePlan && a.reward === "credits" && <div className="mos-ref-note" role="status"><CircleAlert /><div>You're on the free plan, which has no tools that use credits. Choose cash, or start a paid plan to use your credits.</div></div>}
        <div className="mos-ref-choice" role="radiogroup" aria-label="Reward">
          <button type="button" role="radio" aria-checked={a.reward === "credits"} data-on={a.reward === "credits" || undefined} disabled={locked} onClick={() => a.reward !== "credits" && set({ reward: "credits" })}>
            <span className="dot">{a.reward === "credits" && <Check />}</span>
            <b>Credits, {s.credit_rate_pct}% of what they pay</b>
            <small>{num(creditsFor(price("believer"), s.credit_rate_pct))} credits a month for each Believer, {num(creditsFor(price("minister"), s.credit_rate_pct))} for each Minister (a yearly member's payment earns the same share, once a year). Added the day they pay, and they last 12 months. Credits work in the tools of your plan.</small>
          </button>
          <button type="button" role="radio" aria-checked={a.reward === "cash"} data-on={a.reward === "cash" || undefined} disabled={locked || !us} onClick={() => a.reward !== "cash" && set({ reward: "cash" })}>
            <span className="dot">{a.reward === "cash" && <Check />}</span>
            <b>Cash, {s.cash_rate_pct}% of what they pay</b>
            <small>${cashFor(price("believer"), s.cash_rate_pct).toFixed(2)} a month for each Believer, ${cashFor(price("minister"), s.cash_rate_pct).toFixed(2)} for each Minister. Held {s.hold_days} days, then paid to your bank on the {d.payout_rules.day}th of the month once you have {money(s.min_payout_cents)} ready. {us ? "US bank accounts." : "US bank accounts only for now."}</small>
          </button>
        </div>
        <label className="mos-ref-agree">
          <input type="checkbox" checked={a.show_name} disabled={locked} onChange={(e) => set({ show_name: e.target.checked })} />
          <span>Show my name to the people I invite (for example "Invited by Pastor Johnson").</span>
        </label>
      </div>

      <div className="mx-stcard">
        <h3><FileSignature className="mos-ref-ic" />Your affiliate agreement</h3>
        <p className="mx-hint">
          Signed as <b>{d.agreement?.legal_name}</b> on {day(d.agreement?.accepted_at)} (version {d.agreement?.version}), living in {countryName(d.agreement?.country ?? "US")}.
          {" "}<Link to="/affiliate-agreement" target="_blank">Read the agreement</Link>.
        </p>
        <p className="mx-hint">To change your legal name or country, or to leave the program, write to us through <Link to="/help">Help</Link>.</p>
      </div>
    </>
  );
}

function Stat({ big, label }: { big: string; label: string }) {
  return <div className="mos-ref-stat"><strong>{big}</strong><span>{label}</span></div>;
}
