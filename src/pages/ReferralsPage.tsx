import { useState } from "react";
import { Link } from "react-router-dom";
import { Check, Copy, Gift, Loader2, Mail, MessageSquare, Share2, Users } from "lucide-react";
import { toast } from "sonner";
import { PLANS } from "@/data/plans";
import { useAuth } from "@/contexts/AuthContext";
import { cashFor, creditsFor, useMyReferrals, useReferralActions, type MyReferrals } from "@/hooks/useReferrals";
import "@/styles/app/settings.css";
import "@/styles/app/referrals.css";

const money = (cents: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format((cents || 0) / 100);
const day = (s: string | null | undefined) => (s ? new Date(s).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "");
const price = (id: "believer" | "minister") => PLANS.find((p) => p.id === id)?.price ?? 0;

const PERSON_STATUS: Record<string, string> = {
  signed_up: "Signed up", trialing: "In free trial", active: "Paying", ended: "Cancelled", review: "Being checked",
};
const REWARD_STATUS: Record<string, string> = {
  credited: "Added to your credits", held: "Held", payable: "Ready to pay", paid: "Paid", reversed: "Reversed", void: "Cancelled",
};

async function copy(text: string, what: string) {
  try { await navigator.clipboard.writeText(text); toast.success(`${what} copied.`); }
  catch { toast.error("Copying is blocked in this browser. Select the text and copy it."); }
}

/**
 * Refer & earn (/account/referrals). Every member, every plan. A member's link and code, the
 * choice between cash and credits, what they have earned, and who they invited (first names only).
 * Everything is read through my_referrals(); rewards are written only by the server, from Stripe.
 */
export default function ReferralsPage() {
  const { data, isLoading, error } = useMyReferrals();
  return (
    <div className="mx mx-main">
      <div className="mx-ecol mx-enter mos-pages-set mos-pages-acct mos-ref">
        <div>
          <p className="mx-eyebrow">Refer & earn</p>
          <h1 className="mx-v">Share MinistryOS</h1>
          {data && <Lede s={data.settings} />}
        </div>
        {isLoading && <div className="mos-pages-acct-wait" role="status"><Loader2 className="mos-pages-spin" /> Loading…</div>}
        {error && <div className="mos-ref-note" role="alert"><Gift /><div>This page could not be loaded. Please refresh to try again.</div></div>}
        {data && (data.joined ? <Joined d={data} /> : <Join d={data} />)}
      </div>
    </div>
  );
}

function Lede({ s }: { s: MyReferrals["settings"] }) {
  return (
    <p className="mx-lede">
      When someone you invite subscribes, you earn every month they stay: {s.cash_rate_pct}% of what they pay in cash,
      or {s.credit_rate_pct}% as credits. They get {Number(s.gift_credits).toLocaleString("en-US")} bonus credits with their first paid month.
    </p>
  );
}

function Join({ d }: { d: MyReferrals }) {
  const { isViewingAs } = useAuth();
  const { join } = useReferralActions();
  const [agree, setAgree] = useState(false);
  const s = d.settings;
  if (!s.enabled) return <div className="mos-ref-note" role="status"><Gift /><div><b>The referral program opens soon.</b> Your link will be here.</div></div>;
  return (
    <>
      {s.staff && <div className="mos-ref-note" role="status"><Gift /><div>Owner and admin accounts don't earn referral rewards. You can still look around.</div></div>}
      <div className="mx-stcard">
        <h3>How it works</h3>
        <ol className="mos-ref-steps">
          <li><b>Share your link or code.</b> Anyone who opens your link in the next {s.window_days} days, or types your code at checkout, counts as yours.</li>
          <li><b>They subscribe.</b> The {Number(d.settings.gift_credits).toLocaleString("en-US")} bonus credits are theirs with the first paid month. The free trial itself earns nothing.</li>
          <li><b>You earn every month they stay.</b> Credits arrive the day they pay. Cash is held {s.hold_days} days, then paid monthly once you have {money(s.min_payout_cents)} ready.</li>
        </ol>
        <label className="mos-ref-agree">
          <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
          <span>I agree to the <Link to="/terms#referrals" target="_blank">referral program terms</Link>, including telling people that I earn a reward when I recommend MinistryOS.</span>
        </label>
        <div className="mx-row">
          <button type="button" className="mx-btn mx-lamp" disabled={!agree || join.isPending || isViewingAs}
            onClick={() => join.mutate(undefined, { onError: (e) => toast.error(e instanceof Error ? e.message : "That did not work. Please try again.") })}>
            {join.isPending ? <Loader2 className="mos-pages-spin" /> : <Gift />}Get my link
          </button>
        </div>
      </div>
    </>
  );
}

function Joined({ d }: { d: MyReferrals }) {
  const { isViewingAs } = useAuth();
  const { update } = useReferralActions();
  const a = d.affiliate!;
  const t = d.totals!;
  const s = d.settings;
  const link = `${window.location.origin}/r/${a.code}`;
  const pitch = `I use MinistryOS for Bible study and sermon preparation, and I recommend it. If you subscribe through my link, you get ${s.gift_credits} bonus credits and I earn a reward: ${link}`;
  const disclosure = "If you subscribe through my link, I earn a reward.";
  const set = (v: { reward?: "cash" | "credits"; show_name?: boolean }) =>
    update.mutate(v, { onError: (e) => toast.error(e instanceof Error ? e.message : "That was not saved."), onSuccess: () => toast.success("Saved.") });
  const share = async () => {
    if (navigator.share) { try { await navigator.share({ title: "MinistryOS", text: pitch }); } catch { /* closed */ } }
    else void copy(pitch, "Message");
  };
  const locked = isViewingAs || update.isPending;

  return (
    <>
      {a.status !== "active" && <div className="mos-ref-note" role="status"><Gift /><div>Your referral link is paused. Please contact us through Help.</div></div>}
      {s.staff && <div className="mos-ref-note" role="status"><Gift /><div>Owner and admin accounts don't earn referral rewards.</div></div>}

      <div className="mx-stcard mos-ref-link">
        <p className="mx-eyebrow">Your link</p>
        <div className="mos-ref-url"><span>{link}</span><button type="button" className="mx-btn mx-ghost mx-sm" onClick={() => copy(link, "Link")}><Copy />Copy</button></div>
        <p className="mx-hint">Or give people your code: <b className="mos-ref-code">{a.code}</b> <button type="button" className="mos-ref-mini" onClick={() => copy(a.code, "Code")}>Copy</button></p>
        <div className="mx-row mos-ref-share">
          <button type="button" className="mx-btn mx-lamp mx-sm" onClick={share}><Share2 />Share</button>
          <a className="mx-btn mx-ghost mx-sm" href={`mailto:?subject=${encodeURIComponent("MinistryOS")}&body=${encodeURIComponent(pitch)}`}><Mail />Email</a>
          <a className="mx-btn mx-ghost mx-sm" href={`sms:?&body=${encodeURIComponent(pitch)}`}><MessageSquare />Text</a>
        </div>
      </div>

      <div className="mos-ref-stats">
        <Stat n={t.clicks} label="Link visits" />
        <Stat n={t.signed_up} label="Invited" />
        <Stat n={t.trialing} label="In free trial" />
        <Stat n={t.paying} label="Paying now" />
      </div>

      <div className="mx-stcard">
        <h3>How you're rewarded</h3>
        <p className="mx-hint">Applies to payments from now on. Earlier rewards stay as they were.</p>
        <div className="mos-ref-choice" role="radiogroup" aria-label="Reward">
          <button type="button" role="radio" aria-checked={a.reward === "credits"} data-on={a.reward === "credits" || undefined} disabled={locked} onClick={() => a.reward !== "credits" && set({ reward: "credits" })}>
            <span className="dot">{a.reward === "credits" && <Check />}</span>
            <b>Credits, {s.credit_rate_pct}% of what they pay</b>
            <small>{creditsFor(price("believer"), s.credit_rate_pct).toLocaleString("en-US")} credits a month for each Believer, {creditsFor(price("minister"), s.credit_rate_pct).toLocaleString("en-US")} for each Minister (a yearly member's payment earns the same share, once a year). Added the day they pay, and they last 12 months. Credits work in the tools of your plan.</small>
          </button>
          <button type="button" role="radio" aria-checked={a.reward === "cash"} data-on={a.reward === "cash" || undefined} disabled={locked} onClick={() => a.reward !== "cash" && set({ reward: "cash" })}>
            <span className="dot">{a.reward === "cash" && <Check />}</span>
            <b>Cash, {s.cash_rate_pct}% of what they pay</b>
            <small>${cashFor(price("believer"), s.cash_rate_pct).toFixed(2)} a month for each Believer, ${cashFor(price("minister"), s.cash_rate_pct).toFixed(2)} for each Minister. Held {s.hold_days} days, then paid to your bank monthly once you have {money(s.min_payout_cents)} ready. US bank accounts.</small>
          </button>
        </div>
        <dl className="mos-ref-sums">
          <div><dt>Credits earned</dt><dd>{t.credits_earned.toLocaleString()}</dd></div>
          <div><dt>Cash held</dt><dd>{money(t.cash_held_cents)}</dd></div>
          <div><dt>Cash ready to pay</dt><dd>{money(t.cash_payable_cents)}</dd></div>
          <div><dt>Cash paid</dt><dd>{money(t.cash_paid_cents)}</dd></div>
        </dl>
        {(a.reward === "cash" || t.cash_held_cents + t.cash_payable_cents > 0) && (
          <p className="mx-hint">Bank payouts are being switched on. Every cash reward you earn is recorded here and kept for you until then.</p>
        )}
        <label className="mos-ref-agree">
          <input type="checkbox" checked={a.show_name} disabled={locked} onChange={(e) => set({ show_name: e.target.checked })} />
          <span>Show my name to the people I invite (for example "Invited by Pastor Johnson").</span>
        </label>
      </div>

      <div className="mx-stcard">
        <h3>People you invited</h3>
        {(d.people ?? []).length === 0 ? (
          <p className="mx-hint"><Users className="mos-ref-ic" /> Nobody yet. When someone signs up through your link, they appear here.</p>
        ) : (
          <ul className="mos-ref-list">
            {d.people!.map((p, i) => (
              <li key={i}><b>{p.name}</b><span>{p.plan && p.plan !== "free" ? `${p.plan[0].toUpperCase()}${p.plan.slice(1)}` : ""}</span><span>{PERSON_STATUS[p.status] ?? p.status}</span><small>since {day(p.since)}</small></li>
            ))}
          </ul>
        )}
      </div>

      {(d.recent ?? []).length > 0 && (
        <div className="mx-stcard">
          <h3>Recent rewards</h3>
          <ul className="mos-ref-list">
            {d.recent!.map((r, i) => (
              <li key={i}>
                <b>{r.reward === "credits" ? `${r.credits} credits` : money(r.cash_cents)}</b>
                <span>{r.name}</span>
                <span>{REWARD_STATUS[r.status] ?? r.status}{r.status === "held" && r.available_at ? ` until ${day(r.available_at)}` : ""}</span>
                <small>{day(r.at)}</small>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="mx-stcard">
        <h3>Say that you earn a reward</h3>
        <p className="mx-hint">The law and our <Link to="/terms#referrals">terms</Link> ask you to be open about it whenever you share your link, in a sermon, a post or a message. One line is enough:</p>
        <div className="mos-ref-url"><span>{disclosure}</span><button type="button" className="mx-btn mx-ghost mx-sm" onClick={() => copy(disclosure, "Line")}><Copy />Copy</button></div>
      </div>
    </>
  );
}

function Stat({ n, label }: { n: number; label: string }) {
  return <div className="mos-ref-stat"><strong>{Number(n || 0).toLocaleString()}</strong><span>{label}</span></div>;
}
