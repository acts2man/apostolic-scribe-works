
## What I understand you want

You want to simplify the Study Engine down to its essentials and turn the Bible Reader into a chat-driven study surface. The chat panel becomes the single "smart insights + search + cross-ref + Greek/Hebrew" tool everywhere.

---

## Part 1 — Study Engine cleanup (`src/pages/StudyEngine.tsx`)

### Remove these surfaces entirely
- **Reader view** (the in-page Bible reader tab) — gone. The dedicated Bible Reader page handles reading.
- **Search view** (Smart Search panel) — gone. Chat handles questions.
- **Smart Insights right panel** — gone. Chat replaces it.
- The view-mode tab row ("Reader / Study / Search") — gone. Study Engine is study-only.
- All reader-related toolbar controls: book picker, chapter selector, translation dropdown, font-size, compare toggle, compare column, verse highlight/copy/select wiring.
- The `Lightbulb` insights toggle button.

### Keep
- The 7 study modes in the inner sidebar.
- Study input + output style + run study + results + StudyResults rendering.
- StudyChatPanel as the permanent right-side panel (existing collapse/auto-open behavior stays).
- Notes panel + Notes-to-Message flow (these are tied to study results, not the reader).
- Auto-collapse of both sidebars when results render (existing behavior).

### Imports to drop
`SmartInsightsPanel`, `SmartSearchPanel`, `useBibleReader`, `BIBLE_BOOKS`, `TRANSLATIONS`, `CROSS_REFERENCES`, reader-only icons (`Columns`, `Minus`, `Plus`, `ChevronDown`, `Highlighter`, etc. that are only used by reader UI), `Sheet/SheetContent/SheetTrigger` if no longer used.

---

## Part 2 — Recent Studies as a folder system (`StudyEngineSidebar.tsx`)

Replace the long flat scroll of recent studies with a collapsible folder structure:

- **"Recent Studies"** as a single collapsible folder at the top of the saved list (using shadcn `Collapsible`).
  - Default collapsed.
  - Inside: chronological list of studies, but capped (e.g. show 20 most recent).
- **Subfolder organization** by study mode — auto-grouped:
  - Verse Studies, Word Studies, Passage Studies, Context Studies, Chain Studies, Theme Studies, Character Studies.
  - Each subfolder is itself a `Collapsible` showing only studies of that mode.
  - Folders only render if they contain at least one study.
- Clicking a study still calls `onLoadStudy` → loads results and triggers the existing auto-collapse / chat-open flow.
- Delete button stays per-item.
- "New Study" button stays at the top.

This eliminates the "endless scroll" while letting you drill down by type. (Real user-managed custom subfolders would require a new DB column / migration — not adding that unless you want it; auto-grouping by study_mode gives you the folder feel immediately with no schema change.)

---

## Part 3 — Bible Reader page rebuild (`src/pages/BibleReader.tsx`)

### Remove
- The magnifying-glass **Search** button + search bar + search results list (chat handles this).
- The current `StudyPanel` side panel (the Cross-Ref / Notes / Commentary / Greek-Heb tabbed panel) — replaced by chat.
- The `PanelRight` toggle button (chat is permanent when open, with the same floating tab when collapsed).

### Keep
- Book picker, chapter selector, translation dropdown, font size, **Compare translations** (and compare column), highlight, bookmark, copy verse, navigation chapter prev/next, Build Sermon button.

### New behavior on entering Bible Reader
- Auto-collapse the **main app sidebar** (same `useSidebar().setOpen(false)` pattern as Study Engine). User can re-expand via the same floating left-edge `ChevronRight` button.
- Auto-open the **StudyChatPanel** on the right (same component used in Study Engine, ~380px). User can collapse via X and re-open via the floating right-edge "Chat" tab — same pattern that already works in Study Engine.
- Auto-restore main sidebar when leaving the page.

### Verse-click behavior
- Clicking a verse:
  1. Selects/highlights it visually (existing `selectedVerse` state).
  2. Pushes that verse as **context** into StudyChatPanel via the existing `StudyChatContext` (`book`, `chapter`, `verse_reference`, `verse_text`).
  3. Because `StudyChatPanel` already auto-clears history on context change (via `contextKey` watching `verse_reference`), each new verse starts a clean conversation focused on that verse.
- The chat then behaves conversationally — you can ask anything, but it knows the active verse.

### Quick-action buttons inside chat (when verse context is active)
Add a small action row at the top of the chat message area (only shown when `context.verse_reference` is set) with prefilled-prompt buttons:
- **Cross-References** → sends "Give me cross-references for {verse_reference}"
- **Greek / Hebrew** → sends "Give me the Greek/Hebrew word study for {verse_reference}"
- **Commentary** → sends "Give me Apostolic commentary on {verse_reference}"
- **Context** → sends "Explain the surrounding context of {verse_reference}"
- **Smart Insights** → sends "Give me smart insights on {verse_reference} — meaning, key words, governing truth"

These are just one-click prompt injectors — they call the existing `handleSend` flow, so all routing through the `study-chat` edge function stays as-is. No edge-function changes needed; the system prompt already handles general + context-aware questions from the previous fix.

### Small `StudyChatPanel` change
- Add an optional `quickActions?: Array<{ label: string; prompt: string }>` prop, render them as a horizontal pill row above the message list when present and there are no messages yet (or always, your call — I'd suggest "always when context.verse_reference is set, collapse to a small row after first message").
- Expose a way for the parent to inject context that includes `book` / `chapter` / `verse_reference` / `verse_text` — the type already supports all four fields, so just wire them from BibleReader.

---

## Part 4 — Files retired (not deleted, just no longer imported)
- `src/components/study-engine/SmartInsightsPanel.tsx` — orphaned after this change. Safe to leave on disk; can delete later.
- `src/components/study-engine/SmartSearchPanel.tsx` — orphaned.
- `src/components/bible/StudyPanel.tsx` — orphaned.

I'll leave them on disk in case you want to reference them later — just unwired.

---

## Part 5 — What I'm explicitly NOT changing
- No edge function changes (`study-chat`, `study-engine` untouched).
- No DB migrations.
- No generation logic.
- No changes to `useStudyEngine`, `useJobRunner`, `useBibleReader`.
- The "STUDY RESULTS LAYOUT — LOCKED" pattern in `StudyResults.tsx` stays untouched.

---

## Files I will edit
1. `src/pages/StudyEngine.tsx` — strip Reader/Search/Insights, keep Study + Chat.
2. `src/pages/BibleReader.tsx` — remove search + StudyPanel, auto-collapse main sidebar, mount StudyChatPanel on right with verse context.
3. `src/components/study-engine/StudyEngineSidebar.tsx` — replace flat recent list with collapsible folder + per-mode subfolders.
4. `src/components/study-engine/StudyChatPanel.tsx` — add optional `quickActions` prop and render them as a pill row.

All TypeScript will pass.
