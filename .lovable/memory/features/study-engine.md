---
name: Study Engine — 9-Step Multi-Engine Pipeline
description: 3-column Bible study workspace with 9-step AI pipeline: normalize → context → lexical → context-governs-meaning → revelation → sensitivity → output → integrity filter → format
type: feature
---
## Architecture
- **3-column layout**: Left sidebar (study modes, saved studies), Center (reader or study results or search), Right (Smart Insights panel)
- Edge function: `study-engine` with actions: study, deepen, question, verse-insight, word-insight, smart-search
- Database: `study_entries` table with RLS

## 9-Step Pipeline
1. **Passage Normalization** — clean input, identify references
2. **Context Extraction** — chapter flow, surrounding context
3. **Lexical Analysis** — key word meanings, original language
4. **Context-Governs-Meaning** — meaning determined by context, not imported theology
5. **Revelation Extraction** — governing truth, deepest tension, what God reveals
6. **Doctrinal Sensitivity Review** — high-sensitivity mode for key verses (pro model)
7. **Study Output by Tab** — generate per study mode (verse, word, passage, context, chain, theme, character)
8. **Doctrinal Integrity Filter** — scan for drift, prohibited phrases, shallow interpretation
9. **Final Formatting** — clean output structure

## Smart Insights Panel
- Auto-fetches verse insights on click
- Surfaces: meaning, key words, cross refs, context, theological insight, formation insight, governing truth
- Word study on click: simple → original language → deeper insight

## Study Modes
1. Verse, 2. Word, 3. Passage, 4. Context, 5. Chain, 6. Theme, 7. Character

## Output Styles
- Simple, Deep, Teaching, Preaching, Devotional

## Key Features
- "Take Me Deeper" on any section
- Ask a Question per section
- Notes → Message flow to Sermon Builder
- Doctrinal foundation: Apostolic/Oneness Pentecostal
