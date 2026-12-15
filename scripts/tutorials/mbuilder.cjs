// Tutorial 3 — the Message Builder. Sample data: the builder stand-in (standin/builder.cjs) and its
// example manuscript, "The Vine and the Branches" (John 15). The build is answered here: the job
// is "ready" a few seconds after Generate, as the builder polls sermon_results. The Message
// Assistant's one edit (a shorter Opening that starts with the question) is also written here.
const B = require('./standin/builder.cjs');

const MANUSCRIPT = '# The Vine and the Branches\n\n' + B.VINE
  .filter((s) => s.content && !['scripture', 'extraNotes', 'apostolicInsight'].includes(s.id))
  .map((s) => '## ' + s.label.toUpperCase() + '\n\n' + s.content).join('\n\n');
const OPENING_BEFORE = B.VINE.find((s) => s.id === 'opening').content;
const OPENING_AFTER = 'What are you connected to?\n\nThat is the question Jesus leaves on the table that last night. The supper is over. Judas has gone out into the dark… and the cross is hours away.\n\nHe does not hand them a method. He tells eleven men who are about to be scattered one thing… stay.';
const REPLY = 'Done — the Opening now starts with the question, and it’s shorter. Nothing else was changed.';

let readyAt = 0;
async function setup(ctx) {
  await B.setupBuilder(ctx, {
    sessions: [],
    fn: {
      'job-dispatcher': () => { readyAt = Date.now() + 8000; return { job_id: 'job-tutorial', success: true }; },
      'sermon-chat': () => new Promise((r) => setTimeout(() => r({ success: true, text: REPLY, clarification: null, undo: false,
        edits: [{ section_id: 'opening', section_label: 'Opening', instruction: 'Make the opening shorter and start with the question.', before: OPENING_BEFORE.slice(0, 160), after: OPENING_AFTER.slice(0, 160), newContent: OPENING_AFTER }] }), 2200)),
    },
    tables: {
      sermon_results: () => (readyAt && Date.now() > readyAt ? [{ full_manuscript: MANUSCRIPT, title: 'The Vine and the Branches', scripture: 'John 15:1-8', topic: null }] : []),
      ai_jobs: () => [],
    },
  });
}

const steps = [
  { say: 'This is the Message Builder. You bring the burden and the scripture; it lays out a working draft, in your voice, for you to shape.',
    act: async (T) => { await T.wait(900); await T.hover('h1'); await T.wait(1200); await T.hover('textarea >> nth=0'); } },
  { say: 'Say what’s on your heart, in your own words. Type it, or tap Speak and say it out loud.',
    act: async (T) => { await T.click('textarea >> nth=0'); await T.type('textarea >> nth=0', 'I have a burden about people working for God without staying connected to Him.', 32); await T.hover('role=button[name=/^Speak|Start voice recording/]'); } },
  { say: 'Add the scripture you’re preaching from — here, John fifteen, one through eight.',
    act: async (T) => { await T.click('input[placeholder^="Scripture"]'); await T.type('input[placeholder^="Scripture"]', 'John 15:1-8', 70); } },
  { say: 'Choose the kind of message, and how much of your own preaching it draws on to match your voice.',
    act: async (T) => { await T.hover('role=button[name=/^Message type/]'); await T.wait(1400); await T.hover('role=button[name=/^Voice reference/]'); await T.wait(900); } },
  { say: 'Then choose Generate message. It works through your burden, the structure, the revelation and the draft, then checks it against your voice.',
    act: async (T) => { await T.click('role=button[name=/Generate message/]'); await T.wait(3500); } },
  { say: 'When it’s ready, the whole manuscript is laid out, section by section: opening, context, tension, revelation, application, and the altar call.',
    act: async (T) => { await T.wait(6500); await T.hover('text=SERMON MANUSCRIPT'); await T.wait(1200); await T.clickIf('role=button[name=/Skip animation/]'); await T.wait(600); await T.hover('text=Look at where Jesus is when He says this'); } },
  { say: 'Outline shows the whole message at a glance. Move a section up or down, or take one out.',
    act: async (T) => { await T.click('role=button[name=/^Outline$/]'); await T.wait(1000); await T.hover('role=button[name="Move Tension down"]'); await T.wait(900); await T.hover('role=button[name="Remove Tension"]'); await T.wait(600); } },
  { say: 'Every line is yours to rewrite. Tap the pencil on any section, and tell the Message Assistant what you want changed, in your own words.',
    act: async (T) => { await T.click('role=button[name=/^Manuscript$/]'); await T.wait(900); await T.click('role=button[name=/Edit Opening with/]'); await T.wait(1200); await T.click('textarea >> nth=0'); } },
  { say: 'Here we ask for a shorter opening that starts with the question. The assistant changes only that section, and you can undo it.',
    act: async (T) => { await T.type('textarea >> nth=0', 'Make the opening shorter and start with the question.', 34); await T.click('role=button[name=/Send message/]'); await T.wait(3200); await T.reveal('text=What are you connected to?', 'center', 700); await T.hover('text=What are you connected to?'); } },
  { say: 'Quick actions keep the common requests one tap away: deepen the tension, sharpen the revelation, press harder.',
    act: async (T) => { await T.click('role=button[name=/Quick actions/]'); await T.wait(900); await T.hover('role=button[name=/Deepen Tension/]'); await T.wait(700); await T.hover('role=button[name=/Sharpen Revelation/]'); await T.wait(700); await T.hover('role=button[name=/Press Harder/]'); } },
  { say: 'When the message is ready, choose Preach. The manuscript opens full screen, to edit and format the way you’ll carry it to the pulpit.',
    act: async (T) => { await T.click('role=button[name=/^Preach$/] >> nth=0'); await T.wait(1800); await T.hover('.mos-preach button[aria-label="Bold"]'); await T.wait(600); await T.hover('.mos-preach button[aria-label="Larger text"]'); await T.wait(600); } },
  { say: 'And Pulpit Mode shows it large and clear to preach from, and it can follow along as you speak.',
    act: async (T) => { await T.click('.mos-preach button[aria-label="Pulpit Mode"]'); await T.wait(1500); await T.hover('button[aria-label="Start voice-follow"]'); await T.wait(900); } },
  { say: 'It can’t pray for you, and it can’t tell you what God is saying. It gives you a working draft, and every word stays yours to shape.',
    act: async (T) => { await T.click('button[aria-label="Exit Pulpit Mode"]'); await T.wait(800); await T.click('.mos-preach .mx-bk'); await T.wait(1500); await T.hover('text=What are you connected to?'); } },
];

module.exports = {
  name: 'message-builder', path: '/message-builder', harness: 'base', music: 'lofi-03',
  title: { eyebrow: 'Ministry OS · Preach', title: 'The Message Builder', sub: 'Bring the burden. Shape the message.' },
  end: { eyebrow: 'Ministry OS', title: 'Open the Message Builder', sub: 'and bring this week’s burden' },
  setup, steps,
};
