---
name: Study Engine
description: 7-mode Bible study system (verse, word, passage, context, chain, theme, character) with 5 output styles and "Take Me Deeper" expansion
type: feature
---

## Study Modes
1. Verse Study — single verse deep dive
2. Word Study — original language, meaning, significance
3. Passage Study — verse-by-verse with flow and themes
4. Context Study — book, chapter, audience, argument flow
5. Chain Study — list/progression breakdown (e.g. 2 Peter 1:5-7)
6. Theme Study — trace theme across scripture
7. Character Study — biblical person's life, traits, growth

## Output Styles
- Simple, Deep, Teaching, Preaching, Devotional

## Architecture
- Edge function: `study-engine` (actions: study, deepen)
- Database: `study_entries` table with RLS
- Hook: `useStudyEngine` — runStudy, deepenSection, saveStudy
- Page: `/study-engine`
- Deep model for complex styles, flash for simple/devotional

## Key Features
- "Take Me Deeper" on any section for expanded analysis
- Expandable/collapsible result sections
- Quick suggestion chips
- Save studies to database
- Doctrinal foundation: Apostolic/Oneness Pentecostal
