-- Owner's decision (2026-12-15): every account writes on the direct path (generate-direct),
-- which reads the ten messages the preacher chose, the phrases pulled from them, the standing
-- rules and the voice-reference setting. The older Pass 1/2/3 pipeline read none of those.
-- job-worker treats anything but an explicit false as direct, and still falls back to the
-- pipeline when generate-direct cannot run (for example, an account with no uploads yet).
alter table public.voice_profiles alter column use_direct_generation set default true;
update public.voice_profiles set use_direct_generation = true where use_direct_generation is distinct from true;
