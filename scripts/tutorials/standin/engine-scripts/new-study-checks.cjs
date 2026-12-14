// Guided study end to end; tappable references; opening one in the Reader and coming back.
require('fs').mkdirSync(__dirname + '/../out/tools', { recursive: true });
const { chromium, context, page } = require('./emock.cjs');
let pass = 0, fail = 0; const ok = (n, c, x = '') => { c ? pass++ : fail++; console.log((c ? 'ok   ' : 'FAIL ') + n + (x ? '  — ' + String(x).slice(0, 140) : '')); };
(async () => {
  const b = await chromium.launch(); const errs = [];
  for (const kind of ['d', 'm']) {
    const ctx = await context(b, kind); const S = ctx.engine; const reqs = [];
    ctx.on('request', (r) => { if (r.method() === 'POST' && /study-engine|study_entries/.test(r.url())) reqs.push(r.url().split('/').pop().split('?')[0] + ' ' + (r.postData() || '').slice(0, 160)); });
    let p = await page(ctx, '/study-engine', 2400, errs);
    // modes
    const modes = await p.locator('.mx-mode').allInnerTexts();
    ok(kind + ' ten modes offered, the three new ones included', modes.length === 10 && ['Follow a word', 'Type & shadow', 'Guided'].every((m) => modes.includes(m)), modes.join(' | '));
    await p.locator('.mx-mode', { hasText: 'Follow a word' }).click();
    ok(kind + ' Follow a word: description and example', /every verse it appears in/.test(await p.locator('.mx-askp .mx-desc').innerText()) && /G5485/.test(await p.locator('.mx-big').getAttribute('placeholder')));
    // guided
    await p.locator('.mx-mode', { hasText: 'Guided' }).click();
    await p.locator('.mx-big').fill('Psalm 23'); await p.getByRole('button', { name: /Begin the study/ }).click(); await p.waitForTimeout(1500);
    ok(kind + ' guided: its own screen with the passage', (await p.locator('.mos-guided h1').innerText()) === 'Psalms 23' && /The LORD is my shepherd/.test(await p.locator('.mos-guided-text').innerText()));
    ok(kind + ' guided: eight questions in three steps', (await p.locator('.mos-guided-q').count()) === 8 && (await p.locator('.mos-guided-step').count()) === 3);
    ok(kind + ' guided: no job was started', !S.calls.some((c) => c.startsWith('job-dispatcher')));
    ok(kind + ' guided: check is off until something is written', await p.locator('.mos-guided-q').first().getByRole('button', { name: /Check my answer/ }).isDisabled());
    await p.locator('#gq-0').fill('David speaks of the LORD as his shepherd.');
    await p.locator('.mos-guided-q').first().getByRole('button', { name: /Check my answer/ }).click(); await p.waitForTimeout(1200);
    const g = reqs.find((r) => r.startsWith('study-engine') && /"action":"guide"/.test(r)) || '';
    ok(kind + ' guided: answer sent with passage, step and question', /"passage":"Psalms 23"/.test(g) && /"step":"observe"/.test(g) && /David speaks/.test(g + JSON.stringify(reqs)), g);
    ok(kind + ' guided: the response shows under the answer', /his name’s sake/.test(await p.locator('.mos-guided-resp').first().innerText()));
    await p.getByRole('button', { name: /^Pull it together$/ }).click(); await p.waitForTimeout(1200);
    ok(kind + ' guided: pulled together', await p.locator('.mos-guided-summary').isVisible());
    await p.getByRole('button', { name: /Save this study/ }).click(); await p.waitForTimeout(800);
    const sv = reqs.find((r) => r.startsWith('study_entries')) || '';
    ok(kind + ' guided: saved as a guided study with the answers', /"study_mode":"guided"/.test(sv) && /Guided study · Psalms 23/.test(sv), sv);
    await p.screenshot({ path: `${__dirname}/../out/tools/${kind}-guided.png`, fullPage: false });
    await p.getByRole('button', { name: /^Back$/ }).first().click(); await p.waitForTimeout(500);
    ok(kind + ' guided: Back returns to the study box', await p.locator('h1.mx-greet').isVisible());
    // a verse study, then tap a reference in it
    await p.locator('.mx-mode', { hasText: 'Verse' }).click(); await p.locator('.mx-big').fill('John 3:16');
    await p.getByRole('button', { name: /Begin the study/ }).click(); await p.waitForTimeout(1500);
    ok(kind + ' verse study: shows while still writing', await p.locator('.mos-engine-still').isVisible() && await p.locator('.mx-etitle').isVisible());
    S.done = true; await p.waitForSelector('.mos-engine-still', { state: 'detached', timeout: 40000 }); await p.waitForTimeout(600);
    await p.locator('.mx-etabs button', { hasText: 'Cross References' }).click(); await p.waitForTimeout(500);
    const links = await p.locator('.mos-refl').allInnerTexts();
    ok(kind + ' references in the study are links', links.length > 0, links.slice(0, 5).join(' | '));
    const rom = p.locator('.mos-refl[data-ref="Romans 5:8"]').first();
    ok(kind + ' Romans 5:8 is one of them', await rom.count() === 1);
    await rom.click(); await p.waitForTimeout(800);
    ok(kind + ' tapping it shows the verse in KJV', /commendeth his love/.test(await p.locator('.mos-tool-sheet').innerText()));
    await p.screenshot({ path: `${__dirname}/../out/tools/${kind}-refpreview.png` });
    await p.getByRole('button', { name: /Open in Reader/ }).click(); await p.waitForTimeout(2500);
    ok(kind + ' Open in Reader: Romans 5, verse 8 selected, address cleaned', /\/bible$/.test(new URL(p.url()).pathname) && !/ref=/.test(p.url()) && (await p.locator('.mx-chap h1').innerText()).replace(/\s+/g, '') === 'Romans5' && (await p.locator('#verse-8[aria-pressed="true"]').count()) === 1, p.url());
    await p.goBack(); await p.waitForTimeout(2500);
    ok(kind + ' Back: the study is still there', (await p.locator('.mx-etitle').innerText().catch(() => '')) === 'John 3:16');
    await ctx.close();
  }
  console.log(`\n${pass} passed, ${fail} failed`); console.log('errors:', errs.length ? [...new Set(errs)].slice(0, 6) : 'none'); await b.close();
})();
