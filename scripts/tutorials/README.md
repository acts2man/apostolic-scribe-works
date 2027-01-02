# Tutorial videos

Narrated walkthroughs of MinistryOS, recorded from the app itself. Not part of the live app — nothing
here is imported by `src/` or deployed.

Made on 2026-12-14. The first one is **Study Engine · Guided Study** (`guided.cjs`).

| Script | Video | Where | Music |
|---|---|---|---|
| `guided.cjs` | Study Engine · Guided Study | in the app | lofi-01 |
| `bible.cjs` | The Bible Reader | in the app | lofi-02 |
| `mbuilder.cjs` | The Message Builder | in the app | lofi-03 |
| `how-preach.cjs` | How Preach works (4:18) | public, For Ministers hero | mix-04-05 |
| `bible-deep.cjs` | The Bible Reader, in depth (3:05) | public, How it works · The Bible Reader | mix-06-01 |
| `study-deep.cjs` | The Study Engine, in depth (3:40) | public, How it works · The Study Engine | mix-07-08 |
| `victory-deep.cjs` | Walk in Victory, in depth (3:07), the Wall version; retired 2026-12-20 (its web copy removed) | — | mix-09-10 |
| `victory-walk.cjs` | Walk in Victory: how to use it (8:45), the daily walk (redesign of 2026-12-18), recorded from the demo build | public, Victory page under the hero; How it works · The Victory Assistant; in the app, Walk in Victory → Getting started | a bed per section, steady, no ducking: wv-reflect, wv-groove, demo-a, built-b, wv-steady, close-b |
| `mbuilder-deep.cjs` | The Message Builder, in depth (2:25) | public, How it works · The Message Builder | lofi-13 |
| `kb-deep.cjs` | The Knowledge Base, in depth (2:17) | public, How it works · The Knowledge Base | lofi-12 |
| `pulpit-deep.cjs` | Pulpit Mode, in depth (1:40) | public, How it works · Pulpit Mode | lofi-11 |
| `believer-deep.cjs` | For every believer (3:47) | public, For Believers hero | lofi-14 |
| `believer-deep2.cjs` (+ `believer-victory.cjs`, `splice-believer.cjs`) | For every believer with its Walk in Victory part remade for the daily walk (4:09, 2026-12-21): the new part is recorded from the demo build and spliced in; every other step keeps its frames, voice and music | public, For Believers hero (replaces `believer-deep`'s web copy) | lofi-14 |
| `how-preach2.cjs` (+ `preach-research.cjs`, `splice-preach.cjs`) | How Preach works with the research step (5:37, 2026-12-21): how-preach's first 19 steps as recorded, then the research step and the rest re-recorded with the same clips | public, For Ministers hero (replaces `how-preach`'s web copy) | mix-04-05 |
| `how-preach-app.cjs` (+ `preach-app-intro.cjs`, `preach-research-app.cjs`; `node splice.cjs how-preach-app`) | The in-app cut of How Preach works (5:45): no "AI" (two lines and a slide reworded) and one line more, "check every story and every fact" | in the app, Message Builder → Getting started | mix-04-05 |
| `study-deep-app.cjs` | The Study Engine, in-app cut (3:44) | in the app, Study → Getting started (with `bible-deep`) | mix-07-08 |
| `study-builder.cjs` | Build Your Own Bible Study (2:38, 2027-01-02), lesson 4 of the owner's Skool course | the Skool course, not on the site | lofi-15 |
| `film.cjs` + `film-app.cjs` | What is MinistryOS, the flagship film (7:21): narration and app footage only; the film itself is built in Remotion, see `scripts/film/HANDOFF.md` | public, home page under "Every generation…" | a bed per section: open-a, road-b, demo-b, link-b, built-a, close-a |

`victory-walk.cjs` is recorded from the standalone demo (`npm run build:demo`, then serve `dist-demo/` on port 8090,
e.g. `cd dist-demo && python3 -m http.server 8090 --bind 127.0.0.1`), not the stand-in: the demo keeps writes in memory,
so prayer, a fast and a check-in can be done on camera. Its slides are laid over the app in an iframe (no reload), its
steps are timed to each sentence (`cue(k)`, from the `NN.json` that `pick-parts.py` writes), and `build.cjs` lays a
music bed per section from the tutorial's `SECTIONS` and `beds`. `FAST_TO=n node record.cjs <name>` runs the steps
before n without waiting, to check a later step. `splice.cjs <plan>` joins step ranges of several recordings into one
(a plan lists `segments: [{ src, from, to }]`), so one part of a video can be remade without re-recording the rest.

A line can also be voiced a sentence at a time (`parts` in the tutorial file, `node voice-parts.cjs <name> [ids]`,
picked by `pick-parts.py`), which keeps the energy up across a long line.

The public videos use an upbeat delivery (`voice: { emotion: 'excited', speed: 1.1, takes: 3 }`) and
open with designed slides (`slides.cjs`). Each script's header lists the claims it makes and where in
the code each was checked; keep them true. Lines that start on a soft "Th", "S" or "H" tend to come
out breathy, so reword those to start on a voiced sound.

**Credit amounts (2027-01-02).** Credits became ten times larger on 2026-12-19, so `mbuilder-deep`, `how-preach` and
`how-preach-app` showed old prices (6, 11). Their screens were recorded again (`mbuilder-deep.cjs`; `preach-burden.cjs` for the
two steps of How Preach works that show a price) and laid under the finished videos' own sound by `reprice.py`; Parker's voice,
the music and the captions did not change. To do it again: silent clips as long as each caption in `audio/<name>/`, then
`record.cjs`, then `reprice.py`. The stand-in hides "My bold & highlight", which only the owner's account has.

**Study Builder's voice.** Parker's clips were recorded a whole paragraph at a time outside this folder (three takes each), chosen by
`pick-takes.py`; the sentence times in `NN.json` came from aligning the words to each clip (pocketsphinx), with `gap: 0`. The
chosen clips and times are kept in the project files, `course-videos/source/study-builder-voice/`.

## What makes a video

1. **`<tutorial>.cjs`** — the script. A list of steps; each has `say` (Parker's line, or `null` for a
   silent stretch) and `act` (what happens on screen while it is said). Also the title card, the
   screen it starts on, any sample data it needs (`setup`), and its music track (`music`).
2. **`voice.cjs <tutorial>`** — Parker's narration from Cartesia, one clip per line, into `audio/`.
   Voice `30894953-bcce-41fe-892c-15ce19c843ff` (Parker), model `sonic-latest`.
   The Cartesia key is **not** in this code: it is a network secret on the cloud environment
   (host `api.cartesia.ai`, header `X-API-Key`), added to each request by the session's proxy.
   It uses `curl` because Node's `fetch` does not go through that proxy. `--only=3,7` remakes
   just those lines (for a word Parker says wrong: respell it in the script and remake the line).
3. **`record.cjs <tutorial>`** — drives the app in Chromium (Playwright) and records it. Each step is
   held exactly as long as its narration clip, so the voice and the clicks stay together. Run it
   after `voice.cjs`; without clips it estimates timing from word count.
4. **`build.cjs <tutorial>`** — title card + recording + end card, Parker at each step's start, the
   music bed, captions (a soft track in the MP4 and an `.srt` for YouTube) → `out/<name>/<name>.mp4`.
   `--music=<track name or file>` overrides the tutorial's track; `--tag=x` names the output.
   A tutorial may also pass `launch` (Chromium launch options: `pulpit-deep` uses a fake microphone), and a step's
   `act` can reach the page itself as `T.page`.

```
node scripts/tutorials/voice.cjs guided
node scripts/tutorials/record.cjs guided
node scripts/tutorials/build.cjs guided
```

The dev server must be running first: `npx vite --host 127.0.0.1 --port 8080`.
Run it with the production project's settings in the environment. Lovable's bot rewrites the committed `.env` to the
retired Lovable Cloud project, and then the app shows a red "not production" banner and looks for its sign-in under
the wrong project, so the stand-in's fake session is not found and signed-in screens come up empty. The production
values are in `git show 5028b5a:.env`; export them before `npx vite` (shell variables win over `.env` files).

## What is on screen: the stand-in app (sample data)

The owner chose sample data for tutorials (2026-12-14). Nobody can sign in from a Claude session,
so `standin/` answers every Supabase call the app makes from fixtures — the same harness used to
check the redesigned screens. **The screens are the real app; the data and any assistant replies
are sample text**, written for the tutorial (the replies live in the tutorial's `setup`). Keep that
text doctrinally sound and KJV, as the app itself would be.

- `standin/mock.cjs` + `fixtures.cjs` + `fixtures.d/*.cjs` — the fake session and the sample data.
- `standin/engine-scripts/emock.cjs` — the Study Engine's own answers on top.
- `standin/engine-scripts/drive.cjs` (80 checks) and `new-study-checks.cjs` (34 checks) — the
  Study Engine behaviour checks; they also prove the stand-in still matches the app.

## How the picture is made

Chrome's screencast ignores device pixel ratio, so the window is a true 1920×1080 and the page is
zoomed 4/3 — the same layout as a 1440×810 screen, drawn sharp at full HD. Zoom does not shrink
`vh` units, so `record.cjs` scales every `vh`/`dvh` in the page's stylesheets by 3/4 while recording.
A drawn pointer (with a gold ring on each click) stands in for the mouse, which headless Chrome
does not show.

## Music

`music/library.json` lists the tracks with their permanent download links; `build.cjs` downloads a
track the first time it is used. The owner's style (2026-12-14): **mildly upbeat lo-fi with a beat
and a melody**. Use a different track for each tutorial and record it in `used_by`.

Level (lowered at the owner's request on 2026-12-14): the bed is levelled to −37 LUFS and ducked
further whenever Parker speaks (sidechain compression); Parker is levelled to −16 LUFS; the mix is
about −17 LUFS overall. A track loops if a tutorial runs longer than it.

The tracks are original, royalty-free music made with vidIQ (25 credits each).
