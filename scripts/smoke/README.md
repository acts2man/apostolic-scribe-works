# Smoke tests and the synthetic monitor

Built on 2026-12-17 for the pre-launch test sweep. Every test here is safe to run
against production: none signs in, sends email, charges credits or leaves a row behind.

| Script | What it proves | How to run |
|---|---|---|
| `public-site.cjs` | Every public page (and the app pages a visitor can open as a guest) loads on a desktop and a phone with no crash, console error, failed request, broken image, missing heading, sideways scroll or retired product name; `/admin` turns a visitor away. | `node scripts/smoke/public-site.cjs [baseUrl]` (in the Claude cloud: `PW_CHROMIUM=/opt/pw-browsers/chromium SMOKE_IGNORE='bible-api\.com\|ERR_TUNNEL'`) |
| `server-guards.cjs` | All edge functions refuse a visitor (no key, public key); the `match_*` RPCs, storage buckets and the most sensitive tables give a visitor nothing. | `node scripts/smoke/server-guards.cjs` (`SMOKE_MEMBER_ID=<a real member id>` makes the RPC check stronger) |
| `db-tests.mjs` + `db-*.sql` | Credits (plan gating, 402, spend, refund, rate limit 429, webhook/pack/trial replay, ledger = balance, expiry, delete) and privacy (a new member sees and changes no other member's rows in any `user_id` table; a visitor sees none). Each file is one DO block that ends in an exception, so the test user is rolled back. | `SUPABASE_ACCESS_TOKEN=… node scripts/smoke/db-tests.mjs` (Claude cloud: `NODE_USE_ENV_PROXY=1`, token injected) |

`.github/workflows/synthetic-monitor.yml` runs `server-guards` every two hours and
`public-site` daily from GitHub. `db-tests` needs a Management API token, so it is
run by hand (or add `SUPABASE_ACCESS_TOKEN` as a repository secret and a job).

When you add a server function that a visitor may call on purpose, add it to
`PUBLIC_OK` in `server-guards.cjs`. When you add a user-owned table, the privacy test
covers it automatically.
