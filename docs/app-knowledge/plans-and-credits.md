# Plans, credits and billing

## The plans
- **Free** — $0. The Bible Reader (looked up, never generated, so it costs no credits), notes, Verse Reference. No credits, no trial.
- **Believer** — $14.99 a month, 150 credits a month. Adds the Study Engine and every study assistant. About 25 full studies a month. No preaching tools.
- **Minister** — $34.99 a month, 350 credits a month. Everything in Believer plus the Message Builder, My sermons, the Knowledge Base, voice profile, Topics & Ideas tools and Illustrations. About 40 sermon drafts a month.
- **Walk in Victory add-on** — +$5 a month and +50 credits, on Believer or Minister only. Every paid plan card has its own Walk in Victory switch, on by default.

A plan shows only what it can use: tools a plan does not include are hidden from the menus, not shown locked. If a member says a tool "disappeared", check their plan first.

## Trials
Believer and Minister each have a 7-day trial, once per person, with 75 trial credits and the plan's own tools. A card is required to start a trial (Stripe Checkout always collects one); if the trial ends with no card the subscription cancels. Free has no trial.

## Credits
Credits pay for the assistant's work. Looking things up (reading, Greek/Hebrew, cross-references, search) never costs credits. The live price list is the "Credit prices" entry (generated from the database). Typical costs: a full Study Engine study 6, a study assistant or Michael message 1, a Sermon Assistant message 3, a section rewrite 1, a sermon draft is priced by its length and context (credit units), read aloud 1, transcription 0.2 a minute.

The balance shows in the rail above the member's name and in the phone's top bar (the credit pill; hidden on Free and for the owner). It turns to a low warning at 20% of the monthly allowance (at least 5) and to empty at 0. Out of credits, a tool answers "out of credits" and the top-up dialog opens. My account → Usage lists what each action costs and what the member spent.

Plan credits reset each billing period. Trial credits are used first, then plan credits, then pack credits.

## Credit packs
One-time top-ups: 50 credits $9, 150 credits $24, 500 credits $69. They last 12 months and work with the tools the member's plan already includes — a pack never opens a tool the plan does not include, and packs cannot be bought on Free. Buy from the top-up dialog or My account.

## Limits that protect members
To stop runaway loops the server allows at most 20 paid actions a minute, 150 an hour and 600 a day per member; beyond that the tool answers "slow down" (429) for a short while. That is not a billing problem.

## Changing, cancelling, resuming
Your plan (/account/plan) is where a member moves up or down, adds or removes Walk in Victory, cancels or resumes. Moving up bills the prorated difference immediately and tops up credits at once. Moving down credits the difference against the next bill. Cancelling keeps the plan until the end of the period; Resume undoes a cancel before then. One subscription per member: a second checkout is refused. Card details and invoices are in the Stripe billing portal (Manage billing).

## Signing up for a paid plan
Signed out, choosing a paid plan goes to /checkout/<plan>: name and email, then Stripe, then /checkout/complete, which creates the confirmed account, attaches the subscription and grants the credits, then sign-in and onboarding. If the email already has an account the page asks them to sign in first. Signed in, the same button goes straight to Stripe.

## When payments are not switched on
Until Stripe keys and prices are set, plan buttons say payments are "coming soon" and the member's choice is saved for later. Billing questions in that state are expected.

## The own-key plan (invite only)
An admin can invite a member to bring their own Anthropic key: they pay a platform fee (Believer $7.49, Minister $17.49) and their own key pays for the writing tools. Read aloud and transcription use a 25-credit monthly allowance. A bad or exhausted key of theirs makes their calls fail; it never falls back to ours. Only invited members see "Own key" in My account.

## What support can and cannot do about billing
Support (and the AI Developer) can explain charges, credits and plans from the member's records. Refunds, credit grants, plan changes and subscription changes are done only by the owner. The AI Developer proposes them; it never does them.
