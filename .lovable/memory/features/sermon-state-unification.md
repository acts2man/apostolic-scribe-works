---
name: Sermon State Unification & Format Persistence
description: Unified source of truth across Draft/Outline/Manuscript/Preach with per-section HTML for rich-text persistence and full round-trip on reorder/suppress
type: feature
---
- `DraftSection` carries both `content` (plain text for AI) and `contentHtml` (durable rich text)
- `SectionRichEditor` (TipTap) is the canonical per-section editor — preserves bold/italic/underline/highlight/headings/lists
- `ManuscriptWorkspace.extractSectionsFromEditor` round-trips:
  - Preserves `outerHTML` per block (not textContent) so formatting survives
  - Reorders sections to match the editor's H2 order
  - Marks sections whose H2 was deleted as `suppressed: true` (stays removed across modes)
- `OutlineMode` strips HTML for summaries/word counts (format-aware)
- `DraftCanvas.restoreSection` re-seeds from the original sermon when restoring a previously-emptied section
- `SermonBuilder` silently autosaves to `sermons.content` (2.5s debounce) so manuscript edits persist across reload
- `InlinePreachMode` renders `contentHtml` via `sanitizeSectionHtml`
- Send to Draft from CoachPanel REPLACES section content (not append), matching the toast wording
