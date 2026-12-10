# Migration Plan — Lovable Cloud → Troy's own Supabase project

Status: **DRAFT FOR DECISION. Nothing has been started.**
Written 2026-12-10. Author: Claude (session `01T4cDku`).

---

## 1. Why we're considering this

Today's incident made the cost of the current setup concrete. The Supabase project
behind this app is **Lovable Cloud** — provisioned and owned through Lovable — so a
Claude session has no direct database access. Every live fact (row counts, what
`pg_policies` actually contains, how many `voice_profiles` rows exist) has to be
obtained by asking Lovable to run it and relaying the answer back.

That indirection is what let a real defect survive three of my audits: I substituted
a regex over the source for a query against the database, because the query wasn't
available to me. Owning the Supabase project directly would remove that.

**Honest cost/benefit.** The benefit is real but narrower than it sounds: it removes
a verification bottleneck and gives you portability off Lovable. It does *not* by
itself make the app better, faster or cheaper, and the migration carries real risk
to live data. There is also a cheaper partial option (§8) worth considering first.

---

## 2. The risk that matters most

**Not all of your RLS policies exist in `supabase/migrations/`.**

This was established today: some policies were created through the Lovable dashboard
and were never written into a migration file. The live database has **200 policies
across 58 tables**; the migration files do not account for all of them.

So: **any migration that rebuilds the schema by replaying `supabase/migrations/`
would silently drop whatever is not written there.** On these tables, a missing
policy means every user's sermons, study notes and Victory records readable by
anyone with an account.

**Therefore the schema must be dumped from the live database** (`pg_dump --schema-only`,
which emits every policy as it actually exists), not reconstructed from the repo.
The repo migrations become history, not the source of truth.

This single point is the difference between a safe migration and a data breach.

---

## 3. What has to move

| # | Component | Notes / risk |
|---|---|---|
| 1 | **Schema** — 37+ tables, types, constraints, indexes | From `pg_dump --schema-only` on the live DB, not from the repo. |
| 2 | **RLS policies** — 200 across 58 tables | Included in the schema dump. Count must match exactly afterwards, per table. See §2. |
| 3 | **DB functions** — `has_role`, `match_knowledge_base`, `match_victory_checkins`, `match_victory_knowledge_base`, `handle_new_user`, `handle_new_user_subscription`, `update_updated_at_column` | All SECURITY DEFINER. Grants matter: `match_*` are granted to PUBLIC, and two edge functions call them as `authenticated`. Grants must be reproduced, not guessed. |
| 4 | **Triggers** — incl. the two `handle_new_user*` auth triggers | These hang off `auth.users`. They have to be recreated after auth data lands, or new signups break. |
| 5 | **Extensions** — `pgvector` especially | Must exist *before* restoring any embedding column. Confirm the same vector dimension (embeddings are `text-embedding-ada-002`, 1536). |
| 6 | **Table data** — large: `cross_references` 589,029 · `verses` 31,105 · `kjv_strongs` 31,102 · `lexicon` 14,197, plus all user data | Reference tables are big but regenerable; user data is not. Order matters for FKs. |
| 7 | **Auth users** | **The hard part — see §4.** |
| 8 | **Storage buckets** — `avatars` plus any audio/upload buckets | Objects *and* their storage RLS policies (6 of which still use bare `auth.uid()`). |
| 9 | **Edge functions** — 46 of them | Redeploy from the repo. These are in git, so this part is low-risk. |
| 10 | **Function secrets** — `ANTHROPIC_API_KEY`, `OPENAI_API_KEY`, Stripe keys | Must be set on the new project before any function is called. I never see these values; you set them. |
| 11 | **Frontend env** — `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` | Change in Lovable, and in `src/integrations/supabase/client.ts` if hardcoded anywhere (to be checked). |
| 12 | **Scheduled jobs / cron / realtime config**, if any | To be inventoried — I have not confirmed whether any exist. |

---

## 4. Auth users — the part that can silently ruin everything

Every user-owned table keys off `user_id`, which references `auth.users.id`.

**The UUIDs must be preserved exactly.** If users are recreated and get new ids,
every sermon, knowledge base entry, voice profile, study note and Victory record is
orphaned — the rows still exist but belong to nobody, and no filter will ever return
them. This is not recoverable by hand at any realistic scale.

Two approaches, in order of preference:

1. **Copy the `auth` schema as part of the dump.** Preserves ids *and* password
   hashes, so nobody has to reset a password. Supabase's auth schema is internal and
   can differ between projects, so this must be rehearsed on a throwaway project
   first (§5), never attempted directly on the real target.
2. **Recreate users via the Admin API with explicit ids.** The admin create-user
   endpoint accepts a specified `id`, which preserves the FK relationships, but
   **password hashes do not transfer** — every user would need a password reset.
   With two users that is a minor inconvenience; it would not be, later.

**Decide this before anything else**, because it determines whether the migration is
a dump/restore or a scripted rebuild.

---

## 5. Order of operations

**Rehearse the whole thing on a throwaway Supabase project first.** Not optional.
The rehearsal is where we find out whether the auth-schema copy works, and it costs
nothing but time.

1. **Inventory & freeze.** Dump schema + data + policy list from live. Record, as
   numbers to be matched later: policy count per table, row count per table, per-user
   row counts for `sermons` / `knowledge_base_entries` / `study_notes_v2` /
   `voice_profiles`, and the full user list with ids.
2. **Rehearsal** on a scratch project: restore, verify, throw away. Fix whatever broke.
3. **Create the real target project.** Enable `pgvector` first.
4. **Restore schema**, then confirm the policy count per table matches step 1 exactly.
   *Stop here if it doesn't.*
5. **Restore auth**, then confirm every user id is identical to step 1.
6. **Restore data**, reference tables first, then user data.
7. **Recreate triggers and grants**; test a signup end to end.
8. **Set function secrets**, then deploy all 46 edge functions.
9. **Point the frontend** at the new project (Lovable env + any hardcoded client).
10. **Verify** (§6) before announcing anything as done.
11. **Keep the Lovable Cloud project intact and untouched** for a cooling-off period
    — it is the rollback.

**Expect the app to be read-only or down during steps 4–9.** With two users that is
schedulable; pick a window when you are not preaching from it.

---

## 6. Verification — behavioural, not counts

Counts alone are what let today's bugs through. Required:

- [ ] Policy count per table matches the pre-migration snapshot, table by table.
- [ ] Every user id identical to the snapshot; `select count(*) from auth.users` matches.
- [ ] Row counts match per table **and per user** for the four user-owned tables above.
- [ ] **Sign in as the owner**: My Sermons, Notes, Knowledge Base, Voice Profile show
      only the owner's rows. `/admin/users` still lists both users.
- [ ] **Sign in as the second user**: sees only their own, and no admin surface at all.
- [ ] **Run one real Generate** and confirm the voice profile loads
      (`[VOICE REALIZATION] hasVoice=true`), not just that it returns text.
- [ ] One Victory check-in → embedding written → similarity search returns matches
      (proves pgvector + the `match_*` functions + their grants survived).
- [ ] Stripe: the customer portal opens and billing history loads.
- [ ] An avatar upload works, and the `avatars` bucket is not world-listable.
- [ ] `ai_usage_events` records a row (it never has — the migration is a good moment
      to close this and finally get a real cost figure).

---

## 7. Open questions — to verify, not assume

I don't know these and will not guess at them:

1. **Can Lovable point this project at an external Supabase?** Lovable has historically
   supported both its own Cloud and a user-supplied Supabase, but I have not confirmed
   it for this project in its current state. **This is the gating question** — if the
   answer is no, the migration means leaving Lovable's hosting too, which is a much
   larger decision. Ask Lovable directly before anything else.
2. **What credentials does Lovable Cloud expose to you?** A dump needs a direct
   Postgres connection string or the service-role key. If Lovable Cloud doesn't surface
   either, the dump has to be run from inside Lovable's own sandbox.
3. **Billing.** Your own Supabase project at this data size will likely need a paid
   plan. Worth pricing before committing.
4. **Does anything else point at the current project** — webhooks, Stripe endpoints,
   external integrations? Those URLs change.

---

## 8. The cheaper option, for comparison

If the goal is mainly *my* verification ability rather than ownership, there's a much
smaller change: give this session read access to the existing database — a service-role
key stored as a network secret, plus the project host added to the environment's
allowlist. That would have let me catch today's voice-profile bug in one query.

Trade-off, stated plainly: a service-role key bypasses RLS entirely, so it would let
this session read every row in your database, including the other user's content. The
migration is the better answer if you want both access *and* ownership; this one is
the answer if you want the bottleneck gone this week. It is also reversible in a way a
migration is not.

**My recommendation:** confirm the voice fix is working first, then answer §7.1 with
Lovable, then decide. Don't start a migration while a live quality issue is unconfirmed.

---

## 9. What I'd need from you

- The decision in §4 (preserve password hashes vs. accept resets).
- The answer to §7.1 from Lovable.
- A maintenance window for steps 4–9.
- Function secrets set on the new project by you. I don't need to see them, and
  shouldn't.
