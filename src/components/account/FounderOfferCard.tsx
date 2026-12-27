import { useState } from "react";
import { ArrowRight, Check, Loader2 } from "lucide-react";
import { Link } from "react-router-dom";
import { PLANS, VICTORY_ADDON, fmtCredits, money, planLabel } from "@/data/plans";
import { VIDEO_QUESTIONS, daysLeft, halfPrice, paysLater, type FounderOffer } from "@/lib/founder";

type Paid = "believer" | "minister";
const day = (s: string) => new Date(s).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });

/**
 * Plan and billing for a founding tester who has not subscribed: what the free month holds,
 * the video we ask for, and, once it is in, the half price for life.
 */
export function FounderOfferCard({ founder, ready, busy, onStart }: {
  founder: FounderOffer; ready: boolean; busy: boolean; onStart: (plan: Paid, victory: boolean) => void;
}) {
  const [plan, setPlan] = useState<Paid>(founder.plan);
  const [victory, setVictory] = useState(founder.victory);
  const chosen = PLANS.find((p) => p.id === plan)!;
  const full = chosen.price + (victory ? VICTORY_ADDON.price : 0);
  const left = daysLeft(founder.free_until);

  if (!founder.video) {
    return (
      <div className="mx-stcard mos-founder">
        <p className="mx-eyebrow">Founding tester</p>
        <h3>{founder.free ? `${left} ${left === 1 ? "day" : "days"} left in your free month` : "Your free month has ended"}</h3>
        <p className="mx-hint">
          Send Troy your 60 to 90 second video{founder.free ? ` by ${day(founder.free_until)}` : ""}, and your half price for life opens right here:{" "}
          {money(halfPrice(full))} a month instead of {money(full)} for {planLabel(plan)}{victory ? " with Walk in Victory" : ""}.
        </p>
        <ul className="mos-founder-list">{VIDEO_QUESTIONS.map((q) => <li key={q}><Check />{q}</li>)}</ul>
        <p className="mx-hint">Your phone is fine. We may share the video on our website and social pages. You can also earn from the people you bring: <Link to="/account/referrals">get your own link</Link>.</p>
      </div>
    );
  }

  return (
    <div className="mx-stcard mos-founder">
      <p className="mx-eyebrow">Founding tester · thank you for your video</p>
      <h3>Keep your plan at half price, for life</h3>
      <div className="mos-plan-billing" role="radiogroup" aria-label="Plan">
        {(["minister", "believer"] as const).map((p) => (
          <button key={p} type="button" role="radio" aria-checked={plan === p} data-on={plan === p || undefined} disabled={busy} onClick={() => setPlan(p)}>{planLabel(p)}</button>
        ))}
      </div>
      <label className="mos-plan-vs">
        <input type="checkbox" role="switch" checked={victory} aria-checked={victory} disabled={busy} onChange={(e) => setVictory(e.target.checked)} />
        <span className="track" aria-hidden="true"><i /></span>
        <span className="txt"><b>Walk in Victory</b><small>{victory ? "Included" : `Add for ${money(halfPrice(VICTORY_ADDON.price))}/month`}</small></span>
      </label>
      <p className="mos-founder-price"><strong>{money(halfPrice(full))}</strong> a month <s>{money(full)}</s></p>
      <p className="mx-hint">
        {fmtCredits(chosen.credits + (victory ? VICTORY_ADDON.credits : 0))} credits every month.{" "}
        {founder.free && paysLater(founder)
          ? `You add a card now and nothing is charged until ${day(founder.free_until)}, when your free month ends.`
          : "Your first payment is taken today."}{" "}
        The half price stays for as long as you keep your plan, even if you change it. Cancel any time.
      </p>
      <div className="mx-row">
        <button type="button" className="mx-btn mx-lamp" disabled={!ready || busy} onClick={() => onStart(plan, victory)}>
          {busy ? <Loader2 className="mos-pages-spin" /> : <>Keep my founder rate <ArrowRight /></>}
        </button>
      </div>
    </div>
  );
}
