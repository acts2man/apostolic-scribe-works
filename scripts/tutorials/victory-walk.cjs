// "Walk in Victory: how to use it" — the detailed walkthrough of the redesigned Walk in Victory (owner's brief,
// 2026-12-20). Recorded from the standalone demo build (`npm run build:demo`, served from dist-demo/ on port 8090):
// the real app with its sample walk, no PIN, and changes that last until reload, so prayer, the Word, a fast and a
// check-in can all be done on camera in one sitting. Slides are laid over the app in the same page (an iframe), so
// nothing reloads. Michael's answer and the profile on "What Michael knows" are sample text (see `before`).
// No "AI" anywhere: the same cut serves the public site and the in-app Getting started.
//
// The owner's brief: the goal (2 Peter 1:4, Proverbs 25:28); govern yourself against every outside influence of the
// world and the enemy and every inside impulse of the flesh; cleanse yourself (2 Corinthians 7:1); the enemy tempts
// through the flesh; ruling your spirit is action, work and effort, bringing things under subjection; bricks and
// the walls of a fortified city; prayer (minutes, in the Spirit, hard/steady/strong, what you brought, how it
// impacted you, what you heard from God); the Word; fasting; then "we do what we can do": the check-in, the five
// gates, held / slipped / not tested and their notes; the wall; Michael and what he knows; progress; and the close
// "gain and sustain the victory in every area of life, ruling your spirit, and becoming a partaker of God's divine
// nature".
//
// Claims checked against the code on 2026-12-20:
//   - the goal bar on every page and "Why we do this" (GoalBar, GOAL in src/lib/victoryWalk.ts); Today's wall card,
//     tiles, "Guard today", "Check in for today · About a minute · any time before you sleep" (VictoryToday.tsx);
//   - PrayerSheet: minutes 5–60 or Other, "I prayed in the Spirit · Jude 1:20", Hard to press in / Steady / Strong,
//     What I brought to Him / How it impacted me / What I heard from God, all optional (StrengthSheets.tsx);
//     WordSheet: a chapter suggested for the focus gate (open it in the Reader), what I read, impact, heard;
//     FastSheet: Skip a meal / Sunrise to sunset / Full day / Daniel fast, notes, a weekly plan Today follows;
//   - CheckInOverlay: five gates (eye, ear, mouth, mind, company), Held / Slipped / Not tested; notes: what came
//     (chips per gate, e.g. Lust / Comparison / Worldliness for the eyes; The tongue / Anger / Complaining for the
//     mouth), how hard, how you held it / what failed and why, how to be stronger next time; a slip opens the notes
//     and shows 1 John 1:9; a day note; "Lay N bricks"; then the Laid screen and "Talk it through with Michael";
//   - bricks (victoryWalk.ts): a held gate lays a brick, a slip cracks it, three held days mend it, a missed or
//     untested day takes nothing, bricks are never removed; My Wall's stats, foundation strip (prayer, Word or fast
//     makes it brighter), "Held X of the last 14 days"; the gate page: verse, 14 days, "When it comes, say this",
//     "I said it from memory", your notes, strength for this gate (chapter, fast, field manual);
//   - Michael: sees check-ins and notes (victory-teach buildWallSummary), reads "What Michael knows" first
//     (MY FOUNDATION block), the profile fields on MyFoundation.tsx, "Or hand him a file";
//   - Progress: week recap (bricks, slips, days kept, prayer/Word/fasting), strong points, weak points, going into
//     next week (their own "next time" notes first), the journal, Strength works (with/without), gates held each
//     week, strongest gate / needs care, the monthly look-back with Michael (VictoryProgress.tsx, weekRecap).
const fs = require('fs'); const path = require('path');

const NAME = 'victory-walk';
const V = { happy: { emotion: 'happy', speed: 1.07 }, conf: { emotion: 'confident', speed: 1.05 }, exc: { emotion: 'excited', speed: 1.08 },
  enth: { emotion: 'enthusiastic', speed: 1.08 }, tri: { emotion: 'triumphant', speed: 1.06 } };
const NORMAL = [V.happy, V.conf], VERSE = [V.conf, V.happy], BIG = [V.exc, V.enth, V.tri];

// Spoken form → caption form for the references Parker reads out.
const CAP = [[/Second Peter, chapter one, verse four/g, '2 Peter 1:4'], [/Proverbs twenty-five, twenty-eight/g, 'Proverbs 25:28'], [/Jude twenty/g, 'Jude 1:20'],
  [/Second Corinthians, seven and one/g, '2 Corinthians 7:1'], [/James one fourteen/g, 'James 1:14']];
const cap = (s) => CAP.reduce((a, [r, t]) => a.replace(r, t), s);

// ── slides (laid over the app in an iframe) ────────────────────────────────────────────────────────────────
const FONTS = '<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;1,500;1,600&family=EB+Garamond:ital@0;1&family=Manrope:wght@400;500;600;700;800&display=block" rel="stylesheet">';
const CSS = `
  html,body{margin:0;height:100%;overflow:hidden}
  body{display:flex;align-items:center;justify-content:center;font-family:Manrope,sans-serif;color:#f3ede2;
    background:radial-gradient(ellipse at 50% 30%,#2a3850 0%,#1a2332 48%,#0f151f 100%)}
  .w{width:1040px;max-width:78vw;text-align:center;animation:enter .9s ease both}
  @keyframes enter{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}
  .eb{letter-spacing:.3em;text-transform:uppercase;font-size:14px;color:#d9b46a;font-weight:700}
  .rule{width:60px;height:2px;background:#c9952b;margin:20px auto 26px}
  h1{font-family:'Cormorant Garamond',serif;font-weight:500;font-size:70px;line-height:1.04;margin:0}
  h1 em{color:#e3bd6c;font-style:italic}
  .sub{margin-top:20px;font-size:22px;line-height:1.5;color:#d6cfc2}
  .card{border-radius:22px;padding:34px 40px;text-align:left;box-shadow:0 24px 60px rgba(0,0,0,.35)}
  .paper{background:#f5efe3;color:#1a2332}
  .gold{background:linear-gradient(135deg,#e6c47a,#c9952b);color:#1a2332}
  .white{background:#ffffff;color:#1a2332}
  .verse{font-family:'EB Garamond',serif;font-size:36px;line-height:1.38}
  .ref{margin-top:16px;font-family:Manrope,sans-serif;font-size:15px;font-weight:800;letter-spacing:.18em;text-transform:uppercase;color:#8a6417}
  .gold .ref{color:#3b2a08}
  mark{background:none;color:inherit;transition:background .8s ease,color .8s ease;border-radius:6px;padding:0 4px;margin:0 -4px}
  mark.on{background:#c9952b;color:#fff}
  .gold mark.on{background:#1a2332;color:#f3d58f}
  [data-at]{opacity:0;transform:translateY(16px);transition:opacity .7s ease,transform .7s ease}
  [data-at].on{opacity:1;transform:none}
  .row{display:flex;gap:22px;justify-content:center;margin-top:34px}
  .row>.card{flex:1}
  .k{font-size:13px;font-weight:800;letter-spacing:.2em;text-transform:uppercase;opacity:.7;margin-bottom:10px}
  .big{font-family:'Cormorant Garamond',serif;font-size:42px;font-weight:600;line-height:1.08}
  .pill{display:inline-block;padding:14px 28px;border-radius:999px;font-weight:800;font-size:22px;letter-spacing:.02em}
  .note{margin-top:26px;font-size:24px;color:#f3d58f;font-weight:600}
  .brick{display:inline-block;width:58px;height:24px;border-radius:5px;margin:3px;background:linear-gradient(180deg,#e8c77d,#c9952b);box-shadow:inset 0 -3px 0 rgba(0,0,0,.18)}
  .brick.gap{background:transparent;box-shadow:none;border:2px dashed rgba(233,199,125,.35)}
  .brick.fall{transform:rotate(24deg) translateY(30px);opacity:.75}
`;
const at = `<script>window.__at=(n)=>{document.querySelectorAll('[data-at]').forEach(e=>{if(+e.dataset.at<=n)e.classList.add('on')})}</script>`;
const page = (body, extra = '') => `<!doctype html><html><head><meta charset="utf-8">${FONTS}<style>${CSS}${extra}</style></head><body><div class="w">${body}</div>${at}</body></html>`;
const head = (eb, title, sub = '') => `<div class="eb">${eb}</div><div class="rule"></div><h1>${title}</h1>${sub ? `<div class="sub">${sub}</div>` : ''}`;

// A wall of five columns built brick by brick (each brick falls into place after the last).
const wallBuild = () => {
  const cols = ['Eye', 'Ear', 'Mouth', 'Mind', 'Company']; let k = 0, html = '';
  for (let c = 0; c < 5; c++) {
    let bricks = ''; for (let r = 0; r < 7; r++) { bricks += `<div class="b2" style="animation-delay:${(0.5 + (r * 5 + c) * 0.11).toFixed(2)}s;margin-left:${r % 2 ? 18 : 0}px"></div>`; k++; }
    html += `<div class="wc"><div class="merl"><i></i><i></i><i></i></div><div class="stack">${bricks}</div><div class="lab">${cols[c]}</div></div>`;
  }
  return `<div class="wall">${html}</div>`;
};
const WALLCSS = `.wall{display:flex;gap:46px;justify-content:center;margin-top:40px}
  .wc{display:flex;flex-direction:column;align-items:center}.stack{display:flex;flex-direction:column-reverse}
  .b2{width:104px;height:30px;margin:3px 0;border-radius:6px;background:linear-gradient(180deg,#ecd08c,#c9952b);box-shadow:inset 0 -3px 0 rgba(0,0,0,.2);opacity:0;animation:drop .45s cubic-bezier(.2,.9,.3,1.2) both}
  @keyframes drop{from{opacity:0;transform:translateY(-60px)}to{opacity:1;transform:none}}
  .merl{display:flex;gap:16px;margin-bottom:4px;opacity:0;animation:drop .5s ease both 4.6s}.merl i{width:24px;height:22px;border-radius:4px;background:#e3bd6c}
  .lab{margin-top:14px;font-weight:800;letter-spacing:.16em;text-transform:uppercase;font-size:14px;color:#d9b46a}`;

const slides = {
  goal: page(`${head('Walk in Victory', 'One goal: <em>complete rule over yourself.</em>')}
    <div class="row"><div class="card paper" data-at="1" style="max-width:980px">
      <div class="verse">“Whereby are given unto us exceeding great and precious promises: that by these ye might be <mark id="m1">partakers of the divine nature</mark>, <mark id="m2">having escaped the corruption that is in the world through lust.</mark>”</div>
      <div class="ref">2 Peter 1:4</div></div></div>`, '') .replace('</body>', `<script>const _a=window.__at;window.__at=(n)=>{_a(n);if(n>=2)document.getElementById('m1').classList.add('on');if(n>=3)document.getElementById('m2').classList.add('on')}</script></body>`),
  city: page(`<div style="display:flex;gap:56px;align-items:center;text-align:left">
      <div style="flex:0 0 430px">
        <div style="text-align:center">${'<span class="brick"></span><span class="brick gap"></span><span class="brick"></span><span class="brick"></span><span class="brick gap"></span><br><span class="brick gap"></span><span class="brick"></span><span class="brick gap"></span><span class="brick gap"></span><span class="brick"></span><br><span class="brick"></span><span class="brick gap"></span><span class="brick"></span><span class="brick"></span><span class="brick gap"></span><br><span class="brick"></span><span class="brick"></span><span class="brick gap"></span><span class="brick"></span><span class="brick"></span>'}
        <div style="margin-top:22px"><span class="brick fall"></span><span class="brick fall" style="transform:rotate(-14deg) translateY(36px)"></span><span class="brick fall" style="transform:rotate(8deg) translateY(28px)"></span></div></div>
      </div>
      <div style="flex:1"><div class="eb" style="text-align:left">What is at stake</div><div class="rule" style="margin-left:0"></div>
        <div class="card gold" data-at="1"><div class="verse">“He that hath no rule over his own spirit is like a city that is broken down, and without walls.”</div><div class="ref">Proverbs 25:28</div></div>
        <div class="note" data-at="2">No walls. Anything can walk right in.</div></div></div>`),
  govern: page(`${head('Victory means', 'Learn to <em>govern yourself.</em>')}
    <div class="row"><div class="card white" data-at="1"><div class="k">From outside</div><div class="big">The world.<br>The enemy.</div><div style="margin-top:12px;font-size:19px;color:#3a4658">Every influence that presses in on you.</div></div>
    <div class="card gold" data-at="2"><div class="k">From inside</div><div class="big">The flesh.</div><div style="margin-top:12px;font-size:19px;color:#2a2010">Every impulse that rises up in you.</div></div></div>`),
  cleanse: page(`${head('The work', 'Cleanse <em>yourself.</em>')}
    <div class="row"><div class="card paper" data-at="1" style="max-width:980px"><div class="verse">“Having therefore these promises, dearly beloved, let us cleanse ourselves from all <mark id="m1">filthiness of the flesh and spirit</mark>, perfecting holiness in the fear of God.”</div><div class="ref">2 Corinthians 7:1</div></div></div>`)
    .replace('</body>', `<script>const _a=window.__at;window.__at=(n)=>{_a(n);if(n>=2)document.getElementById('m1').classList.add('on')}</script></body>`),
  flesh: page(`${head('Why the flesh', 'The enemy comes <em>through the flesh.</em>')}
    <div class="row"><div class="card white" data-at="1"><div class="verse" style="font-size:30px">“But every man is tempted, when he is drawn away of his own lust, and enticed.”</div><div class="ref">James 1:14</div></div>
    <div class="card paper" data-at="2"><div class="verse" style="font-size:30px">“For all that is in the world, the lust of the flesh, and the lust of the eyes, and the pride of life, is not of the Father, but is of the world.”</div><div class="ref">1 John 2:16</div></div></div>
    <div class="note" data-at="3">Master the flesh, and you guard your godliness and your holiness.</div>`),
  work: page(`${head('Ruling your spirit', 'It is <em>work.</em>')}
    <div class="row" style="gap:16px"><span class="pill gold" data-at="1">Action</span><span class="pill white" data-at="1">Effort</span><span class="pill gold" data-at="1">Bring it under subjection</span></div>
    <div class="row"><div class="card paper" data-at="2" style="max-width:820px;text-align:center"><div class="verse" style="font-size:32px">“But I keep under my body, and bring it into subjection.”</div><div class="ref">1 Corinthians 9:27</div></div></div>
    <div class="row" style="gap:16px"><span class="pill white" data-at="3">More victory</span><span class="pill gold" data-at="3">More liberty</span><span class="pill white" data-at="3">More of the purpose of God</span></div>`),
  build: page(`${head('Every day', 'Build the walls <em>again.</em>', 'Every gate you guard lays a brick.')}${wallBuild()}`, WALLCSS),
  recap: page(`${head('How to use it', 'Every day, <em>four things.</em>')}
    <div class="row" style="gap:16px">
      <div class="card gold" data-at="1"><div class="k">1 · Your strength</div><div class="big" style="font-size:34px">Pray, read, fast</div></div>
      <div class="card white" data-at="2"><div class="k">2 · Check in</div><div class="big" style="font-size:34px">Guard your gates</div></div>
      <div class="card gold" data-at="3"><div class="k">3 · My Wall</div><div class="big" style="font-size:34px">Watch it rise</div></div>
      <div class="card white" data-at="4"><div class="k">4 · Michael</div><div class="big" style="font-size:34px">Walk it together</div></div></div>`),
  final: page(`<div class="eb">Walk in Victory</div><div class="rule"></div><h1 style="font-size:84px">Gain and sustain <em>the victory.</em></h1>
    <div class="row" style="gap:16px;flex-wrap:wrap"><span class="pill gold" data-at="1">In every area of life</span><span class="pill white" data-at="2">Ruling your spirit</span><span class="pill gold" data-at="3">Partakers of the divine nature</span></div>
    <div class="sub" data-at="3" style="margin-top:30px;font-family:'EB Garamond',serif;font-style:italic">2 Peter 1:4</div>`),
};

// Show a slide over the app (a new iframe fades in over the last), raise its beats, take it away.
const showSlide = (p, name, instant = false) => p.evaluate(([html, instant]) => {
  const old = [...document.querySelectorAll('.tut-slide')];
  const f = document.createElement('iframe'); f.className = 'tut-slide'; f.srcdoc = html;
  Object.assign(f.style, { position: 'fixed', left: '0', top: '0', width: '100%', height: '100%', border: '0', zIndex: '2147483640', background: '#141c28', opacity: instant ? '1' : '0', transition: 'opacity .7s ease' });
  document.body.appendChild(f); document.documentElement.classList.add('tut-sl');
  f.addEventListener('load', () => { requestAnimationFrame(() => { f.style.opacity = '1'; }); setTimeout(() => old.forEach((o) => o.remove()), 800); });
}, [slides[name], instant]);
const beat = (p, n) => p.evaluate((n) => { const f = [...document.querySelectorAll('.tut-slide')].pop(); f && f.contentWindow.__at && f.contentWindow.__at(n); }, n);
const hideSlide = (p) => p.evaluate(() => { document.documentElement.classList.remove('tut-sl');
  document.querySelectorAll('.tut-slide').forEach((f) => { f.style.opacity = '0'; setTimeout(() => f.remove(), 750); }); });

// ── what Michael says (sample text, KJV, from the check-in recorded in this video) ─────────────────────────
const MICHAEL = 'I see it in tonight’s check-in. Your mouth gate slipped after a long day: you were tired, and you spoke before you prayed. And it isn’t the first time. On Tuesday it was the same pressure at home.\n\n' +
  'Your own next step is the right one: pray before you walk in the door. Make it this, every evening in the car: *“Set a watch, O LORD, before my mouth; keep the door of my lips.”* (Psalm 141:3)\n\n' +
  'And hold on to Proverbs 16:32: *“He that is slow to anger is better than the mighty; and he that ruleth his spirit than he that taketh a city.”*\n\n' +
  'You named it, and *“he is faithful and just to forgive us our sins”* (1 John 1:9). Hold that gate three days, and it is mended.';

// The sample profile on "What Michael knows" (the demo starts with none).
const PROFILE = {
  background_summary: 'Husband and father of two. Pastors a small congregation and works a full-time job.',
  spiritual_journey: 'Saved at nineteen, preaching for twelve years. Faithful in prayer, hungry for the Word.',
  current_season: 'A demanding season at work and at church. Often tired by evening.',
  strengths: ['Morning prayer', 'Time in the Word', 'Honest with himself'],
  weakness_areas: ['Temper when tired', 'Late-night phone use'],
  life_themes: ['Ruling his tongue', 'Rest and discipline'],
};

async function before(p) {
  await p.addStyleTag({ content: '.mos-demo-pill{display:none!important} .tut-slide{color-scheme:dark} html.tut-sl #tut-cursor{visibility:hidden!important}' });
  await p.locator('text=Skip tour').first().click({ timeout: 8000 }).catch(() => {});
  await p.evaluate(([MICHAEL]) => {
    const of = window.fetch; const ok = (b) => new Response(JSON.stringify(b), { status: 200, headers: { 'content-type': 'application/json' } });
    window.fetch = async (u, o) => { const url = String((u && u.url) || u);
      if (/functions\/v1\/victory-teach/.test(url)) { await new Promise((r) => setTimeout(r, 2200)); return ok({ success: true, mode: 'chat', markdown: MICHAEL }); }
      if (/functions\/v1\/(generate-embedding|victory-profile-builder)/.test(url)) return ok({ success: true });
      return of(u, o); };
  }, [MICHAEL]);
  // Seed the profile through the demo's own (in-memory) database.
  await p.evaluate(async (row) => {
    const uid = 'de000000-0000-4000-8000-000000000001';
    await window.fetch('https://demo-ministryos.supabase.co/rest/v1/victory_profiles', { method: 'POST', headers: { 'content-type': 'application/json', apikey: 'demo-key', prefer: 'return=representation' }, body: JSON.stringify({ user_id: uid, ...row }) });
  }, PROFILE);
  // Older days, so Strength works (month, all) has days without prayer and the Word to compare with: on those, more
  // gates slipped. Sample data, as the rest of the demo walk.
  await p.evaluate(async () => {
    const uid = 'de000000-0000-4000-8000-000000000001'; const pad = (n) => String(n).padStart(2, '0');
    const day = (o) => { const d = new Date(); d.setDate(d.getDate() - o); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
    const reads = ['Psalm 23', 'Psalm 27', 'Psalm 34', 'Psalm 51', 'Psalm 91', 'Psalm 119', 'Isaiah 40'];
    const rows = []; for (let o = 15, k = 0; o <= 27; o++, k++) {
      const pray = o % 3 !== 0, fasted = o === 16 || o === 22, slip = { v: 'slip' }, held = { v: 'held' };
      const gates = pray ? { eyes: held, ears: held, mouth: o === 20 ? slip : held, mind: held, company: held } : { eyes: slip, ears: held, mouth: slip, mind: slip, company: held };
      const at = `${day(o)}T21:30:00.000Z`;
      rows.push({ id: `de000000-0000-4000-9100-0000000000${pad(o)}`, user_id: uid, watch_date: day(o), marks: {}, nothing_came: false, prayer_minutes: pray ? 20 : null, prayer_when: pray ? 'morning' : null,
        prayed_in_spirit: pray, word_read: pray ? reads[k % reads.length] : null, word_answers: {}, fasted, sealed_at: at, created_at: at, updated_at: at, gates,
        prayer_detail: pray ? { quality: 'steady' } : {}, word_detail: {}, fast_detail: fasted ? { kind: 'Skip a meal' } : {}, day_note: null });
    }
    await window.fetch('https://demo-ministryos.supabase.co/rest/v1/victory_watches', { method: 'POST', headers: { 'content-type': 'application/json', apikey: 'demo-key', prefer: 'return=minimal' }, body: JSON.stringify(rows) });
  });
  // Today read the walk before the older days were added: open another tab and come back, so it reads them.
  await p.locator('.wv-tabs >> text="My Wall"').click(); await p.waitForTimeout(900); await p.locator('.wv-tabs >> text="Today"').click(); await p.waitForTimeout(1200);
  await showSlide(p, 'goal', true); await p.waitForTimeout(1500);
}

// ── helpers for the app ───────────────────────────────────────────────────────────────────────────────────
const D = '[role=dialog]';
const field = (label, tag = 'textarea') => `${D} .wv-field:has-text("${label}") ${tag}`;
const card = (n) => `.wv-gatecard >> nth=${n}`;
const typeIn = async (T, sel, text, delay = 26) => { await T.click(sel); await T.page.keyboard.type(text, { delay }); await T.wait(250); };
const tab = (name) => `.wv-tabs >> text="${name}"`;

// Each step: the sentences Parker says (parts), and what happens (act). `cue(k)` waits until sentence k begins.
const S = (parts, act, voice = NORMAL, gap) => ({ parts, partVoice: voice, gap, say: cap(parts.join(' ')), caps: parts.map(cap), act });

const steps = [
  // ── 1 · The goal ──────────────────────────────────────────────────────────────────
  S(['Welcome to Walk in Victory!', 'In the next few minutes, I’m going to show you exactly how to use it, and why every part of it is there.',
    'Everything here starts with one goal, from Second Peter, chapter one, verse four.'],
    async (T, cue) => { await cue(2); await beat(T.page, 1); }, [V.exc, V.happy]),
  S(['God has given unto us exceeding great and precious promises, that by these we might be partakers of the divine nature,', 'having escaped the corruption that is in the world through lust.'],
    async (T, cue) => { await T.wait(1800); await beat(T.page, 2); await cue(1); await beat(T.page, 3); }, VERSE),
  S(['Proverbs twenty-five, twenty-eight shows what is at stake.', 'He that hath no rule over his own spirit is like a city that is broken down, and without walls.', 'A city without walls can’t keep anything out.', 'Anything can walk right in!'],
    async (T, cue) => { await showSlide(T.page, 'city'); await cue(1); await beat(T.page, 1); await cue(2); await beat(T.page, 2); }, VERSE),
  S(['To truly walk in victory, you learn to govern yourself.', 'Against every outside influence of the world, and of the enemy.', 'And against every inside impulse of the flesh.'],
    async (T, cue) => { await showSlide(T.page, 'govern'); await cue(1); await beat(T.page, 1); await cue(2); await beat(T.page, 2); }),
  S(['Paul put it like this: let us cleanse ourselves from all filthiness of the flesh and spirit, perfecting holiness in the fear of God.'],
    async (T) => { await showSlide(T.page, 'cleanse'); await T.wait(900); await beat(T.page, 1); await T.wait(3600); await beat(T.page, 2); }, VERSE),
  S(['Why the flesh?', 'Because the enemy can only tempt you through it.', 'James says every man is tempted, when he is drawn away of his own lust, and enticed.', 'Master the flesh, and you guard your godliness, and your holiness!'],
    async (T, cue) => { await showSlide(T.page, 'flesh'); await cue(2); await beat(T.page, 1); await T.wait(2400); await beat(T.page, 2); await cue(3); await beat(T.page, 3); }),
  S(['Ruling your spirit is action.', 'It’s work, and effort, to bring things under subjection, so they never have dominion over you.', 'Every bit of ground you take brings more victory, more liberty, and more of the purpose of God!'],
    async (T, cue) => { await showSlide(T.page, 'work'); await cue(1); await beat(T.page, 1); await T.wait(2000); await beat(T.page, 2); await cue(2); await beat(T.page, 3); }),
  S(['Walk in Victory helps you do exactly that, one day at a time.', 'Every day you guard your gates, you lay bricks, and you build up the walls of a fortified city around your life.'],
    async (T) => { await showSlide(T.page, 'build'); }, [V.exc, V.happy]),

  // ── 2 · Today: your strength ──────────────────────────────────────────────────────
  S(['Let’s open it up.', 'Walk in Victory is private, with a PIN of its own.', 'Your goal sits at the top of every page, so you never lose sight of why you’re here.', 'Tap, Why we do this, any time, and it opens in full.'],
    async (T, cue) => { await hideSlide(T.page); await T.wait(900); await T.hover('.wv-canvas h1'); await cue(2); await T.hover('text=THE GOAL'); await cue(3); await T.click('button.wv-link:has-text("Why we do this")'); await T.wait(500); await T.hover('text=What we are after'); await T.wait(700); await T.click('button.wv-link:has-text("Close")'); }),
  S(['Right below your greeting is your wall: every brick you’ve laid so far, and how many of your five gates are standing.'],
    async (T) => { await T.hover('text=/bricks laid/'); await T.wait(1600); await T.hover('text=/gates standing/'); }),
  S(['Next comes your strength for today: prayer, the Word, and fasting.', 'Prayer, the Word and fasting are God’s grace and power.', 'Your strength comes from them.'],
    async (T, cue) => { await T.hover('.wv-tile >> nth=0'); await T.wait(900); await T.hover('.wv-tile >> nth=1'); await T.wait(900); await T.hover('.wv-tile >> nth=2'); }),
  S(['Let’s start with prayer.', 'After you pray, tap Prayer, and log it.', 'Pick how many minutes you prayed.'],
    async (T, cue) => { await cue(1); await T.click('.wv-tile >> nth=0'); await cue(2); await T.click(`${D} .wv-chip:text-is("30")`); }),
  S(['If you prayed in the Holy Ghost, and let the Spirit of God pray through you, check, I prayed in the Spirit.', 'Jude twenty says it: building up yourselves on your most holy faith, praying in the Holy Ghost.'],
    async (T) => { await T.wait(1200); await T.click(`${D} .wv-check`); }),
  S(['Everything after that is optional.', 'Was it hard to press in, steady, or strong?', 'Mark it honestly.'],
    async (T, cue) => { await cue(1); await T.hover(`${D} button:text-is("Hard to press in")`); await T.wait(500); await T.hover(`${D} button:text-is("Steady")`); await T.wait(500); await T.click(`${D} button:text-is("Strong")`); }),
  S(['Write what you brought to Him.', 'Next, how it impacted you.', 'And, most important of all, what you heard from God.', 'Over time, these notes become a record of God speaking into your life.'],
    async (T, cue) => { await typeIn(T, field('What I brought to Him'), 'My temper. My family. Tomorrow’s meeting.');
      await cue(1); await typeIn(T, field('How it impacted me'), 'Peace came. I left the room steady.');
      await cue(2); await typeIn(T, field('What I heard from God'), 'Be slow to speak. I am with you.'); }),
  S(['Tap, I prayed, and it’s in today’s record, and in this week’s recap.'],
    async (T) => { await T.click(`${D} .wv-btn:has-text("I prayed")`); await T.wait(1500); await T.hover('.wv-tile >> nth=0'); }),
  S(['Now the Word.', 'Your Word tile suggests a chapter for the gate you need most today.', 'Open it right in the Bible Reader, or read whatever God puts on your heart.'],
    async (T, cue) => { await T.click('.wv-tile >> nth=1'); await cue(1); await T.hoverIf(`${D} a:has-text("Open")`); await cue(2); await T.click(`${D} .wv-link:has-text("I read")`); }),
  S(['Write what you read, how it impacted you, and what God spoke to you through it.', 'Tap, I read the Word, and it’s logged.'],
    async (T, cue) => { await typeIn(T, field('How it impacted me'), 'My words set the course of my day.'); await typeIn(T, field('What I heard from God'), 'Bridle your tongue before you need to.');
      await cue(1); await T.click(`${D} .wv-btn:has-text("I read the Word")`); }),
  S(['Now fasting.', 'Jesus said, this kind goeth not out but by prayer and fasting.', 'Choose the kind of fast: skip a meal, sunrise to sunset, a full day, or a Daniel fast.'],
    async (T, cue) => { await T.click('.wv-tile >> nth=2'); await cue(2); await T.hover(`${D} .wv-chip:has-text("Skip a meal")`); await T.wait(700); await T.click(`${D} .wv-chip:has-text("Sunrise to sunset")`); await T.wait(700); await T.hover(`${D} .wv-chip:has-text("Full day")`); await T.wait(600); await T.hover(`${D} .wv-chip:has-text("Daniel fast")`); }),
  S(['Add notes on what you’re fasting for, and how God met you in it.', 'You can even plan your fasts for the whole week, and Today reminds you on the days you chose.'],
    async (T, cue) => { await typeIn(T, field('Notes on the fast'), 'For my temper, and for my family.'); await cue(1); await T.hover(`${D} .wv-link:has-text("Plan")`); }),
  S(['Prayer. The Word. Fasting.', 'All three are lit.', 'Your strength for today is in place.'],
    async (T, cue) => { await T.click(`${D} .wv-btn:has-text("fasting today")`); await T.wait(1200); await T.hover('.wv-tile >> nth=0'); await T.wait(600); await T.hover('.wv-tile >> nth=1'); await T.wait(600); await T.hover('.wv-tile >> nth=2'); }, [V.exc, V.happy]),

  // ── 3 · Check in: the gates ───────────────────────────────────────────────────────
  S(['Now, we do what we can do.', 'Today shows one gate to guard, with a verse to say the moment the temptation comes.'],
    async (T, cue) => { await cue(1); await T.hover('text=/Guard today/'); await T.wait(900); await T.hover('text=/Set a watch, O LORD/'); }),
  S(['Any time before you sleep, tap, Check in for today.', 'It takes about a minute.'],
    async (T) => { await T.click('.wv-btn:has-text("Check in for today")'); }),
  S(['You’ll see your five gates.', 'Your eye gate: what you looked at.', 'Your ear gate: what you listened to.', 'Your mouth gate: what you said.', 'Your mind gate: what you dwelt on.', 'And your company gate: who you walked with.'],
    async (T, cue) => { for (let i = 0; i < 5; i++) { await cue(i + 1); await T.hover(`${card(i)} >> text=/gate/`); } }),
  S(['For each gate, choose one of three answers.', 'Choose Held when it was tested, and you stood.', 'Choose Slipped when something got through.', 'And choose Not tested when nothing came at that gate today.'],
    async (T, cue) => { await cue(1); await T.hover(`${card(0)} >> button:text-is("Held")`); await cue(2); await T.hover(`${card(0)} >> button:text-is("Slipped")`); await cue(3); await T.hover(`${card(0)} >> button:text-is("Not tested")`); }),
  S(['Let’s say your eye gate was tested, and you held.', 'Tap Held, then open the notes.', 'Pick what came at you: lust, comparison, or worldliness.', 'And mark how hard it was.'],
    async (T, cue) => { await cue(1); await T.click(`${card(0)} >> button:text-is("Held")`); await T.wait(500); await T.click(`${card(0)} >> text=Add notes`);
      await cue(2); await T.click(`${card(0)} >> button:text-is("Lust")`); await cue(3); await T.click(`${card(0)} >> button:text-is("Hard")`); }),
  S(['Write down what you did to hold it.', 'And how you’ll be even stronger next time.'],
    async (T, cue) => { await typeIn(T, `${card(0)} >> .wv-field:has-text("How you held it") textarea`, 'Turned the phone off and walked away.');
      await typeIn(T, `${card(0)} >> .wv-field:has-text("stronger next time") textarea`, 'Phone stays in the kitchen at night.'); }),
  S(['Your ear gate held too.'],
    async (T) => { await T.click(`${card(1)} >> button:text-is("Held")`); }),
  S(['Now be honest.', 'Your mouth gate slipped today.', 'Tap Slipped, and the notes open by themselves.', 'Name what came through: the tongue, anger, or complaining.'],
    async (T, cue) => { await cue(2); await T.click(`${card(2)} >> button:text-is("Slipped")`); await cue(3); await T.hover(`${card(2)} >> button:text-is("The tongue")`); await T.wait(500); await T.click(`${card(2)} >> button:text-is("Anger")`); await T.wait(400); await T.click(`${card(2)} >> button:text-is("Hard")`); }),
  S(['Write what failed, and why.', 'Next, how you’ll be stronger next time.', 'And right there is your promise: if we confess our sins, he is faithful and just to forgive us our sins, and to cleanse us from all unrighteousness.'],
    async (T, cue) => { await typeIn(T, `${card(2)} >> .wv-field:has-text("What failed") textarea`, 'Snapped at home after a long day. Spoke before I prayed.');
      await cue(1); await typeIn(T, `${card(2)} >> .wv-field:has-text("stronger next time") textarea`, 'Pray in the car before I walk in the door.');
      await cue(2); await T.hover(`${card(2)} >> text=/If we confess/`); }),
  S(['Your mind gate held.', 'And nothing tested your company gate today, so mark it, Not tested.'],
    async (T, cue) => { await T.click(`${card(3)} >> button:text-is("Held")`); await cue(1); await T.click(`${card(4)} >> button:text-is("Not tested")`); }),
  S(['Add anything else about today, then lay your bricks.'],
    async (T) => { await typeIn(T, `.wv-field:has-text("Anything else about today") textarea`, 'Fasted till sunset. God was faithful.'); await T.click('.wv-btn:has-text("Lay")'); }),
  S(['Every gate that held lays a fresh brick on your wall.', 'A slip cracks that gate.', 'Keep it held three days in a row, and the crack is mended.', 'A missed day takes nothing away, and no brick ever comes off your wall.'],
    async (T, cue) => { await T.wait(800); await T.hover('text=/gates held today/'); await cue(1); await T.hover('text=/gate cracked/'); }),
  S(['A slip is never the end of the story.', 'You can talk it through with Michael right away.', 'Or tap, Done for today.'],
    async (T, cue) => { await cue(1); await T.hover('text=Talk it through with Michael'); await cue(2); await T.click('button:has-text("Done for today")'); }),

  // ── 4 · My Wall and each gate ─────────────────────────────────────────────────────
  S(['Now let’s look at My Wall.', 'Five columns, one for each gate, rising brick by brick.', 'Your stats sit up top: bricks laid, gates standing, and days kept.'],
    async (T, cue) => { await T.click(tab('My Wall')); await cue(1); await T.hover('.wv-bigcol >> nth=0'); await T.wait(500); await T.hover('.wv-bigcol >> nth=2'); await T.wait(500); await T.hover('.wv-bigcol >> nth=4'); await cue(2); await T.hover('text=/bricks laid/'); }),
  S(['Underneath runs your foundation.', 'Every day this week you prayed, read the Word, or fasted makes it brighter.', 'Your strength is what your wall stands on.'],
    async (T) => { await T.hover('text=/The strip underneath/'); }),
  S(['Below, every gate shows how often it held in the last fourteen days, and whether it’s standing, or cracked and mending.'],
    async (T) => { await T.reveal('.wv-nav-row >> nth=2'); await T.hover('.wv-nav-row >> nth=0'); await T.wait(700); await T.hover('.wv-nav-row >> nth=2'); }),
  S(['Open any gate to go deeper.', 'Each one has its own verse, and the last fourteen days at a glance.'],
    async (T, cue) => { await T.click('.wv-nav-row:has-text("Mouth gate")'); await cue(1); await T.hover('text=/Last 14 days/'); }),
  S(['Right here is a verse to say when the attack comes.', 'Learn it by heart, and tap when you’ve said it from memory.'],
    async (T, cue) => { await T.reveal('text=/When it comes, say this/'); await T.hover('text=/said \\d+ time/'); await cue(1); await T.click('button:has-text("I said it from memory")'); }),
  S(['Your own notes on this gate are all here: what came, what failed, and how you planned to be stronger.', 'Patterns jump out fast.'],
    async (T) => { await T.reveal('text=/Your notes on this gate/', 'start'); await T.hover('text=/Spoke before I prayed/'); }),
  S(['And there’s strength for this gate: a chapter to read, a fast to plan, and a field manual on the very thing coming against you.'],
    async (T) => { await T.reveal('text=/Strength for this gate/', 'start'); await T.hover('.wv-nav-row:has-text("Read")'); await T.wait(900); await T.hover('.wv-nav-row:has-text("Plan a fast")'); await T.wait(900); await T.hover('.wv-nav-row:has-text("Field manual")'); }),

  // ── 5 · Michael and what he knows ─────────────────────────────────────────────────
  S(['Meet Michael, your companion on this walk.', 'Why is he here?', 'Because nobody wins this alone.', 'Michael sees your check-ins and your notes, and he answers you from the Word of God.'],
    async (T, cue) => { await T.click('.wv-btn:has-text("Talk with Michael about this gate")'); await T.wait(1200); await T.click('#companion-input'); await T.page.keyboard.press('End');
      await T.page.keyboard.type('I keep snapping when I’m tired.', { delay: 30 }); await cue(2); await T.click('button[aria-label="Send"]'); }),
  S(['Ask him about your mouth gate, and he answers from what you actually wrote, with scripture for your exact struggle.'],
    async (T) => { await T.wait(1500); await T.hoverIf('text=/Set a watch, O LORD/'); }),
  S(['Now, here’s how to make Michael truly personal.', 'Open More, then, What Michael knows.', 'More also holds Getting started, and the Field manuals.'],
    async (T, cue) => { await T.clickIf('button[aria-label="Close companion"]'); await cue(1); await T.click('button[aria-label="More"]'); await T.wait(700); await T.hover(`${D} .wv-nav-row:has-text("What Michael knows")`);
      await cue(2); await T.hover(`${D} .wv-nav-row:has-text("Getting started")`); await T.wait(700); await T.hover(`${D} .wv-nav-row:has-text("Field manuals")`); await T.wait(700); await T.click(`${D} .wv-nav-row:has-text("What Michael knows")`); }),
  S(['Before he answers, Michael reads your foundation.', 'On this side is how he reads you: your background, your walk with God, the season you’re in, where you’re strong, and where you struggle.'],
    async (T, cue) => { await cue(1); await T.hover('text=/Your background/'); await T.wait(1200); await T.hover('text=/The season you/'); await T.wait(1200); await T.hover('text=/Where you struggle/'); }),
  S(['Tell him everything you’re dealing with.', 'Every aspect of it: your temptations, your triggers, your history, what you’re believing God for.', 'Say it in a few words, then the whole of it.'],
    async (T, cue) => { await typeIn(T, '#kb1', 'I get short with people when I’m tired');
      await typeIn(T, '#kb2', 'It’s worst late in the day, after work, before I’ve prayed. My father had a temper, and I don’t want to pass it on.', 18); }),
  S(['Add it to your foundation.', 'You can even hand him a file.', 'And the more plainly you tell him, the less general his help becomes, and the more his guidance from the Word fits your specific struggles.'],
    async (T, cue) => { await T.click('button:has-text("Add to my foundation")'); await cue(1); await T.hover('button:has-text("Or hand him a file")'); await cue(2); await T.click('button:text-is("Knowledge base")'); await T.wait(900); await T.hoverIf('text=/short with people/'); }),

  // ── 6 · Progress ──────────────────────────────────────────────────────────────────
  S(['Finally, Progress.', 'Every week you get a recap: bricks laid, slips, and days kept, plus how often you prayed, read, and fasted.'],
    async (T, cue) => { await T.click(tab('Progress')); await cue(1); await T.hover('text=/bricks laid/'); await T.wait(900); await T.hover('text=/days kept/'); await T.wait(900); await T.hover('text=/Prayer \\d/'); }),
  S(['It names your strong points and your weak points, and it gives you next steps for the week ahead, starting with your own, next time, notes.'],
    async (T) => { await T.reveal('text=Strong points', 'start'); await T.hover('text=Strong points'); await T.wait(1500); await T.hover('text=Weak points'); await T.wait(1500); await T.hover('text=Going into next week'); }),
  S(['Below that is a journal of your week, day by day, in your own words.'],
    async (T) => { await T.reveal('text=/Your notes this week/', 'start'); await T.hover('text=/Snapped at home/'); }),
  S(['And watch this.', 'On Strength works, you’ll see how your gates hold on days you pray, read, and fast, compared with days you don’t.', 'You’ll see with your own eyes what prayer, the Word and fasting do for your walk.'],
    async (T, cue) => { await T.reveal('text=/Strength works/', 'start'); await cue(1); await T.hover('text=/Strength works/'); await cue(2); await T.click('button:text-is("Month")'); await T.wait(900); await T.click('button:text-is("All")'); }, [V.exc, V.happy]),
  S(['Track the gates you held each week, your strongest gate, and the one that needs care.', 'And once a month, go over it all with Michael.'],
    async (T, cue) => { await T.reveal('text=/Gates held each week/', 'start'); await T.hover('text=/Gates held each week/'); await T.wait(1200); await T.hover('text=Strongest gate'); await T.wait(800); await T.hover('text=Needs care'); await cue(1); await T.hover('text=/look-back with Michael/'); }),

  // ── 7 · The close ─────────────────────────────────────────────────────────────────
  S(['Your strength, every day: prayer, the Word, and fasting.', 'Check in, and guard your gates.', 'Watch your walls rise.', 'And let Michael walk with you.'],
    async (T, cue) => { await showSlide(T.page, 'recap'); await T.wait(900); await beat(T.page, 1); await cue(1); await beat(T.page, 2); await cue(2); await beat(T.page, 3); await cue(3); await beat(T.page, 4); }, BIG),
  S(['Gain and sustain the victory in every area of life!', 'Rule your spirit, and become a partaker of God’s divine nature.', 'Now go, and walk in victory!'],
    async (T, cue) => { await showSlide(T.page, 'final'); await T.wait(1300); await beat(T.page, 1); await cue(1); await beat(T.page, 2); await T.wait(1500); await beat(T.page, 3); }, BIG, 0.3),
];

// The section each step belongs to (music changes where the section changes).
const SECTIONS = [[0, 'goal'], [8, 'strength'], [21, 'checkin'], [34, 'wall'], [41, 'michael'], [47, 'progress'], [52, 'close']];

// Time the acts to the sentences: audio/<name>/NN.json holds each sentence's length (pick-parts.py).
const AUD = path.join(__dirname, 'audio', NAME);
steps.forEach((s, i) => { const fn = s.act; s.act = async (T) => {
  const t0 = Date.now(); const j = path.join(AUD, String(i + 1).padStart(2, '0') + '.json');
  let offs; if (fs.existsSync(j)) { const { parts, gap } = JSON.parse(fs.readFileSync(j, 'utf8')); offs = parts.map((_, k) => parts.slice(0, k).reduce((a, d) => a + d + gap, 0)); }
  else { const w = s.parts.map((x) => x.split(/\s+/).length / 2.6); offs = w.map((_, k) => w.slice(0, k).reduce((a, d) => a + d + 0.22, 0)); }
  const cue = async (k) => { if (i < Number(process.env.FAST_TO || 0)) return; const left = t0 + offs[Math.min(k, offs.length - 1)] * 1000 - Date.now(); if (left > 0) await T.wait(left); };
  await fn(T, cue);
}; });

module.exports = {
  name: NAME, outro: 5, harness: 'base', env: { BASE: 'http://127.0.0.1:8090' }, path: '/#victory', before, steps, SECTIONS,
  lines: steps.map((s, i) => ({ id: String(i + 1), parts: s.parts, partVoice: s.partVoice, gap: s.gap })),
  title: { eyebrow: 'MinistryOS · Walk in Victory', title: 'Walk in Victory', sub: 'Why it matters, and exactly how to use it' },
  end: { eyebrow: 'MinistryOS', title: 'Walk in Victory', sub: 'Gain the victory. Sustain it. Rule your spirit.' },
  beds: { goal: 'wv-reflect', strength: 'wv-groove', checkin: 'demo-a', wall: 'built-b', michael: 'wv-steady', progress: 'wv-steady', close: 'close-b' },
};
