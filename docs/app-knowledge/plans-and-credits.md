# Plans, credits and billing

## The plans
- **Free** — $0. The Bible Reader (looked up, never generated, so it costs no credits), notes, Verse Reference. No credits, no trial.
- **Believer** — $14.99 a month or $149 a year, 1,500 credits a month. Adds the Study Engine, the Study Builder and every study assistant. About 25 full studies a month. No preaching tools.
- **Minister** — $34.99 a month or $349 a year, 3,500 credits a month. Everything in Believer plus the Message Builder, My sermons, the Knowledge Base, voice profile, Topics & Ideas tools and Illustrations. About 40 sermon drafts a month.
- **Walk in Victory add-on** — +$5 a month ($50 a year on a yearly plan) and +500 credits a month, on Believer or Minister only. Every paid plan card has its own Walk in Victory switch, on by default.

Credits were multiplied by 10 on 2026-12-19 (prices unchanged): one credit now covers up to half a cent of AI cost. Balances, history and every price were scaled together, so a member who had 350 credits then has 3,500 now. If a member asks why their number jumped, that is why; nothing was given or taken.

## Yearly billing
Believer and Minister can be paid yearly for two months free ($149 and $349; Walk in Victory $50 a year). The credits still arrive month by month — the same monthly allowance, reset each month — never all at once; the next month's credits arrive on the date shown under "Your plan now". Yearly payments are not refundable. A member can move from monthly to yearly any time from My account → Plan and billing (charged the year less the unused part of the month). Yearly cannot be switched to monthly part way through the year: they cancel renewal and choose monthly when the year ends.

A plan shows only what it can use: tools a plan does not include are hidden from the menus, not shown locked. If a member says a tool "disappeared", check their plan first.

## Trials
Believer and Minister each have a 7-day trial, once per person, with 750 trial credits and the plan's own tools. A card is required to start a trial (Stripe Checkout always collects one); if the trial ends with no card the subscription cancels. Free has no trial.

## Credits
Credits pay for the assistant's work. Looking things up (reading, Greek/Hebrew, cross-references, search) never costs credits. The live price list is the "Credit prices" entry (generated from the database). Typical costs: a full Study Engine study 60, a Study Builder outline 20 and each week written or rewritten 25, a study assistant or Michael message 10, a Sermon Assistant message 30, a section rewrite 10, a sermon draft 40 to 160 by complexity and voice reference (credit units), read aloud 10, transcription 2 a minute.

The balance shows in the rail above the member's name and in the phone's top bar (the credit pill; hidden on Free and for the owner). It turns to a low warning at 20% of the monthly allowance (at least 50) and to empty at 0. Out of credits, a tool answers "out of credits" and the top-up dialog opens. My account → Usage lists what each action costs and what the member spent.

Plan credits reset each month (on a yearly plan, each month of the paid year). Trial credits are used first, then plan credits, then pack credits.

## Credit packs
One-time top-ups: 500 credits $9, 1,500 credits $24, 5,000 credits $69. They last 12 months and work with the tools the member's plan already includes — a pack never opens a tool the plan does not include, and packs cannot be bought on Free. Buy from the top-up dialog or My account.

## Limits that protect members
To stop runaway loops the server allows at most 20 paid actions a minute, 150 an hour and 600 a day per member; beyond that the tool answers "slow down" (429) for a short while. That is not a billing problem.

## Changing, cancelling, resuming
My account → Plan and billing (/account?tab=plan; the old /account/plan redirects there) is where a member moves up or down, adds or removes Walk in Victory, cancels or resumes. Moving up bills the prorated difference immediately and tops up credits at once. Moving down credits the difference against the next bill. Cancelling keeps the plan until the end of the paid period (month or year); Resume undoes a cancel before then. One subscription per member: a second checkout is refused. Card details and invoices are in the Stripe billing portal (Card and invoices). The foot of every My account tab offers the plans above the member's own, Walk in Victory if it is not on their plan, and credit packs ("Need more credits?"); owner and exempt accounts never see it.

## Signing up for a paid plan
Signed out, choosing a paid plan goes to /checkout/<plan>: name and email, then Stripe, then /checkout/complete, which creates the confirmed account, attaches the subscription and grants the credits, then sign-in and onboarding. If the email already has an account the page asks them to sign in first. Signed in, the same button goes straight to Stripe.

## When payments are not switched on
Until Stripe keys and prices are set, plan buttons say payments are "coming soon" and the member's choice is saved for later. Billing questions in that state are expected.

## The own-key plan (invite only)
An admin can invite a member to bring their own Anthropic key: they pay a platform fee (Believer $7.49, Minister $17.49) and their own key pays for the writing tools. Read aloud and transcription use a 250-credit monthly allowance. A bad or exhausted key of theirs makes their calls fail; it never falls back to ours. Only invited members see "Own key" in My account.

## Founding testers (invite only)
A few people hold a private link (/founder/<code>, works once, for a new account only; anyone already signed in is asked to sign out first) that gives one plan free for 30 days with no card, usually with Walk in Victory, and that plan's normal month of credits. In return they send a 60 to 90 second video. Once an admin marks the video as received, My account → Plan and billing offers them half price for life; if they subscribe during the free month, nothing is charged until it ends. If they do not subscribe, day 30 moves them to Free and nothing they wrote is deleted. Admins manage this in Admin → Founding testers.

## Skool members' discount
Paid members of the owner's Skool community get 30% off a monthly plan, with or without Walk in Victory, for as long as they stay a member: Believer $10.49 ($13.99 with Walk in Victory), Minister $24.49 ($27.99). They use a private link (/skool/<code>) posted inside the community and give their Skool name and email. New subscribers still get the 7-day trial; someone already on a monthly plan gets the lower price from their next bill. It is not for yearly plans or credit packs and can't be combined with another discount (founding testers keep half price; own-key plans are excluded). Admins see everyone in Admin → Skool members, paste in the member list once a month to compare, and press End discount for anyone who left: that emails them at once, and the normal price starts at the first bill at least 7 days later, with a reminder before it. Restore puts it back. Nothing ends by itself. If a member says their discount ended by mistake, the owner can restore it.

## What support can and cannot do about billing
Support (and the AI Developer) can explain charges, credits and plans from the member's records. Refunds, credit grants, plan changes and subscription changes are done only by the owner. The AI Developer proposes them; it never does them.
