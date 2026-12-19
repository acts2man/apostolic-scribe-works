/**
 * The MinistryOS Affiliate Agreement. One text, shown on the public page (/affiliate-agreement) and
 * in the sign-up step of the affiliate dashboard.
 *
 * AFFILIATE_AGREEMENT_VERSION must equal credit_settings.referral_agreement_version on the server:
 * referral_join() refuses a signature on any other version. To change the agreement, change the
 * text here, raise the version here AND in credit_settings (one migration), and give 30 days'
 * notice (section 13). Everyone is asked to sign the new version; payouts wait until they do.
 *
 * Rates and amounts are not written into the text as fixed numbers where the program shows them
 * live (Refer & earn reads them from the server), so a rate change is a notice, not a new version.
 */
import { LEGAL } from "@/components/site/Legal";

export const AFFILIATE_AGREEMENT_VERSION = 1;
export const AFFILIATE_AGREEMENT_EFFECTIVE = "December 19, 2026";

export interface AgreementTerms { cashRate: number; creditRate: number; holdDays: number; minPayout: string; windowDays: number; payoutDay: number; taxForm: string }
export interface AgreementSection { id: string; title: string; body: string[] }

export const DEFAULT_TERMS: AgreementTerms = {
  cashRate: 15, creditRate: 30, holdDays: 30, minPayout: "$50.00", windowDays: 60, payoutDay: 15, taxForm: "$2,000",
};

const ord = (n: number) => `${n}${n % 10 === 1 && n !== 11 ? "st" : n % 10 === 2 && n !== 12 ? "nd" : n % 10 === 3 && n !== 13 ? "rd" : "th"}`;

export function affiliateAgreement(t: AgreementTerms = DEFAULT_TERMS): AgreementSection[] {
  const us = `${LEGAL.company} ("we", "us"), which operates MinistryOS`;
  return [
    {
      id: "parties", title: "1. Who this agreement is between",
      body: [
        `This agreement is between ${us}, and you, the person who signs it ("you", the "affiliate"). It covers the MinistryOS affiliate program. It sits alongside the MinistryOS Terms of Service; where the two differ about the affiliate program, this agreement governs.`,
        "You sign it by typing your full legal name and pressing Sign and join. That is your electronic signature, and it has the same effect as signing on paper. You agree to receive this agreement and any notices about it electronically, in the app and by email.",
      ],
    },
    {
      id: "eligibility", title: "2. Who can be an affiliate",
      body: [
        "You must be at least 18 years old and have a MinistryOS account in good standing. You do not need a paid plan. A free account is enough to become an affiliate.",
        "Cash rewards are paid only to affiliates who live in the United States and can receive payouts to a US bank account through our payment provider, Stripe. Affiliates elsewhere may earn credits.",
        "Owners, staff and administrators of MinistryOS do not earn rewards. One affiliate account per person.",
      ],
    },
    {
      id: "links", title: "3. Your link and code",
      body: [
        `We give you a personal link and code. A person counts as your referral when they open your link and then subscribe within ${t.windowDays} days in the same browser, sign up through your link, or type your code at checkout. If a person has used more than one affiliate's link or code, the first valid one counts. A referral is fixed once the person first pays.`,
        "You cannot refer yourself, an account you own or control, or anyone who was already a paying member. A referral that shares a payment card with you is checked by a person before it earns.",
      ],
    },
    {
      id: "rewards", title: "4. What you earn",
      body: [
        `When a person you referred pays for a MinistryOS plan, you earn a share of each payment for as long as they stay subscribed: ${t.cashRate}% of the payment in cash, or ${t.creditRate}% of the payment as credits, whichever you have chosen in your dashboard. A change of choice applies to payments made after the change.`,
        "The share is worked out on what the person actually paid, after discounts and before tax. Nothing is earned on a free trial, on tax, on a payment that fails, or on anything not actually paid. A yearly plan earns once, when the yearly payment is made.",
        `Credits are added when the payment is made, last 12 months, have no cash value, and can only be used in the tools of your own plan. A free account has no tools that use credits, so affiliates on the free plan should choose cash.`,
        "The person you referred receives the welcome credits shown on the program page with their first paid month.",
      ],
    },
    {
      id: "payment", title: "5. When and how cash is paid",
      body: [
        `Each cash reward is held for ${t.holdDays} days after the payment that earned it, in case the payment is disputed or refunded. After that it becomes ready to pay.`,
        `Cash that is ready is paid once a month, on or about the ${ord(t.payoutDay)} of the month, by transfer to the bank account you connect through Stripe, once your ready amount reaches ${t.minPayout}. A smaller amount carries over to the next month; it does not expire while you remain an affiliate in good standing.`,
        "To be paid you must connect a payout account with Stripe, give Stripe the identity, bank and tax details it asks for, and have signed the current version of this agreement. Stripe's own terms (the Stripe Connected Account Agreement) apply to your payout account. We are not responsible for delays caused by your bank or by information Stripe needs from you.",
        "If a payout cannot be made because of a problem with your account details, the amount stays recorded for you until it can.",
      ],
    },
    {
      id: "reversals", title: "6. Refunds, chargebacks and corrections",
      body: [
        "If a payment that earned a reward is refunded, disputed or charged back, or turns out to be fraudulent, no reward is due on it. If the reward was already given, we take it back: held or ready cash is cancelled, credits are removed, and cash already paid is taken off your next payouts.",
        "If we find a mistake in what you were credited, in either direction, we will correct it and tell you.",
      ],
    },
    {
      id: "tax", title: "7. Taxes",
      body: [
        "You are an independent contractor, responsible for any tax on what you earn. You agree to give accurate tax information (for US affiliates, a W-9) when Stripe asks for it. We do not collect your tax identification number ourselves; Stripe collects and keeps it.",
        `Where the law requires it, a Form 1099 will be issued for cash paid to you in a calendar year (currently when the total reaches ${t.taxForm}). Credits are not cash and are not reported as payments.`,
      ],
    },
    {
      id: "disclosure", title: "8. Being open that you earn",
      body: [
        "Whenever you share your link or recommend MinistryOS, in a sermon or announcement, a post, a video, an email or a message, you must say clearly that you earn a reward if people subscribe through you. The US Federal Trade Commission requires this. A short line next to the link is enough, for example: \"If you subscribe through my link, I earn a reward.\"",
        "Recommend MinistryOS only if you actually believe in it, and only say what is true about it from your own use.",
      ],
    },
    {
      id: "conduct", title: "9. What you may not do",
      body: [
        "Send spam or unsolicited bulk email or text messages, or messages that break anti-spam laws such as CAN-SPAM and the TCPA.",
        "Make misleading claims about MinistryOS, its features, its price or what it does, or promise results.",
        "Run paid search or social advertising that bids on, or uses, the name MinistryOS or names confusingly like it, or buy domains or social accounts that use it.",
        "Post your link or code on coupon, deal, cash-back or reward sites, or offer people money or gifts of your own to sign up.",
        "Pretend to be MinistryOS or to speak for us, or suggest we endorse you, your church or your views.",
        "Use bots, fake accounts, cookie stuffing or anything else that creates referrals that are not real people choosing MinistryOS.",
        "Share your link where it breaks the rules of that website, platform or church.",
      ],
    },
    {
      id: "brand", title: "10. Using our name",
      body: [
        "While you are an affiliate you may use the name MinistryOS, and the descriptions, screenshots and videos we provide in the dashboard, only to recommend MinistryOS. You may not change our logo or make materials that look like they come from us. This permission ends when this agreement ends.",
      ],
    },
    {
      id: "relationship", title: "11. Our relationship",
      body: [
        "You are an independent contractor. Nothing in this agreement makes you our employee, partner, agent or representative, and you cannot make promises or agreements on our behalf.",
        "You may promote other products, and we may work with other affiliates.",
      ],
    },
    {
      id: "ending", title: "12. Ending the agreement",
      body: [
        "You can leave the program at any time by writing to us through Help or the contact page. We can end your participation at any time with notice. Rewards you have already earned that are not under review stay yours and are paid under section 5.",
        "If you break this agreement, especially section 8 or 9, we may pause your link at once, end your participation, and cancel rewards that are held, ready or not yet paid for referrals connected to the breach.",
        "If you delete your MinistryOS account, your participation ends. Contact us before deleting your account if you are owed cash.",
      ],
    },
    {
      id: "changes", title: "13. Changes",
      body: [
        "We may change the rates, the rules of the program or this agreement, or end the program, by giving at least 30 days' notice in the app or by email. Changes do not take away rewards already earned. If we change this agreement, we will ask you to sign the new version; payouts wait until you do. If you do not agree to a change, you may leave the program.",
      ],
    },
    {
      id: "liability", title: "14. Liability",
      body: [
        "The program is provided as is. We do not promise any level of earnings. To the extent the law allows, neither of us is liable to the other for indirect or consequential losses, and our total liability to you under this agreement is limited to the rewards you earned in the 12 months before the claim.",
        "You agree to cover our reasonable losses caused by your breaking this agreement or the law in the way you promote MinistryOS.",
      ],
    },
    {
      id: "law", title: "15. General",
      body: [
        `This agreement is governed by the laws of the State of ${LEGAL.state}, USA. If part of it cannot be enforced, the rest still applies. Not enforcing a right is not giving it up. This agreement, with the Terms of Service, is the whole agreement about the affiliate program.`,
        `Questions: ${LEGAL.email}.`,
      ],
    },
  ];
}
