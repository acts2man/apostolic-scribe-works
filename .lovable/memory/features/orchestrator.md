---
name: Central Orchestrator
description: Unified AI orchestrator edge function — single entry point for all 6 flows, manages EnginePayload state
type: feature
---
- Edge function: `supabase/functions/orchestrator/index.ts`
- All frontend hooks now route through `orchestrator` instead of individual edge functions
- 6 flows: sermon, study, notes_to_message, smart_insight, victory, refinement
- Flow router determines pipeline from action + source_feature + input_type
- Orchestrator delegates to existing edge functions (generate-sermon, study-engine, etc.) after running pre-processing engines
- EnginePayload carried throughout with engines_executed, errors, debug_log for admin visibility
- Hooks updated: useSermonGeneration, useStudyEngine, useNotesToMessage, useVictoryAssistant
