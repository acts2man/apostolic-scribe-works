---
name: Anthropic Claude Direct API Model Routing
description: Generation uses Anthropic Claude directly with ANTHROPIC_API_KEY; OpenAI remains only for embeddings/transcription
type: feature
---
## Model Routing (April 2026)
Generation calls go through **Anthropic API directly** (`https://api.anthropic.com/v1/messages`) using ANTHROPIC_API_KEY.
OpenAI remains available only for embeddings and transcription workflows that require OPENAI_API_KEY.

| Model | Tier | Usage |
|---|---|---|
| claude-sonnet-4-20250514 | Deep/Mid/Fast | High-sensitivity verses, complex study, sermon architecture, drafting, voice realization |
| claude-haiku-4-5-20251001 | Light | Feedback processing, formatting, classification |

## Key Rules
- NO Lovable AI Gateway — generation calls direct to Anthropic
- ANTHROPIC_API_KEY for generation — no LOVABLE_API_KEY
- Embeddings use OpenAI text-embedding-3-small via generate-embedding edge function
- Transcription uses OpenAI Whisper via transcribe-audio edge function
