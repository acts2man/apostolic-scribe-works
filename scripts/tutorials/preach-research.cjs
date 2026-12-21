// The research step, added to "How Preach works" (how-preach) on 2026-12-21 (owner's brief: the burden and the
// direction come from God; sermon prep is the research, word studies, chains, history, illustrations, which takes
// days by hand; the engine is built on knowledge already researched; the minister vets every story).
// Recorded from the stand-in (dev server on 8080, like how-preach) and, for the Bible Reader, the demo build on 8090
// (its full KJV, Strong's words and lexicon). Spliced into how-preach by splice-preach.cjs: how-preach keeps steps
// 1–19 as recorded (0-based 0–18); this file re-records its steps 20–25 (same lines, same clips) around the new research steps.
// Claims checked 2026-12-21:
//   - the writer (generate-direct) works from the burden, the scripture and the preacher's own sermons. It does not
//     search the internet or look up Strong's: the research is what the model already learned. The owner's framing
//     (2026-12-21): "all the research a normal sermon prep needs is built into the engine… it does the research for
//     you", no caveats. Never say it searches the internet;
//   - the burden box goes to the writer as the brief (useSermonGeneration → topic), so research directions typed
//     there reach it; the doctrine check still runs after;
//   - the Bible Reader's Greek/Hebrew is looked up (generate-interlinear: kjv_strongs + lexicon); the concordance and
//     cross-references are looked up (bible_concordance, bible_cross_references; 589,029 links); the Study Engine is
//     grounded in the same data (scripture-grounding);
//   - G3306 μένω "to stay (in a given place, state, relation or expectancy)" (lexicon); Psalm 80:8, Isaiah 5:7,
//     John 15:2 KJV checked; Josephus (Wars 5.5.4) describes golden vines with man-high clusters above the temple gate.
// The manuscript and the minister's research directions are sample text.
const fs = require('fs'); const path = require('path');
const B = require('./standin/builder.cjs');
const PROFILE = require('./samples/voice-profile.cjs');
const { slide } = require('./slides.cjs');
const HP = require('./how-preach.cjs');

const NAME = 'preach-research';
const V = [{ emotion: 'excited', speed: 1.1 }, { emotion: 'happy', speed: 1.08 }];

// The sample manuscript, with the research the directions asked for woven in.
const RESEARCH = {
  context: '\n\nAnd over the doors of the temple itself, the historian Josephus tells us, hung a great golden vine, with clusters of grapes as tall as a man. Every man who walked into the house of God walked in under a vine. Isaiah said it plainly: “the vineyard of the LORD of hosts is the house of Israel.”',
  revelation: '\n\nListen to the word He keeps using. Abide. In the Greek it is menō… to stay. To remain. To dwell, and not depart. He says it again and again in a few short verses. He is not saying “visit me.” He is saying “stay.”',
  tension: '\n\nEvery vinedresser knows the hardest cut is made on the branch that bears. In the winter he cuts it back to a few buds… not because it is dead, but because it is fruitful. That is John 15:2: “every branch that beareth fruit, he purgeth it, that it may bring forth more fruit.” If you are being cut back right now, it may be because you are bearing.',
};
const MANUSCRIPT = '# The Vine and the Branches\n\n' + B.VINE
  .filter((s) => s.content && !['scripture', 'extraNotes', 'apostolicInsight'].includes(s.id))
  .map((s) => '## ' + s.label.toUpperCase() + '\n\n' + s.content + (RESEARCH[s.id] || '')).join('\n\n');
const OPENING_BEFORE = B.VINE.find((s) => s.id === 'opening').content;
const OPENING_AFTER = 'What are you connected to?\n\nThat is the question Jesus leaves on the table that last night. The supper is over. Judas has gone out into the dark… and the cross is hours away.\n\nHe does not hand them a method. He tells eleven men who are about to be scattered one thing… stay.';

let readyAt = 0;
async function setup(ctx) {
  await ctx.addInitScript(() => { if (location.port !== '8090') return;
    try { const all = {}; for (const t of ['overview', 'bible', 'study', 'builder', 'knowledge', 'notes', 'victory']) all[t] = '2026-12-16T00:00:00Z'; localStorage.setItem('mos-tours-seen:de000000-0000-4000-8000-000000000001', JSON.stringify(all)); } catch (e) {}
    const st = () => { const x = document.createElement('style'); x.textContent = '.mos-demo-pill{display:none!important}'; document.head.appendChild(x); };
    if (document.head) st(); else document.addEventListener('DOMContentLoaded', st); });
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
  ...HP.slides,
  research: slide({ eyebrow: 'The research step', title: 'Between the burden <em>and the pulpit.</em>', cols: [['Greek & Hebrew', 'Word studies that bring out what the text is saying.'], ['Chains', 'Cross-references and topical chains that carry the emphasis.'], ['History', 'The background, the customs and the people behind the text.'], ['Illustrations', 'The story that makes the truth land.']] }),
  learned: slide({ eyebrow: 'Engineered for sermon prep', title: 'It does <em>the research for you.</em>', sub: 'Word studies, cross-references and chains, history and illustrations: built into the engine.' }),
};

const DEMO = 'http://127.0.0.1:8090/#bible?ref=John%2015:4';
const tool = (name) => `.mx-rbar .mx-tbtn >> text=${name}`;
const BURDEN = 'I have a burden about people working for God without staying connected to Him.';
const ASK = ' Bring out the Greek behind “abide.” Tie in the history of Israel as God’s vine. Develop an illustration about pruning.';

const S = (parts, act) => ({ parts, partVoice: V, say: parts.join(' '), caps: parts, act });
const old = (i) => HP.steps[i];   // how-preach's own step, said and acted exactly as before

const steps = [
  S(['Now, here’s where most of your week goes: the research.', 'God gives you the burden. You can already see the direction, and the decision you want people to come to.', 'But between the burden and the pulpit, there’s the work.'],
    async (T) => { await T.slide('research', 1200); }),
  S(['Word studies in the Greek and Hebrew. Cross-references and topical chains. The history behind the text. And the right illustration to make it land.', 'Done by hand, with a concordance, a lexicon, and a shelf of commentaries, that can take days.'],
    async (T, cue) => { await T.at(1, 1500); await T.at(2, 1500); await T.at(3, 1500); await T.at(4, 600); }),
  S(['Our engine has been engineered for exactly this work.', 'All the research a normal sermon prep needs is already built into it.', 'So it does the research for you!'],
    async (T, cue) => { await T.slide('learned', 1000); await cue(2); await T.wait(1300); await T.page.goto(DEMO, { waitUntil: 'domcontentloaded' }); }),
  S(['Want to see the Greek for yourself?', 'In the Bible Reader, tap abide in John fifteen, and there’s the word behind it: to stay, to remain.', 'Then see every verse where it’s used.'],
    async (T, cue) => {
      await T.wait(500); await T.clickIf('.mos-vbar-x');
      await T.click(tool('Greek')); await T.wait(1000); await T.reveal('#verse-4', 'center', 650);
      await cue(1); await T.click('#verse-4 .mx-w >> text=/^Abide$/'); await T.wait(800); await T.hover('.mx-lex-word'); await T.wait(600); await T.hover('.mx-lex-def');
      await cue(2); await T.click('role=button[name=/Every verse with/]'); await T.wait(1500); await T.hover('.mos-tool-sheet .mos-vrow >> nth=1');
    }),
  S(['Back in the Message Builder, tell it what research you want, in your own words.', 'Bring out the Greek behind abide. Tie in the history of Israel as God’s vine. Develop an illustration about pruning.'],
    async (T, cue) => {
      await T.goto('/message-builder', 2300); await T.click('textarea >> nth=0'); await T.page.keyboard.insertText(BURDEN);
      await T.click('input[placeholder^="Scripture"]'); await T.page.keyboard.insertText('John 15:1-8');
      await T.click('textarea >> nth=0'); await T.page.keyboard.press('Control+End'); await cue(1); await T.page.keyboard.type(ASK, { delay: 22 });
    }),
  old(19), old(20),
  S(['And there’s your research, woven right in: the Greek behind abide, the golden vine over the temple doors, and the vinedresser’s pruning.', 'It all flows together, in your cadence, your rhythm, and your voice.', 'Now the burden God gave you has depth, and life!'],
    async (T, cue) => { await T.reveal('text=/the historian Josephus/', 'center', 800); await T.hover('text=/the historian Josephus/'); await cue(0); await T.wait(2200);
      await T.reveal('text=/In the Greek it is menō/', 'center', 800); await T.hover('text=/In the Greek it is menō/'); await T.wait(1800);
      await T.reveal('text=/Every vinedresser knows/', 'center', 800); await T.hover('text=/Every vinedresser knows/'); }),
  old(21), old(22), old(23), old(24),
];

// Old steps keep how-preach's clips (copied into audio/preach-research by splice-preach.cjs --clips).
const AUD = path.join(__dirname, 'audio', NAME);
steps.forEach((s, i) => { if (!s.parts) return; const fn = s.act; s.act = async (T) => {
  const t0 = Date.now(); const j = path.join(AUD, String(i + 1).padStart(2, '0') + '.json');
  let offs; if (fs.existsSync(j)) { const { parts, gap } = JSON.parse(fs.readFileSync(j, 'utf8')); offs = parts.map((_, k) => parts.slice(0, k).reduce((a, d) => a + d + gap, 0)); }
  else { const w = s.parts.map((x) => x.split(/\s+/).length / 2.6); offs = w.map((_, k) => w.slice(0, k).reduce((a, d) => a + d + 0.22, 0)); }
  const cue = async (k) => { const left = t0 + offs[Math.min(k, offs.length - 1)] * 1000 - Date.now(); if (left > 0) await T.wait(left); };
  await fn(T, cue);
}; });

module.exports = {
  name: NAME, path: '/__slide/research', harness: 'base', music: HP.music, setup, slides, steps,
  OLD_INDEX: [null, null, null, null, null, 19, 20, null, 21, 22, 23, 24],
  lines: steps.map((s, i) => ({ id: String(i + 1), parts: s.parts, partVoice: s.partVoice })),
  title: HP.title, end: HP.end,
};
