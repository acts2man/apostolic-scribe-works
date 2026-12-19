# The standalone demo

A copy of the real app that runs with no server, for a link the owner can send people
(owner, 2026-12-19). It never contacts getministryos.com or the production database.

- `npm run build:demo` builds the app with `.env.demo` (`VITE_DEMO=1`) into `dist-demo/`:
  one script, one stylesheet, pictures inlined, base `./`, and `demo-public/` as its public folder.
- `src/demo/backend.ts` wraps `window.fetch` and answers every Supabase call in the browser
  (auth, a small PostgREST over in-memory tables, the read RPCs, look-up functions). Writing and
  study tools that call a model answer 403 with `DEMO_TOOL_MESSAGE` and a notice. Changes last
  until the page is reloaded. bible-api.com is answered from the local KJV.
- The data is built by `NODE_USE_ENV_PROXY=1 node scripts/demo/export-demo-data.mjs` (read-only
  SELECTs) into `demo-public/demo-data/` (git-ignored): the KJV, Strong's words, lexicon and
  cross-references per book, plus the owner's chosen sermons, studies, notes, knowledge base and
  voice report under the demo's own id. The owner's Walk in Victory record is never copied; the
  demo shows a sample walk (`sampleVictory.ts`).
- In the demo the router is in memory and opens on the Overview; a `#name` in the link opens
  another screen first (`DEMO_START` in `App.tsx`: #bible, #study, #sermons, #victory …). The
  Victory PIN is skipped.
- Hosted as a claude.ai artifact ("MinistryOS demo"). To update it: export, build, then publish
  every file in `dist-demo/` to the same artifact.
- In the normal build `DEMO` is false at build time and none of this runs.
