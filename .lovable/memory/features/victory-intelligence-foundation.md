---
name: Victory Intelligence Foundation
description: Deep profile system that learns the user over time and powers Victory Assistant teachings
type: feature
---

## Tables
- **victory_profiles** (one per user): background_summary, spiritual_journey, strengths jsonb[], weakness_areas jsonb[], current_season, life_themes jsonb[], baptized_in_jesus_name, filled_with_holy_ghost, church_connected, church_name, profile_depth (0-100), raw_context. Updated_at trigger.
- **victory_entries**: every interaction (entry_type, content, ai_response, scriptures_given jsonb, battle_area, sentiment, profile_updated). Indexed by (user_id, created_at desc).
- **victory_battles** (extended): added battle_name, battle_area, description, scriptures jsonb, pathway_id, breakthrough_notes (existing category/intensity/scripture_anchors preserved).
- **victory_teachings**: trigger_phrase, teaching_area, scriptures jsonb, doctrine_notes, application.

All RLS: user can only access own rows.

## Edge functions
- **victory-profile-builder** (claude-haiku-4-5-20251001): extracts strengths/weaknesses/themes/sentiment/battle_areas/background from any user input, merges into victory_profiles, recalculates profile_depth, logs a victory_entries row.
- **victory-teach** (claude-sonnet-4-6, 2500 tokens): "Teach me something" engine. Loads profile + last 10 entries + active battles, returns JSON { teaching_area, scriptures[{reference,text}], doctrine_notes, application }. Stores in victory_teachings + logs entry.

## Profile depth scoring (0-100)
background_summary >20 chars +20, spiritual_journey >20 chars +20, ≥3 strengths +15, ≥3 weakness_areas +15, current_season +10, ≥5 life_themes +10, ≥10 entries +10.

## My Life Context wiring
useVictoryKnowledgeBase.addEntry/updateEntry now fire-and-forget invoke victory-profile-builder so anything saved in My Life Context also feeds the structured profile.

## Doctrinal posture
Apostolic/UPCI Oneness, KJV primary, NKJV/Greek/Hebrew allowed for depth. Companion persona: "Michael".
