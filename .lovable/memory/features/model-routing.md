---
name: Lovable AI Gateway Model Routing
description: All edge functions use Lovable AI Gateway with tiered model selection — pro for deep reasoning, flash for guidance, flash-lite for formatting
type: feature
---
## Model Routing (April 2026)
All calls go through **Lovable AI Gateway** (`https://ai.gateway.lovable.dev/v1/chat/completions`) using LOVABLE_API_KEY.

| Model | Tier | Usage |
|---|---|---|
| google/gemini-2.5-pro | Deep reasoning | High-sensitivity verses, complex study, sermon architecture |
| google/gemini-2.5-flash | Balanced | Burden analysis, voice evaluation, feedback processing |
| google/gemini-2.5-flash-lite | Lightweight | Clean text formatting, classification |
| google/gemini-3-flash-preview | Fast preview | Sermon passes (burden, architect, revelations) |
| openai/gpt-5 | High-quality draft | Sermon drafting, voice refinement |

## Key Rules
- NO direct OpenAI API calls — all through Lovable AI Gateway
- High-sensitivity verses force pro model regardless of default
- Embeddings use generate-embedding edge function
- Transcription uses transcribe-audio edge function
