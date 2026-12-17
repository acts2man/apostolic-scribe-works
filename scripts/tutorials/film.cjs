// "What is MinistryOS" — the flagship film for the home page (2026-12-17). Owner's brief and the claim rules
// are in scripts/film/HANDOFF.md. This file holds the narration: one entry per line, in order.
//   id    the scene it drives in the Remotion film (scripts/film/src/scenes)
//   kind  'mg' = a motion-graphics scene; 'app' = a recording of the app (see film-app.cjs), with motion overlays
//   say   the caption (spelled as the site spells it: MinistryOS, epignōsis …)
//   speak how Parker says it, where that differs
// Delivery (owner, 2026-12-17): serious and warm, "not that his tone needs to be excited" → confident, 1.05.
// Claims checked against the code and CLAUDE.md on 2026-12-17: the history from the site's ROAD (kit.tsx); the
// Study Engine's grounding and quote check (CLAUDE.md "Study Engine grounding"); "a fixed doctrinal framework";
// the featured study's content from src/data/featuredStudy.ts (its KJV text included). Never "unbiased"/"neutral".
const M = 'MinistryOS', MS = 'Ministry O.S.';
// Lines remade with more takes (first picks started on a breath, or fell away at the end).
const REDO = ['era2008', 'passage', 'source', 'built'];
const L = (id, kind, say, extra = {}) => ({ id, kind, say, ...extra });

const lines = [
  // ── Welcome and the fear ──
  // Owner, 2026-12-17 (third round): open straight on "Welcome to this overview", name the real concern about AI and
  // answer it with confidence, then go below the surface. Lines with `parts` are voiced one sentence at a time
  // (voice-parts.cjs), so the energy holds across the line; the liveliest take of each sentence is kept.
  L('open', 'mg', `Welcome to this overview of ${M}. Let’s talk honestly about artificial intelligence. Many believers worry that it will drift from Scripture, put words in their mouth, or replace the work God called them to do. But the truth is this: ${M} was engineered to stay inside Scripture. It’s grounded in the King James text, it’s built to bring no opinions of its own, and it will never take your place. What it will do is take you deeper into the Word than you’ve ever gone, and faster than you thought possible.`,
    { parts: [`Welcome to this overview of ${MS}`, 'Let’s talk honestly about artificial intelligence.', 'Many believers worry that it will drift from Scripture, put words in their mouth, or replace the work God called them to do.',
      `But the truth is this: ${MS} was engineered to stay inside Scripture.`, 'It’s grounded in the King James text, it’s built to bring no opinions of its own, and it will never take your place.',
      'What it will do is take you deeper into the Word than you’ve ever gone, and faster than you thought possible!'], partVoice: [{ emotion: 'happy', speed: 1.1 }, { emotion: 'excited', speed: 1.1 }] }),
  // cut in the third round (owner: the opening was too slow); kept here so the audio file numbers stay as they are
  L('questions', 'mg', 'Will it replace the work God called me to do? Will it drift from the truth of Scripture? Will it put words in my mouth that aren’t mine? Can I even trust what it tells me? Those are fair questions, and they deserve straight answers.', { cut: true }),
  L('surface', 'mg', 'Most people have only ever seen AI at the surface: a quick question, and a quick answer. But engineered carefully, for one purpose, it goes below the surface: into the text, the original words, the context, and the whole counsel of Scripture.',
    { parts: ['Most people have only ever seen A.I. at the surface: a quick question, and a quick answer.', 'But engineered carefully, for one purpose, it goes below the surface: into the text, the original words, the context, and the whole counsel of Scripture.'], partVoice: [{ emotion: 'happy', speed: 1.08 }, { emotion: 'confident', speed: 1.08 }] }),

  // ── The long road ──
  L('notfirst', 'mg', 'And this isn’t the first time believers have reached for a tool to open the Word. Every serious student of Scripture, in every generation, has.',
    { parts: ['And this isn’t the first time believers have reached for a tool to open the Word.', 'Every serious student of Scripture, in every generation, has.'], partVoice: [{ emotion: 'happy', speed: 1.08 }, { emotion: 'confident', speed: 1.08 }] }),
  L('era1455', 'mg', 'Around fourteen fifty-five, the printing press put the Bible into the hands of ordinary people, and Scripture began to move from the lectern into the home.'),
  L('era1611', 'mg', 'In sixteen eleven came the King James Version: a Bible in the common tongue, made to be read aloud. Four centuries later, a great many pulpits still stand on it.'),
  L('era1737', 'mg', 'And then came the concordances. In seventeen thirty-seven, one man, Alexander Cruden, indexed the words of the English Bible by hand, so a reader could find every place a word appears.'),
  L('era1890', 'mg', 'Bible dictionaries opened up what a word meant, and the world it was written in. And in eighteen ninety, Strong’s numbered every word of the King James Bible, and tied it to its Hebrew or Greek original. The original languages opened to people who’d never studied them.'),
  L('era1908', 'mg', 'And study Bibles put notes and chains of references right in the margin. The Thompson Chain-Reference Bible, in nineteen oh eight, linked thousands of topics, so one verse led to the next.'),
  L('era1980', 'mg', 'And then the computer, and the internet. Searches that took an evening with a concordance took a second. Though the internet also brought a search bar, and a thousand opinions.'),
  L('era2008', 'mg', 'And in two thousand eight, Bible apps put the whole text, in many translations, right in your pocket.'),
  L('point', 'mg', 'Not one of these tools replaced the Word, or the hours you spend in it. Every one of them was made to help you draw out the revelation and understanding that’s already there, more completely, and more clearly.'),

  // ── Today ──
  L('today', 'mg', 'And today, there’s a new kind of tool. Every tool before it was a fixed reference: a book that waits for you to look something up. Artificial intelligence, engineered the right way, can research on your behalf.'),
  L('allinone', 'mg', 'It’s the dictionary. It’s the concordance. It’s the study Bible, the Greek and the Hebrew, and the cross-references, all working together, at once, on the passage in front of you, with a clarity that used to take weeks.'),

  // ── Let me show you: the featured study, 2 Peter 1:1–10 ──
  L('engine', 'app', `Now let me show you what that looks like. This is the Study Engine inside ${M}. You can start from a verse, a word, a passage, a theme, or a person in the Bible. Let’s open the featured study: Second Peter, chapter one, verses one through ten.`,
    { speak: `Now let me show you what that looks like. This is the Study Engine inside ${MS} You can start from a verse, a word, a passage, a theme, or a person in the Bible. Let’s open the featured study: Second Peter, chapter one, verses one through ten.` }),
  L('passage', 'app', 'It starts where you should: with the text itself, in the King James, and the big picture. And this isn’t a list of tips. It’s a passage about building a life that cannot fall.'),
  L('source', 'app', 'Next, it does what a careful student does over hours of study. It notices that Peter ties everything to one source. Grace and peace are multiplied, verse two, through the knowledge of God. And all things that pertain unto life and godliness, verse three, come through the knowledge of Him.'),
  L('greek', 'app', 'And then it goes under the English. Peter uses two different Greek words for knowledge. Epignōsis, in verses two, three and eight: knowing Him. And gnōsis, in verse five: knowing how to walk. One is relationship; the other is how you live it out. And relationship comes first.',
    { speak: 'And then it goes under the English. Peter uses two different Greek words for knowledge. Eh-pig-NO-sis, in verses two, three and eight: knowing Him. And NO-sis, in verse five: knowing how to walk. One is relationship; the other is how you live it out. And relationship comes first.' }),
  L('chain', 'mg', 'Now look at verses five through seven. Add to your faith virtue; and to virtue knowledge; and on through temperance, patience, godliness, brotherly kindness, and charity. It shows you this isn’t a list. It’s architecture. Each one builds on the one before it, and it tells you what happens when one is missing.'),
  L('words', 'app', 'Every word in the chain is opened up: virtue, aretē, moral courage. Temperance, self-mastery. Patience, hypomonē, endurance under pressure. And charity, agapē, the summit of it all.',
    { speak: 'Every word in the chain is opened up: virtue, ar-eh-TAY, moral courage. Temperance, self-mastery. Patience, hoo-po-mo-NAY, endurance under pressure. And charity, ah-GAH-pay, the summit of it all.' }),
  L('promise', 'app', 'And it brings you to the promise in verse ten: if ye do these things, ye shall never fall. Not a feeling of security, but structural stability: a life built in the right order, on the right foundation.'),
  L('arcs', 'mg', 'And it connects it to the rest of Scripture: the fruit of the Spirit in Galatians five, patience perfected through trials in James one, another chain in Romans five, and John seventeen, three: this is life eternal, that they might know thee.'),
  L('weeks', 'mg', 'Now think about what that would have taken with a shelf of books: the lexicon, the concordance, the commentaries, the cross-references, and the weeks it took to bring them all together. And it all comes back to the same place: the text.'),

  // ── The rest of the desk ──
  L('desk', 'app', 'And it’s not only the Study Engine. In the Bible Reader, the Hebrew and the Greek sit right under the English, and a study assistant reads alongside you. If you preach or teach, the Message Builder helps you build the burden God gave you into a complete message, in your own voice. And Walk in Victory brings it all home, to your own walk with God, every day.'),

  // ── The engineering ──
  L('built', 'mg', `Now let’s talk about how it’s built, because this is where the fear usually lives. The team at ${M} has put hundreds of hours of engineering into this, to do one specific thing: stay faithful to Scripture.`,
    { speak: `Now let’s talk about how it’s built, because this is where the fear usually lives. The team at ${MS} has put hundreds of hours of engineering into this, to do one specific thing: stay faithful to Scripture.` }),
  L('flow', 'mg', 'Before the Study Engine writes a single word, it’s handed the King James text of your passage, the original Hebrew and Greek words, and the cross-references most linked to it. The verses it quotes in its cross-references and chains are checked against the King James text itself. It’s built not to drift, and not to bring opinions of its own. It works inside a fixed doctrinal framework, always anchored in Scripture.'),

  // ── What it will never do ──
  L('cannot', 'mg', 'And here’s what it will never do. It can’t pray. It can’t seek the face of God. It can’t receive inspiration, and it can’t tell you what God is saying to you. Those belong to you, and to your time in His presence.'),
  L('better', 'mg', 'What it can do is show you what’s already in the text: the revelation God already put there. It helps you get there sooner, with greater depth, greater clarity, and greater impact. It won’t replace you. It makes you better at what God has called you to do.'),

  // ── The invitation ──
  // owner 2026-12-17: the close turns positive and encouraging (not over-excited), and asks; then "Well…", no "And then".
  L('rapid', 'mg', 'Do you want change? Do you want to come prepared, with a depth you’ve never brought before? Are there questions about Scripture you’ve carried for years, and are you ready for answers? Do you want your study richer, your teaching stronger, and your walk with God clearer?',
    { parts: ['Do you want change?', 'Do you want to come prepared, with a depth you’ve never brought before?', 'Are there questions about Scripture you’ve carried for years, and are you ready for answers?', 'Do you want your study richer, your teaching stronger, and your walk with God clearer?'],
      partVoice: [{ emotion: 'excited', speed: 1.1 }, { emotion: 'enthusiastic', speed: 1.1 }, { emotion: 'triumphant', speed: 1.1 }], gap: 0.28 }),
  L('present', 'mg', `Well, with great care, and with great joy, we welcome you to ${M}!`,
    { parts: [`Well, with great care, and with great joy, we welcome you to ${MS}!`], partVoice: [{ emotion: 'excited', speed: 1.05 }, { emotion: 'enthusiastic', speed: 1.05 }] }),
];

module.exports = {
  name: 'film', lines,
  // voice.cjs reads `steps`; every line is one clip, audio/film/NN.wav in this order.
  steps: lines.map((l) => ({ say: l.say, speak: l.speak, voice: l.voice || (REDO.includes(l.id) ? { takes: 7 } : undefined) })),
  voice: { emotion: 'confident', speed: 1.05, takes: 4 },
};
