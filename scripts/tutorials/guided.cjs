// Tutorial 1 — the Study Engine: Guided Study. Each step is one narration line and what
// happens on screen while it is spoken. The recorder holds each step at least as long as
// its narration; the voice is laid on at each step's recorded start.
const PSALM23 = [
  'The LORD is my shepherd; I shall not want.',
  'He maketh me to lie down in green pastures: he leadeth me beside the still waters.',
  'He restoreth my soul: he leadeth me in the paths of righteousness for his name’s sake.',
  'Yea, though I walk through the valley of the shadow of death, I will fear no evil: for thou art with me; thy rod and thy staff they comfort me.',
  'Thou preparest a table before me in the presence of mine enemies: thou anointest my head with oil; my cup runneth over.',
  'Surely goodness and mercy shall follow me all the days of my life: and I will dwell in the house of the LORD for ever.',
];

// Sample answers and replies (sample data, written for the tutorial).
const ANSWERS = [
  'David is speaking. He is talking about the LORD as his own shepherd, the one who provides for him and guides him.',
  '“He leadeth me” comes twice. And in verse 4 he stops talking about God and talks to Him: “thou art with me.”',
  'God provides, restores, leads, and stays with me even in the valley.',
  'To Israel a shepherd lived with his sheep and protected them with his own life.',
  'John 10:11 — I am the good shepherd: the good shepherd giveth his life for the sheep.',
  'The LORD Himself is my shepherd, so I lack nothing.',
  'I am walking through a hard season right now.',
  'Stop carrying it alone, and pray before I worry.',
];
const REPLY = 'You saw the heart of it: David is not describing a shepherd, he is claiming one — “The LORD is my shepherd.” Now look again at verse 4. In verses 1 to 3 David speaks about the LORD; then he turns and speaks to Him: “for thou art with me.” What brought on that change, right there in the valley?';
const SUMMARY = 'Psalm 23 is David’s testimony that the LORD Himself is his shepherd. You noticed that everything the sheep has — rest, restoring, leading — comes from the Shepherd, not from the sheep. You saw that in the valley of the shadow of death the psalm stops talking about God and starts talking to Him: “thou art with me.” And you found it in John 10:11: the Good Shepherd gives His life for the sheep. You brought it home: in this hard season, stop carrying it alone, and pray before you worry. “Surely goodness and mercy shall follow me all the days of my life.”';

const title = { eyebrow: 'Ministry OS · The Study Engine', title: 'Guided Study', sub: 'Study a passage yourself, one question at a time' };

async function setup(ctx) {
  const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*', 'access-control-expose-headers': 'content-range' };
  // Routes added later are checked first, so these sit on top of the stand-in's own.
  await ctx.route(/supabase\.co\/rest\/v1\/verses\?.*book=eq\.Psalms/, (route) => {
    const rows = PSALM23.map((t, i) => ({ id: `Psalms_23_${i + 1}`, book: 'Psalms', chapter: 23, verse: i + 1, text_kjv: t }));
    return route.fulfill({ status: 200, headers: { ...cors, 'content-type': 'application/json', 'content-range': `0-5/6` }, body: JSON.stringify(rows) });
  });
  await ctx.route(/supabase\.co\/functions\/v1\/study-engine/, async (route) => {
    if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
    const body = route.request().postData() || '';
    await new Promise((r) => setTimeout(r, 1600));
    return route.fulfill({ status: 200, headers: { ...cors, 'content-type': 'application/json' }, body: JSON.stringify({ response: /"step":"summary"/.test(body) ? SUMMARY : REPLY }) });
  });
}

const steps = [
  { say: 'This is the Study Engine in Ministry OS. It gives you ten ways into the text. Let’s walk through one of the newest: Guided Study.',
    act: async (T) => { await T.wait(1200); await T.hover('.mx-mode >> text=Verse'); await T.wait(700); await T.hover('.mx-mode >> text=Type & shadow'); await T.wait(700); await T.hover('.mx-mode >> text=Guided'); } },
  { say: 'Guided Study doesn’t hand you a finished study. It walks you through the passage, and lets you do the seeing yourself.',
    act: async (T) => { await T.click('.mx-mode >> text=Guided'); await T.wait(900); await T.hover('.mx-askp .mx-desc'); } },
  { say: 'Type a passage — we’ll use Psalm 23 — and choose Begin.',
    act: async (T) => { await T.click('.mx-big'); await T.type('.mx-big', 'Psalm 23', 110); await T.wait(500); await T.click('role=button[name=/Begin the study/]'); } },
  { say: 'The passage comes up in the King James Version, straight from the Bible text in the app. On a wide screen it stays beside you while you work.',
    act: async (T) => { await T.wait(1400); await T.hover('.mos-guided-verses p:nth-child(1)'); await T.wait(1200); await T.hover('.mos-guided-verses p:nth-child(4)'); await T.wait(1200); await T.hover('.mos-guided-verses p:nth-child(6)'); } },
  { say: 'Below it are eight questions in three steps. Observe: what the text actually says. Interpret: what it means. And Apply: what it asks of you.',
    act: async (T) => { await T.hover('.mos-guided-step >> nth=0'); await T.wait(2000); await T.reveal('.mos-guided-step >> nth=1'); await T.hover('.mos-guided-step >> nth=1'); await T.wait(1800); await T.reveal('.mos-guided-step >> nth=2'); await T.hover('.mos-guided-step >> nth=2'); await T.wait(1200); await T.reveal('.mx-etitle', 'start', 500); } },
  { say: 'Answer in your own words. Nobody is grading you — this is between you and the text.',
    act: async (T) => { await T.click('#gq-0'); await T.type('#gq-0', ANSWERS[0], 28); } },
  { say: 'Choose Check my answer. The study assistant reads what you wrote against the passage. It tells you what you saw, and gives you one thing to look at again, usually as a question.',
    act: async (T) => { await T.click('.mos-guided-q >> nth=0 >> role=button[name=/Check my answer/]'); await T.wait(2200); await T.reveal('.mos-guided-resp >> nth=0'); await T.hover('.mos-guided-resp >> nth=0'); } },
  // Silent fast-forward: the rest of the answers go in.
  { say: null,
    act: async (T) => { await T.wait(300); for (let i = 1; i < ANSWERS.length; i++) { await T.fill(`#gq-${i}`, ANSWERS[i]); await T.wait(90); } } },
  { say: 'When you’ve worked through the questions, choose Pull it together. Your answers are drawn into one short summary, in your own words.',
    act: async (T) => { await T.reveal('.mos-guided-end'); await T.click('role=button[name=/^Pull it together$/]'); await T.wait(2300); await T.reveal('.mos-guided-summary'); await T.hover('.mos-guided-summary'); } },
  { say: 'Save it, and it’s kept with your other studies, ready to open again.',
    act: async (T) => { await T.click('role=button[name=/Save this study/]'); await T.wait(1200); } },
  { say: 'That’s Guided Study: the passage, the questions, and what you find in it. Try it this week with the passage you’re preaching.',
    act: async (T) => { await T.reveal('.mx-backl', 'start'); await T.click('.mx-backl'); await T.wait(1200); await T.hover('.mx-mode >> text=Guided'); } },
];

module.exports = { name: 'study-engine-guided', path: '/study-engine', title, music: 'lofi-01', setup, steps };
