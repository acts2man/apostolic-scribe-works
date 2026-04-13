---
name: Input Normalizer (Service 1)
description: Universal input normalization engine — classifies, cleans, and structures all user inputs before any reasoning or generation.
type: feature
---

## Input Normalizer — Service 1

PURPOSE: Normalize every user input into one consistent internal object before any reasoning or generation happens.

### Supported Input Types
topic, scripture, burden, notes, voice_transcript, previous_message, study_output, victory_entry, refinement_request, prompt, auto

### Output Object Fields
- input_type — auto-detected classification
- raw_text — original text preserved
- cleaned_text — filler words removed (voice), whitespace collapsed
- scripture_refs — all detected scripture references
- user_goal — sermon | outline | study | insight | victory_guidance | rewrite | refine | unknown
- source_context — structured context (topic, scripture, audience, etc.)
- metadata — action-specific data preserved

### Rules
- No interpretation, no generation, no summarization
- Only classification, cleanup, and structuring
- Voice transcripts cleaned of filler words and transcription artifacts
- Scripture refs extracted from all text fields (raw, context, notes)

### Integrated In
- generate-sermon (Service 1 of 14-service pipeline)
- study-engine (Step 1 of multi-pass pipeline)
- notes-to-message (normalizeNotesInput before interpret/build)
- victory-assist (normalizeVictoryInput before all actions)

### Key Functions
- cleanTranscript() — removes filler words (um, uh, like), repeated words, artifacts
- detectInputType() — auto-classifies from body shape
- detectUserGoal() — infers sermon/study/insight/victory from action + input type
- extractRawText() — extracts from any input shape (prompt, notes array, voice, etc.)
- SCRIPTURE_REF_PATTERN — comprehensive regex including abbreviations (Gen, Exod, etc.)
