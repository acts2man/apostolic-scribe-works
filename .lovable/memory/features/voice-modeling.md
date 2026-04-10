---
name: High-Scrutiny Voice Modeling System
description: Multi-pass forensic preaching voice analysis with per-category confidence, persistent DB storage, evidence-based trait verification
type: feature
---
## Architecture
- `voice_profiles` table stores rich JSONB data per user (one row, upserted)
- Edge function `analyze-voice` runs 3 parallel AI passes: (1) structural+cadence+emotional, (2) tone+language+phrases, (3) theology+application+altar_call
- Uses `google/gemini-2.5-pro` for all analysis and preview passes
- Confidence is CAPPED: <5 uploads max 49%, <8 uploads max 69%
- Confidence stages: insufficient_evidence → early_pattern → emerging → moderate → strong → deeply_verified
- Category-level confidence tracked separately for: structural, cadence, tone, phrase, theological, application, altar_call, context_coverage
- Upload guidance generated from actual model gaps
- Preview uses stored DB profile + raw content for voice mimicry

## Key Principles (from user)
- Confidence must be HARD to earn — skeptical by default
- Traits must be "observed_once", "emerging", or "verified" — not assumed
- Phrases must be quoted exactly from content, not paraphrased
- System must distinguish manuscript vs live delivery patterns
- No inflated confidence from small sample sizes
