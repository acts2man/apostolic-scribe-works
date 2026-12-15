// "The Bible Reader" — the in-depth walkthrough for the public site (2026-12-15), built on the in-app
// Bible Reader tutorial (bible.cjs) and made in the style the owner approved for "How Preach works":
// slides that set up the idea, then every tool, upbeat narration. Public pages may say "AI".
// Claims checked against the code / database on 2026-12-15:
//   - the Reader's tools are looked up from tables, never generated (CLAUDE.md "What the public copy may
//     claim": "looked up, the same answer every time" is said of the Reader) — the study assistant is the
//     one part that writes, and the script says so; it runs under the doctrinal rules in study-chat
//     (no KJV rule there, so KJV is not claimed for it);
//   - 31,102 KJV verses tied to Strong's (kjv_strongs), 14,197 lexicon entries, 589,029 cross-references;
//   - Compare: six translations beside the KJV (services/bibleApi.ts TRANSLATIONS);
//   - Map: seven regions (Galilee and Judea … Patmos and the seven churches);
//   - Text: size, serif/sans, light/sepia/dark, spacing, words of Jesus in red or plain;
//   - Notes gathers notes from the Reader, the Study Engine and Verse Reference.
const { slide } = require('./slides.cjs');
const base = require('./bible.cjs');

const tool = (name) => `.mx-rbar .mx-tbtn >> text=${name}`;

const slides = {
  open: slide({ eyebrow: 'Ministry OS · The Bible Reader', title: 'Your Bible. <em>Your whole study shelf.</em>', cols: [['Concordance', 'Every place a word appears.'], ['Lexicon', 'The Hebrew and Greek behind it.'], ['Cross-references', 'Scripture speaking to scripture.'], ['Atlas', 'Where it all happened.']] }),
  looked: slide({ eyebrow: 'What makes it different', title: 'Looked up. <em>Never guessed.</em>', sub: 'Every tool reads from the source, so the same verse gives the same answer every time.' }),
  numbers: slide({ eyebrow: 'Behind every page', title: 'A library, <em>built in</em>', cols: [['31,102', 'verses of the King James Bible, word by word tied to the Hebrew and Greek'], ['14,197', 'lexicon entries, from Strong’s numbering'], ['589,029', 'cross-references, one passage to another']] }),
  close: slide({ eyebrow: 'Ministry OS · The Bible Reader', title: 'Read <em>deeper.</em>', sub: 'The King James text first, a whole study library around it, and every tool one tap away.' }),
};

const steps = [
  // ── The idea ──
  { say: 'Think about everything on a serious Bible student’s shelf: a concordance, a Greek and Hebrew lexicon, a book of cross-references, a Bible atlas, and a few other translations. Now imagine all of it built right around the text you’re reading!',
    act: async (T) => { await T.at(1, 1700); await T.at(2, 1300); await T.at(3, 1500); await T.at(4, 1500); } },
  { say: 'Welcome to the Bible Reader in Ministry OS! And here’s what makes it different: every one of these tools is looked up, not guessed, so the same verse gives you the same answer every time.',
    voice: { takes: 6 },  // "That’s…" started breathy in every take (2026-12-15)
    act: async (T) => { await T.slide('looked', 900); } },
  { say: 'Behind it sit thirty-one thousand verses of the King James Bible, word by word tied to the Hebrew and Greek, more than fourteen thousand lexicon entries, and over half a million cross-references. Let’s open it up!',
    act: async (T) => { await T.slide('numbers', 700); await T.at(1, 3200); await T.at(2, 2600); await T.at(3, 1500); } },

  // ── Reading ──
  { say: 'Here it is: the King James text, clean and easy to read, with the words of Jesus in red.',
    act: async (T) => { await T.goto('/bible', 2200); await T.hover('.mx-chap h1'); await T.wait(400); await T.reveal('#verse-3', 'center', 700); await T.hover('#verse-3 .mx-vt'); } },
  { say: 'Make the page your own, with the text size, the typeface, a light, sepia or dark page, and the line spacing.',
    act: async (T) => { await T.click(tool('Text')); await T.wait(600); await T.hoverIf('text="Serif"'); await T.wait(150); await T.click('text=/^Aa\\s*Sepia$/'); await T.wait(800); await T.click('text=/^Aa\\s*Light$/'); await T.wait(250); await T.key('Escape'); } },
  { say: 'Getting anywhere is quick. Every book has its own colour-coded tile, grouped by kind. Choose the book, then the chapter, then the verse, and you’re right there!',
    act: async (T) => { await T.click('.mx-rbar button >> text=/John\\s*3/'); await T.wait(600); await T.hover('.mos-bookgrid button >> text=/^GEN$/'); await T.wait(300); await T.click('.mos-bookgrid button >> text=/^JHN$/'); await T.wait(300); await T.click('.mx-chaps button >> text=/^3$/'); await T.wait(300); await T.click('.mx-chaps button >> text=/^16$/'); await T.wait(700); await T.click('.mos-vbar-x'); } },

  // ── A verse ──
  { say: 'Tap any verse, and everything you need is right there: highlight it in one of five colours, bookmark it, write a note, or copy it.',
    act: async (T) => { await T.click('#verse-16 .mx-vt'); await T.wait(600); await T.hover('.mos-vbar-dots [data-hl="gold"]'); await T.wait(250); await T.click('.mos-vbar-dots [data-hl="green"]'); await T.wait(500); await T.click('.mos-vbar > button >> text=/Save/'); await T.wait(400); await T.hover('.mos-vbar > button >> text=/Note/'); await T.wait(300); await T.hover('.mos-vbar > button >> text=/Copy/'); } },
  { say: 'Cross-references show every place scripture speaks to that verse, in Bible order, drawn from more than half a million links.',
    act: async (T) => { await T.click('.mos-vbar > button >> text=/Refs/'); await T.wait(1300); await T.hover('.mos-tool-sheet .mos-vrow >> nth=0'); await T.wait(1100); await T.hover('.mos-tool-sheet .mos-vrow >> nth=3'); } },

  // ── The original languages ──
  { say: 'Turn on Greek, and the original word sits right under every English word: Greek in the New Testament, and Hebrew in the Old.',
    act: async (T) => { await T.key('Escape'); await T.click('.mos-vbar-x'); await T.click(tool('Greek')); await T.wait(1200); await T.reveal('#verse-16', 'center', 650); await T.hover('#verse-16 .mx-w >> text=/^God$/'); await T.wait(800); await T.hover('#verse-16 .mx-w >> text=/^world,?$/'); } },
  { say: 'Tap a word to see the original, its Strong’s number, and exactly what it means.',
    act: async (T) => { await T.click('#verse-16 .mx-w >> text=/^loved$/'); await T.wait(1100); await T.hover('.mx-lex-word'); await T.wait(800); await T.hover('.mx-lex-def'); } },
  { say: 'Then see every verse where that same original word appears. That’s a full concordance, built right in!',
    act: async (T) => { await T.click('role=button[name=/Every verse with/]'); await T.wait(1400); await T.hover('.mos-tool-sheet .mos-vrow >> nth=1'); await T.wait(600); await T.hover('.mos-tool-sheet .mos-vrow >> nth=3'); } },

  // ── Finding and comparing ──
  { say: 'You can search the whole Bible for any word or phrase, and every match is marked for you, in every verse it finds.',
    voice: { takes: 5 },  // starting on "S" gave a 0.38 s hiss before the voice
    act: async (T) => { await T.key('Escape'); await T.click(tool('Greek')); await T.wait(300); await T.click(tool('Search')); await T.wait(400); await T.click('.mos-tool-sheet input'); await T.type('.mos-tool-sheet input', 'born again', 45); await T.key('Enter'); await T.wait(900); await T.hover('.mos-tool-sheet .mos-vrow >> nth=0'); } },
  { say: 'Compare sets a second translation right beside the King James, verse by verse, with six to choose from, including the American Standard, Young’s Literal, and the Berean Standard Bible.',
    act: async (T) => { await T.key('Escape'); await T.click(tool('Compare')); await T.wait(1600); await T.hoverIf('.mos-cmp-strip'); await T.wait(900); await T.hover('.mos-vcmp >> nth=2'); await T.wait(1200); } },
  { say: 'Open the map, and see where it all happened: from Galilee and Judea, to the journeys of Paul, all the way to the island of Patmos and the seven churches!',
    act: async (T) => { await T.click('.mos-cmp-off'); await T.wait(400); await T.click(tool('Map')); await T.wait(1100); await T.hoverIf('text=/Galilee and Judea/'); await T.wait(500); await T.clickIf('text=/Paul.s world/'); await T.wait(1200); await T.clickIf('text=/Patmos and the seven churches/'); await T.wait(900); } },

  // ── Keeping your place ──
  { say: 'Everything you highlight or bookmark is kept under Saved, ready when you come back.',
    voice: { takes: 5 },  // the first pick fell 28 Hz across the line
    act: async (T) => { await T.key('Escape'); await T.click(tool('Saved')); await T.wait(900); await T.hover('.mos-tool-sheet .mos-vrow >> nth=0'); await T.wait(300); await T.click('.mos-tool-sheet .mx-seg button >> nth=1'); await T.wait(500); } },
  { say: 'History takes you straight back to wherever you’ve been reading.',
    voice: { takes: 5 },  // the first pick fell 46 Hz across the line
    act: async (T) => { await T.key('Escape'); await T.click(tool('History')); await T.wait(800); await T.hoverIf('text=/John 3/ >> nth=-1'); await T.wait(200); } },

  // ── Going deeper ──
  { say: 'And when you want to go deeper, the study assistant reads the chapter alongside you. Ask it anything about the passage, and it answers from the text, within the same fixed doctrinal framework.',
    act: async (T) => { await T.key('Escape'); await T.click('textarea >> nth=-1'); await T.type('textarea >> nth=-1', 'Who was Nicodemus?', 55); await T.key('Enter'); await T.wait(2300); await T.hover('.mos-schat-reply >> nth=-1'); await T.wait(900); } },
  { say: 'Your notes are all gathered in one place, from the Reader, the Study Engine and Verse Reference, so nothing you write is ever lost.',
    act: async (T) => { await T.click(tool('Notes')); await T.wait(2200); await T.hoverIf('text=/Everything worth/'); await T.wait(900); await T.hoverIf('text=/^Bible Reader\\s*\\d+$/'); await T.wait(600); await T.hoverIf('text=/^Study Engine\\s*\\d+$/'); await T.wait(500); await T.hoverIf('text=/^Verse Reference\\s*\\d+$/'); } },

  // ── Close ──
  { say: 'And there you have it: the Bible Reader! The King James text first, a whole study library around it, and every tool just one tap away. Open it, and read deeper!',
    voice: { takes: 6 },
    act: async (T) => { await T.slide('close', 900); } },
];

module.exports = {
  name: 'bible-deep', path: '/__slide/open', harness: 'base', env: base.env, music: 'mix-06-01',
  voice: { emotion: 'excited', speed: 1.1, takes: 3 },
  title: { eyebrow: 'Ministry OS · Study', title: 'The Bible Reader', sub: 'Your Bible, with a whole study library built in' },
  end: { eyebrow: 'Ministry OS', title: 'Open the Bible Reader', sub: 'and read deeper — at getministryos.com' },
  setup: base.setup, slides, steps,
};
