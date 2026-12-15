// "The Study Engine" — the in-depth walkthrough for the public site (2026-12-15), in the style the owner
// approved for "How Preach works" and "The Bible Reader": slides that set up the idea, then every tool,
// upbeat narration. Public pages may say "AI".
// Claims checked against the code on 2026-12-15:
//   - ten modes (StudyEngine.tsx MODES), with their own descriptions; the mode-fit advice and its
//     "Switch to …" buttons (lib/studyModeGuard.ts); the optional focus box;
//   - five sections: Commentary, Greek / Hebrew, Cross References, Doctrinal, Topical Chains (STAGES),
//     shown as each finishes with a "Still writing: …" line (progressive results, 2026-12-14);
//   - grounding (_shared/scripture-grounding.ts, used by job-worker): before it writes, the model is given
//     the KJV text, the original words (Strong's + lexicon), the most-linked cross-references (and a
//     concordance for word modes); quoted verses in Cross References and Topical Chains are replaced by the
//     stored KJV (correctQuotedVerses). CLAUDE.md: of the Study Engine the honest line is "grounded in the
//     KJV text and Strong's data" — the model still WRITES the study, and the script says so;
//   - references in a study are links that open the KJV verse and "Open in Reader" (ScriptureLinks.tsx);
//   - four marks: Revelation, Doctrine, Application, Conviction (HighlightTools.tsx); Add to notes, Save,
//     Build message (queues the study for the Message Builder);
//   - the study assistant works from the whole study (study-chat, with the study as context);
//   - Guided Study: eight questions in three steps, each answer answered (study-engine action "guide");
//   - who it is for (data/plans.ts): the Study Engine is in the Believer plan; the Message Builder is the
//     Minister plan's, so the video says so where Build message appears (owner, 2026-12-15: "it's for anyone");
//   - guardrails: the owner's words (2026-12-15) — engineered so it does not drift into its own opinions,
//     scripturally sound, with fidelity to the Word. Not said: "unbiased" or "neutral" (CLAUDE.md: the public
//     copy never claims doctrinal neutrality).
// The Doctrinal tab is not opened on screen: its sample text states a position, and the public pages
// carry no denominational labels ("a fixed doctrinal framework").
const { slide } = require('./slides.cjs');
const guided = require('./guided.cjs');

let CTX = null;  // the stand-in's context, so a step can let the running study finish

const slides = {
  open: slide({ eyebrow: 'Ministry OS · The Study Engine', title: 'Study any passage. <em>All the way down.</em>', sub: 'For every believer who wants to go deeper: your own study, your small group, your class, or your pulpit.', cols: [['Ten ways in', 'A verse, a word, a passage, a theme, a life, and more.'], ['Grounded', 'In the King James text and the original languages.'], ['Ready as it’s written', 'Each section appears the moment it’s done.'], ['Yours to keep', 'Mark it, note it, save it, come back to it.']] }),
  trust: slide({ eyebrow: 'What makes it different', title: 'Grounded in the text. <em>Never from memory.</em>', cols: [['The King James text', 'of the very passage you name'], ['The original words', 'Hebrew and Greek, with Strong’s numbers and definitions'], ['The cross-references', 'the passages most linked to it']] }),
  checked: slide({ eyebrow: 'And then', title: 'Faithful to <em>the Word.</em>', cols: [['Every quote checked', 'The verses in its cross-references and chains are matched to the King James text itself.'], ['Guardrails built in', 'Hours of engineering keep it from drifting into opinions of its own.'], ['Scripturally sound', 'It handles the text with the fidelity the Word of God deserves.']] }),
  close: slide({ eyebrow: 'Ministry OS · The Study Engine', title: 'Study <em>deeper.</em>', sub: 'Ten ways into the text, grounded in the King James and the original languages, for every believer who wants to go deeper.' }),
};

// The stand-in's own tables do not keep what Build message queues, so this keeps it: the Message Builder then
// picks the study up and starts building, as it does live. The study's job is hidden from the builder once the
// study is handed over (it would otherwise "reconnect" to it), and the build itself is left running.
async function setup(ctx) {
  CTX = ctx; await guided.setup(ctx);
  const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*', 'access-control-expose-headers': 'content-range' };
  const json = (route, body) => route.fulfill({ status: 200, headers: { ...cors, 'content-type': 'application/json' }, body: JSON.stringify(body) });
  // The study assistant, in conversation: a reply to the first question, then to the follow-up (sample text).
  const CHAT = [
    'Start with the word **gave**. Everything else in the verse hangs from it.\n\n- *So loved* tells you the manner.\n- *Gave* tells you the measure.\n- *Whosoever believeth* tells you who receives it.\n\n> "God was in Christ, reconciling the world unto himself." — 2 Corinthians 5:19',
    'Begin where the verse begins: with what God **gave**, before anything you give. This week, when you pray, thank Him for the gift first, before you ask for anything.\n\nThen let John measure you by his own second 3:16:\n\n> "Hereby perceive we the love of God, because he laid down his life for us: and we ought to lay down our lives for the brethren." — 1 John 3:16\n\nWho is one person you can give to this week, the way you were given to?',
  ];
  let chats = 0;
  await ctx.route(/supabase\.co\/functions\/v1\/study-chat/, async (route) => {
    if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
    await new Promise((r) => setTimeout(r, 900)); return json(route, { reply: CHAT[Math.min(chats++, CHAT.length - 1)] });
  });
  let queued = null;
  await ctx.route(/supabase\.co\/rest\/v1\/study_to_message_queue/, (route) => {
    const r = route.request(); const m = r.method();
    if (m === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
    if (m === 'POST') { const b = JSON.parse(r.postData() || '{}'); queued = { id: 'q1', ...(Array.isArray(b) ? b[0] : b) }; return route.fulfill({ status: 201, headers: cors, body: '' }); }
    if (m === 'PATCH') return route.fulfill({ status: 204, headers: cors, body: '' });
    return json(route, queued ? [queued] : []);
  });
  await ctx.route(/supabase\.co\/rest\/v1\/ai_jobs/, (route) => (queued ? json(route, []) : route.fallback()));
  await ctx.route(/supabase\.co\/functions\/v1\/job-dispatcher/, async (route) => {
    if (!queued) return route.fallback();
    if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
    await new Promise((r) => setTimeout(r, 90000)); return route.fulfill({ status: 503, headers: cors, body: '' });
  });
}

const eact = (name) => `.mx-eacts button >> text=/${name}/`;
const tab = (name) => `.mx-etabs button >> text=${name}`;

const steps = [
  // ── The idea ──
  { say: 'Whether you’re reading for yourself, leading a small group, or getting ready to preach, there’s always a passage you want to get to the bottom of. Usually that means hours with commentaries, lexicons and cross-references before you even begin to see it. Well, now the Study Engine in Ministry OS digs in right alongside you!',
    voice: { takes: 6 },
    act: async (T) => { await T.wait(4500); await T.at(1, 1900); await T.at(2, 1600); await T.at(3, 1600); await T.at(4, 1500); } },
  { say: 'Now, maybe you’re wondering: can I trust what it writes? Absolutely! It uses AI to write your study, but it never writes from memory.',
    voice: { takes: 6 },  // first pick fell 20+ Hz across the line
    act: async (T) => { await T.slide('trust', 900); } },
  { say: 'Before it writes a single word, it’s handed the King James text of your passage, the original Hebrew and Greek words with their Strong’s numbers and definitions, and the cross-references most linked to it.',
    act: async (T) => { await T.at(1, 3300); await T.at(2, 3600); await T.at(3, 1500); } },
  { say: 'And every verse it quotes in its cross-references and chains is matched to the King James text itself. Hours of engineering went into its guardrails, so it never drifts into opinions of its own. It stays scripturally sound, and handles the text with the fidelity the Word of God deserves. Let’s open it up!',
    voice: { takes: 5 },
    act: async (T) => { await T.slide('checked', 900); await T.at(1, 4200); await T.at(2, 3600); await T.at(3, 1500); } },

  // ── Choosing a study ──
  { say: 'You get ten ways into the text: a verse, a word, a whole passage, its context, a chain, a theme, or a Bible character.',
    act: async (T) => { await T.goto('/study-engine', 2000); await T.hover('.mx-mode >> text=/^Verse$/'); await T.wait(500); await T.hover('.mx-mode >> text=/^Passage$/'); await T.wait(500); await T.hover('.mx-mode >> text=/^Theme$/'); await T.wait(500); await T.hover('.mx-mode >> text=/^Character$/'); } },
  { say: 'And three of the newest: Follow a word, through every verse it appears in. Type and shadow, from an Old Testament picture to its fulfilment in Jesus Christ. And Guided Study, where you do the seeing yourself.',
    act: async (T) => { await T.click('.mx-mode >> text=Follow a word'); await T.wait(500); await T.hover('.mx-askp .mx-desc'); await T.wait(1700); await T.click('.mx-mode >> text=Type & shadow'); await T.wait(500); await T.hover('.mx-askp .mx-desc'); await T.wait(2000); await T.hover('.mx-mode >> text=Guided'); } },
  { say: 'Not sure which one fits? Type a verse into Theme, and it tells you right away which study suits it better, and switches with one tap.',
    voice: { takes: 6 },  // first pick fell 20+ Hz across the line
    act: async (T) => { await T.click('.mx-mode >> text=/^Theme$/'); await T.click('.mx-big'); await T.type('.mx-big', 'John 3:16', 90); await T.wait(900); await T.hover('.mos-engine-fit'); await T.wait(900); await T.click('.mos-engine-fit button >> text=/Switch to Verse/'); } },
  { say: 'Want to aim it? Add a focus, and tell it exactly what you’re looking for.',
    act: async (T) => { await T.click('role=button[name=/Add a focus/]'); await T.wait(300); await T.click('#study-focus'); await T.type('#study-focus', 'What does this verse show about the cost of love?', 32); } },

  // ── The study ──
  { say: 'Now begin the study. There’s no waiting for the whole thing: each section shows up the moment it’s ready, so you can start reading right away, and a line at the top tells you what’s still being written.',
    voice: { takes: 6 },  // first pick fell 20+ Hz across the line
    act: async (T) => { await T.click('role=button[name=/Begin the study/]'); await T.wait(1800); await T.hover('.mos-engine-still'); await T.wait(1500); await T.hover('.mx-gov'); CTX.engine.done = true; } },
  { say: 'Your study comes in five sections: commentary, Greek and Hebrew, cross-references, doctrine, and topical chains.',
    act: async (T) => { await T.hover(tab('Commentary')); await T.wait(450); await T.hover(tab('Greek / Hebrew')); await T.wait(450); await T.hover(tab('Cross References')); await T.wait(450); await T.hover(tab('Doctrinal')); await T.wait(450); await T.hover(tab('Topical Chains')); await T.gone('.mos-engine-still', 20000); await T.wait(700); } },
  { say: 'Commentary opens with the governing truth of the verse, then digs into its deepest tension, what God is revealing, and what the text is producing in you.',
    act: async (T) => { await T.hover('.mx-gov'); await T.wait(1500); await T.reveal('.mos-study-prose h2 >> nth=1', 'start', 900); await T.hover('.mos-study-prose blockquote >> nth=1'); await T.wait(1400); await T.reveal('.mos-study-prose h2 >> nth=3', 'start', 900); } },
  { say: 'Greek and Hebrew lays out the key words in the original language, with the Strong’s number, the meaning, and why it matters right here.',
    act: async (T) => { await T.click(tab('Greek / Hebrew')); await T.wait(800); await T.hover('.word-card >> nth=1'); await T.wait(1300); await T.hover('.word-card >> nth=3'); } },
  { say: 'Cross references bring in the passages that speak to it, and show why each one belongs.',
    act: async (T) => { await T.click(tab('Cross References')); await T.wait(600); await T.hover('.ref-card >> nth=0'); await T.wait(800); await T.hover('.ref-card >> nth=3'); } },
  { say: 'And every reference in your study is a link. Tap one, and the verse opens in the King James, or go straight to it in the Bible Reader.',
    act: async (T) => { await T.click('.mos-refl[data-ref="Romans 5:8"]'); await T.wait(1300); await T.hover('role=button[name=/Open in Reader/]'); await T.wait(1200); await T.key('Escape'); } },
  { say: 'Topical chains trace the theme through scripture, from the promise on the mountain, all the way to the cross, and on to what it asks of you.',
    act: async (T) => { await T.click(tab('Topical Chains')); await T.wait(800); await T.hover('.chain-verse >> nth=0'); await T.wait(1400); await T.hover('.chain-verse >> nth=3'); await T.wait(1200); await T.hover('.chain-verse >> nth=5'); } },

  // ── Making it yours ──
  { say: 'And the study assistant is built for conversation. It has your whole study in front of it, so ask a question, then ask a follow-up, and keep the dialogue going back and forth, as deep as you want to go.',
    voice: { takes: 6 },  // first pick fell 20+ Hz across the line
    act: async (T) => { await T.click('.mos-schat-prompts .mx-chip >> nth=0'); await T.wait(200); await T.click('.mos-engine-aside textarea'); await T.key('Enter'); await T.wait(1300); await T.hover('.mos-schat-reply >> nth=-1'); await T.click('.mos-engine-aside textarea'); await T.type('.mos-engine-aside textarea', 'How do I live this out this week?', 20); await T.key('Enter'); await T.wait(1300); await T.hover('.mos-schat-reply >> nth=-1'); } },
  { say: 'Mark anything that speaks to you, as revelation, doctrine, application or conviction, and add your own notes as you go.',
    act: async (T) => { await T.click(tab('Commentary')); await T.wait(500); await T.select('.mos-study-prose p >> nth=2', 300); await T.wait(500); await T.hover('.mos-hl .mx-chip >> text=Doctrine'); await T.wait(300); await T.click('.mos-hl .mx-chip >> text=Revelation'); await T.wait(600); } },
  { say: 'Add it to your notes, save it to your library, and come back to it anytime you like.',
    act: async (T) => { await T.click(eact('Add to notes')); await T.wait(600); await T.click(eact('^Save$')); await T.wait(500); } },

  // ── Guided Study ──
  { say: 'Or try Guided Study. Name a passage, and it brings up the King James text, then walks you through it with eight questions in three steps: observe, interpret, and apply.',
    act: async (T) => { await T.click(eact('New study')); await T.wait(600); await T.click('.mx-mode >> text=Guided'); await T.click('.mx-big'); await T.type('.mx-big', 'Psalm 23', 60); await T.click('role=button[name=/Begin the study/]'); await T.wait(1200); await T.hover('.mos-guided-verses p:nth-child(1)'); await T.wait(600); await T.hover('.mos-guided-step >> nth=0'); } },
  { say: 'Answer in your own words, and it responds to what you actually saw, then gives you one more thing to look at, usually as a question.',
    act: async (T) => { await T.click('#gq-0'); await T.type('#gq-0', 'David is speaking of the LORD as his own shepherd.', 26); await T.click('.mos-guided-q >> nth=0 >> role=button[name=/Check my answer/]'); await T.wait(2000); await T.reveal('.mos-guided-resp >> nth=0'); await T.hover('.mos-guided-resp >> nth=0'); } },

  // ── To the pulpit ──
  { say: 'And if you preach or teach, the Minister plan adds the Message Builder. Open your study, choose Build message, and it starts drafting a message in your own voice, right from what you found!',
    act: async (T) => { await T.reveal('.mx-backl', 'start'); await T.click('.mx-backl'); await T.wait(600); await T.click('.mx-mrow:has-text("John 3:16")'); await T.wait(1100); await T.click(eact('Build message')); await T.wait(2700); } },

  // ── Close ──
  { say: 'And there you have it: the Study Engine! Ten ways into the text, grounded in the King James and the original languages, for every believer who wants to go deeper. Open it up, and study deeper!',
    voice: { takes: 9 },  // six takes all fell ~30 Hz
    act: async (T) => { await T.slide('close', 900); } },
];

module.exports = {
  name: 'study-deep', path: '/__slide/open', music: 'mix-07-08',
  voice: { emotion: 'excited', speed: 1.1, takes: 3 },
  title: { eyebrow: 'Ministry OS · Study', title: 'The Study Engine', sub: 'Ten ways into the text, for every believer' },
  end: { eyebrow: 'Ministry OS', title: 'Open the Study Engine', sub: 'and study deeper — at getministryos.com' },
  setup, slides, steps,
};
