# The help desk and the AI Developer

## How a member asks for help
Every signed-in member has **Help** (/help): in the rail under My account, in the phone's More menu, and the "Report a problem" button on the Help page. A request has a type (Something isn't working, A question, Billing, My account, An idea, Other), a short subject, what happened, and up to three screenshots (images or PDF, 10 MB each). The app records automatically where they were (page and address), the screen size, browser, time zone and the app version, so they do not have to describe it.

Each request gets a number like MOS-00012. The member sees their own requests, each conversation, and replies there. A gold dot marks a request with a new reply. Members get an email when support replies (from admin@getministryos.com) with a link back to the conversation.

## Statuses
open → in progress → waiting on you (support asked a question) → resolved → closed. A member's reply to a resolved or waiting request reopens it.

## What the owner sees
Admin → Support: every ticket, filterable by status, type, priority and the AI Developer's state, with the conversation, internal notes (never shown to members), screenshots, the captured context, and the AI Developer's latest assessment. Replies, status, priority, assignment and resolve-with-summary are all there. The owner is emailed on every new ticket and every member reply (switchable).

## The AI Developer
Admin → AI Developer. It picks up new tickets on its own (every 2 minutes, only while switched on and only when a ticket is waiting), researches each one — this knowledge base, the reporter's own account and recent errors, app-wide error counts, past resolutions and, when a GitHub token is set, the source code — and writes an assessment: what the member wants, what is really happening, a reply to the member, and for real problems a proposed fix with files, steps, acceptance criteria and a ready Claude Code prompt.

Switches (all start off): **On** (pick up tickets by itself), **Send confident answers** (send replies to how-to and account questions without waiting, when confidence is high, or medium if chosen), the daily limit, attempts per ticket, minutes to wait before picking up a new ticket (so the member can finish adding detail), the model, and the email switches.

It never changes code, data, credits, plans or billing. Fixes wait for the owner: Approve (opens a GitHub issue when a token with issue access is set, and always gives the Claude Code prompt to paste), Reject, or Mark done. It never shares one member's information with another.

The owner can also ask it anything in the Ask tab ("why did MOS-00012's study fail?", "how do credit packs work?"). It proposes new knowledge-base entries when it had to work something out; they go live only when approved in the Knowledge tab.

## What it costs
Every call it makes is metered as the feature "ai_developer" (an owner cost, not charged to members). Each assessment shows its cost; Admin → API Costs shows the total.
