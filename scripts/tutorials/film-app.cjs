// The app recording for the flagship film (2026-12-17): the 'app' lines of film.cjs, in order, each held for its
// own narration (audio/film-app/NN.wav, copied from audio/film by prepAudio below). The Remotion film cuts this
// recording at the steps' boundaries (out/film-app/timeline.json) and lays its motion overlays on top.
// The featured study is static content (src/data/featuredStudy.ts); its "Go deeper" panel is never opened
// (its Doctrinal Connections block carries a denominational label).
const fs = require('fs'); const path = require('path');
const film = require('./film.cjs');
const bible = require('./bible.cjs');

const APP = film.lines.map((l, i) => ({ ...l, n: i + 1 })).filter((l) => l.kind === 'app');
function prepAudio() {
  const from = path.join(__dirname, 'audio', 'film'), to = path.join(__dirname, 'audio', 'film-app');
  fs.mkdirSync(to, { recursive: true });
  APP.forEach((l, i) => fs.copyFileSync(path.join(from, String(l.n).padStart(2, '0') + '.wav'), path.join(to, String(i + 1).padStart(2, '0') + '.wav')));
}

const FLAG = { builder: false };
const tool = (name) => `.mx-rbar .mx-tbtn >> text=${name}`;
const ACTS = {
  engine: async (T) => { await T.wait(1200); for (const m of ['Verse', 'Word', 'Passage', 'Theme', 'Character']) { await T.hover(`.mx-mode >> text=/^${m}$/`); await T.wait(420); } await T.wait(1500); await T.hover('.mx-tool:has-text("Featured study")'); await T.wait(1600); await T.click('.mx-tool:has-text("Featured study")'); await T.wait(900); },
  passage: async (T) => { await T.hover('.mos-engine-featured .mx-etitle'); await T.wait(1500); await T.hover('text=/Simon Peter, a servant/'); await T.wait(2000); await T.reveal('text=Big Picture', 'center', 900); await T.hover('text=Big Picture'); await T.wait(800); },
  source: async (T) => { await T.reveal('text=Faith as Knowledge of God', 'start', 900); await T.hover('text=Faith as Knowledge of God'); await T.wait(2400); await T.hover('text=/Grace and peace are not abstract/'); await T.wait(3000); await T.hover('text=/Everything needed for spiritual life/'); await T.wait(1500); },
  greek: async (T) => { await T.reveal('text=Two Kinds of Knowledge', 'start', 900); await T.hover('text=Two Kinds of Knowledge'); await T.wait(2200); await T.hover('text=Knowing Him'); await T.wait(3400); await T.hover('text=Knowing How to Walk'); await T.wait(3000); await T.hover('text=The Connection'); },
  words: async (T) => { await T.reveal('button:has-text("Word Study Highlights")', 'start', 900); await T.click('button:has-text("Word Study Highlights")'); await T.wait(900);
    for (const g of ['aretē', 'enkrateia', 'hypomonē', 'agapē']) { await T.click(`button:has-text("${g}")`); await T.wait(1100); } },
  promise: async (T) => { await T.reveal('text=/The Promise and the Warning/', 'start', 900); await T.hover('text=/The Promise and the Warning/'); await T.wait(2000); await T.hover('text=/If These Things Abound/'); await T.wait(1800); await T.hover('text=/Ye Shall Never Fall/'); await T.wait(1500); },
  desk: async (T) => { await T.goto('/bible', 2000); await T.click(tool('Greek')); await T.wait(1200); await T.reveal('#verse-16', 'center', 650); await T.hover('#verse-16 .mx-w >> text=/^loved$/'); await T.wait(1600); await T.hover('textarea >> nth=-1'); await T.wait(1500);
    FLAG.builder = true; await T.goto('/message-builder', 2200); await T.click('textarea >> nth=0'); await T.type('', 'I have a burden about people working for God without staying connected to Him.', 22); await T.wait(600); },
};

module.exports = {
  name: 'film-app', path: '/study-engine', env: bible.env, prepAudio, APP,
  // The Study Engine's stand-in keeps a study job running; the Message Builder would "reconnect" to it, so the
  // last step hides it from the builder.
  setup: async (ctx) => { await bible.setup(ctx); const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*', 'access-control-expose-headers': 'content-range' };
    await ctx.route(/supabase\.co\/rest\/v1\/ai_jobs/, (route) => (FLAG.builder ? route.fulfill({ status: 200, headers: { ...cors, 'content-type': 'application/json', 'content-range': '*/0' }, body: '[]' }) : route.fallback())); },
  steps: APP.map((l) => ({ say: l.say, act: ACTS[l.id] })),
};
