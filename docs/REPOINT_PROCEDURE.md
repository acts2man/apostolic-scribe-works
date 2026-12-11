# Repoint procedure — switching Ministry OS to MinistryOS (and back)

Written 2026-12-11. **EXECUTED AND VERIFIED 2026-12-11 07:12 UTC.**

## Outcome

Production at `https://getministryos.com` now runs on `MinistryOS`
(`bxsoxypoztuahqffutge`). Confirmed:

- Deployed bundle carries the new ref 6 times, the old ref **0** times, with the
  legacy JWT key.
- Owner signed in successfully — verified database-side: one live session created
  `2026-12-11 07:12:59 UTC` against MinistryOS, using the password that migrated.
- My Sermons shows **35** (his own, not all 96).
- `/admin/users` lists **both** users — his admin role survived.

### What actually unblocked it

The repoint could NOT be done through `.env`. Lovable's platform bot
(`gpt-engineer-app[bot]`) reverted it 90 seconds after merge, commit `c199156`,
because Lovable Cloud is still connected and the platform owns that file.

The site is hosted on **Netlify**, built from this repo, and **Netlify's environment
variables override the committed `.env`**. Tested before relying on it: with the old
values in `.env` and the new ones supplied as build env vars, the bundle contained
the new ref 6 times and the old ref 0 times. So the three values live in Netlify, and
Lovable's rewrite never reaches production.

### One failure on the way

First deploy failed at sign-in with `Failed to read the 'headers' property from
'RequestInit': String contains non ISO-8859-1 code point` — a stray non-Latin-1
character picked up pasting the anon key into Netlify. The key goes into an HTTP
header on every request. Fixed by re-copying the key with the dashboard's copy
button rather than selecting text by hand. Nothing to do with the database.


This is the only step in the migration that touches the live app. Everything before
it was copying; the app has been serving from Lovable Cloud the entire time.

**Target:** Supabase project `MinistryOS`, ref `bxsoxypoztuahqffutge`, us-east-2.
**Source (and rollback):** Lovable Cloud, ref `bhcshmgugozscdkxaqep`.

---

## 0. What the repoint actually changes

Three environment values the frontend reads, plus one hardcoded reference:

| Setting | Now | After |
|---|---|---|
| `VITE_SUPABASE_URL` | `https://bhcshmgugozscdkxaqep.supabase.co` | `https://bxsoxypoztuahqffutge.supabase.co` |
| `VITE_SUPABASE_PROJECT_ID` | `bhcshmgugozscdkxaqep` | `bxsoxypoztuahqffutge` |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | legacy anon JWT (`eyJ…`) | **MinistryOS legacy anon JWT (`eyJ…`)** |
| `src/pages/admin/AdminApiKeys.tsx:11` | `PROJECT_REF = "bhcshmgugozscdkxaqep"` | the new ref (dashboard link only) |

`src/integrations/supabase/client.ts` reads both values from the environment and
hardcodes nothing, so no change is needed there.

### ⚠ Use the LEGACY anon key, not the publishable key

MinistryOS has both:

- `anon` (type `legacy`) — a JWT beginning `eyJ…` ✅ **use this**
- `default` (type `publishable`) — begins `sb_publishable_…` ❌ **do not use yet**

31 of the 46 edge functions deployed with `verify_jwt = true` (Supabase's default;
they are not named in `config.toml`). The gateway accepts a JWT. The publishable key
is **not** a JWT, so those 31 calls would be rejected *before the function's own code
runs* — including `send-contact-email`, which the public contact form calls while
signed out.

The failure mode is nasty: no error in the function logs, because the request never
reaches the function. It would look like "the migration broke the app".

The app currently uses a legacy anon JWT, so using MinistryOS's legacy anon key keeps
behaviour identical.

---

## 1. Before you switch

1. **Decide the drift window.** MinistryOS is frozen at the moment of the export.
   Anything created in the app since then exists only in Lovable Cloud. Either:
   - do no real work in the app between the final export and the repoint, or
   - re-run the export (More → Database → Manage → Settings → Export data; once per
     24 h) and reload the changed tables immediately before switching.

   With two users this is minutes of work. Do not leave it for weeks unplanned.
2. **Pick a quiet window.** Not before a service, not before preaching from it.
3. **Tell Michael** he will be signed out and needs to log in again. His password is
   unchanged.
4. **Confirm Lovable Cloud is still enabled.** It is the rollback. Never use
   More → Database → Manage → Settings → **Remove** — that permanently destroys the
   database, its backups, the accounts, storage and functions, and the exports live
   inside it.
5. **Turn on Point-in-Time Recovery** on MinistryOS (PLATFORM → Backups). Once the
   app is writing there, it holds data that exists nowhere else.

---

## 2. The switch

1. Change the three `VITE_*` values (Lovable's environment settings, and `.env`).
2. Update `AdminApiKeys.tsx:11` to the new ref — cosmetic, but otherwise the admin
   page links to the wrong project's settings.
3. Redeploy / publish the frontend.
4. Hard-refresh the browser. Both users will be signed out.

**If Lovable offers a built-in "connect your own Supabase" flow, prefer it** — it may
rewire more than these values. Lovable could not confirm whether that exists for a
project with Cloud enabled, so if it does not, the manual change above is the path.

---

## 3. Verify immediately after — in this order

Stop and roll back if any of the first three fail.

- [ ] **Sign in as Troy.** If login fails, the auth data or the key is wrong → roll back.
- [ ] **My Sermons shows 35**, and they are yours — not 96, not Michael's.
- [ ] **`/admin/users` lists both users.** If it shows one, the admin role or the
      policies did not come across.
- [ ] Knowledge Base shows **25** entries; Notes shows **4**.
- [ ] Avatar image loads (proves public storage + correct paths).
- [ ] Victory PIN unlocks (proves `victory_pin_credentials` and the service-role path).
- [ ] **Run one Generate.** Watch for: progress appearing live (realtime), the job
      completing (async pipeline + 400 s wall clock), and `hasVoice=true` in the
      `generate-sermon` logs (the voice profile loading — still never confirmed since
      the fix).
- [ ] One Study Engine run (proves embeddings + the `match_*` functions + their grants).
- [ ] Submit the contact form while signed out (proves the 31 `verify_jwt = true`
      functions accept the legacy anon key — the risk in §0).
- [ ] Sign in as Michael: he sees **61** sermons, **146** KB entries, and **no admin
      surface at all**.

---

## 4. Rollback

**Rollback is changing the same values back.** Nothing else.

1. Restore the three `VITE_*` values to the `bhcshmgugozscdkxaqep` set.
2. Revert `AdminApiKeys.tsx:11`.
3. Redeploy. Hard-refresh. Sign in again.

Time to execute: about as long as a deploy takes.

**The one thing rollback does not undo:** anything created while the app was pointed
at MinistryOS stays in MinistryOS. Rolling back after a day of real work means that
day exists only in the new database. So verify quickly (§3) and decide fast — a
rollback in the first hour costs nothing; a rollback a week later means merging two
divergent databases by hand.

Keep Lovable Cloud enabled for at least a few weeks of normal use after the switch.

---

## 5. After it sticks

- Revoke the Supabase personal access token (`SB_ACCESS_TOKEN` in Lovable). It was
  scoped to 7 days and to this one project; revoke it sooner.
- Remove `TARGET_DATABASE_URL` and `TARGET_SERVICE_ROLE_KEY` from Lovable's secrets —
  they are full write access to your live database and the migration is over.
- Retire the old Anthropic and OpenAI keys **only once Lovable Cloud is no longer a
  rollback you intend to use** — they are what keeps it working.
- `ai_usage_events` has still never recorded a row. The first generation on MinistryOS
  is the moment to confirm cost tracking finally works.
- **Stripe** is unconfigured on MinistryOS and no live billing exists (both
  subscriptions are comped, no Stripe customer ids). Set it up with your own Stripe
  account before charging anyone.
- **Legacy API keys retire in early 2027.** To move to publishable keys, the 31
  functions not named in `config.toml` need `verify_jwt = false` added and a redeploy.
  Not urgent; do not leave it until 2027.
