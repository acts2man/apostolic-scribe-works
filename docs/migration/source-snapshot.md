# Source snapshot — Lovable Cloud database (acceptance baseline)

Captured 2026-12-10 23:26 UTC from the live source database. Counts and identifiers only — no row content.

## 10. Postgres version

`PostgreSQL 17.6 on aarch64-unknown-linux-gnu, compiled by gcc (GCC) 15.2.0, 64-bit`

## 1. Public tables — exact row counts (count(*))

| table | rows |
|---|---|
| adaptive_profiles | 0 |
| ai_job_sections | 1629 |
| ai_jobs | 249 |
| ai_usage_events | 0 |
| benchmark_library | 35 |
| context_usage_log | 0 |
| contrastive_pairs | 8 |
| correction_memory | 83 |
| cross_references | 589029 |
| daily_checkins | 0 |
| engagement_streaks | 0 |
| entry_sections | 0 |
| formation_snapshots | 33 |
| interlinear_cache | 0 |
| kjv_strongs | 31102 |
| knowledge_base_entries | 171 |
| lexicon | 14197 |
| live_sessions | 0 |
| message_builder_guide_sections | 0 |
| notes | 0 |
| output_evaluations | 0 |
| phrasebook_v2 | 103 |
| profiles | 2 |
| sermon_results | 129 |
| sermon_versions | 1 |
| sermons | 96 |
| spiritual_profiles | 0 |
| study_entries | 65 |
| study_notes | 3 |
| study_notes_v2 | 45 |
| study_results | 96 |
| study_to_message_queue | 18 |
| subscriptions | 2 |
| system_audits | 20 |
| user_roles | 1 |
| verses | 31105 |
| victory_area_activity | 2 |
| victory_area_plans | 5 |
| victory_area_teachings | 5 |
| victory_battles | 1 |
| victory_checkins | 1 |
| victory_entries | 15 |
| victory_guide_sections | 0 |
| victory_journal | 0 |
| victory_knowledge_base | 1 |
| victory_pin_credentials | 1 |
| victory_prayers | 0 |
| victory_profiles | 1 |
| victory_responses | 0 |
| victory_teachings | 8 |
| voice_directions | 0 |
| voice_evaluations | 3 |
| voice_feedback | 0 |
| voice_gap_profiles | 0 |
| voice_preferences | 2 |
| voice_profiles | 2 |
| weekly_focus | 0 |
| words | 17 |
| workspace_sessions | 203 |
| **tables** | **59** |

## 2. Policies per table (pg_policies)

| schema | table | policies |
|---|---|---|
| public | adaptive_profiles | 4 |
| public | ai_job_sections | 4 |
| public | ai_jobs | 5 |
| public | ai_usage_events | 2 |
| public | benchmark_library | 4 |
| public | context_usage_log | 3 |
| public | contrastive_pairs | 4 |
| public | correction_memory | 4 |
| public | cross_references | 1 |
| public | daily_checkins | 4 |
| public | engagement_streaks | 3 |
| public | entry_sections | 4 |
| public | formation_snapshots | 4 |
| public | interlinear_cache | 1 |
| public | kjv_strongs | 1 |
| public | knowledge_base_entries | 5 |
| public | lexicon | 1 |
| public | live_sessions | 4 |
| public | message_builder_guide_sections | 4 |
| public | notes | 4 |
| public | output_evaluations | 2 |
| public | phrasebook_v2 | 4 |
| public | profiles | 4 |
| public | sermon_results | 4 |
| public | sermon_versions | 3 |
| public | sermons | 5 |
| public | spiritual_profiles | 4 |
| public | study_entries | 4 |
| public | study_notes | 4 |
| public | study_notes_v2 | 5 |
| public | study_results | 4 |
| public | study_to_message_queue | 4 |
| public | subscriptions | 4 |
| public | system_audits | 3 |
| public | user_roles | 2 |
| public | verses | 1 |
| public | victory_area_activity | 1 |
| public | victory_area_plans | 1 |
| public | victory_area_teachings | 4 |
| public | victory_battles | 4 |
| public | victory_checkins | 4 |
| public | victory_entries | 4 |
| public | victory_guide_sections | 4 |
| public | victory_journal | 4 |
| public | victory_knowledge_base | 4 |
| public | victory_prayers | 4 |
| public | victory_profiles | 4 |
| public | victory_responses | 4 |
| public | victory_teachings | 3 |
| public | voice_directions | 4 |
| public | voice_evaluations | 3 |
| public | voice_feedback | 3 |
| public | voice_gap_profiles | 4 |
| public | voice_preferences | 4 |
| public | voice_profiles | 5 |
| public | weekly_focus | 4 |
| public | words | 1 |
| public | workspace_sessions | 4 |
| storage | objects | 7 |

Totals: public 200, storage 7, all 207. Public tables with RLS enabled and zero policies: victory_pin_credentials.

## 3. Per-user row counts

| table | user_id | rows |
|---|---|---|
| sermons | 69558ec4-5821-4f48-8f80-a28cc57f7a58 | 35 |
| sermons | ff0b42bc-f131-4b0e-95a8-76489aa63836 | 61 |
| knowledge_base_entries | 69558ec4-5821-4f48-8f80-a28cc57f7a58 | 25 |
| knowledge_base_entries | ff0b42bc-f131-4b0e-95a8-76489aa63836 | 146 |
| study_notes_v2 | 69558ec4-5821-4f48-8f80-a28cc57f7a58 | 4 |
| study_notes_v2 | ff0b42bc-f131-4b0e-95a8-76489aa63836 | 41 |
| voice_profiles | 69558ec4-5821-4f48-8f80-a28cc57f7a58 | 1 |
| voice_profiles | ff0b42bc-f131-4b0e-95a8-76489aa63836 | 1 |
| user_roles | 69558ec4-5821-4f48-8f80-a28cc57f7a58 | 1 |
| subscriptions | 69558ec4-5821-4f48-8f80-a28cc57f7a58 | 1 |
| subscriptions | ff0b42bc-f131-4b0e-95a8-76489aa63836 | 1 |
| victory_checkins | 69558ec4-5821-4f48-8f80-a28cc57f7a58 | 1 |
| correction_memory | 69558ec4-5821-4f48-8f80-a28cc57f7a58 | 83 |

## 4. Extensions

| extension | version | schema |
|---|---|---|
| pg_stat_statements | 1.11 | extensions |
| pgcrypto | 1.3 | extensions |
| plpgsql | 1.0 | pg_catalog |
| supabase_vault | 0.3.1 | vault |
| uuid-ossp | 1.1 | extensions |
| vector | 0.8.0 | extensions |

Embedding columns: victory_checkins.embedding extensions.vector(768), knowledge_base_entries.embedding extensions.vector(768), victory_knowledge_base.embedding extensions.vector(768)

## 5. Public functions

| function | SECURITY DEFINER | grants (proacl) |
|---|---|---|
| handle_new_user() | true | `{=X/postgres,postgres=X/postgres,anon=X/postgres,authenticated=X/postgres,service_role=X/postgres}` |
| handle_new_user_subscription() | true | `{=X/postgres,postgres=X/postgres,anon=X/postgres,authenticated=X/postgres,service_role=X/postgres}` |
| has_role(_user_id uuid, _role text) | true | `{=X/postgres,postgres=X/postgres,anon=X/postgres,authenticated=X/postgres,service_role=X/postgres}` |
| match_knowledge_base(query_embedding extensions.vector, match_threshold double precision, match_count integer, p_user_id uuid) | true | `{=X/postgres,postgres=X/postgres,anon=X/postgres,authenticated=X/postgres,service_role=X/postgres}` |
| match_victory_checkins(query_embedding extensions.vector, match_threshold double precision, match_count integer, p_user_id uuid) | true | `{=X/postgres,postgres=X/postgres,anon=X/postgres,authenticated=X/postgres,service_role=X/postgres}` |
| match_victory_knowledge_base(query_embedding extensions.vector, match_threshold double precision, match_count integer, p_user_id uuid) | true | `{=X/postgres,postgres=X/postgres,anon=X/postgres,authenticated=X/postgres,service_role=X/postgres}` |
| update_updated_at_column() | false | `{=X/postgres,postgres=X/postgres,anon=X/postgres,authenticated=X/postgres,service_role=X/postgres}` |

The leading `=X/postgres` entry is the PUBLIC grant. It is expected; the `match_*` functions are protected by their `COALESCE(auth.uid(), p_user_id)` filter, not by grants.

## 6. Triggers

| table | trigger | timing / event | function |
|---|---|---|---|
| auth.users | on_auth_user_created | AFTER INSERT | handle_new_user |
| auth.users | on_auth_user_created_subscription | AFTER INSERT | handle_new_user_subscription |
| public.adaptive_profiles | update_adaptive_profiles_updated_at | BEFORE UPDATE | update_updated_at_column |
| public.ai_job_sections | update_ai_job_sections_updated_at | BEFORE UPDATE | update_updated_at_column |
| public.ai_jobs | update_ai_jobs_updated_at | BEFORE UPDATE | update_updated_at_column |
| public.contrastive_pairs | update_contrastive_pairs_updated_at | BEFORE UPDATE | update_updated_at_column |
| public.engagement_streaks | update_engagement_streaks_updated_at | BEFORE UPDATE | update_updated_at_column |
| public.formation_snapshots | update_formation_snapshots_updated_at | BEFORE UPDATE | update_updated_at_column |
| public.knowledge_base_entries | update_kb_entries_updated_at | BEFORE UPDATE | update_updated_at_column |
| public.live_sessions | update_live_sessions_updated_at | BEFORE UPDATE | update_updated_at_column |
| public.message_builder_guide_sections | update_message_builder_guide_sections_updated_at | BEFORE UPDATE | update_updated_at_column |
| public.notes | update_notes_updated_at | BEFORE UPDATE | update_updated_at_column |
| public.profiles | update_profiles_updated_at | BEFORE UPDATE | update_updated_at_column |
| public.sermon_results | update_sermon_results_updated_at | BEFORE UPDATE | update_updated_at_column |
| public.sermons | update_sermons_updated_at | BEFORE UPDATE | update_updated_at_column |
| public.spiritual_profiles | update_spiritual_profiles_updated_at | BEFORE UPDATE | update_updated_at_column |
| public.study_entries | update_study_entries_updated_at | BEFORE UPDATE | update_updated_at_column |
| public.study_notes | update_study_notes_updated_at | BEFORE UPDATE | update_updated_at_column |
| public.study_notes_v2 | update_study_notes_v2_updated_at | BEFORE UPDATE | update_updated_at_column |
| public.study_results | update_study_results_updated_at | BEFORE UPDATE | update_updated_at_column |
| public.subscriptions | update_subscriptions_updated_at | BEFORE UPDATE | update_updated_at_column |
| public.victory_area_plans | update_victory_area_plans_updated_at | BEFORE UPDATE | update_updated_at_column |
| public.victory_area_teachings | update_victory_area_teachings_updated_at | BEFORE UPDATE | update_updated_at_column |
| public.victory_battles | update_victory_battles_updated_at | BEFORE UPDATE | update_updated_at_column |
| public.victory_guide_sections | update_victory_guide_sections_updated_at | BEFORE UPDATE | update_updated_at_column |
| public.victory_journal | update_victory_journal_updated_at | BEFORE UPDATE | update_updated_at_column |
| public.victory_knowledge_base | update_victory_knowledge_base_updated_at | BEFORE UPDATE | update_updated_at_column |
| public.victory_pin_credentials | update_victory_pin_credentials_updated_at | BEFORE UPDATE | update_updated_at_column |
| public.victory_profiles | update_victory_profiles_updated_at | BEFORE UPDATE | update_updated_at_column |
| public.voice_directions | update_voice_directions_updated_at | BEFORE UPDATE | update_updated_at_column |
| public.voice_gap_profiles | update_voice_gap_profiles_updated_at | BEFORE UPDATE | update_updated_at_column |
| public.voice_preferences | update_voice_preferences_updated_at | BEFORE UPDATE | update_updated_at_column |
| public.voice_profiles | update_voice_profiles_updated_at | BEFORE UPDATE | update_updated_at_column |
| public.workspace_sessions | update_workspace_sessions_updated_at | BEFORE UPDATE | update_updated_at_column |

Public triggers: 32.

## 7. Storage buckets

| bucket | public | objects | bytes |
|---|---|---|---|
| avatars | true | 2 | 134961 |
| database_export_10_12_26 | false | 1 | 29950333 |
| sermon-audio | false | 2 | 167710 |

`database_export_10_12_26` holds the export itself and is not app data; it does not need to exist in the target.

## 8. Realtime publications

- supabase_realtime: public.ai_job_sections
- supabase_realtime: public.ai_jobs
- supabase_realtime: public.sermon_results
- supabase_realtime: public.study_results
- supabase_realtime_messages_publication: realtime.messages

## 9. auth.users

- Users: 2 (both with a password set); identities: 2 (email)
- `69558ec4-5821-4f48-8f80-a28cc57f7a58` — owner, admin
- `ff0b42bc-f131-4b0e-95a8-76489aa63836`

## Export archive this snapshot pairs with

- `database_export_10_12_26/apostolic-scribe-works_261210.backup`, 29,950,333 bytes, pg_dump custom format (zstd), created 2026-12-10 23:10:57 UTC, dumped from 17.6 by pg_dump 18.7, 1,449 TOC entries.

## Corrections to this snapshot (verified 2026-12-10, post schema-restore)

Two numbers originally recorded here were counts of **archive TOC entries**, not of
database objects, and were wrong:

| Field | Was | Actual (both source and target) |
|---|---|---|
| Indexes in `public` | 56 | **134** — the 56 counted archive entries and omitted constraint-backed indexes |
| Foreign keys in `public` | 53 | **23** — the 53 counted FKs across the whole archive, including auth (24) and storage (6) |

Both match exactly between source and target; only the baseline figures were wrong.
Verified independently against the target with direct SQL, not taken from a report.

### Grant drift found and corrected

`victory_pin_credentials`: the source grants only `postgres` and `service_role`. The
target additionally granted `anon` and `authenticated` from Supabase's default
privileges. RLS is on with zero policies there (deliberate — the table is written only
by the victory-pin edge function with the service role), so access was already denied
in practice, but the grant was wider than the source on the table guarding the Victory
PIN. Revoked in migration `match_source_grants_victory_pin_credentials`; the target now
reads `{postgres=arwdDxtm/postgres,service_role=arwdDxtm/postgres}`, matching the source.

---

## Data load into MinistryOS — VERIFIED COMPLETE (2026-12-11)

Target `bxsoxypoztuahqffutge`. All figures below verified by me with direct SQL
against the target, not taken from a report.

| Check | Result |
|---|---|
| Rows loaded | **668,489** across 59 tables |
| Row count per table vs source | **all 59 match**, re-counted against the live source at load time |
| Per-user counts | **match** — sermons 35/61, knowledge_base_entries 25/146, study_notes_v2 4/41, voice_profiles 1/1, subscriptions 1/1, user_roles 1/–, correction_memory 83/– |
| auth.users | 2, both original UUIDs, 60-char bcrypt hashes, original created_at |
| auth.identities | 2, both email, each bound to a real user |
| auth.users triggers | 2, created AFTER the auth rows — `profiles` and `subscriptions` still 2 each, not 4 |
| Realtime | exactly `ai_jobs`, `ai_job_sections`, `study_results`, `sermon_results` |
| Foreign keys | 23, **0 unvalidated** |
| Orphans | 0 across all 49 `user_id` columns (35 of which have no declared FK) |
| Sequences | only `kjv_strongs_id_seq`; last_value 269,879 > max id 207,675 |
| Embeddings | 147/147 at `vector_dims` 768; victory_checkins 1/1 |

Content integrity, not just counts:

- owner's `preaching_mind` JSONB: 7 keys populated
- 35/35 of the owner's sermons have substantive `content`
- 25/25 of the owner's knowledge base entries have substantive `content`
- 83 `correction_memory` rows still `active = true`
- `kjv_strongs` spans all 66 books
- Victory PIN credential present

### What `--disable-triggers` taught us (twice)

It cannot suspend Postgres's internal RI triggers without superuser, which
`postgres` on Supabase is not. Both load failures came from this: FK checks stayed
on and four tables loaded before their parents. A rejected COPY loads nothing, so
there were no partial tables — and every row that did load was validated against
its parent as it landed, which is stricter than the procedure intended. The fix
both times was a narrow reload in dependency order with FK checks ON, never a wipe.

### Still outstanding

- The 4 storage files (avatars 2 / 134,961 bytes, sermon-audio 2 / 167,710 bytes).
  Needs `TARGET_SERVICE_ROLE_KEY` in Lovable Secrets — they cannot move over a
  Postgres connection.
- The 11 edge-function secrets, deploying the 46 functions, auth settings, and
  repointing the frontend (§7 of MIGRATION_PLAN.md — the repoint mechanics are
  still the one unknown).
- Lovable Cloud remains the rollback. Do not disable it.
