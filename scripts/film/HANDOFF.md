# The MinistryOS flagship film: handoff

Written 2026-12-17 so a new Claude Code session (for example one on Troy's own computer, beside his
`Desktop/Remotion` folder) can pick this up exactly where it stopped. Read this file, then
`/CLAUDE.md`, then `scripts/tutorials/README.md`.

---

## 1. What we are making

**The flagship video for MinistryOS**: the website, the product, everything. It goes on the home page,
**directly under the hero, under the section headed "Every generation reached for a tool to open the
Word."** (the "What is MinistryOS" section in `src/pages/Landing.tsx`). It answers "What is MinistryOS?"

- **At least 5 minutes.** A premium video all round.
- **Made with Remotion** (owner, 2026-12-17): motion graphics wherever it makes sense, "things in motion",
  not static slides. Troy has an existing Remotion folder on his Desktop (`Remotion`) with work he wants
  reused. **Look at that folder first** and build on what is in it.
- Spelling: **MinistryOS, one word, everywhere** (captions, titles, wordmark `Ministry<b>OS</b>`). Never
  "Ministry OS". Parker must *say* it as "Ministry O.S."; see §4.

### The brief, in Troy's words (2026-12-17; keep this intent)

> An introductory video about MinistryOS. What is MinistryOS? Designed to demystify and remove the fear
> of AI by talking about engineering and the guardrails and the hours of engineering that went into
> building this to do one specific thing. Talk about the history of using tools. This is not the first
> time anyone's used a tool. This is just a different type of tool. Go down the history of using tools and
> how that's helped every serious Bible researcher and scholar learn more, to understand more of the
> revelation hidden inside of the text. The timeline: dictionaries, concordances, the study Bibles, the
> internet, Bible apps, and now artificial intelligence.
>
> The unique thing about artificial intelligence is it's not just a predetermined reference manual. It has
> engineered intelligence to research on your behalf. It's the dictionary. It is the concordance. It is the
> study Bible. It is the Greek and Hebrew. It is all of those in one, and its ability to yield greater
> clarity of biblical revelation is like no other.
>
> Then demonstrate an example. "Let me show you the power of what this can do." Use the Study Engine to
> research a topic, and give the greater revelation behind it by pulling out the understanding of the
> Scripture, the context and all the other references together. Use the flagship example inside the Study
> Engine, **2 Peter chapter 1**, and break down how it pulled out the revelation, what it all means, and how
> this tool brought clarity to all of these verses. (Or another one.)
>
> Then the engineering. Hundreds of hours have been put into this to produce biblically accurate fidelity
> of Scripture. It doesn't drift. Not its own opinions. Engineered to produce a specific result, always
> based and anchored in Scripture. It can make connections, and give contextual insight that would have
> taken you weeks before. But also show the integrity and remove the fear that this will replace you. It's
> only going to make you better at what you're supposed to do. **It can't pray. It can't seek God. It can't
> get inspiration.** It can only show, with its ability, the revelation already inherent in Scripture, and
> help you get to understanding quicker, with greater depth, clarity and impact.
>
> Welcome them into the video. Talk to them very seriously. Say we're going to address the fact that
> there's a lot of fear around AI, for a lot of reasons, but most people never use AI above the surface
> level, and most don't know what you can really do with it. Show not just that there's nothing to be
> afraid of, but how this can transform your walk with God, your ministry, your study, and bring fidelity
> to everything you're doing.
>
> By the end, pull them in: if you want change, if you want to be prepared and bring depth on a level
> you've never had, if you want understanding about aspects of Scripture you've had questions about for
> years — a rapid fire of excitement (the *tone* doesn't need to be excited). **Then: "We proudly present
> to you MinistryOS."**

### Rules on what it may claim (from `/CLAUDE.md`; do not break these)

- Public pages may say "AI" (owner's exception). In-app wording never does.
- No denominational labels on anything public: no "Oneness", "Apostolic", "Acts 2:38", "Pentecost".
  Never claim the tool is doctrinally neutral or "unbiased". The honest line is **"a fixed doctrinal
  framework"**, and "it doesn't bring opinions of its own / built not to drift" (Troy's words).
- The Study Engine is "grounded in the King James text and the original languages": before it writes, it
  is handed the KJV text of the passage, the Hebrew/Greek words (Strong's + lexicon) and the most-linked
  cross-references; the verses quoted in its cross-references and topical chains are checked against the
  stored KJV. It still *writes* the study. Do not say "looked up, the same answer every time" of the Study
  Engine (that is said of the Bible Reader only).
- The Message Builder drafts a complete manuscript in the preacher's voice; every line is theirs to
  rewrite; it cannot pray, receive revelation or decide what God is saying.
- "The team at MinistryOS" and "hundreds of hours" are fine. Do not portray a big organisation.
- Every KJV quotation must be exact. The featured study's passage text is in `src/data/featuredStudy.ts`.

---

## 2. What already exists

### Built and live (all public videos are in `public/video/`, made by `scripts/tutorials/`)

| Video | Where it is used |
|---|---|
| `how-preach` (4:18) | For Ministers hero |
| `bible-deep` (3:05) | How it works · Bible Reader; app Study → Getting started |
| `study-deep` (3:40) / `study-deep-app` (in-app cut, no "AI") | How it works · Study Engine / app Study → Getting started |
| `mbuilder-deep` (2:25), `kb-deep` (2:17), `pulpit-deep` (1:40) | How it works |
| `victory-walk` (8:45) | Victory page, How it works · Victory Assistant, in-app Victory → Getting started (replaced `victory-deep`, 2026-12-20) |
| `believer-deep` (3:47) | For Believers hero |

They are slide + screen-recording videos, not Remotion. The flagship is the first Remotion film.

### This folder (`scripts/film/`): BUILT (2026-12-17)

The film is made and on the home page (`public/video/what-is-ministryos.{mp4,vtt}` + `-poster.jpg`, 7:14).
How it is put together, so a change can be made and re-rendered:

- **Narration:** `scripts/tutorials/film.cjs` holds the 30 lines (`say` = captions, `speak` = what Parker is
  sent, for "A.I.", "Ministry O.S." and the Greek). `node voice.cjs film` (or `--only=N`) makes
  `scripts/tutorials/audio/film/NN.wav` (gitignored).
- **App footage:** `scripts/tutorials/film-app.cjs` records the seven app lines in the stand-in
  (`node record.cjs film-app`, dev server on the production settings, see §7) into `out/film-app/`.
- **`prep.cjs`:** copies pictures and voice into `public/`, builds `public/clips/app.mp4` from the recorded
  frames (`--clip` to rebuild it), and writes `src/manifest.json` (each scene's start, length, voice lead and
  its place in the app clip) and `out/film.srt`.
- **Scenes:** `src/scenes.tsx` (one component per line id), the shared pieces in `src/kit.tsx` (backdrops,
  word-by-word type, lower thirds, callouts, the floating app frame, `useCue(phrase)` = the frame where that
  phrase is spoken). Fonts are local (`public/fonts`, loaded in `src/theme.ts`): headless Chrome in the cloud
  cannot fetch Google Fonts.
- **Render:** `node stills.mjs [ids…]` (one still per scene at `AT`=0.7 of it, into `out/stills/`), then
  `node render.mjs Film out/film.mp4` (~1 h on 4 cores), then `node finish.cjs`: the music under the voice
  (−16 LUFS), sentence-level captions, the web copy (CRF 23, faststart) and the poster into `public/video/`.
- **Music (owner, 2026-12-17, third round; supersedes the second):** a *simple drums-and-bass bed with nothing
  melodic on top* ("no whistling or high-pitched melody, it takes away from the narration"), a different bed for each
  section, changing where the section changes (`SECTIONS` in `finish.cjs`): opening `open-a`, the long road `road-b`,
  the Study Engine `demo-b`, the rest of Scripture and the desk `link-b`, how it is built `built-a`, the close
  `close-a` (an inspiring build). **No ducking** (owner: "I didn't ask for you to duck it under Parker, just keep it and
  lower the music"): every bed sits at one steady −33 LUFS, about 17 dB under the voice. When Parker finishes, the music
  rises about 9 dB as the logo lands, then fades. Before using a new track, measure it for high melody
  (`tonal>1k` and `peaks` in the session's melody check: the track with the whistle scored 85% peaks; the chosen
  beds score 1–14%).
- **Look (second round):** one navy ground under the whole film (`Ground` in `kit.tsx`); scenes slide in and out
  over it with a coloured streak (`Film.tsx`), except within the road of eras and between consecutive app scenes.
  Cards use the palette `P` in `theme.ts` (light faces, dark ink), never the background's navy. `Tile` is the card.
  Owner's rules: no dead or static screens (a new beat with every sentence), colour on every card, and the logo
  only at the very end.
- **Parker (third round):** lines with `parts` in `film.cjs` are voiced a sentence at a time by
  `scripts/tutorials/voice-parts.cjs` (each sentence in two or three deliveries, three or four takes each; the
  liveliest kept by `pick-parts.py`, joined with a short gap). Owner: the opening must start at once and be upbeat; the
  rapid-fire must sound *inspiring* (an "And so…" lead-in came out as a sigh: never start a line on a trailing "And
  so…" or an ellipsis). The opening now names the concern about AI and answers it (no "elephant in the room": that was
  the owner's shorthand, not a line). The old questions line is kept in `film.cjs` with `cut: true` so the audio file
  numbers stay put; `prep.cjs` skips it. The close: "Well, with great care, and with great joy, we welcome you to
  MinistryOS!"

### Pieces ready to use

- **Era photographs** (Troy's, used on the home page timeline): `src/assets/site/timeline-1455.jpg`,
  `-1611`, `-1737`, `-1890`, `-1908`, `-1980s`, `-2008`, `-today`. Also `open-word.jpg`, `tool-engine.jpg`,
  `final-pulpit.jpg`, `victory-soldier.jpg`, `tool-languages.jpg`, `tool-reader-bible.jpg`.
- **Timeline facts already on the site** (`ROAD` in `src/components/site/kit.tsx`; checked, keep them):
  c. 1455 printing press (Gutenberg); 1611 King James Version; 1737 Cruden's Concordance (Alexander Cruden,
  indexed by hand); 1890 Strong's Concordance (every word numbered and tied to Hebrew/Greek); 1908
  Thompson Chain-Reference Bible; 1980s the Bible on a computer; 2008 Bible apps on the phone. The home
  page's own list beside the hero: The Bible · The dictionary · The concordance · The study Bible · The
  internet ("a search bar and a thousand opinions") · MinistryOS ("all of it, working together").
- **The featured study** (`src/data/featuredStudy.ts`, shown by `FeaturedStudyView.tsx`; on the Study
  Engine page, "Featured study · 2 Peter 1:1–10 · Building a Life That Cannot Fall"). Its origin is not
  recorded, so call it "the featured study in the Study Engine"; do not claim it was written live on
  camera. What it draws out (all in that file):
  - Faith as knowledge of God: grace and peace multiplied "through the knowledge of God" (v2); "all things
    that pertain unto life and godliness, through the knowledge of him" (v3).
  - Two Greek words for knowledge: **epignōsis** (vv 2, 3, 8: knowing Him, relational) and **gnōsis**
    (v5: knowing how to walk). Relationship comes first.
  - The growth chain (vv 5–7): faith → virtue (aretē) → knowledge (gnōsis) → temperance (enkrateia) →
    patience (hypomonē) → godliness (eusebeia) → brotherly kindness (philadelphia) → charity (agapē).
    "Not a list, it is architecture"; each builds on the one before; "If Missing" for each.
  - Goal: "partakers of the divine nature" (v4): transformation, not modification. Corruption vs formation.
  - The promise: "if ye do these things, ye shall never fall" (v10): structural stability, not a feeling.
  - Cross-references: Galatians 5:22–23, Hebrews 6:1, James 1:2–4, Colossians 3:12–14, Philippians 1:6,
    Romans 5:3–5, John 17:3, Romans 12:2.
  - **Do not show its "Doctrinal Connections" block** (behind "Go deeper"): it says "Apostolic".
- **Screen recordings of the app**: `scripts/tutorials/record.cjs` drives the stand-in app (sample data)
  and records 1920×1080 frames. See `scripts/tutorials/README.md`. For the film, record clean silent clips
  of the featured study, the Bible Reader (Greek on) and the Message Builder, then place them inside
  Remotion (`<OffthreadVideo>`) in animated frames with callouts.

---

## 3. The plan for the film

### Script (first draft, about 950 words ≈ 6 minutes at Parker's pace; refine freely)

1. **Welcome.** "Welcome. Before we show you anything, we want to sit down with you and talk honestly
   about something. A lot of believers are uneasy about artificial intelligence. And we understand why."
2. **The questions.** "Will it replace the work God called me to do? Will it drift from the truth of
   Scripture? Will it put words in my mouth that aren't mine? Can I even trust what it tells me? Those are
   fair questions, and they deserve straight answers."
3. **The surface.** "Here's what we've found. Most people have only ever used AI at the surface: a quick
   question, and a quick answer. Very few have ever seen what it can do when it's engineered, carefully,
   for one purpose. So in the next few minutes we want to show you two things: that there's nothing here
   to fear, and how a tool like this can transform your study, your ministry, and your walk with God."
4. **Not the first tool.** "And let's start with this: this isn't the first time believers have reached
   for a tool to open the Word. Every serious student of Scripture, in every generation, has."
5. **1455** "Around fourteen fifty-five, the printing press put the Bible into the hands of ordinary
   people, and Scripture began to move from the lectern into the home."
6. **1611** "In sixteen eleven came the King James Version: a Bible in the common tongue, made to be read
   aloud. Four centuries later, a great many pulpits still stand on it."
7. **1737** "Then came the concordances. In seventeen thirty-seven, one man, Alexander Cruden, indexed the
   words of the English Bible by hand, so a reader could find every place a word appears."
8. **Dictionaries, 1890** "Bible dictionaries opened up what a word meant, and the world it was written
   in. And in eighteen ninety, Strong's numbered every word of the King James Bible and tied it to its
   Hebrew or Greek original. The original languages opened to people who'd never studied them."
9. **1908** "Study Bibles put notes and chains of references right in the margin. The Thompson
   Chain-Reference Bible, in nineteen oh eight, linked thousands of topics, so one verse led to the next."
10. **1980s** "Then the computer, and the internet. Searches that took an evening with a concordance took a
    second. Though the internet also brought a search bar, and a thousand opinions."
11. **2008** "And in two thousand eight, Bible apps put the whole text, in many translations, in your
    pocket."
12. **The point.** "Not one of these tools replaced the Word, or the hours you spend in it. Every one of
    them was made to help you draw out the revelation and understanding that's already there, more
    completely, and more clearly."
13. **Today.** "And today there's a new kind of tool. Every tool before it was a fixed reference: a book
    that waits for you to look something up. Artificial intelligence, engineered the right way, can
    research on your behalf."
14. **All in one.** "It's the dictionary. It's the concordance. It's the study Bible, the Greek and the
    Hebrew, and the cross-references, all working together, at once, on the passage in front of you, with a
    clarity that used to take weeks."
15. **Demo opens.** "So let me show you what that looks like. This is the Study Engine inside MinistryOS.
    You can start from a verse, a word, a passage, a theme, or a person in the Bible. Let's open the
    featured study: Second Peter, chapter one, verses one through ten."
16. "It starts where you should: with the text itself, in the King James, and the big picture. This isn't
    a list of tips. It's a passage about building a life that cannot fall."
17. "Then it does what a careful student does over hours of study. It notices that Peter ties everything
    to one source. Grace and peace are multiplied, verse two, through the knowledge of God. All things that
    pertain unto life and godliness, verse three, come through the knowledge of Him."
18. "And then it goes under the English. Peter uses two different Greek words for knowledge. Epignōsis, in
    verses two, three and eight: knowing Him. And gnōsis, in verse five: knowing how to walk. One is
    relationship; the other is how you live it out. Relationship comes first."
19. "Now verses five through seven: add to your faith virtue; and to virtue knowledge; and on through
    temperance, patience, godliness, brotherly kindness and charity. It shows you this isn't a list. It's
    architecture. Each one builds on the one before it, and it tells you what happens when one is missing."
20. "Every word in the chain is opened up: virtue, aretē, moral courage; temperance, self-mastery;
    patience, hypomonē, endurance under pressure; charity, agapē, the summit of it all."
21. "And it brings you to the promise in verse ten: if ye do these things, ye shall never fall. Not a
    feeling of security, but structural stability: a life built in the right order, on the right
    foundation."
22. "And it connects it to the rest of Scripture: the fruit of the Spirit in Galatians five, patience
    perfected through trials in James one, another chain in Romans five, and John seventeen three: this is
    life eternal, that they might know thee."
23. "Think about what that would have taken with a shelf of books: the lexicon, the concordance, the
    commentaries, the cross-references, and the weeks to bring them together. And it all comes back to the
    same place: the text."
24. **The rest of the desk.** "And it's not only the Study Engine. In the Bible Reader, the Hebrew and
    Greek sit right under the English, and a study assistant reads alongside you. If you preach or teach,
    the Message Builder helps you build the burden God gave you into a complete message, in your own voice.
    And Walk in Victory brings it home to your own walk with God, every day."
25. **Engineering.** "Now let's talk about how it's built, because this is where the fear usually lives.
    The team at MinistryOS has put hundreds of hours of engineering into this, to do one specific thing:
    stay faithful to Scripture."
26. "Before the Study Engine writes a word, it's handed the King James text of your passage, the original
    Hebrew and Greek words, and the cross-references most linked to it. The verses it quotes in its
    cross-references and chains are checked against the King James text itself. It's built not to drift,
    and not to bring opinions of its own. It works inside a fixed doctrinal framework, always anchored in
    Scripture."
27. **What it can't do.** "And here's what it will never do. It can't pray. It can't seek the face of God.
    It can't receive inspiration, and it can't tell you what God is saying to you. Those belong to you, and
    to your time in His presence."
28. "What it can do is show you what's already in the text: the revelation God already put there. It helps
    you get there sooner, with greater depth, greater clarity, and greater impact. It won't replace you. It
    makes you better at what God has called you to do."
29. **Rapid fire.** "So if you want change. If you want to come prepared, with a depth you've never
    brought before. If you've carried questions about Scripture for years, and you're ready for answers. If
    you want your study richer, your teaching stronger, and your walk with God clearer…"
30. **Present.** "Then, with great care, and with great joy, we proudly present to you: MinistryOS."

### Motion ideas per section (Remotion)

- Open: slow particles or light over an open Bible (`open-word.jpg`); the headline sets in word by word.
- Questions: four question cards that rise, settle, and dim as the next arrives.
- Surface: a horizon line; the "surface" above, layers of depth revealing below as the camera sinks.
- Timeline: a gold line drawing left to right; each era's photo slides in with a slow push-in, the year
  counting up to it (1455 → 1611 → …), its title and one line set in.
- All in one: the tools (dictionary, concordance, study Bible, Greek & Hebrew, cross-references) as cards
  that orbit, then converge into one glowing MinistryOS core.
- Demo: the recorded app clips in a floating screen frame that pans and zooms to the part being described,
  with gold callouts ("epignōsis · knowing Him", "gnōsis · knowing how to walk"); the growth chain rebuilt
  as stacked stones/architecture, each quality laid in order; cross-reference arcs from 2 Peter 1 to
  Galatians 5, James 1, Romans 5 and John 17 (the home page's arc style).
- Engineering: a flow diagram — passage → (KJV text · Hebrew/Greek · cross-references) → the engine →
  quote check → you — with a guardrail rail drawn either side.
- Can't: four statements, each set in and held.
- Rapid fire: kinetic type, quick and confident.
- Present: the wordmark `Ministry` + gold `OS`, one word, revealed with light.

Design language: navy `#1a2332`/ink `#0d131c`, gold `#c9952b` / `#d9b46a`, cream `#f3ede2`; Cormorant
Garamond (display, italic gold emphasis), Manrope (interface), EB Garamond (scripture). 1920×1080, 30 fps.

---

## 4. Narration: Parker

- **Cartesia**, voice **"Parker"** `30894953-bcce-41fe-892c-15ce19c843ff`, model `sonic-latest`.
  `scripts/tutorials/voice.cjs` makes one clip per line (`audio/<name>/NN.wav`).
- **Delivery for this film:** serious, warm, confident — **not** excited. Use
  `voice: { emotion: 'confident', speed: 1.05, takes: 4 }` (Troy's "sample D", 2026-12-14, was
  `confident` at 1.1: "confident, matter-of-fact and encouraging"). The product videos use
  `{ emotion: 'excited', speed: 1.1, takes: 3 }`; this one should not.
- Several takes per line; `pick-takes.py` keeps the best (it needs Python with `librosa`; point
  `TUT_PYTHON` at that Python). It disqualifies a breathy start (> 0.12 s before the voice) and prefers a
  rising, energetic line.
- **Lines that start on a soft "Th", "S" or "H" come out breathy.** Reword them to start on a voiced
  sound ("And…", "When…", "Now…"). Remake only the affected lines (`--only=3,7`).
- A step may carry `speak` (how Parker says it) separate from `say` (the caption):
  `say: '…MinistryOS…', speak: '…Ministry O.S.…'`; Greek words spelled as they sound
  (`epignōsis` → "eh-pig-NO-sis", `gnōsis` → "NO-sis", `aretē` → "ar-eh-TAY", `hypomonē` →
  "hoo-po-mo-NAY", `agapē` → "ah-GAH-pay").
- **The Cartesia key.** In a Claude cloud session it is a network secret on the environment (added by the
  proxy). On your own computer, set `CARTESIA_API_KEY` in the environment; never write it into a file in
  the repo.

## 5. Music

- Owner's style: **mildly upbeat lo-fi with a beat and a melody**, a different track per video, kept low
  (bed at −37 LUFS, ducked under the voice; voice at −16 LUFS). For the flagship a slightly more cinematic
  lo-fi is fine, still with a beat.
- Tracks are made with **vidIQ** (`vidiq_generate_music`, 25 credits each, up to 180 s; two can be
  crossfaded for a longer film). Every track used so far is listed in `scripts/tutorials/music/library.json`
  with its download URL; do not reuse one. Balance on 2026-12-16: about 6,085 credits.

## 6. Captions and delivery

- Captions from the script lines (`say`), as `.srt` and `.vtt`; the web copy re-encoded H.264 CRF 23 with
  `+faststart`, poster = the title card, in `public/video/`.
- On the home page: under the "Every generation reached for a tool to open the Word." section, using
  `HeroVideo` from `src/components/site/kit.tsx` (preload none, poster, captions track). Follow the mobile
  rule in CLAUDE.md (on a phone: heading → video → the rest).

## 7. Working notes

- **No Lovable** (owner, 2026-12-17): do not use Lovable's tools or the Lovable Cloud database. Production
  is the owner's Supabase project `bxsoxypoztuahqffutge`; the site is built by Netlify from `main`.
- The stand-in app (for screen recordings) needs the dev server started with the production settings,
  because Lovable's bot rewrote `.env` to the retired project: export the three `VITE_SUPABASE_*` lines from
  `git show 5028b5a:.env`, then `npx vite --host 127.0.0.1 --port 8080`.
- Git: work on a branch, commit with the trailer lines the session gives you, merge (never rebase) `main`
  in before pushing, run `npm run build`; Troy has authorised pushing to `main`.
- Remotion licence: free for individuals and companies of up to three people; check
  https://www.remotion.dev/license if the team grows.

## 8. If it is changed later

1. A line's words: edit `film.cjs`, `node voice.cjs film --only=N`, then `node prep.cjs` (timings follow).
2. A scene's look: edit `src/scenes.tsx`, check with `node stills.mjs <id>`.
3. Render, `node finish.cjs`, build the site, push.
