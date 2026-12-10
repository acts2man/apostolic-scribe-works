# Migration Plan — Lovable Cloud → Troy's own Supabase project

Status: **IN PROGRESS.** Target project created and prepared; waiting on the owner's
Lovable export. Revision 2, written 2026-12-10 against a measured inventory of the
live database rather than against this repo.

**Target project:** `MinistryOS`, ref `bxsoxypoztuahqffutge`, us-east-2, Postgres
17.12, pgvector 0.8.2 installed in the `extensions` schema to match the source (whose
embedding columns are typed `extensions.vector(768)` — installing it elsewhere would
break the schema restore). Confirmed empty: 0 public tables, 0 auth users.

**Auth decision made:** preserve password hashes via Lovable's built-in export. So
the export is the critical artifact, and the two UUIDs in §3 must survive exactly.

---

## 1. What changed since revision 1

Revision 1 was written from the repo and from CLAUDE.md. Both were wrong in ways
that mattered, so the numbers below come from querying the live database:

| Claim in rev 1 / CLAUDE.md | Measured reality |
|---|---|
| `knowledge_base_entries` = 27, "Troy's corpus" | **171 rows — only 25 are Troy's.** 146 belong to the second user |
| `sermons` = 15+ | **96** — 35 Troy's, 61 the second user's |
| Embeddings = `text-embedding-ada-002`, 1536-dim | **`text-embedding-3-small` at 768 dimensions.** All three embedding columns are `vector(768)` |
| "Reference tables are regenerable" | **Unverified.** Provenance of the four Bible tables is unknown, and `words` has only 17 rows, which looks partial |
| Whole DB assumed large | **239 MB total** — small enough to copy wholesale |

A side note with real consequences: **146 of the 171 knowledge base entries belong to
the second user.** That is what the unfiltered read was feeding into generation. The
voice-training context wasn't lightly contaminated; it was mostly somebody else's
preaching.

---

## 2. The good news, and it reshapes the whole job

**Lovable's sandbox can reach an arbitrary external Postgres.** TCP to the Supabase
poolers on 5432 and 6543 is open, and HTTPS to `api.supabase.com` answers. Verified,
not assumed.

So the data can go **source → target directly**, with no dump files changing hands,
no 239 MB download, and no private sermon content or password hashes passing through
git or this chat. That removes the privacy problem in revision 1 entirely.

**And the app has no runtime dependency on Lovable.** No edge function uses
`LOVABLE_API_KEY`, and none call a Lovable AI gateway — Anthropic and OpenAI are
called directly. So nothing in generation breaks by leaving Lovable Cloud. That key
is an unused leftover.

**Division of labour that actually fits the constraints:**

| Who | Does what | Why |
|---|---|---|
| **Lovable** | Extracts and loads | Its sandbox is the only thing with read access to Lovable Cloud, and it can reach the target directly |
| **Claude** | Writes the scripts, verifies the result | Has direct SQL access to Troy's own Supabase account — can query `pg_policies`, row counts and per-user counts against the live target |
| **Troy** | Approves the project, runs the built-in export, sets the 11 secrets | The export and the secrets are his to hold; Claude should not see them |

---

## 3. The one thing only the built-in export can do

Lovable's sandbox connects as `sandbox_exec`, which can read past RLS on every app
table **but cannot read `auth.users`** ("permission denied"). So it cannot copy your
accounts.

The only route that carries accounts **with password hashes intact** is Lovable's own
export: **More → Database → Manage → Settings → Export data**. It produces a
PostgreSQL `.backup` archive, lands in **More → Storage**, and can be run once every
24 hours. It contains schema, data and users with hashes. It does **not** contain
storage files, function code, secrets or auth settings.

**Why this matters more than anything else in this document:** every user-owned table
keys off `auth.users.id`. If the accounts are recreated with new ids, every sermon,
knowledge base entry, study note, voice profile and Victory record is orphaned — the
rows survive but belong to nobody, and no filter will ever return them. Not
recoverable by hand.

The two ids that must survive exactly:

```
69558ec4-5821-4f48-8f80-a28cc57f7a58   Troy (admin)
ff0b42bc-f131-4b0e-95a8-76489aa63836   second user
```

Either the export carries them (preferred — nobody resets a password), or they're
recreated via the Admin API with explicit ids and both users reset their passwords.
With two users the reset is a minor inconvenience, and it is the safer fallback.

Both users will be signed out regardless: the new project has a different JWT secret,
so existing sessions die.

---

## 4. Measured inventory

**Database: 239 MB.** 58 tables with policies, 207 policies (200 public + 7 storage).

**Bulk (reference data):** `cross_references` 589,029 · `verses` 31,105 ·
`kjv_strongs` 31,102 · `lexicon` 14,197 · `ai_job_sections` 1,629

**Everything else is small.** Irreplaceable, and wider than revision 1 claimed:

| Table | Rows | Why it matters |
|---|---|---|
| `knowledge_base_entries` | 171 | Voice corpus. 147 have embeddings |
| `sermons` / `sermon_results` | 96 / 129 | The actual work product |
| `correction_memory` | 83 | The learning loop — every future generation reads it |
| `study_notes_v2` / `study_entries` / `study_results` | 45 / 65 / 96 | Study work |
| `phrasebook_v2` | 103 | Written voice content |
| `workspace_sessions` | 203 | In-progress session state |
| `benchmark_library` | 35 | Gold-standard examples |
| `formation_snapshots` | 33 | Voice formation history |
| `victory_*` | 1–15 each | Private spiritual journal content |
| `victory_pin_credentials` | 1 | Lose it → Troy resets his Victory PIN |
| `user_roles` | 1 | **Troy's admin access.** Lose it and the dashboard locks him out |
| `subscriptions` | 2 | Stripe customer ids |
| `voice_profiles` / `voice_preferences` | 2 / 2 | The voice DNA |

**Extensions:** `vector` 0.8.0, `pgcrypto`, `uuid-ossp`, `pg_stat_statements`,
`supabase_vault`, `plpgsql`. No `pg_cron`, no `pg_net`.

**Functions:** 7 in public, 6 SECURITY DEFINER. All grant EXECUTE to PUBLIC, anon,
authenticated and service_role. **Keep the PUBLIC grant** — `generate-sermon` and
`context-interpreter` call `match_*` as `authenticated`, and the `COALESCE(auth.uid(),
p_user_id)` filter is what makes it safe. Revoking is the trap documented in CLAUDE.md.

**Triggers:** 2 on `auth.users` (`on_auth_user_created`,
`on_auth_user_created_subscription`) + 31 `updated_at` triggers.

**Storage:** `avatars` (public, 2 files, 135 KB) · `sermon-audio` (private, 2 files,
168 KB) + 7 storage policies. Trivial to move; easy to forget.

**Realtime:** enabled on `ai_jobs`, `ai_job_sections`, `study_results`,
`sermon_results`. **Re-enable these or generation progress stops appearing** — jobs
will look stuck while actually working.

**Secrets:** 11 to re-add by hand (`LOVABLE_API_KEY` is the 12th and is not needed).

---

## 5. Schema: dump it, never replay the migrations

Some policies were created in the Lovable dashboard and were never written into
`supabase/migrations/`. A rebuild from those files would silently drop whatever isn't
there — and on these tables a missing policy means every user's sermons readable by
anyone with an account.

**The schema comes from `pg_dump --schema-only` against the live database.** The repo
migrations are history, not the source of truth. Verification is a policy count per
table, matched against the pre-migration snapshot, table by table.

---

## 6. Order of operations

Rehearse on a throwaway project first. The rehearsal is where we learn whether the
`.backup` restores cleanly, and it costs nothing but time.

1. **Snapshot the source.** Per-table row counts, per-user counts for the four
   user-owned tables, policy count per table, the two user ids. This is the
   acceptance criteria — capture it before touching anything.
2. ~~**Create the target project**, `pgvector` enabled first.~~ **DONE** — see the
   header. pgvector installed in `extensions` to match the source.
3. **Rehearsal** on a scratch project: restore the `.backup`, see what breaks, fix the
   procedure, destroy the scratch project.
4. **Restore auth first.** Confirm both ids match §3 exactly. **Stop if they don't.**
5. **Restore schema.** Confirm the policy count per table matches step 1. **Stop if
   it doesn't.**
6. **Load data** in FK order — `ai_jobs` before `sermon_results` and `study_results`;
   everything after auth.
7. **Recreate the two auth triggers**; test a signup end to end.
8. **Re-enable realtime** on the four tables.
9. **Copy the 4 storage objects** and their 7 policies.
10. **Troy sets the 11 secrets**, then deploy all 46 edge functions.
11. **Repoint the frontend** (see §7 — this is the unknown).
12. **Verify** (§8) before calling anything done.
13. **Leave Lovable Cloud running and untouched** for a cooling-off period. It is the
    rollback.

**Never use More → Database → Manage → Settings → Remove.** That permanently deletes
the database, its backups, the user accounts, storage and deployed functions, and it
cannot be undone. Nothing in this plan requires it.

---

## 7. The remaining unknown

**Can this Lovable project be pointed at an external Supabase while Cloud is still
enabled?** Lovable's docs describe migrating off Cloud as a developer-led process —
copy everything, prove it, then repoint — but the mechanics of that final repoint
could not be confirmed. Lovable's own answer was "unknown."

Nothing gets destroyed by *copying*, so steps 1–10 are safe to do regardless. Worth
resolving before step 11, by asking in the Lovable project chat and reading its
"Move your backend to another provider" page.

---

## 8. Verification — behavioural, not counts

Counts alone are what let this week's bugs through.

- [ ] Both user ids identical to §3; `auth.users` count = 2
- [ ] Policy count per table matches the step-1 snapshot, table by table
- [ ] Row counts match per table **and per user** for `sermons`,
      `knowledge_base_entries`, `study_notes_v2`, `voice_profiles`
- [ ] `user_roles` has Troy's admin row — `/admin` still reachable
- [ ] **Signed in as Troy:** My Sermons, Notes, Knowledge Base, Voice Profile show
      only his rows; `/admin/users` lists both users
- [ ] **Signed in as the second user:** only their own rows, no admin surface
- [ ] One real **Generate**: `[VOICE REALIZATION] hasVoice=true`, and the job's
      progress appears live (proves realtime came back)
- [ ] One Victory check-in → embedding written at **768 dims** → similarity search
      returns matches (proves pgvector + `match_*` + the PUBLIC grants survived)
- [ ] Victory PIN still unlocks
- [ ] Stripe customer portal opens; billing history loads
- [ ] Avatar upload works; `avatars` bucket still not world-listable
- [ ] `ai_usage_events` records a row — it never has, and this is the moment to close it

---

## 9. Current state and the one thing outstanding

**Decided and done:**

1. Target project created as `MinistryOS` / `bxsoxypoztuahqffutge` (owner approved the
   Pro-plan cost), pgvector installed to match the source.
2. Auth: **preserve password hashes** via Lovable's built-in export. Nobody resets a
   password; the Admin-API fallback in §3 is no longer needed unless the export fails
   to restore during rehearsal.

**Outstanding — owner only:** run the export in Lovable
(More → Database → Manage → Settings → Export data; archive lands in More → Storage,
once per 24 hours). Lovable's DB login cannot read `auth.users`, so no automated route
can substitute for this.

Once it exists, Lovable restores it directly into `bxsoxypoztuahqffutge` over Postgres
— nothing passes through the owner, Claude, or git — and Claude verifies §8 against
the live target.

**Do not** use More → Database → Manage → Settings → **Remove**. It permanently
destroys the database, backups, accounts, storage and functions. Lovable Cloud stays
running as the rollback until MinistryOS passes §8.
