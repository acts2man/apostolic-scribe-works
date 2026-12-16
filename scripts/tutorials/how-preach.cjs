// "How Preach works" — the in-depth walkthrough for the public site (homepage, Message Builder and
// ministers pages), 2026-12-14. Public pages may say "AI" (owner's exception). Every claim below was
// checked against the code on 2026-12-14:
//   - five reading passes (analyze-voice pass1–pass5: structure, movement, altar/tone/language,
//     how the preacher thinks, cadence) → the Report's Preaching Mind / Message Pattern / Tone /
//     Cadence + Delivery sections, each with a confidence level;
//   - the ten messages that teach the voice ("Choose my 10 for me" = rank_voice_corpus), the phrases
//     pulled from them, standing rules (correction_memory, saved only when the preacher chooses
//     "Remember this going forward") — that offer is not in the current builder (2026-12-15), so the video no longer claims it;
//   - Voice reference Quick / Standard / Full Depth = a few / several / all ten messages;
//   - both build paths end in a separate doctrine check that changes only what doctrine requires
//     (job-worker PASS 3, generate-direct Call B), KJV primary; incomplete drafts are refused;
//   - uploads: paste, or a .txt / .md / .doc / .docx / .pdf file (no recording route since 2026-12-12).
// The owner on the team: "a minimum of 2 people … hundreds of hours is accurate" — so "the team at
// Ministry OS" and "hundreds of hours", and nothing about its size.
const B = require('./standin/builder.cjs');
const PROFILE = require('./samples/voice-profile.cjs');
const { slide } = require('./slides.cjs');

const MANUSCRIPT = '# The Vine and the Branches\n\n' + B.VINE
  .filter((s) => s.content && !['scripture', 'extraNotes', 'apostolicInsight'].includes(s.id))
  .map((s) => '## ' + s.label.toUpperCase() + '\n\n' + s.content).join('\n\n');
const OPENING_BEFORE = B.VINE.find((s) => s.id === 'opening').content;
const OPENING_AFTER = 'What are you connected to?\n\nThat is the question Jesus leaves on the table that last night. The supper is over. Judas has gone out into the dark… and the cross is hours away.\n\nHe does not hand them a method. He tells eleven men who are about to be scattered one thing… stay.';

let readyAt = 0;
async function setup(ctx) {
  await B.setupBuilder(ctx, {
    sessions: [],
    fn: {
      'analyze-voice': PROFILE,
      'job-dispatcher': () => { readyAt = Date.now() + 8000; return { job_id: 'job-tutorial', success: true }; },
      'sermon-chat': () => new Promise((r) => setTimeout(() => r({ success: true, text: 'Done — the Opening now starts with the question, and it’s shorter. Nothing else was changed.', clarification: null, undo: false,
        edits: [{ section_id: 'opening', section_label: 'Opening', instruction: 'Make the opening shorter and start with the question.', before: OPENING_BEFORE.slice(0, 160), after: OPENING_AFTER.slice(0, 160), newContent: OPENING_AFTER }] }), 1200)),
    },
    tables: {
      sermon_results: () => (readyAt && Date.now() > readyAt ? [{ full_manuscript: MANUSCRIPT, title: 'The Vine and the Branches', scripture: 'John 15:1-8', topic: null }] : []),
      ai_jobs: () => [],
    },
  });
}

const slides = {
  open: slide({ eyebrow: 'Ministry OS · Preach', title: 'Built for the preacher. <em>Not instead of you.</em>' }),
  concerns: slide({ eyebrow: 'The questions every preacher should ask', title: 'Before anything else', items: ['Will it sound like me — or like everybody else?', 'Will it drift from sound doctrine?', 'Will it take the place of prayer and the burden?', 'Is it even my message?'] }),
  honest: slide({ eyebrow: 'The honest answer', title: 'It can’t pray. <em>It can’t hear from God.</em>', sub: 'The burden, the direction, the time in His presence — those stay yours.' }),
  substance: slide({ eyebrow: 'What it does do', title: 'You bring the substance. <em>It brings the structure.</em>', sub: 'A complete, organised message — in your own voice.' }),
  engineered: slide({ eyebrow: 'The team at Ministry OS', title: 'This isn’t <em>generic AI.</em>', sub: 'Hundreds of hours of engineering, so it studies one preacher: you.' }),
  doctrine: slide({ eyebrow: 'Doctrine is not left to chance', title: 'Sound doctrine, <em>checked every time</em>', cols: [['A fixed framework', 'Every message is written inside a fixed doctrinal framework.'], ['The King James', 'Scripture is quoted from the King James Version.'], ['A separate check', 'A second pass reads every draft for doctrinal error before you see it — and changes only what doctrine requires.']] }),
  learns: slide({ eyebrow: 'You set the rules', title: 'Say it once. <em>It remembers.</em>', sub: 'Standing rules go into every message, and outrank anything it picks up on its own.' }),
  close: slide({ eyebrow: 'Ministry OS · Preach', title: 'You bring the substance. <em>It brings the structure.</em>', sub: 'It doesn’t replace prayer, the burden, or the direction God gives you.<br>It takes you from a blank page to a complete message — in your own voice.' }),
};

const steps = [
  // ── Connection and the concerns ──
  { say: 'If you preach, you’ve probably got real questions about letting AI anywhere near your message. And you should! So let’s start right there.',
    voice: { takes: 6 },  // the first take kept started with a breathy hiss (2026-12-15)
    act: async (T) => { await T.wait(1500); } },
  // Four worried questions read as worried even in an upbeat voice, so they are framed as a confident
  // setup and given their own brighter delivery and more takes (owner: "he sounds depressed", 2026-12-15).
  { say: 'Maybe you’re wondering: will it sound like me, or like everybody else? Will it stay true to sound doctrine? Will it replace prayer, or the burden God gave me? And is it really my message? Those are great questions!',
    voice: { emotion: 'enthusiastic', speed: 1.12, takes: 5 },
    act: async (T) => { await T.slide('concerns', 700); await T.at(1, 2300); await T.at(2, 2200); await T.at(3, 3000); await T.at(4, 1500); } },
  { say: 'Here’s the honest answer: it can’t pray, it can’t receive revelation, and it can’t tell you what God is saying. The burden, the direction, and your time in His presence stay yours.',
    act: async (T) => { await T.slide('honest', 900); } },
  { say: 'What it can do is take the burden you already carry and help you build it into a complete, organised message, in your own voice. You bring the substance, and it brings the structure!',
    act: async (T) => { await T.slide('substance', 900); } },
  { say: 'And this isn’t generic AI. Generic AI writes for everybody, and sounds like nobody. The team at Ministry OS has put hundreds of hours into engineering this to do one thing: study one preacher, you, and build in your voice. Here’s how it works!',
    act: async (T) => { await T.slide('engineered', 900); } },

  // ── The Knowledge Base ──
  { say: 'It starts in your Knowledge Base. This is where your own preaching lives: your sermons, your outlines, your notes.',
    act: async (T) => { await T.goto('/knowledge', 3000); await T.hover('text=Knowledge Base >> nth=0'); await T.wait(900); await T.hover('text=Can These Bones Live?'); } },
  // 2026-12-15: there is no recording route into the Knowledge Base (removed 2026-12-12); the line said there was.
  { say: 'Paste in a manuscript, or upload a Word document, a PDF, or a plain text file. Whatever you’ve got, it reads it.',
    act: async (T) => { await T.click('text="Upload"'); await T.wait(1200); await T.hover('.mx-kdrop'); await T.wait(1200); await T.hover('#kf-content'); await T.wait(500); } },
  { say: 'Then choose the ten messages that sound most like you, or let it choose them for you. Those ten teach the system your voice.',
    act: async (T) => { await T.click('text="My Library"'); await T.wait(1200); await T.hover('text=teaching your voice >> nth=0'); await T.wait(1200); await T.hover('text=Choose my 10 for me'); await T.wait(800); } },
  { say: 'From them, it pulls the phrases you actually use, and it keeps the standing rules you’ve given it.',
    act: async (T) => { await T.hover('text=phrases pulled from them'); await T.wait(1500); await T.hover('text=standing rules you saved'); } },

  // ── The Report: five passes ──
  { say: 'Then it reads them. Not once, but in five separate passes, each one looking for something different.',
    act: async (T) => { await T.click('text="Report"'); await T.wait(1600); await T.hoverIf('text=How you'); await T.wait(900); } },
  { say: 'The first passes map the shape of your preaching: how you open, how the burden comes in, how you handle the text, how you move between sections, how you apply truth, and how you bring people to the altar.',
    act: async (T) => { await T.click('text="Message Pattern"'); await T.wait(1000); await T.reveal('text="Message Pattern"', 'start', 700); await T.hoverIf('text="Entry Pattern"'); await T.wait(1800); await T.hoverIf('text="Revelation Style"'); await T.wait(1500); } },
  { say: 'Another studies how you think: how you enter a message, how revelation unfolds, how long you stay inside one idea, and the laws you reason with, like seed and harvest, and root and fruit.',
    act: async (T) => { await T.click('text="Preaching Mind"'); await T.wait(1000); await T.reveal('text="Preaching Mind"', 'start', 700); await T.hoverIf('text="Concept Entry"'); await T.wait(1500); await T.hoverIf('text="Revelation Development"'); await T.wait(1300); await T.hoverIf('text="Concept Expansion"'); await T.wait(1000); await T.hoverIf('text="Governing Frameworks"'); await T.wait(1200); } },
  { say: 'And one listens for your cadence: your sentence rhythm, the line you repeat to build pressure, where your emphasis lands, when you slow down, and how you release it.',
    act: async (T) => { await T.click('text="Cadence + Delivery"'); await T.wait(1000); await T.reveal('text="Cadence + Delivery"', 'start', 700); await T.hoverIf('text="Sentence Rhythm"'); await T.wait(1500); await T.hoverIf('text="Repetition Mechanics"'); await T.wait(1200); await T.hoverIf('text="Pressure Curve"'); await T.wait(1200); } },
  { say: 'It reads your tone, too: how direct you are, how much urgency, how much tenderness.',
    act: async (T) => { await T.click('text="Tone"'); await T.wait(600); await T.reveal('text="Tone"', 'start', 650); await T.hoverIf('text="Directness"'); await T.wait(500); await T.hoverIf('text="Urgency"'); await T.wait(400); await T.hoverIf('text="Tenderness"'); } },
  // 2026-12-15: the writer (generate-direct, every account's path now) does not read the report, so it is no longer called the blueprint.
  { say: 'Every reading carries a confidence level that rises as it reads more of your preaching. Together, it’s a clear picture of how you preach, and you can read every word of it.',
    act: async (T) => { await T.reveal('text=Highly Refined Profile', 'center', 800); await T.hoverIf('text=Highly Refined Profile'); await T.wait(1200); } },

  // ── Doctrine and learning ──
  { say: 'Doctrine isn’t left to chance. Every message is written inside a fixed doctrinal framework, with scripture from the King James. Then a separate check reads the whole draft for doctrinal error before you ever see it, and corrects only what doctrine requires, leaving your wording alone.',
    act: async (T) => { await T.slide('doctrine', 800); await T.at(1, 3500); await T.at(2, 3000); await T.at(3, 1500); } },
  // 2026-12-15: the builder's "Remember this going forward" offer is not wired into the current Message Assistant; standing rules are.
  { say: 'And you set the rules. Write a standing rule once, always do this, or never do that, and every message after follows it.',
    act: async (T) => { await T.slide('learns', 900); } },

  // ── The Message Builder ──
  { say: 'Now the Message Builder. Bring the burden, in your own words. Type it, or speak it.',
    act: async (T) => { await T.goto('/message-builder', 2300); await T.click('textarea >> nth=0'); await T.type('textarea >> nth=0', 'I have a burden about people working for God without staying connected to Him.', 17); } },
  { say: 'Add your scripture, choose the kind of message, and how much of your own preaching to draw on: a few messages, several, or all ten.',
    act: async (T) => { await T.click('input[placeholder^="Scripture"]'); await T.type('input[placeholder^="Scripture"]', 'John 15:1-8', 70); await T.hover('role=button[name=/^Message type/]'); await T.wait(1200); await T.hover('role=button[name=/^Voice reference/]'); await T.wait(900); } },
  { say: 'Then it builds the message. It frames your burden, lays out the structure, develops the revelation, writes the full draft from your own sermons, your phrases, and your standing rules, and runs the doctrinal check.',
    act: async (T) => { await T.click('role=button[name=/Generate message/]'); await T.wait(4000); } },
  { say: 'What comes back is a complete manuscript, organised from the opening to the altar call around one governing truth, in your rhythm, your cadence, and reasoning the way you reason!',
    act: async (T) => { await T.wait(5500); await T.clickIf('role=button[name=/Skip animation/]'); await T.wait(500); await T.hover('text=Look at where Jesus is when He says this'); await T.wait(1500); await T.reveal('text=Every man at that table knew what a vine was', 'center', 900); } },
  { say: 'And every line is still yours. Tell the Message Assistant what to change, in your own words, and it changes only that section. Don’t like it? Undo it with a tap.',
    act: async (T) => { await T.reveal('role=button[name=/Edit Opening with/]', 'center', 600); await T.click('role=button[name=/Edit Opening with/]'); await T.wait(600); await T.click('textarea >> nth=0'); await T.type('textarea >> nth=0', 'Make the opening shorter and start with the question.', 15); await T.click('role=button[name=/Send message/]'); await T.wait(1900); await T.reveal('text=What are you connected to?', 'center', 600); await T.hover('text=What are you connected to?'); } },
  { say: 'Then take it into the Preach editor and make it your own: format it, mark it up, and set the text the way you like to read it. And when it’s time, preach it from Pulpit Mode, with large, clear text that follows along as you speak!',
    act: async (T) => { await T.click('role=button[name=/^Preach$/] >> nth=0'); await T.wait(1200); await T.hover('.mos-preach button[aria-label="Bold"]'); await T.wait(300); await T.click('.mos-preach button[aria-label="Pulpit Mode"]'); await T.wait(2200); await T.click('button[aria-label="Exit Pulpit Mode"]'); await T.wait(400); await T.click('.mos-preach .mx-bk'); await T.wait(500); } },

  // ── My sermons ──
  { say: 'Every message is kept in My sermons, from the first idea, to a draft, to ready to preach.',
    act: async (T) => { await T.goto('/sermons?view=drafts', 2100); await T.hoverIf('text=The Vine and the Branches'); await T.wait(900); await T.hoverIf('text=/Ready to preach/i'); await T.wait(700); } },

  // ── Close ──
  { say: 'So it doesn’t replace prayer, the burden, or the direction God gives you. What it does is take you from a blank page to a complete, organised message, far faster, and in your own voice! You bring the substance, and it brings the structure.',
    act: async (T) => { await T.slide('close', 900); } },
];

module.exports = {
  name: 'how-preach', path: '/__slide/open', harness: 'base', music: 'mix-04-05',
  // The owner's choice (2026-12-14, sample D): confident, matter-of-fact and encouraging.
  // Then (same day) "upbeat all the way through, like we're promoting it": excited, three takes a
  // line with the most upbeat kept, pauses trimmed and breathy tails cut (pick-takes.py).
  voice: { emotion: 'excited', speed: 1.1, takes: 3 },
  title: { eyebrow: 'Ministry OS · Preach', title: 'How Preach works', sub: 'Your burden. Your voice. A complete message.' },
  end: { eyebrow: 'Ministry OS', title: 'Bring the burden.', sub: 'Start with your Knowledge Base — at getministryos.com' },
  setup, slides, steps,
};
