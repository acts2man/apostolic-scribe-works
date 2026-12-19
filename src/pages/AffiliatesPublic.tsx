import { Link } from "react-router-dom";
import { ArrowRight, BarChart3, CalendarClock, FileSignature, Link2, ShieldCheck, Wallet } from "lucide-react";
import { Faq, Head, PageHero, Reveal, SIGN_UP, Site } from "@/components/site/kit";
import { useAuth } from "@/contexts/AuthContext";
import { PLANS } from "@/data/plans";
import { EarningsCalculator, TierTable } from "@/components/affiliate/EarningsCalculator";

const CASH = 15;
const CREDITS = 30;
const per = (id: "believer" | "minister") => ((PLANS.find((p) => p.id === id)?.price ?? 0) * CASH) / 100;

/**
 * /affiliates — the affiliate program, public. Anyone can join with a free account; no paid plan
 * is needed. Figures here are the program's defaults (credit_settings); the dashboard shows the
 * live rates, and the agreement is the binding text.
 */
export default function AffiliatesPublic() {
  const { user } = useAuth();
  const join = user
    ? <Link to="/account/referrals" className="s-btn lamp">Open my affiliate dashboard <ArrowRight /></Link>
    : <Link to={SIGN_UP} className="s-btn lamp">Create a free account <ArrowRight /></Link>;
  return (
    <Site title="Become an affiliate — MinistryOS" description="Share MinistryOS with the people you serve and earn a share of every payment for as long as they stay. No paid plan needed.">
      <PageHero eye="Affiliate program" title={<>Share what helps you study.<br /><em>Earn while they grow.</em></>}
        lede={`Recommend MinistryOS to the ministers and believers around you. When someone subscribes through your link, you earn ${CASH}% of every payment in cash, or ${CREDITS}% as credits, for as long as they stay. You don't need a paid plan to be an affiliate.`}>
        {join}
        <Link to="/affiliate-agreement" className="s-btn ghost">Read the agreement</Link>
      </PageHero>

      <section className="s-band">
        <div className="s-wrap">
          <Head eye="How it works" title={<>Four steps, <em>no catch.</em></>} />
          <div className="s-cards">
            {([
              [FileSignature, "Join", "Create a free MinistryOS account, open the affiliate dashboard and sign the affiliate agreement. You must be 18 or older."],
              [Link2, "Share", "Get your own link and code. Share it in a message, an email, a post, a bulletin or after service. Tag each place so you can see what works."],
              [Wallet, "Earn", `About $${per("believer").toFixed(2)} a month for each Believer and $${per("minister").toFixed(2)} for each Minister you bring, every month they stay. Or take ${CREDITS}% as credits instead.`],
              [CalendarClock, "Get paid", "Cash is held 30 days, then paid to your US bank account on the 15th of each month once you have $50 ready."],
            ] as const).map(([Icon, t, d], i) =>
              <Reveal key={t} delay={0.06 * i} className="s-card"><Icon className="ic" /><h3 className="s-h2" style={{ fontSize: 30 }}>{t}</h3><p>{d}</p></Reveal>)}
          </div>
        </div>
      </section>

      <section className="s-band paper">
        <div className="s-wrap">
          <Head eye="What you earn" title={<>On every plan, <em>every month they stay.</em></>}
            lede={`You earn on what each person actually pays, before tax. Monthly members earn you a share every month; yearly members earn you a share of the yearly payment, once a year. Choose cash (${CASH}%) or credits (${CREDITS}%) in your dashboard.`} />
          <Reveal className="s-card afc-card"><TierTable rates={{ cash: CASH, credits: CREDITS }} /></Reveal>
        </div>
      </section>

      <section className="s-band">
        <div className="s-wrap">
          <Head eye="Do the math" title={<>Refer this many. <em>Earn this much.</em></>}
            lede="Move the sliders to see what a small group, a congregation or a whole network of ministers could bring you each month." />
          <Reveal className="s-card afc-card"><EarningsCalculator rates={{ cash: CASH, credits: CREDITS }} /></Reveal>
        </div>
      </section>

      <section className="s-band paper">
        <div className="s-wrap narrow">
          <Head eye="Getting paid" title={<>Connect your bank <em>in about five minutes.</em></>}
            lede="Payouts go through Stripe, the payment company MinistryOS uses for every subscription. You give your bank and tax details to Stripe on its own secure pages; MinistryOS never sees them." />
          <ol className="s-steps-list">
            <li><b>Sign the affiliate agreement</b> in your affiliate dashboard (My account → Affiliate program). You get your link and code at once.</li>
            <li><b>Choose cash</b> under Settings &amp; agreement. Cash is for affiliates in the United States; elsewhere you earn credits.</li>
            <li><b>Press "Set up payouts"</b> under Earnings &amp; payouts. Stripe opens and asks for your legal name, date of birth, address, the last four digits of your Social Security number (or your EIN), and the bank account and routing number to pay into. This is your W-9.</li>
            <li><b>Come back to MinistryOS.</b> Your dashboard shows "Ready to receive payouts" once Stripe has checked your details. If Stripe needs anything more, it says so and "Finish setting up payouts" takes you back.</li>
            <li><b>Get paid on the 15th.</b> Each reward is held 30 days, then paid with the next monthly payout once you have $50 ready. Your dashboard shows the date each amount will be paid, and "Open my Stripe account" shows every transfer to your bank.</li>
            <li><b>Tax forms.</b> If the cash paid to you in a year reaches $2,000, your Form 1099 is available in your Stripe account in January.</li>
          </ol>
        </div>
      </section>

      <section className="s-band paper">
        <div className="s-wrap">
          <Head eye="Your dashboard" title={<>See everything, <em>as it happens.</em></>}
            lede="Your affiliate dashboard shows what you have earned this year and in all, what is held and when it will be paid, visits to your link by day and by channel, how many signed up and how many are paying, ready-made messages to share, and your payout and tax details." />
          <div className="s-cards">
            {([
              [BarChart3, "Traffic and conversions", "Link visits, sign-ups and first payments over 30 or 90 days, and which channel brought them. We count visits only, never who opened your link."],
              [Link2, "The people you brought", "Each referral by initials only, with their plan, whether they are in a free trial, paying or have cancelled, and when."],
              [CalendarClock, "What you could earn", "A calculator and chart of what your income becomes as your referrals grow, at your own rate."],
              [Wallet, "Earnings and payouts", "Year to date, every reward, the payout schedule with the date each amount will be paid, and your payout history."],
              [ShieldCheck, "Bank and tax details stay with Stripe", "You connect your bank account and give your tax details (W-9) to Stripe on its own secure pages. MinistryOS never sees your tax number."],
            ] as const).map(([Icon, t, d], i) =>
              <Reveal key={t} delay={0.06 * i} className="s-card"><Icon className="ic" /><h3 className="s-h2" style={{ fontSize: 28 }}>{t}</h3><p>{d}</p></Reveal>)}
          </div>
        </div>
      </section>

      <section className="s-band">
        <div className="s-wrap narrow">
          <Head eye="Questions" title={<>Before you <em>join.</em></>} />
          <Faq items={[
            ["Do I have to pay for MinistryOS to be an affiliate?", <p>No. A free account is enough. If you are on the free plan, choose cash rewards: credits only work in the tools of a paid plan.</p>],
            ["Who counts as my referral?", <p>Anyone who opens your link and subscribes within 60 days in the same browser, signs up through your link, or types your code at checkout. The first valid link or code counts. You can't refer yourself or someone who was already paying.</p>],
            ["Is the free trial paid?", <p>No. Rewards start with the first real payment, and continue with every payment after it for as long as the person stays subscribed. A yearly plan earns once a year, on the yearly payment.</p>],
            ["When am I paid?", <p>Each cash reward is held 30 days in case the payment is refunded or disputed. After that it is ready, and ready cash is paid on the 15th of the month once it reaches $50. Smaller amounts carry over.</p>],
            ["Can I join from outside the United States?", <p>Yes, and you will earn credits. Cash is paid to US bank accounts only for now.</p>],
            ["What about taxes?", <p>You are an independent contractor and responsible for tax on what you earn. Stripe collects a W-9 when you set up payouts, and a Form 1099 is issued when the cash paid to you in a year reaches $2,000.</p>],
            ["Do I have to say that I earn a reward?", <p>Yes. The law requires it and so does the agreement. One line beside your link is enough: "If you subscribe through my link, I earn a reward."</p>],
          ]} />
          <div className="s-row" style={{ marginTop: 28 }}>{join}<Link to="/affiliate-agreement" className="s-btn ghost">Read the agreement</Link></div>
        </div>
      </section>
    </Site>
  );
}
