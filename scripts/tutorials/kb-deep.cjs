// "The Knowledge Base" — the in-depth walkthrough for the public site (How it works · The Knowledge Base),
// 2026-12-15, in the style of the other public videos. Public pages may say "AI".
// Claims checked against the code on 2026-12-15:
//   - upload: drop a TXT, MD, DOC, DOCX or PDF, or paste; title, date preached, scripture references, tone with
//     "Detect Tone" (analyze-voice analyze_tone), format: full manuscript, live transcript, outline / notes,
//     partial (src/pages/KnowledgeBase.tsx). No recording route: the Record tab was removed on 2026-12-12;
//   - library: search by title, content, tags or scripture; ten slots "teaching your voice", Use / Remove,
//     "Choose my 10 for me" (useVoiceTraining, rank_voice_corpus); the phrases pulled from them (phrasebook_v2);
//   - standing rules: Always / Never, "These go into every message, and they override anything the system
//     infers from your uploads" (StandingRules.tsx, voice_preferences);
//   - what the builder writes from: generate-direct reads the ten chosen messages (voice_rank), the phrases,
//     the standing rules and the voice-reference depth (profiles.context_tier). Since 2026-12-15 (owner's
//     decision, migration 20261215180000) that path is the default for every account, so this is true for all;
//   - the report: five reading passes (analyze-voice pass1–pass5) → Preaching Mind, Message Pattern, Tone,
//     Cadence + Delivery, each with a confidence level; "Re-read my 10 messages". The direct writer does not
//     read the report, so the script presents it as what it learned, for the preacher to read — not as the
//     writer's input;
//   - Voice reference in the builder: Quick (a few), Standard (several), Full Depth (all ten);
//   - the Knowledge Base is in the Minister plan (src/data/plans.ts).
const B = require('./standin/builder.cjs');
const PROFILE = require('./samples/voice-profile.cjs');
const { slide } = require('./slides.cjs');

// The standing rules, kept so the one added in the video stays on the list (the shared sample data is static).
const RULES = [
  ['Never open with a generic statement like “We all tend to…” — start in the text or in the burden.', false],
  ['Keep the altar call slow. Decelerate before the call, revisit the burden, then draw.', true],
  ['Use KJV wording in every quotation, and never paraphrase a verse as though it were quoted.', true],
].map(([content, is_preferred], i) => ({ id: 'vr' + i, user_id: B.UID, preference_type: 'standing_rule', content, is_preferred, strength: 1, created_at: B.t(3 + i), updated_at: B.t(3 + i) }));

async function setup(ctx) {
  await B.setupBuilder(ctx, { sessions: [], fn: { 'analyze-voice': PROFILE }, tables: {
    voice_preferences: (req, m) => {
      if (m === 'POST') { let b = {}; try { b = JSON.parse(req.postData() || '{}'); } catch (e) {} const row = { id: 'vr' + RULES.length, created_at: new Date().toISOString(), ...(Array.isArray(b) ? b[0] : b) }; RULES.push(row); return { __status: 201, body: [row] }; }
      return RULES;
    },
  } });
}

const slides = {
  open: slide({ eyebrow: 'Ministry OS · Preach', title: 'Taught by <em>your own messages.</em>', sub: 'The Knowledge Base is where Ministry OS learns how you preach.' }),
  close: slide({ eyebrow: 'Ministry OS · The Knowledge Base', title: 'Your voice. <em>Your rules.</em>', sub: 'Your messages, your phrases and your standing rules: what every draft is written from.' }),
};

const steps = [
  { say: 'Help that sounds like somebody else is no help at all. That’s why Ministry OS starts with you! The Knowledge Base is where it learns how you preach: how you think, how you build a message, and how you bring people to a decision.',
    voice: { takes: 6 },
    act: async (T) => { await T.wait(1500); } },
  { say: 'Everything you’ve preached lives here, in one library. Search it by title, by scripture, or by topic.',
    act: async (T) => { await T.goto('/knowledge', 2600); await T.click('input[aria-label="Search your library"]'); await T.type('', 'bones', 110); await T.wait(1300); await T.hoverIf('.mx-krow >> nth=0'); await T.wait(400); await T.page.locator('input[aria-label="Search your library"]').fill(''); } },
  { voice: { takes: 6 }, say: 'Adding a message is simple. Drop in a Word document, a PDF, or a text file, or just paste it in.',
    act: async (T) => { await T.click('role=tab[name="Upload"]'); await T.wait(900); await T.hover('.mx-kdrop'); await T.wait(1400); await T.hover('#kf-content'); await T.wait(600); } },
  { say: 'Give it a title, the date you preached it, and your scriptures. Tell it what you’re adding: a full manuscript, a live transcript, or an outline. It can even read the tone for you.',
    act: async (T) => { await T.click('#kf-title'); await T.type('', 'The God Who Sees', 45); await T.click('#kf-refs'); await T.type('', 'Genesis 16:13', 55); await T.hover('#kf-fmt'); await T.wait(900); await T.hover('button:has-text("Detect Tone")'); await T.wait(600); } },
  { say: 'Then choose the ten messages that sound the most like you. Those ten are what the Message Builder writes from, every time it builds a message for you.',
    act: async (T) => { await T.click('role=tab[name="My Library"]'); await T.wait(1000); await T.hover('.mx-kread .mx-big'); await T.wait(1300); await T.hover('.mx-kslots'); await T.wait(900); await T.hover('text=/Teaching your voice · #1/'); await T.wait(600); } },
  { voice: { takes: 6 }, say: 'Mark them one at a time, or let it pick your strongest ten for you.',
    act: async (T) => { await T.hover('.mx-krow >> nth=1 >> .mx-acts button.mx-btn'); await T.wait(1200); await T.hover('button:has-text("Choose my 10 for me")'); await T.wait(600); } },
  { say: 'From those ten, it pulls the phrases you really use: the lines you keep coming back to, and the way you say things.',
    act: async (T) => { await T.hover('text=phrases pulled from them'); await T.wait(1200); } },
  { say: 'And here, you get the last word. Standing rules are plain instructions: always do this, or never do that. They go into every message it writes for you, and they outrank anything it picks up on its own!',
    act: async (T) => { await T.reveal('text=Standing rules >> nth=0', 'start', 900); await T.hover('.mx-krule >> nth=0'); await T.wait(900); await T.click('.mos-kb-rulekind button:has-text("Never do this")'); await T.wait(400); await T.click('textarea[aria-label="A new standing rule"]'); await T.type('', 'End a section on a question. Land it with a statement.', 32); await T.wait(300); await T.click('button:has-text("Add rule")'); await T.wait(900); } },
  { say: 'Then it reads your messages, in five separate passes, and writes you a report on what it found: how you think, how you build a message, and how you deliver truth.',
    act: async (T) => { await T.page.evaluate(() => scrollTo({ top: 0, behavior: 'smooth' })); await T.wait(700); await T.click('role=tab[name="Report"]'); await T.wait(1500); await T.hover('text=/How you/ >> nth=0'); await T.wait(1200); } },
  { say: 'How you enter a message, how revelation unfolds, how long you stay inside one idea, and the laws you reason with, like seed and harvest, or root and fruit.',
    act: async (T) => { await T.click('text="Preaching Mind"'); await T.wait(700); await T.reveal('text="Preaching Mind"', 'start', 700); await T.hoverIf('text="Concept Entry"'); await T.wait(1300); await T.hoverIf('text="Revelation Development"'); await T.wait(1100); await T.hoverIf('text="Concept Expansion"'); await T.wait(900); await T.hoverIf('text="Governing Frameworks"'); await T.wait(900); } },
  { say: 'The shape of your messages, from the opening to the altar. Your cadence: the rhythm, the repetition, and where the pressure builds. And your tone: how direct, how urgent, how tender.',
    act: async (T) => { await T.click('text="Message Pattern"'); await T.wait(500); await T.hoverIf('text="Entry Pattern"'); await T.wait(900); await T.click('text="Cadence + Delivery"'); await T.wait(500); await T.hoverIf('text="Sentence Rhythm"'); await T.wait(600); await T.hoverIf('text="Repetition Mechanics"'); await T.wait(500); await T.click('text="Tone"'); await T.wait(500); await T.hoverIf('text="Directness"'); } },
  { say: 'Every reading carries a confidence level that grows as you add more of your preaching. And when you change your ten, have it read them again.',
    act: async (T) => { await T.reveal('text=Highly Refined Profile', 'center', 800); await T.hover('text=Highly Refined Profile'); await T.wait(1500); await T.hover('button:has-text("Re-read my 10 messages")'); await T.wait(500); } },
  { say: 'Then, for every message you build, you choose how much of your own preaching it draws on: a few messages, several, or all ten.',
    act: async (T) => { await T.goto('/message-builder', 2200); await T.click('role=button[name=/^Voice reference/]'); await T.wait(900); await T.hover('text=/^Quick$/'); await T.wait(700); await T.hover('text=/^Full Depth$/'); await T.wait(900); await T.key('Escape'); } },
  { say: 'Your preaching, your phrasing, and your rules. The Knowledge Base comes with the Message Builder, in the Minister plan. So start with the messages you’ve already preached!',
    voice: { takes: 6 },
    act: async (T) => { await T.slide('close', 900); } },
];

module.exports = {
  name: 'kb-deep', path: '/__slide/open', harness: 'base', music: 'lofi-12',
  voice: { emotion: 'excited', speed: 1.1, takes: 3 },
  title: { eyebrow: 'Ministry OS · Preach', title: 'The Knowledge Base', sub: 'Taught by your own messages.' },
  end: { eyebrow: 'Ministry OS', title: 'Start your Knowledge Base', sub: 'with the Minister plan — at getministryos.com' },
  setup, slides, steps,
};
