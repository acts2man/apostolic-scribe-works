---
name: Scripture / Context Engine (Service 4)
description: Interprets biblical passages with context, lexical support, and scriptural coherence before any revelation or generation. Enforces context-governs-meaning rule.
type: feature
---

## Purpose
Interpret biblical passages with context, lexical support, and scriptural coherence BEFORE deeper revelation or sermon generation begins.

## Core Rule
Lexical range is NEVER enough by itself. Context must GOVERN meaning.

## Must Perform
1. **Immediate Context Analysis** — Speaker, audience, occasion, argument
2. **Chapter Flow Analysis** — Where passage sits in chapter's progression
3. **Book Purpose Relevance** — How this passage serves the book's overall purpose
4. **Key Term Detection with Lexical Support** — Full lexical range → context narrows meaning
5. **Contextual Meaning Notes** — What context eliminates, what text actually drives at
6. **Broader Scriptural Witness** — Passages that strengthen the contextual reading
7. **Context-Governs-Meaning Reasoning** — Explicit elimination of alternative meanings

## Must Distinguish
- **Lexical meaning** — What the word CAN mean across all usages
- **Contextual meaning** — What the word DOES mean in THIS passage
- **Doctrinal implication** — What theological truth emerges from contextual reading

## Output Contract
```
immediate_context, chapter_flow, book_purpose_relevance,
key_terms[{term, original, language, lexical_range, contextual_meaning, significance}],
contextual_meaning_notes, supporting_scriptures[{reference, connection, strengthens_what}],
argument_progression, governing_truth, what_god_reveals, common_misreadings
```

## Integration
- **generate-sermon** — Service 4, runs after Meaning Extraction, before Architecture
- **study-engine** — Step 2, runs sequentially before Lexical Analysis (Step 3) and Context Governs Meaning (Step 4)
- **notes-to-message** — Via generate-sermon pipeline
- Feeds: Revelation Engine, Message Architecture, Doctrinal Assistant, High-Sensitivity Mode

## Rules
- Do NOT generate devotional fluff
- Do NOT generate final Smart Insights here
- Do NOT impose external theology before context has been weighed
- Do NOT interpret isolated verses without immediate context
- Makes it impossible for the platform to treat verses as disconnected quote fragments
