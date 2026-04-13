---
name: Adaptive User Profile System
description: Per-user adaptive intelligence layer that learns voice, thinking patterns, study habits, and ministry style
type: feature
---

## Architecture
- DB table: `adaptive_profiles` — one row per user with JSONB domain profiles
- Edge function: `adaptive-profile` — handles get/set/learn/signal actions
- Frontend hook: `useAdaptiveProfile` — React Query integration
- Orchestrator integration: loaded in `loadContext()`, injected as `adaptiveBlock` into all flows

## Profile Domains
- role_profile, input_preference_profile, preaching_mind_profile
- study_profile, message_build_profile, doctrinal_sensitivity_profile
- formation_profile, correction_preference_profile
- Each domain has its own confidence score (0-1)

## Learning Sources
- Behavioral signals (sermon_generation, study_action, correction_rejection/approval, session_behavior, explicit_preference)
- Bulk learn from correction_memory
- Bulk learn from sermon/study/notes history

## Key Rule
Truth remains constant. Expression (tone, pacing, structure, application) adapts per user profile. Never override doctrine.

## Starter Templates
revelatory, pastoral, teaching, evangelistic, prophetic, narrative
