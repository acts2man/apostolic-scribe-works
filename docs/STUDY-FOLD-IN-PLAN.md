# Folding Study Tools into the Study Engine — plan

Written 2026-12-13, from reading both pages rather than their tab names.

## First, a correction

I told the owner the two surfaces "overlap on three of five outputs" and
recommended folding Study Tools in and deleting it. That was a read of the tab
LABELS. Having read the code, the labels overlap and the functions do not.

**Study Engine generates everything with AI.** It touches no reference table.
No `useInterlinear`, no `fetchCrossReferences`, no `fetchLexicon` — verified by
grep across `StudyEngine.tsx` and `StudyResults.tsx`: zero hits.

**Study Tools reads the database.** Its Greek/Hebrew panel is `kjv_strongs`
(31,102 rows) plus `lexicon` (14,197). Its cross-references are the
`cross_references` table (589,029). Those are instant, exact, free, and the
same every time.

So "Cross References" in one place is a Claude call that may differ run to run,
and in the other it is a table lookup. Same word on the tab, different thing
underneath. That is worth keeping — it is just badly signposted.

Unique to Study Tools and not in the Engine at all: Word Chain, Doctrine
Timeline, Translation Compare, Interpretive Perspectives, and **PDF export**
(`exportStudyToPdf`; the Engine has no export).

## The real problem

Not duplication. Two things:

1. **Naming.** "Study Engine" and "Study Tools" tell a preacher nothing about
   which one answers his question.
2. **Placement.** The reference desk is a separate destination, when it is only
   ever wanted while looking at a verse — which is exactly where it is NOT.

## Recommended shape

One idea per surface, stated in the name:

- **Study Engine** — "write me a study on this." AI, long-form, 5 sections.
- **Verse Reference** (today's Study Tools) — "what does this verse actually
  say?" Database, instant, one verse.

And the reference desk goes *where the verse is*: inside a study result, and in
the Bible Reader, not only on its own page.

This is a fold-in of **placement**, not of code paths. The AI tabs stay AI; the
table lookups stay table lookups.

## Inbound links that must keep working

These already point at `/study` and will break if the route is deleted:

| From | Link |
|---|---|
| `bible/InterlinearWordPopup.tsx` | `/study?ref=…&strongs=…` — tapping a Greek word in the reader |
| `pages/BibleReader.tsx` | `/study?passage=…&q=…` |
| `components/MobileBottomNav.tsx` | the "Study" tab, plus two `setLastTab` calls |
| `sermon-builder/PrepFlowTracker.tsx` | the "Study" prep step |
| `contexts/NavigationHistoryContext.tsx` | the `/study` label |

The word popup is the important one: it is the Bible Reader's word-study
destination, and it is the single best thing Study Tools does.

## Phases

Ordered so each one ships on its own and the risky part comes last.

### P1 — Rename and reframe (low risk, no structural change)

- Sidebar: "Study Tools" → **Verse Reference**. Study Engine keeps its name.
- Rewrite the page lede to say what it is: your own Strong's, lexicon and
  cross-reference tables, looked up for one verse, instantly.
- On the Study Engine welcome, one line pointing to it for single-verse lookups,
  and vice versa.
- Label the Engine's generated tabs as generated, so "Cross References" there is
  visibly not the table.

Most of the muddiness is gone after P1, and nothing has moved.

### P2 — Make the panels portable

`StudyTools.tsx` is 1,877 lines with all eight panels inline, sharing page-level
state. Extract each into `src/components/reference/` taking a verse ref prop:

`InterlinearPanel`, `DoctrinalPanel`, `CrossRefsPanel`, `TopicalChainsPanel`,
`WordChainPanel`, `DoctrineTimelinePanel`, `TranslationsPanel`,
`PerspectivesPanel`.

The page becomes a thin host. No behaviour change — this is the refactor that
makes P3 possible, and it is where the real work is.

Watch: `exportStudyToPdf` builds its blocks from panel state, so the export has
to be rebuilt against the extracted components or it quietly loses sections.

### P3 — Mount the reference desk where verses are

- **In a study result:** a Reference drawer on the study's anchor verse, using
  the extracted panels.
- **In the Bible Reader:** `InterlinearWordPopup` opens the reference panel in
  place instead of navigating away.
- `/study` stays as a route and keeps honouring `?ref` / `?strongs` / `?passage`,
  so every link above still works.

### P4 — Tidy up

- Port `exportStudyToPdf` to the Study Engine, which has no export today.
- Decide whether `/study` keeps a sidebar entry or becomes link-only. Keep the
  mobile bottom-nav tab either way — it is a primary destination on a phone.
- Only then consider removing anything.

## What I would not do

- **Delete the standalone page.** Four code paths point at it, the mobile nav
  treats it as top-level, and on a phone a full-screen reference page beats a
  drawer.
- **Merge the data paths.** Replacing the Engine's generated cross-references
  with table lookups would be a real improvement in accuracy, but it changes
  what the Engine produces and belongs in its own decision.

## Cost and risk

P1 is an afternoon and reversible. P2 is the bulk — extracting eight panels from
a 1,877-line file, with the PDF export as the trap. P3 is moderate. P4 is small.

Highest risk: P2 silently changing panel behaviour. Mitigation is to extract one
panel at a time, each with a screenshot of before and after, rather than one big
move.

## Open question for the owner

P1 alone may be enough. It is cheap, it fixes the confusion he actually
described, and it leaves everything working. P2–P4 are worth doing only if he
wants the reference desk available without leaving the verse — which is a real
improvement, but a bigger bill. Worth deciding before P2 starts.
