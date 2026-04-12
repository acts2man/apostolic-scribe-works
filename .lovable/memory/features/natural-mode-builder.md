---
name: Natural Mode Builder Architecture
description: Natural Mode sermon builder — burden-first flow with post-analysis refinement, no upfront tone/goal selection
type: feature
---

## Natural Mode (preferred builder path)
- User provides a seed (title, scripture, burden, story, previous message) via single main textarea
- Optional fields: title, anchor scripture, audience, notes (collapsible)
- Optional input type chips: Topic, Scripture, Burden, Story, Previous Message (lightweight tags, not required)
- System runs burden analysis as hidden first pass → shows BurdenSummaryCard
- BurdenSummaryCard shows: core burden, main tension, key truth, likely direction
- User can "Continue Building" (full generation) or "Adjust Direction" (refinement panel)
- AdjustDirectionPanel has emphasis chips, direction chips, output type chips
- Tone/goal are NEVER required before generation — system infers from voice profile

## Guided Mode (alternative path)
- Still available for users who want the old entry-card flow
- Also removed tone/goal as required inputs — goes straight to generation

## Post-Generation
- PostGenerationRefinements panel: doctrinal weight, prophetic intensity, identity emphasis, conviction, restoration

## Edge Function
- `analyze-burden` action: runs burden interpreter + optional opening preview
- `generate` action: tone/goal inferred when empty
