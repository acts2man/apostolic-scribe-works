import { useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { PLANS, VICTORY_ADDON } from "@/data/plans";
import "@/styles/app/affiliate-calc.css";

/**
 * What an affiliate earns, worked out from the real plan prices (data/plans.ts) and the program's
 * rates. Used on the public /affiliates page and in the dashboard, so both show the same maths.
 * Monthly figures count a yearly member as a twelfth of their yearly payment.
 */
const price = (id: "believer" | "minister") => PLANS.find((p) => p.id === id)!;
const usd = (n: number, cents = true) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: cents ? 2 : 0, maximumFractionDigits: cents ? 2 : 0 }).format(n);
const int = (n: number) => Math.round(n).toLocaleString("en-US");

export interface Rates { cash: number; credits: number }

/** One member's payments a month, in dollars, by plan and add-on. */
export function memberMonthly(plan: "believer" | "minister", victory: boolean, yearly: boolean) {
  const p = price(plan);
  const base = yearly ? p.yearly / 12 : p.price;
  const add = victory ? (yearly ? VICTORY_ADDON.yearly / 12 : VICTORY_ADDON.price) : 0;
  return base + add;
}

/** Per plan: what one referral pays and earns you. */
export function TierTable({ rates }: { rates: Rates }) {
  const rows: [string, "believer" | "minister", boolean][] = [
    ["Believer", "believer", false], ["Believer + Walk in Victory", "believer", true],
    ["Minister", "minister", false], ["Minister + Walk in Victory", "minister", true],
  ];
  return (
    <div className="afc-tablewrap">
      <table className="afc-table">
        <thead>
          <tr><th>Plan your referral chooses</th><th>They pay</th><th>You earn in cash ({rates.cash}%)</th><th>Or in credits ({rates.credits}%)</th><th>Cash a year, per person</th></tr>
        </thead>
        <tbody>
          {rows.map(([label, plan, v]) => {
            const m = memberMonthly(plan, v, false);
            const y = price(plan).yearly + (v ? VICTORY_ADDON.yearly : 0);
            return (
              <tr key={label}>
                <td><b>{label}</b></td>
                <td>{usd(m)}/mo<small>or {usd(y, false)}/yr</small></td>
                <td>{usd((m * rates.cash) / 100)}/mo<small>{usd((y * rates.cash) / 100)} on a yearly plan</small></td>
                <td>{int(m * rates.credits)} credits/mo<small>{int(y * rates.credits)} on a yearly plan</small></td>
                <td>{usd((m * 12 * rates.cash) / 100)}<small>{usd((y * rates.cash) / 100)} if yearly</small></td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/** "Refer this many, earn this much": sliders for each plan and a chart of what growth looks like. */
export function EarningsCalculator({ rates, start }: { rates: Rates; start?: { believer: number; minister: number } }) {
  const [believers, setBelievers] = useState(start?.believer ?? 10);
  const [ministers, setMinisters] = useState(start?.minister ?? 5);
  const [victoryShare, setVictoryShare] = useState(50);
  const [yearlyShare, setYearlyShare] = useState(0);
  const [reward, setReward] = useState<"cash" | "credits">("cash");

  const perHead = useMemo(() => {
    const mix = (plan: "believer" | "minister") => {
      const v = victoryShare / 100;
      const y = yearlyShare / 100;
      return (1 - y) * ((1 - v) * memberMonthly(plan, false, false) + v * memberMonthly(plan, true, false))
        + y * ((1 - v) * memberMonthly(plan, false, true) + v * memberMonthly(plan, true, true));
    };
    return { believer: mix("believer"), minister: mix("minister") };
  }, [victoryShare, yearlyShare]);

  const paid = believers * perHead.believer + ministers * perHead.minister;
  const cash = (paid * rates.cash) / 100;
  const credits = paid * rates.credits;
  const total = believers + ministers;
  const ratio = total > 0 ? ministers / total : 0.33;
  const chart = [5, 10, 25, 50, 100, 250, 500].map((n) => {
    const p = n * ((1 - ratio) * perHead.believer + ratio * perHead.minister);
    return { n: `${n}`, value: reward === "cash" ? Math.round((p * rates.cash) / 100) : Math.round(p * rates.credits) };
  });

  return (
    <div className="afc">
      <div className="afc-grid">
        <div className="afc-inputs">
          <Slider label="Believer members you bring" value={believers} max={500} set={setBelievers} />
          <Slider label="Minister members you bring" value={ministers} max={500} set={setMinisters} />
          <Slider label="Of them, add Walk in Victory" value={victoryShare} max={100} set={setVictoryShare} unit="%" />
          <Slider label="Of them, pay yearly (two months free)" value={yearlyShare} max={100} set={setYearlyShare} unit="%" />
          <div className="afc-seg" role="group" aria-label="Reward">
            <button type="button" aria-pressed={reward === "cash"} onClick={() => setReward("cash")}>Cash ({rates.cash}%)</button>
            <button type="button" aria-pressed={reward === "credits"} onClick={() => setReward("credits")}>Credits ({rates.credits}%)</button>
          </div>
        </div>
        <div className="afc-result" aria-live="polite">
          <p className="afc-k">With {int(total)} paying {total === 1 ? "member" : "members"}, you earn about</p>
          {reward === "cash" ? (
            <>
              <p className="afc-big">{usd(cash)}<span> a month</span></p>
              <p className="afc-sub">{usd(cash * 12)} a year, for as long as they stay subscribed</p>
            </>
          ) : (
            <>
              <p className="afc-big">{int(credits)}<span> credits a month</span></p>
              <p className="afc-sub">{int(credits * 12)} credits a year</p>
            </>
          )}
          <p className="afc-note">They pay {usd(paid)} a month in all. Worked out from today's prices; tax, refunds and cancellations are not counted.</p>
        </div>
      </div>
      <div className="afc-chart">
        <p className="afc-k">What it grows to, a month ({reward === "cash" ? "cash" : "credits"}), with the same mix of plans</p>
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={chart} margin={{ top: 8, right: 8, left: 4, bottom: 0 }}>
            <CartesianGrid vertical={false} stroke="#8883" />
            <XAxis dataKey="n" tick={{ fontSize: 12 }} tickLine={false} axisLine={false} tickFormatter={(v) => `${v} people`} />
            <YAxis tick={{ fontSize: 11 }} tickLine={false} axisLine={false} tickFormatter={(v) => (reward === "cash" ? `$${Number(v).toLocaleString()}` : Number(v).toLocaleString())} />
            <Tooltip formatter={(v: number) => (reward === "cash" ? [`${usd(v, false)} a month`, "Cash"] : [`${int(v)} credits a month`, "Credits"])} labelFormatter={(l) => `${l} paying members`} />
            <Bar dataKey="value" fill="#c9952b" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

function Slider({ label, value, max, set, unit = "" }: { label: string; value: number; max: number; set: (n: number) => void; unit?: string }) {
  return (
    <label className="afc-slider">
      <span><b>{label}</b><input type="number" min={0} max={max} value={value} onChange={(e) => set(Math.max(0, Math.min(max, Number(e.target.value) || 0)))} aria-label={label} />{unit}</span>
      <input type="range" min={0} max={max} value={value} onChange={(e) => set(Number(e.target.value))} aria-label={`${label} slider`} />
    </label>
  );
}
