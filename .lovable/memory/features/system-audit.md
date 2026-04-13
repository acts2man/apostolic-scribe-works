---
name: System Self-Audit Engine
description: Post-generation diagnostic layer that evaluates architecture compliance, reasoning depth, voice fidelity, and generic drift across all 14 engines
type: feature
---
- Edge function: `supabase/functions/system-audit/index.ts`
- Database table: `system_audits` — stores structured audit reports per output
- Fires automatically (non-blocking) after sermon, study, and notes_to_message flows in the orchestrator
- 10 audit categories: meaning_extraction, governing_truth_preservation, revelation_depth, concept_dwelling, reasoning_structure, preaching_mind_fidelity, cadence_authenticity, pressure_conviction_build, doctrinal_integrity, generic_drift_detection
- Each category scored: pass / partial / fail with explanation + what_went_wrong + what_should_have_happened
- Critical failure flags for: loss of governing law, generic language, premature application, shallow depth, lost thinking pattern, doctrinal weakening, cadence smoothing
- Root cause identification maps failures to specific engines
- Final verdict: fidelity_score, voice_similarity, structural_accuracy, depth_accuracy, cadence_authenticity (0-100)
- Admin dashboard at `/admin/audit` — internal diagnostic, not user-facing
- Hook: `src/hooks/useSystemAudit.ts` — fetchAudits + triggerManualAudit
- Scoring is intentionally strict: penalizes generic behavior heavily, prioritizes faithfulness over readability
