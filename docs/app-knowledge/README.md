# The Ministry OS knowledge base

This folder is the "how the whole app works" knowledge that the **AI Developer** (Admin → AI Developer)
searches before it answers a help-desk ticket or an admin's question.

`scripts/sync-app-knowledge.mjs` loads it into the `app_knowledge` table together with:

- every `## ` section of `CLAUDE.md` (area `engineering`),
- the Getting started guides (`StudyGettingStarted.tsx`, `lib/messageBuilderGuideContent.ts`, `lib/victoryGuideContent.ts`),
- the first-visit tours (`components/tour/tours.ts`) — what each screen's controls do,
- a code index built from the repository (routes, pages, hooks, edge functions and their header comments),
- live reference rows from the database (plans, credit prices, credit settings, the table list).

Each file here becomes one entry per `## ` section (slug `repo/<file>#<heading>`).

**Keep it current.** Any change that alters what a member sees or how a feature behaves updates the
matching file here (or CLAUDE.md) in the same PR, then runs:

```
NODE_USE_ENV_PROXY=1 node scripts/sync-app-knowledge.mjs   # in a Claude cloud session (the proxy adds the token)
SUPABASE_ACCESS_TOKEN=… node scripts/sync-app-knowledge.mjs   # anywhere else
```

The sync replaces only rows it owns (sources `repo`, `engineering`, `code_index`). Entries an admin wrote
(`admin`) and approved proposals from the AI Developer (`learned`) are never touched.

Write for a reader who has never seen the app: what the thing is, where it is, what it costs, what can go
wrong and what to tell a member. Never put a member's personal details here.
