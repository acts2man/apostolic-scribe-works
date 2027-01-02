// "The Message Builder" — the in-depth walkthrough for the public site (How it works · The Message Builder),
// 2026-12-15, in the style of the other public videos. Public pages may say "AI". How Preach works covers the
// Knowledge Base and the voice report; this one stays on the builder itself.
// Claims checked against the code on 2026-12-15:
//   - the burden, typed or spoken ("Speak"); the scripture; Message type: Revelatory, Topical, Story-Driven,
//     Teaching, Prophetic, Evangelistic (StylePicker; generate-direct "Style:" line); Complexity: Standard or
//     High (writing_complexity); Voice reference: Quick, Standard, Full Depth (profiles.context_tier);
//   - generate-direct (every account's path since 2026-12-15) writes the draft from the preacher's ten
//     messages, phrases and standing rules, then a separate doctrine check (Call B) corrects only what doctrine
//     requires; KJV primary;
//   - the manuscript's sections: Opening, Context, Tension, Revelation, Deep Application, Prophetic Build, Altar
//     Call; Outline view moves or removes a section; each section has "Edit with Assistant", move, remove;
//   - the Message Assistant (sermon-chat) edits the section asked for; Quick actions (CoachPanel QUICK_ACTIONS:
//     Deepen Tension, Sharpen Revelation, More Like Me, Press Harder…); More: save, copy, open in Preach, read
//     section by section, share;
//   - Preach editor (formatting, type size) and Pulpit Mode; My sermons statuses Idea / Draft / In progress /
//     Ready to preach; the Message Builder is in the Minister plan (src/data/plans.ts).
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
      'job-dispatcher': () => { readyAt = Date.now() + 9000; return { job_id: 'job-tutorial', success: true }; },
      'sermon-chat': () => new Promise((r) => setTimeout(() => r({ success: true, text: 'Done. The Opening now starts with the question, and it’s shorter. Nothing else was changed.', clarification: null, undo: false,
        edits: [{ section_id: 'opening', section_label: 'Opening', instruction: 'Make the opening shorter and start with the question.', before: OPENING_BEFORE.slice(0, 160), after: OPENING_AFTER.slice(0, 160), newContent: OPENING_AFTER }] }), 1300)),
    },
    tables: {
      sermon_results: () => (readyAt && Date.now() > readyAt ? [{ full_manuscript: MANUSCRIPT, title: 'The Vine and the Branches', scripture: 'John 15:1-8', topic: null }] : []),
      ai_jobs: () => [],
    },
  });
}

const slides = {
  open: slide({ eyebrow: 'MinistryOS · Preach', title: 'From the burden <em>to the altar.</em>', sub: 'The Message Builder: a complete message, in your own voice.' }),
  close: slide({ eyebrow: 'MinistryOS · The Message Builder', title: 'You bring the burden. <em>It builds the message.</em>', sub: 'It can’t pray, and it can’t tell you what God is saying. It takes you from a blank page to a complete message, in your own voice.' }),
};

const steps = [
  { say: 'Every message starts with a burden. The Message Builder takes what God has put on your heart, and helps you build it into a complete, organised message, in your own voice, from the opening all the way to the altar call!',
    voice: { takes: 6 },
    act: async (T) => { await T.wait(1500); } },
  { say: 'Begin with the burden, in your own words. Type it out, or tap Speak and just say it.',
    act: async (T) => { await T.goto('/message-builder', 2300); await T.click('textarea >> nth=0'); await T.type('', 'I have a burden about people working for God without staying connected to Him.', 16); await T.hover('role=button[name=/^Speak|Start voice recording/]'); await T.wait(300); } },
  { voice: { takes: 6 }, say: 'Then add the scripture you’re preaching from!',
    act: async (T) => { await T.click('input[placeholder^="Scripture"]'); await T.type('', 'John 15:1-8', 70); } },
  { say: 'Now choose how this one will be preached: one governing truth, a few clear points, a Bible story, a line-by-line teaching, a prophetic word, or a message that builds to the altar.',
    act: async (T) => { await T.click('role=button[name=/^Message type/]'); await T.wait(800); for (const t of ['Revelatory', 'Topical', 'Story-Driven', 'Teaching', 'Prophetic', 'Evangelistic']) { await T.hover(`[role=dialog] >> text="${t}"`); await T.wait(700); } await T.click('role=button[name="Done"]'); await T.wait(300); } },
  { say: 'Pick the depth: a clear, well-built message, or deeper reasoning with fuller development. And choose how much of your own preaching it reads: a few messages, several, or all ten.',
    act: async (T) => { await T.click('role=button[name=/^Complexity/]'); await T.wait(700); await T.hover('[role=dialog] >> text="Standard"'); await T.wait(700); await T.hover('[role=dialog] >> text="High"'); await T.wait(900); await T.key('Escape'); await T.click('role=button[name=/^Voice reference/]'); await T.wait(700); await T.hover('[role=dialog] >> text="Quick"'); await T.wait(600); await T.hover('[role=dialog] >> text="Full Depth"'); await T.wait(800); await T.key('Escape'); } },
  { say: 'Then choose Generate message. It frames your burden, finds the one truth that governs it, and writes the whole draft from your own messages and your standing rules. Then a separate check reads it for doctrinal soundness, before you ever see it.',
    act: async (T) => { await T.click('role=button[name=/Generate message/]'); await T.wait(5000); } },
  { voice: { takes: 6 }, say: 'What comes back is a complete manuscript, built in movements: the opening, the context, the tension, the revelation, the application, a prophetic build, and the altar call!',
    act: async (T) => { await T.wait(3500); await T.clickIf('role=button[name=/Skip/]'); await T.wait(700); await T.hover('text=Look at where Jesus is when He says this'); await T.wait(1200); await T.reveal('text=Now here is where it presses on us', 'center', 900); await T.wait(600); await T.reveal('text=This is the law of the vine', 'center', 900); } },
  { voice: { takes: 6 }, say: 'Now switch to Outline to see the whole message at a glance. Move a section up or down, or take one out.',
    act: async (T) => { await T.click('role=button[name=/^Outline$/]'); await T.wait(1000); await T.hover('role=button[name="Move Tension down"]'); await T.wait(900); await T.hover('role=button[name="Remove Tension"]'); await T.wait(500); } },
  { say: 'And every line is still yours. Tap the pencil on any section, and tell the Message Assistant what to change, in your own words.',
    act: async (T) => { await T.click('role=button[name=/^Manuscript$/]'); await T.wait(900); await T.click('role=button[name=/Edit Opening with/]'); await T.wait(700); await T.click('textarea >> nth=0'); await T.type('', 'Make the opening shorter and start with the question.', 22); } },
  { say: 'It changes that section, and only that section. Don’t like it? Undo it with a tap.',
    act: async (T) => { await T.click('role=button[name=/Send message/]'); await T.wait(1900); await T.reveal('text=What are you connected to?', 'center', 600); await T.hover('text=What are you connected to?'); await T.wait(500); await T.hoverIf('role=button[name=/^Undo/]'); } },
  { say: 'Quick actions keep the most common requests one tap away: deepen the tension, sharpen the revelation, press harder, or make it sound more like you.',
    act: async (T) => { await T.click('role=button[name=/Quick actions/]'); await T.wait(800); for (const t of ['Deepen Tension', 'Sharpen Revelation', 'Press Harder', 'More Like Me']) { await T.hover(`role=button[name=/${t}/]`); await T.wait(650); } await T.click('role=button[name=/Quick actions/]'); } },
  { voice: { takes: 6 }, say: 'You can save it, copy it, share it, or read it through, section by section.',
    act: async (T) => { await T.click('role=button[name="More"]'); await T.wait(700); for (const t of ['Update message', 'Copy text', 'Download PDF', 'Read section by section']) { await T.hover(`[role=dialog] >> role=button[name=/^${t}/]`); await T.wait(450); } await T.key('Escape'); } },
  { voice: { takes: 6 }, say: 'When it’s ready, take it into the Preach editor and make it your own: headings, emphasis, and the size of your type. Then preach it from Pulpit Mode, where the page follows your voice.',
    act: async (T) => { await T.click('role=button[name=/^Preach$/] >> nth=0'); await T.wait(1300); await T.hover('.mos-preach button[aria-label="Bold"]'); await T.wait(500); await T.hover('.mos-preach button[aria-label="Larger text"]'); await T.wait(700); await T.hover('.mos-preach button[aria-label="Pulpit Mode"]'); await T.wait(900); } },
  { say: 'And every message is kept in My sermons, from the first idea, to a draft, to ready to preach.',
    act: async (T) => { await T.goto('/sermons?view=drafts', 2100); await T.hoverIf('text=The Vine and the Branches'); await T.wait(900); await T.hoverIf('text=/Ready to preach/i'); await T.wait(600); } },
  { say: 'It can’t pray for you, and it can’t tell you what God is saying. What it does is take you from a blank page to a complete message, in your own voice. You bring the burden, and it builds the message. The Message Builder is part of the Minister plan!',
    voice: { takes: 6 },
    act: async (T) => { await T.slide('close', 900); } },
];

module.exports = {
  name: 'mbuilder-deep', path: '/__slide/open', harness: 'base', music: 'lofi-13',
  voice: { emotion: 'excited', speed: 1.1, takes: 3 },
  title: { eyebrow: 'MinistryOS · Preach', title: 'The Message Builder', sub: 'From the burden to the altar.' },
  end: { eyebrow: 'MinistryOS', title: 'Bring this week’s burden', sub: 'to the Message Builder — at getministryos.com' },
  setup, slides, steps,
};
