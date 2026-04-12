---
name: Study-to-Sermon Integration
description: Seamless flow from Study Engine results into Sermon Builder with structured theological data handoff
type: feature
---

## Flow
Study Engine → "Build Message From This Study" button → Sermon Builder (natural mode, auto-triggers burden analysis)

## Structured Study Output Fields (passed to Sermon Builder)
- title, scripture reference
- big_picture_summary, governing_truth, deepest_tension
- god_revealing, formation_purpose, formation_goal
- deeper_insight, suggested_message_directions
- user_notes, user_highlights (from study session)

## Edge Function Changes
All 7 study modes (verse, word, passage, context, chain, theme, character) now output:
- `big_picture_summary` — single paragraph overview
- `formation_goal` — what spiritual formation this drives toward
- `suggested_message_directions[]` — array of {direction, angle, key_scripture}

## UI Integration
- StudyResults.tsx: Prominent "Build Message From This Study" CTA card at top + message directions section at bottom
- StudyEngine.tsx: `handleBuildFromStudy()` collects structured data + user notes, navigates to /sermon-builder with state
- SermonBuilder.tsx: Handles `fromStudy` location state, auto-populates natural mode input with revelatory context, auto-triggers burden analysis
- Also handles `fromNotes` location state for Notes→Message flow

## Note Categories (via highlight colors)
- Gold = Revelation
- Blue = Doctrine
- Green = Application
- Red = Conviction
