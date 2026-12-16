// "For every believer" — the in-depth video for the For Believers page (2026-12-16), in the style of the
// other public videos, spoken to the believer directly. Owner's brief: it is for everyone, not only
// preachers; their study of the Word and their walk with God; why it matters; how to get the most out of
// the Bible Reader and the Study Engine; dialogue with the study assistant, tied to the text; and, for those
// who add it, Walk in Victory, where it becomes personal. Public pages may say "AI".
// Claims checked against the code on 2026-12-16 (most already checked for bible-deep, study-deep and
// victory-deep, whose selectors this reuses):
//   - plans (src/data/plans.ts): the Bible Reader with Strong's, Greek/Hebrew, cross-references, search,
//     highlights, bookmarks and notes is Free; the Study Engine and the study assistant are in Believer
//     (7-day free trial); Walk in Victory is an add-on;
//   - the Reader's tools are looked up, never generated; the study assistant writes, from the chapter you are
//     on (study-chat), and keeps the conversation (follow-ups);
//   - the Study Engine is grounded in the KJV text and the original words, and its guardrails keep it from
//     drifting into opinions of its own (owner's words, 2026-12-15; not "unbiased" or "neutral");
//   - marks: Revelation, Doctrine, Application, Conviction; Add to notes; Save; Guided Study (observe,
//     interpret, apply);
//   - Walk in Victory: its own PIN; the nightly watch; the wall; Michael reads My Foundation and the record.
// The assistant replies are sample text, KJV quotations checked against production `verses` (John 3:1-2,
// 7:50, 19:39; 2 Corinthians 5:19; 1 John 3:16).
const { slide } = require('./slides.cjs');
const bible = require('./bible.cjs');
const guided = require('./guided.cjs');

let CTX = null;  // the stand-in's context, so a step can let the running study finish

const slides = {
  open: slide({ eyebrow: 'Ministry OS · For every believer', title: 'You don’t need a pulpit <em>to go deeper.</em>', sub: 'Your Bible, your questions, and your walk with God.' }),
  why: slide({ eyebrow: 'Why it matters', title: 'What you understand, <em>you can live.</em>', cols: [['Read', 'The Word, clean and clear, with every study tool one tap away.'], ['Understand', 'Ask what it means, and get answers tied to the text.'], ['Live', 'Carry it into your prayer, your thinking, and your day.']] }),
  close: slide({ eyebrow: 'Ministry OS · For every believer', title: 'Read it. Understand it. <em>Live it.</em>', sub: 'The Bible Reader is free to start. The Study Engine and the study assistant come with the Believer plan. Walk in Victory is an add-on.' }),
};

// Sample answers from the study assistant: two in the Reader (John 3), two in the Study Engine (John 3:16).
const REPLIES = [
  [/Nicodemus\?/, 'Nicodemus was “a man of the Pharisees … a ruler of the Jews” (John 3:1). He came to Jesus with a respectful question: “Rabbi, we know that thou art a teacher come from God” (John 3:2). And Jesus answered him with the new birth.'],
  [/by night/, 'The text doesn’t say why. John 3:2 only tells us, “The same came to Jesus by night.” But watch what John does with that detail.\n\nIn John 7:50 Nicodemus speaks up for Jesus before the council, and John still calls him the one “that came to Jesus by night.” Then at the cross, John 19:39: “there came also Nicodemus, which at the first came to Jesus by night, and brought a mixture of myrrh and aloes, about an hundred pound weight.”\n\nThe man who first came in the dark ends up standing at the cross in the daylight.'],
  [/plain language|Explain/i, 'Start with the word **gave**. Everything else in the verse hangs from it.\n\n- *So loved* tells you the manner.\n- *Gave* tells you the measure.\n- *Whosoever believeth* tells you who receives it.\n\n> “God was in Christ, reconciling the world unto himself.” — 2 Corinthians 5:19'],
  [/this week/, 'Begin where the verse begins: with what God **gave**, before anything you give. This week, when you pray, thank Him for the gift first, before you ask for anything.\n\nThen let John measure you by his own second 3:16:\n\n> “Hereby perceive we the love of God, because he laid down his life for us: and we ought to lay down our lives for the brethren.” — 1 John 3:16\n\nWho is one person you can give to this week, the way you were given to?'],
];
const MICHAEL = 'I’m glad you told me. Worry loves the dark hours, so let’s meet it with the Word.\n\nTake Philippians 4:6 to bed with you: *“Be careful for nothing; but in every thing by prayer and supplication with thanksgiving let your requests be made known unto God.”* Name the worry to Him, out loud, and thank Him for one thing before you close your eyes.\n\nThen tomorrow morning, before your phone, read Psalm 121. Tell me how the night goes.';

async function setup(ctx) {
  CTX = ctx; await bible.setup(ctx); await guided.setup(ctx);
  const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*', 'access-control-expose-headers': 'content-range' };
  const json = (route, body) => route.fulfill({ status: 200, headers: { ...cors, 'content-type': 'application/json' }, body: JSON.stringify(body) });
  await ctx.route(/supabase\.co\/functions\/v1\/study-chat/, async (route) => {
    if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
    const body = route.request().postData() || ''; let msg = ''; try { const b = JSON.parse(body); msg = String(b.message || b.question || (b.messages && b.messages.slice(-1)[0]?.content) || body); } catch (e) { msg = body; }
    const hit = REPLIES.find(([re]) => re.test(msg)) || REPLIES[2];
    await new Promise((r) => setTimeout(r, 1100)); return json(route, { reply: hit[1] });
  });
  await ctx.route(/supabase\.co\/functions\/v1\/victory-teach/, async (route) => {
    if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
    await new Promise((r) => setTimeout(r, 1200)); return json(route, { success: true, mode: 'chat', markdown: MICHAEL });
  });
}

const tool = (name) => `.mx-rbar .mx-tbtn >> text=${name}`;
const tab = (name) => `.mx-etabs button >> text=${name}`;
const eact = (name) => `.mx-eacts button >> text=/${name}/`;
const nav = (name) => `.vic-nav >> text=${name}`;
const key = (d) => `button:text-is("${d}")`;

const steps = [
  // ── To the believer ──
  { say: 'You don’t have to be a preacher to go deeper in the Word of God. You don’t need a title, a pulpit, or a seminary degree. If you love the Word, and you want to understand what you’re reading, Ministry OS was built for you!',
    voice: { takes: 6 },
    act: async (T) => { await T.wait(1500); } },
  { say: 'And here’s why it matters. What you understand, you can live. When the scripture opens up to you, it changes how you pray, how you think, and how you walk with God, every single day. So let me show you around the inside.',
    voice: { takes: 5 },
    act: async (T) => { await T.slide('why', 1400); await T.at(1, 2600); await T.at(2, 2400); await T.at(3, 1500); } },

  // ── The Bible Reader ──
  { say: 'This is the Bible Reader: the King James text, clean and easy to read, with the words of Jesus in red. Make it yours, with the size of the type, the typeface, and a light, sepia, or dark page.',
    act: async (T) => { await T.goto('/bible', 1800); await T.reveal('#verse-14', 'start', 700); await T.hover('#verse-16 .mx-vt'); await T.wait(300); await T.click(tool('Text')); await T.wait(500); await T.click('text=/^Aa\\s*Sepia$/'); await T.wait(700); await T.click('text=/^Aa\\s*Light$/'); await T.wait(250); await T.key('Escape'); } },
  { say: 'When a verse stops you, tap it. Highlight it, bookmark it, or write down what God is showing you, right there on the page.',
    act: async (T) => { await T.click('#verse-16 .mx-vt'); await T.wait(600); await T.click('.mos-vbar-dots [data-hl="green"]'); await T.wait(500); await T.click('.mos-vbar > button >> text=/Save/'); await T.wait(400); await T.hover('.mos-vbar > button >> text=/Note/'); await T.wait(400); } },
  { voice: { takes: 6 }, say: 'And see every place in the Bible that speaks to that same verse. That’s the best way to understand scripture: let scripture explain scripture!',
    act: async (T) => { await T.click('.mos-vbar > button >> text=/Refs/'); await T.wait(1300); await T.hover('.mos-tool-sheet .mos-vrow >> nth=0'); await T.wait(900); await T.hover('.mos-tool-sheet .mos-vrow >> nth=3'); } },
  { say: 'Turn on Greek, and the original word sits right under the English. Tap one, and see exactly what it meant when it was written. You don’t need to know Greek or Hebrew. That work’s already been done for you.',
    act: async (T) => { await T.key('Escape'); await T.click('.mos-vbar-x'); await T.click(tool('Greek')); await T.wait(900); await T.reveal('#verse-16', 'center', 650); await T.hover('#verse-16 .mx-w >> text=/^God$/'); await T.wait(300); await T.click('#verse-16 .mx-w >> text=/^loved$/'); await T.wait(800); await T.hover('.mx-lex-word'); await T.wait(700); await T.hover('.mx-lex-def'); } },
  { say: 'And here’s where it gets good. The study assistant reads the chapter right alongside you. Ask it anything, even the question you’d never ask out loud in class.',
    act: async (T) => { await T.key('Escape'); await T.click(tool('Greek')); await T.wait(300); await T.click('textarea >> nth=-1'); await T.type('', 'Who was Nicodemus?', 55); await T.key('Enter'); await T.wait(2000); await T.hover('.mos-schat-reply >> nth=-1'); } },
  { say: 'Then keep going. Ask a follow-up, and have a real conversation. Every answer comes right back to the text, chapter and verse.',
    act: async (T) => { await T.click('textarea >> nth=-1'); await T.type('', 'Why did he come to Jesus by night?', 30); await T.key('Enter'); await T.wait(2000); await T.hover('.mos-schat-reply >> nth=-1'); } },

  // ── The Study Engine ──
  { say: 'When you’re ready for the whole picture, open the Study Engine. Start with a verse, a word, a passage, a theme, or a person in the Bible, and it builds you a full study.',
    act: async (T) => { await T.goto('/study-engine', 2000); await T.hover('.mx-mode >> text=/^Verse$/'); await T.wait(400); await T.hover('.mx-mode >> text=/^Word$/'); await T.wait(400); await T.hover('.mx-mode >> text=/^Theme$/'); await T.wait(400); await T.hover('.mx-mode >> text=/^Character$/'); await T.wait(300); await T.click('.mx-mode >> text=/^Verse$/'); await T.click('.mx-big'); await T.type('', 'John 3:16', 80); } },
  { say: 'Begin the study, and you’re reading in moments: the commentary, the Greek and Hebrew, the cross-references, and the themes that run all through scripture. It’s grounded in the King James text and the original languages, and it’s built not to drift into opinions of its own.',
    act: async (T) => { await T.click('role=button[name=/Begin the study/]'); await T.wait(1800); await T.hover('.mos-engine-still'); await T.wait(1200); CTX.engine.done = true; await T.hover('.mx-gov'); await T.gone('.mos-engine-still', 20000); await T.wait(600); await T.reveal('.mos-study-prose h2 >> nth=1', 'start', 900); } },
  { say: 'Look at the key words in the original language, then follow the cross-references. Every reference is a link, so tap one, and the verse opens right there.',
    act: async (T) => { await T.click(tab('Greek / Hebrew')); await T.wait(700); await T.hover('.word-card >> nth=1'); await T.wait(600); await T.click(tab('Cross References')); await T.wait(500); await T.click('.mos-refl[data-ref="Romans 5:8"]'); await T.wait(1200); await T.key('Escape'); } },
  { voice: { takes: 5 }, say: 'And the study assistant is right beside your study too, and it’s built for dialogue. Ask it to explain the verse plainly. Then ask what it means for your own life this week, and keep the conversation going as long as you like, with every answer tied right back to the text.',
    act: async (T) => { await T.click(tab('Commentary')); await T.wait(200); await T.clickIf('.mos-engine-aside button:has-text("Clear")'); await T.wait(500); await T.click('.mos-schat-prompts .mx-chip >> nth=0'); await T.wait(200); await T.click('.mos-engine-aside textarea'); await T.key('Enter'); await T.wait(1200); await T.hover('.mos-schat-reply >> nth=-1'); await T.click('.mos-engine-aside textarea'); await T.type('', 'How do I live this out this week?', 20); await T.key('Enter'); await T.wait(1300); await T.hover('.mos-schat-reply >> nth=-1'); } },
  { say: 'Mark what speaks to you, as revelation, doctrine, application, or conviction. Then add it to your notes and save it, so what God shows you on Monday isn’t lost by Thursday.',
    act: async (T) => { await T.select('.mos-study-prose p >> nth=2', 300); await T.wait(350); await T.click('.mos-hl .mx-chip >> text=Revelation'); await T.wait(500); await T.click(eact('Add to notes')); await T.wait(600); await T.click(eact('^Save$')); await T.wait(500); } },
  { say: 'Want to do the seeing yourself? Guided Study walks you through a passage with simple questions: what does it say, what does it mean, and what is it asking of you?',
    act: async (T) => { await T.click(eact('New study')); await T.wait(600); await T.click('.mx-mode >> text=Guided'); await T.click('.mx-big'); await T.type('', 'Psalm 23', 50); await T.click('role=button[name=/Begin the study/]'); await T.wait(1000); await T.hover('.mos-guided-verses p:nth-child(1)'); await T.wait(400); await T.hover('.mos-guided-step >> nth=0'); } },
  { say: 'Answer in your own words, and it responds to what you actually saw, then gives you one more thing to look for.',
    act: async (T) => { await T.click('#gq-0'); await T.type('', 'David is speaking of the LORD as his own shepherd.', 24); await T.click('.mos-guided-q >> nth=0 >> role=button[name=/Check my answer/]'); await T.wait(2000); await T.reveal('.mos-guided-resp >> nth=0'); await T.hover('.mos-guided-resp >> nth=0'); } },

  // ── Walk in Victory ──
  { say: 'And if you’ve added Walk in Victory, this is where it becomes personal. Because knowing the Word is one thing, but walking in it is another. It’s a private place, behind a PIN of its own, for your daily walk with God.',
    voice: { takes: 8 },  // the first pick fell 26 Hz across the line
    act: async (T) => { await T.goto('/victory', 2000); for (const d of '2580') { await T.click(key(d)); await T.wait(150); } await T.wait(1600); await T.hoverIf('.vic-canvas h1, .vic-canvas h2'); } },
  { say: 'Each night you keep the watch: what came at you that day, whether you held, and what you were standing on, in prayer and in the Word. And you watch your wall being rebuilt, one stone at a time.',
    act: async (T) => { await T.hoverIf('role=button[name=/Begin the watch|Keep the watch/]'); await T.wait(1500); await T.click(nav('The Wall')); await T.wait(1800); await T.hoverIf('text=/^Eyes$/'); await T.wait(700); await T.hoverIf('text=/^Mouth$/'); await T.wait(700); await T.hoverIf('text=/^Watchtower$/'); } },
  { say: 'And Michael is right there with you. He knows your story and your record, so when you ask him for help, he answers from the scripture, for your life.',
    act: async (T) => { await T.click('.mos-wall-fab'); await T.wait(1100); await T.click('textarea >> nth=-1'); await T.type('', 'I keep worrying at night. Help me.', 32); await T.key('Enter'); await T.wait(2600); await T.hoverIf('text=/Philippians 4:6/'); } },

  // ── Close ──
  { say: 'Whether you’re reading for yourself, raising your children in the Word, or just hungry for more of God, Ministry OS is for you. Start reading for free, go deeper with the Believer plan, and make it personal with Walk in Victory. Read it, understand it, and live it!',
    voice: { takes: 6 },
    act: async (T) => { await T.slide('close', 900); } },
];

module.exports = {
  name: 'believer-deep', path: '/__slide/open', env: bible.env, music: 'lofi-14',
  voice: { emotion: 'excited', speed: 1.1, takes: 3 },
  title: { eyebrow: 'Ministry OS · For believers', title: 'For every believer', sub: 'Read it. Understand it. Live it.' },
  end: { eyebrow: 'Ministry OS', title: 'Open your Bible', sub: 'and go deeper — at getministryos.com' },
  setup, slides, steps,
};
