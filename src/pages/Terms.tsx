import { Link } from "react-router-dom";
import { LEGAL, LegalPage } from "@/components/site/Legal";

export default function Terms() {
  return (
    <LegalPage eye="Terms" title="Terms of Service"
      lede="The agreement between you and MinistryOS when you make an account or use the site.">
      <h2>Agreeing to these terms</h2>
      <p>MinistryOS is run by {LEGAL.company}. By making an account or using the service you agree to these terms and to our <Link to="/privacy">Privacy Policy</Link>. You must be at least 13, and old enough to make a contract where you live to buy a plan.</p>

      <h2>Your account</h2>
      <p>Keep your sign-in details to yourself; you are responsible for what is done with your account. Tell us at once if you think someone else has used it.</p>

      <h2>What the service is, and is not</h2>
      <p>MinistryOS helps you read, study, prepare and walk out the Word. Its studies, drafts and companion replies are produced by software working from your input and fixed reference data. They can be wrong. They are a starting point for your own prayer, study and judgment, never a replacement for them, and never professional advice of any kind: not medical, psychological, legal or financial.</p>
      <p>Walk in Victory is a tool for personal discipline and prayer. It is not counselling or crisis care. If you are in danger or thinking of harming yourself, contact local emergency services or a crisis line straight away.</p>

      <h2>Your content</h2>
      <p>What you write, record and upload stays yours. You give us only the permission we need to store it, process it and show it back to you to run the service. You are responsible for having the right to anything you upload, including other people's sermons or books.</p>

      <h2>Fair use</h2>
      <p>Do not use the service to break the law, to harass anyone, to get into other people's accounts or our systems, to resell or automate access, or to put a load on it far beyond ordinary personal or ministry use. Plans include usage limits, shown in the app; we may slow or pause use that goes far past them.</p>

      <h2>Plans, payment and cancelling</h2>
      <ul>
        <li>Paid plans are billed in advance through Stripe, monthly or yearly, and renew automatically until you cancel.</li>
        <li>You can cancel any time from <Link to="/account?tab=plan">My account → Plan and billing</Link>. Your plan stays active until the end of the period you have paid for.</li>
        <li><b>No refunds.</b> Each paid plan starts with a free trial so you can decide before you pay anything. After that, payments for plans, renewals, add-ons and credit packs are final and are not refunded, in whole or in part, unless the law requires it. This includes yearly payments: a yearly plan is paid for the whole year and nothing is refunded if you cancel or stop using it part way through. If a payment is reversed through your bank (a chargeback), the plan it paid for ends at once.</li>
        <li>A yearly plan costs less than twelve monthly payments. Its credits are given month by month across the year, the same allowance as the monthly plan, and each month's credits end with that month. A yearly plan can't be changed to monthly part way through the year; cancel its renewal and choose monthly when the year ends.</li>
        <li>Prices and what each plan includes are shown on the <Link to="/pricing">pricing page</Link>. If we change the price of your plan we will tell you before it applies, and you can cancel before then.</li>
        <li>If a payment fails, we may move the account to the free plan until it is paid.</li>
      </ul>

      <h2 id="referrals">The referral program</h2>
      <p>Anyone with a MinistryOS account, on a paid plan or the free plan, may share MinistryOS through their own affiliate link or code. To take part you sign the <Link to="/affiliate-agreement">Affiliate Agreement</Link> in your affiliate dashboard; it governs the program and wins where it differs from this summary.</p>
      <ul>
        <li><b>What you earn.</b> When someone subscribes to a paid plan through your link or code, you earn a share of every payment they make for as long as they stay subscribed: a percentage in cash, or a larger percentage as credits, as shown in your affiliate dashboard. Nothing is earned on a free trial, on tax, or on anything not actually paid.</li>
        <li><b>Credits</b> are added when the payment is made, last twelve months, and work in the tools of your own plan. They have no cash value.</li>
        <li><b>Cash</b> is held for thirty days after each payment, then paid monthly to a bank account through Stripe once the amount ready reaches the minimum shown. You give Stripe the bank and tax details it asks for. You are responsible for any tax on what you earn.</li>
        <li><b>One referrer per member.</b> The first valid referral counts. You cannot refer yourself, an account you control, or someone who was already a paying member.</li>
        <li><b>Reversals.</b> A payment that is disputed or refunded earns nothing; a reward already given for it is taken back, or taken off your next payout.</li>
        <li><b>Be open about it.</b> Whenever you share your link or recommend MinistryOS, say that you earn a reward, as the law requires.</li>
        <li><b>Not allowed:</b> spam, misleading claims about MinistryOS or what it does, paid advertising on the MinistryOS name, and pretending to speak for us. We may pause or end your participation, and cancel rewards not yet paid, for any of these or for any other abuse.</li>
        <li><b>Changes.</b> We may change the rates or rules, or end the program, with thirty days' notice in the app. Rewards already earned are kept.</li>
      </ul>

      <h2>Ending your account</h2>
      <p>You can delete your account at any time from My account → Profile. We may suspend or close an account that breaks these terms, after telling you why where we reasonably can.</p>

      <h2>The service itself</h2>
      <p>We work to keep MinistryOS running and accurate, but it is provided "as is", without promises that it will always be available or free of mistakes. To the extent the law allows, we are not liable for indirect or consequential losses, and our total liability to you is limited to what you paid us in the twelve months before the claim.</p>

      <h2>Changes and law</h2>
      <p>We may update these terms. We will post the new version here with a new date and tell you if the change matters; using the service afterwards means you accept it. These terms are governed by the laws of the State of {LEGAL.state}, USA.</p>
    </LegalPage>
  );
}
