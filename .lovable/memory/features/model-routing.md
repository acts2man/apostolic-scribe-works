---
name: OpenAI Direct API Model Routing
description: All edge functions use OpenAI API directly with OPENAI_API_KEY — NO Lovable AI Gateway
type: feature
---
## Model Routing (April 2026)
All calls go through **OpenAI API directly** (`https://api.openai.com/v1/chat/completions`) using OPENAI_API_KEY.

| Model | Tier | Usage |
|---|---|---|
| gpt-4o | Deep reasoning | High-sensitivity verses, complex study, sermon architecture, drafting, voice realization |
| gpt-4o-mini | Balanced/Light | Burden analysis, voice evaluation, feedback processing, formatting, classification |

## Key Rules
- NO Lovable AI Gateway — all calls direct to OpenAI
- OPENAI_API_KEY exclusively — no LOVABLE_API_KEY
- Embeddings use OpenAI text-embedding-3-small via generate-embedding edge function
- Transcription uses OpenAI Whisper via transcribe-audio edge function
