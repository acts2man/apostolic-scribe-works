# Common problems and what to tell members

## "A tool is missing from my menu"
Menus show only what the plan includes. Free: Reader, notes, Verse Reference. Believer: + Study Engine and study assistants. Minister: + everything in Preach. Walk in Victory needs the add-on on a paid plan. A credit pack never opens a tool. Check reporter_account for the plan and add-on.

## "It says I'm out of credits" / "my credits went down"
Check the credit ledger in reporter_account: each paid action is a row with its feature. Plan credits reset each billing period; trial credits last 7 days; pack credits 12 months. A failed tool refunds its credits automatically (the ledger row gets refunded_at). Explain the cost list (My account → Usage). Grants and refunds are the owner's decision.

## "Slow down" or "too many requests"
The per-member rate limit (20 a minute, 150 an hour, 600 a day). Wait a minute. Not a billing issue.

## A study or sermon seems stuck
Study Engine sections appear one by one as each finishes; a full study takes about a minute. Sermon drafts run as background jobs. If progress never appears, the job may still finish: refresh the page. A job that failed shows in reporter_activity (jobs with status failed and an error message) and its credits are refunded. Repeated failures across members show in error_trends.

## Greek or Hebrew looks wrong
The Reader shows the dictionary form of each original word (e.g. ἀγαπάω), not the inflected form in that verse, with its Strong's number and short definition. That is by design. Red letters (the words of Jesus) are KJV only and appear only where the stored text matches exactly.

## Other translations fail to load
KJV comes from Ministry OS's own database. Other translations (ASV and the comparison view) are fetched from bible-api.com, which is rate-limited and sometimes down. Suggest trying again shortly or using the KJV.

## Pages look stuck on "Loading"
Usually a dropped connection or an old cached version. Refresh; sign out and in again. Browser errors are recorded automatically and appear in reporter_activity.

## Email did not arrive
Confirmation, password reset and support emails come from admin@getministryos.com. Check spam and promotions folders, and that the address on the account is right.

## The Lovable preview
The Lovable preview site points at an old database. Production is https://getministryos.com only. A member never uses the preview.
