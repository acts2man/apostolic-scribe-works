---
name: OpenAI Model Routing Strategy
description: Edge functions use tiered OpenAI models — gpt-5.2 for sermon/voice, gpt-5-mini for guidance, gpt-5-nano for classification
type: feature
---
## Model Routing (April 2026)
Each edge function declares model constants at the top of the file.

| Model | Tier | Functions |
|---|---|---|
| gpt-5.2 | High-depth (sermon, analysis, voice) | generate-sermon, analyze-voice, voice-evaluate |
| gpt-5-mini | Mid-weight (spiritual guidance) | victory-assist, voice-feedback, context-interpreter |
| gpt-5-nano | Lightweight (classification) | Used inside generate-sermon (pass 3 audit), analyze-voice (tone classify) |
| text-embedding-3-small | Embeddings | generate-embedding (unchanged) |
| whisper-1 | Transcription | transcribe-audio (unchanged) |

All calls go through OpenAI API directly using OPENAI_API_KEY secret. No Lovable AI Gateway.
