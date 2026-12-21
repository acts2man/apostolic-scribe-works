// The Walk in Victory part of "For every believer" (believer-deep), remade 2026-12-21 for the daily walk (owner:
// "Remake that part"; the old part showed the Wall era: the nightly watch, stones, the Watchtower). Recorded from
// the demo build like victory-walk.cjs (serve dist-demo/ on 8090), then spliced into believer-deep by
// splice-believer.cjs, which keeps every other step of that video, its voice and its music as they were.
// Claims: the same as victory-walk.cjs (checked 2026-12-20/21): its own PIN; prayer, the Word and fasting logged on
// Today; a one-minute check-in on five gates; a held gate lays a brick; Michael answers from the Word.
const fs = require('fs'); const path = require('path');
const NAME = 'believer-victory';
const V = [{ emotion: 'excited', speed: 1.1 }, { emotion: 'happy', speed: 1.08 }];

// Michael's answer is sample text (the same as the old part's, KJV checked then: Philippians 4:6; Psalm 121).
const MICHAEL = 'I’m glad you told me. Worry loves the dark hours, so let’s meet it with the Word.\n\nTake Philippians 4:6 to bed with you: *“Be careful for nothing; but in every thing by prayer and supplication with thanksgiving let your requests be made known unto God.”* Name the worry to Him, out loud, and thank Him for one thing before you close your eyes.\n\nThen tomorrow morning, before your phone, read Psalm 121. Tell me how the night goes.';

async function before(p) {
  await p.addStyleTag({ content: '.mos-demo-pill{display:none!important}' });
  await p.locator('text=Skip tour').first().click({ timeout: 8000 }).catch(() => {});
  await p.evaluate(([MICHAEL]) => {
    const of = window.fetch; const ok = (b) => new Response(JSON.stringify(b), { status: 200, headers: { 'content-type': 'application/json' } });
    window.fetch = async (u, o) => { const url = String((u && u.url) || u);
      if (/functions\/v1\/victory-teach/.test(url)) { await new Promise((r) => setTimeout(r, 1600)); return ok({ success: true, mode: 'chat', markdown: MICHAEL }); }
      return of(u, o); };
  }, [MICHAEL]);
  await p.waitForTimeout(800);
}

const D = '[role=dialog]';
const card = (n) => `.wv-gatecard >> nth=${n}`;
const S = (parts, act) => ({ parts, partVoice: V, say: parts.join(' '), caps: parts, act });

const steps = [
  S(['And if you’ve added Walk in Victory, this is where it becomes personal.', 'Knowing the Word is one thing, but walking in it is another.', 'Walk in Victory is a private place, behind a PIN of its own, to rule over yourself.'],
    async (T, cue) => { await T.hover('.wv-canvas h1'); await cue(1); await T.hover('text=THE GOAL'); await cue(2); await T.hover('text=/Complete rule over yourself/'); }),
  S(['Every day, log your strength: prayer, the Word, and fasting.', 'Tap a tile, and note how long you prayed, and how it went.'],
    async (T) => { await T.click('.wv-tile >> nth=0'); await T.click(`${D} .wv-chip:text-is("20")`); await T.click(`${D} button:text-is("Strong")`); await T.click(`${D} .wv-btn:has-text("I prayed")`); await T.wait(900); await T.hover('.wv-tile >> nth=1'); await T.wait(400); await T.hover('.wv-tile >> nth=2'); }),
  S(['Before you sleep, check in on your five gates: your eyes, your ears, your mouth, your mind, and the company you keep.', 'Held, slipped, or not tested.'],
    async (T, cue) => { await T.click('.wv-btn:has-text("Check in for today")'); await T.wait(700);
      for (let i = 0; i < 4; i++) { await T.click(`${card(i)} >> button:text-is("Held")`); await T.wait(250); }
      await T.click(`${card(4)} >> button:text-is("Not tested")`); await cue(1); await T.hover(`${card(4)} >> button:text-is("Slipped")`); }),
  S(['Every gate you hold lays a brick, and you watch your walls rise, day by day!', 'A slip cracks a gate, and three days held mend it.'],
    async (T) => { await T.click('.wv-btn:has-text("Lay")'); await T.wait(2600); await T.click('button:has-text("Done for today")'); await T.wait(400); await T.click('.wv-tabs >> text="My Wall"'); await T.wait(900); await T.hover('.wv-bigcol >> nth=2'); }),
  S(['And Michael is right there with you.', 'Ask him anything, and he answers from the scripture, for your life.'],
    async (T, cue) => { await T.click('.wv-tabs >> text="Michael"'); await T.wait(900); await T.click('#companion-input'); await T.page.keyboard.type('I keep worrying at night. Help me.', { delay: 30 }); await T.click('button[aria-label="Send"]'); await cue(1); await T.wait(2600); await T.hoverIf('text=/Philippians 4:6/'); await T.wait(2800); }),
];

const AUD = path.join(__dirname, 'audio', NAME);
steps.forEach((s, i) => { const fn = s.act; s.act = async (T) => {
  const t0 = Date.now(); const j = path.join(AUD, String(i + 1).padStart(2, '0') + '.json');
  let offs; if (fs.existsSync(j)) { const { parts, gap } = JSON.parse(fs.readFileSync(j, 'utf8')); offs = parts.map((_, k) => parts.slice(0, k).reduce((a, d) => a + d + gap, 0)); }
  else { const w = s.parts.map((x) => x.split(/\s+/).length / 2.6); offs = w.map((_, k) => w.slice(0, k).reduce((a, d) => a + d + 0.22, 0)); }
  const cue = async (k) => { const left = t0 + offs[Math.min(k, offs.length - 1)] * 1000 - Date.now(); if (left > 0) await T.wait(left); };
  await fn(T, cue);
}; });

module.exports = {
  // The app's day starts at 4 am; recorded just after midnight UTC, yesterday's sample row would read as today.
  contextOptions: { timezoneId: 'Asia/Tokyo' },
  name: NAME, harness: 'base', env: { BASE: 'http://127.0.0.1:8090' }, path: '/#victory', before, steps,
  lines: steps.map((s, i) => ({ id: String(i + 1), parts: s.parts, partVoice: s.partVoice })),
  title: { eyebrow: 'MinistryOS', title: 'Walk in Victory', sub: '' }, end: { eyebrow: 'MinistryOS', title: 'Walk in Victory', sub: '' },
};
