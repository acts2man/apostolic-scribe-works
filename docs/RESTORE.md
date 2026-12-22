# If something breaks: rolling back and restoring

Checked 2026-12-22. Production is the Supabase project `MinistryOS` (`bxsoxypoztuahqffutge`) and
the Netlify site `ministry-os` (getministryos.com).

## The site is broken after a release
Netlify → the site → Deploys → the last good deploy → **Publish deploy**. It takes seconds and
touches no data. Then revert the pull request on GitHub, or the next merge publishes the fault again.

## An edge function is broken
Redeploy the previous version from git (`supabase functions deploy <name>` from the last good
commit). Keep its `verify_jwt` setting from `supabase/config.toml`.

## Data was lost or damaged
Supabase → Database → Backups. There is one backup a day, kept 7 days; point-in-time recovery is
off, so up to 24 hours of work can be lost. A restore replaces the whole database, for everyone,
and the project is offline while it runs. For one member's rows, restore the backup to a **new**
project and copy only those rows back.

Backups do **not** hold files. The buckets `avatars`, `sermon-audio` and `support-attachments`
need their own copy.

## Rebuilding on a new project
`supabase/migrations/` alone does not rebuild the database: early tables, policies and triggers
were made in a dashboard and never written down. A replay stops partway (tested 2026-12-22).
Restore from a backup instead, then:

1. Deploy every function in `supabase/functions/`, each with its `verify_jwt`.
2. Set the function secrets: `ANTHROPIC_API_KEY`, `OPENAI_API_KEY`, `RESEND_API_KEY`,
   `SEND_EMAIL_HOOK_SECRET`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`,
   `STRIPE_PORTAL_CONFIGURATION`, and the `STRIPE_PRICE_*` and `STRIPE_TOPUP_PRICE_*` ids
   (`stripe-setup` prints them).
3. Vault: `ai_dev_scheduler_token`. Members' own API keys are encrypted with a key made from the
   service-role key, so on a new project they must save them again.
4. Auth: site URL, redirect list, the Send Email hook, minimum password length 8, leaked-password check.
5. Realtime on `ai_jobs`, `ai_job_sections`, `study_results`, `sermon_results`; the pg_cron jobs.
6. Netlify: `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `VITE_SUPABASE_PROJECT_ID`.
   Stripe: point the webhook at the new address.
7. Run `scripts/smoke/` (its README says how) before telling anyone it is back.
