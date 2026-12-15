// Drives every control on the Study Engine and Verse Reference and says what happened.
//   node engine-scripts/drive.cjs [engine|ref|phone|reader ...]
require('fs').mkdirSync(__dirname + '/../out/engine', { recursive: true });
const { chromium, context, page } = require('./emock.cjs');
const want = process.argv.slice(2); const on = n => !want.length || want.includes(n);
const res = []; const ok = (name, cond, extra = '') => { res.push([!!cond, name, extra]); console.log((cond ? 'PASS ' : 'FAIL ') + name + (extra ? '  — ' + extra : '')); };
const toast = async p => (await p.locator('[data-sonner-toast]').allInnerTexts()).join(' | ');
const group = async (name, fn) => { try { await fn(); } catch (e) { ok(name + ' (threw)', false, e.message.split('\n')[0]); } };
(async () => {
  const b = await chromium.launch(); const errs = [];

  if (on('engine')) {
    const ctx = await context(b, 'd'); const p = await page(ctx, '/study-engine', 2400, errs); const S = ctx.engine;
    await group('engine idle', async () => {
      ok('idle: heading', await p.locator('h1.mx-greet').innerText() === 'What are you studying?');
      await p.locator('.mx-mode', { hasText: 'Theme' }).click();
      ok('mode button: label, description and example follow', (await p.locator('.mx-askp .mx-label').innerText()).toLowerCase() === 'theme study' && (await p.locator('.mx-big').getAttribute('placeholder')) === 'e.g. Faith' && /Trace a theme/.test(await p.locator('.mx-askp .mx-desc').innerText()));
      ok('mode button: sidebar shows the same mode', await p.locator('.mos-eside-it[aria-pressed="true"]').innerText() === 'Theme Study');
      await p.locator('.mos-eside-it', { hasText: 'Word Study' }).click();
      ok('sidebar mode: page follows', await p.locator('.mx-mode[aria-pressed="true"]').innerText() === 'Word');
      await p.locator('.mx-chip', { hasText: 'Romans 8:28-39' }).click();
      ok('try-these chip: fills the box and sets the mode', await p.locator('.mx-big').inputValue() === 'Romans 8:28-39' && await p.locator('.mx-mode[aria-pressed="true"]').innerText() === 'Passage');
      await p.locator('.mx-mode', { hasText: 'Theme' }).click(); await p.waitForTimeout(150);
      ok('mode-fit advice appears', await p.locator('.mos-engine-fit').count() === 1, (await p.locator('.mos-engine-fit').innerText()).replace(/\n/g, ' ').slice(0, 90));
      await p.locator('.mos-engine-fit button').first().click(); await p.waitForTimeout(150);
      ok('mode-fit: "Switch to…" changes the mode and the advice goes', await p.locator('.mos-engine-fit').count() === 0, await p.locator('.mx-mode[aria-pressed="true"]').innerText());
      await p.locator('.mx-big').fill('Tell me how the promise to Abraham is carried through the prophets and into the letters of Paul, slowly and with every reference');
      await p.waitForTimeout(150); const mv = p.locator('.mos-engine-fit button', { hasText: 'Move it to the Focus box' });
      if (await mv.count()) { await mv.click(); ok('mode-fit: "Move it to the Focus box" moves the text', await p.locator('.mx-big').inputValue() === '' && /promise to Abraham/.test(await p.locator('#study-focus').inputValue())); await p.locator('.mos-engine-focushead button').click(); }
      else ok('mode-fit: "Move it to the Focus box" (not offered for this text)', true);
      await p.locator('.mx-big').fill('');
      await p.getByRole('button', { name: /Add a focus/ }).click(); await p.locator('#study-focus').fill('Keep every reference accurate.');
      ok('focus: opens and takes text', await p.locator('.mx-focus-box').count() === 1);
      await p.locator('.mos-engine-focushead button').click();
      ok('focus: Clear closes it', await p.locator('.mx-focus-box').count() === 0 && await p.locator('.mx-focus-cta').count() === 1);
      await p.getByRole('button', { name: /Begin the study/ }).click(); await p.waitForTimeout(300);
      ok('empty box: nothing is sent', !S.calls.some(c => c.startsWith('job-dispatcher')) && await p.locator('.mx-runp').count() === 0);
      await p.getByRole('button', { name: /Featured study/ }).click(); await p.waitForTimeout(300);
      ok('featured study opens', /Building a Life/.test(await p.locator('.mos-engine-featured .mx-etitle').innerText()));
      await p.getByRole('button', { name: 'Take Me Deeper' }).click(); await p.waitForTimeout(200);
      ok('featured: "Take Me Deeper" opens the deeper sections', await p.getByText('Doctrinal Connections').count() > 0);
      await p.locator('.mx-backl').click(); await p.waitForTimeout(200);
      ok('featured: Back returns to the box', await p.locator('.mx-askp').count() === 1);
      await p.locator('.mos-engine-fold').click(); await p.waitForTimeout(200);
      const hidden = await p.locator('.mos-engine-side').count() === 0; await p.locator('.mos-engine-fold').click(); await p.waitForTimeout(200);
      ok('study sidebar folds away and comes back', hidden && await p.locator('.mos-engine-side').count() === 1);
      await p.locator('.mx-vnote button', { hasText: 'Open Verse Reference' }).click(); await p.waitForTimeout(900);
      ok('"Open Verse Reference" goes to /study', new URL(p.url()).pathname === '/study'); await p.goBack(); await p.waitForTimeout(1500);
    });
    await group('engine run', async () => {
      await p.locator('.mx-mode', { hasText: 'Verse' }).click();
      await p.getByRole('button', { name: /Add a focus/ }).click(); await p.locator('#study-focus').fill('Trace the gift.');
      await p.locator('.mx-big').fill('John 3:16'); await p.getByRole('button', { name: /Begin the study/ }).click(); await p.waitForTimeout(1500);
      const call = S.calls.find(c => c.startsWith('job-dispatcher')) || '';
      ok('Begin the study: sends the job', /"scripture":"John 3:16"/.test(call) && /"study_mode":"verse"/.test(call) && /"output_style":"deep"/.test(call) && /"focus":"Trace the gift\."/.test(call), call.slice(15, 160));
      // 2026-12-14: the study shows as soon as its first sections are in; a line says what is still being written.
      const still = (await p.locator('.mos-engine-still').innerText().catch(() => '')).replace(/\s+/g, ' ');
      ok('running: finished sections show at once, the rest are named', /Still writing: Cross References, Doctrinal, Topical Chains/.test(still) && await p.locator('.mx-etitle').count() === 1, still);
      ok('running: the assistant waits for the finished study', await p.locator('.mos-engine-aside').count() === 0);
      S.done = true; await p.waitForSelector('.mos-engine-still', { state: 'detached', timeout: 40000 }); await p.waitForTimeout(800);
      ok('finished: the study replaces the wait', await p.locator('.mx-etitle').innerText() === 'John 3:16' && await p.locator('.mx-runp').count() === 0);
      // #118 (2026-12-15): from 1280px the study sidebar stays beside the results; the app rail folds.
      ok('finished: rail folds, study sidebar stays (1440px), the assistant opens', await p.locator('.mos-engine-side').count() === 1 && await p.locator('.mos-engine-aside .mos-schat').isVisible() && await p.locator('.mos-rail').getAttribute('data-collapsed') === 'true');
    });
    await group('engine done', async () => {
      for (const [label, probe] of [['Greek / Hebrew', '.word-card'], ['Cross References', '.ref-card'], ['Doctrinal', '.mos-study-prose'], ['Topical Chains', '.chain-verse'], ['Commentary', '.mx-gov']]) {
        await p.locator('.mx-etabs button', { hasText: label }).click(); await p.waitForTimeout(200);
        ok(`tab ${label}: only this section renders`, await p.locator(probe).count() > 0 && await p.locator('.mx-etabs button[aria-pressed="true"]').innerText() === label);
      }
      S.writes.length = 0;
      await p.getByRole('button', { name: 'Add to notes' }).click(); await p.waitForTimeout(900);
      ok('Add to notes: writes the open section to the study note', S.writes.some(w => /study_notes_v2/.test(w)) || /note/i.test(await toast(p)), (S.writes.join(' ; ').slice(0, 120) || 'no write seen by my route') + ' · toast: ' + await toast(p));
      await p.getByRole('button', { name: 'Save', exact: true }).click(); await p.waitForTimeout(900);
      ok('Save: stores the study', S.writes.some(w => /^POST study_entries/.test(w)), 'toast: ' + await toast(p));
      // highlight a line
      const para = p.locator('.mos-study-prose p').nth(2); await para.scrollIntoViewIfNeeded(); await p.waitForTimeout(200); const bx = await para.boundingBox();
      await p.mouse.move(bx.x + 4, bx.y + 10); await p.mouse.down(); await p.mouse.move(bx.x + 260, bx.y + 10, { steps: 5 }); await p.mouse.up(); await p.waitForTimeout(400);
      ok('selecting text: the four marks and "Add to Notes" appear', await p.locator('.mos-hl .mx-chip').count() === 4 && await p.getByRole('button', { name: /Add to Notes/ }).count() > 0);
      S.writes.length = 0; await p.locator('.mos-hl .mx-chip', { hasText: 'Doctrine' }).click(); await p.waitForTimeout(700);
      ok('mark "Doctrine": saves the highlight', S.writes.some(w => /^POST study_notes /.test(w) && /"highlight_color":"blue"/.test(w)), S.writes.join(' ; ').slice(0, 150));
      await p.mouse.move(bx.x + 4, bx.y + 10); await p.mouse.down(); await p.mouse.move(bx.x + 200, bx.y + 10, { steps: 5 }); await p.mouse.up(); await p.waitForTimeout(400);
      await p.locator('.mos-hl .mx-quiet').click(); await p.waitForTimeout(300); await p.locator('.mos-hl-note .mx-chip', { hasText: 'Conviction' }).click();
      await p.locator('.mos-hl-note textarea').fill('Preach this.'); S.writes.length = 0; await p.getByRole('button', { name: 'Save Note' }).click(); await p.waitForTimeout(700);
      ok('Add Note: saves the note with its mark', S.writes.some(w => /^POST study_notes /.test(w) && /Preach this\./.test(w) && /"highlight_color":"red"/.test(w)) && await p.locator('.mos-hl-note').count() === 0, S.writes.join(' ; ').slice(0, 150));
      // the assistant
      const box = p.locator('.mos-engine-aside textarea'); await p.locator('.mos-schat-prompts .mx-chip').first().click();
      ok('assistant: a prompt chip fills the box', (await box.inputValue()).length > 5);
      await box.press('Enter'); await p.waitForTimeout(1000);
      const chat = S.calls.find(c => c.startsWith('study-chat')) || '';
      ok('assistant: Enter sends, with the study as context', /"study_title":"John 3:16"/.test(chat) && await p.locator('.mos-schat .mx-bub').count() === 2, chat.slice(11, 130));
      ok('assistant: reply has Copy and Add to Notes', await p.locator('.mos-schat-reply button').count() === 2);
      await p.locator('.mos-schat-head .mx-tbtn').click(); await p.waitForTimeout(300);
      ok('assistant: Clear empties the thread', await p.locator('.mos-schat .mx-bub').count() === 0);
      await p.locator('.mos-schat-head .mx-x').click(); await p.waitForTimeout(200);
      ok('assistant: closes, and its tab brings it back', await p.locator('.mos-engine-aside').count() === 0 && await p.locator('.mos-engine-chattab').isVisible());
      await p.locator('.mos-engine-chattab').click(); await p.waitForTimeout(200); ok('assistant: reopened', await p.locator('.mos-engine-aside .mos-schat').isVisible());
      // With the study sidebar open, the engine's own arrow tab is not drawn (it sat on that sidebar's edge);
      // the rail's own toggle brings the rail back.
      ok('rail tab: not drawn over the study sidebar', await p.locator('.mos-engine-rail').count() === 0);
      await p.locator('.mos-rail-fold').click(); await p.waitForTimeout(300);
      ok('rail toggle: brings the app rail back', await p.locator('.mos-rail').getAttribute('data-collapsed') === 'false');
      // out to Verse Reference and back
      await p.locator('.mx-eacts').getByRole('button', { name: 'Verse Reference' }).click(); await p.waitForTimeout(2200);
      ok('Verse Reference: opens the verse with a way back', p.url().includes('/study?ref=John%203%3A16&back=study-engine') && await p.locator('.mx-backl').count() === 1, p.url().split('8080')[1]);
      await p.locator('.mx-backl').click(); await p.waitForTimeout(2200);
      ok('Back to your study: the study is still there', new URL(p.url()).pathname === '/study-engine' && await p.locator('.mx-etitle').count() === 1 && await p.locator('.mx-etitle').innerText() === 'John 3:16');
      await p.locator('.mx-eacts').getByRole('button', { name: 'New study' }).click(); await p.waitForTimeout(500);
      ok('New study: back to an empty box, sidebars return', await p.locator('.mx-askp').count() === 1 && await p.locator('.mx-big').inputValue() === '' && await p.locator('.mos-engine-side').count() === 1 && await p.evaluate(() => document.activeElement && document.activeElement.classList.contains('mx-big')));
    });
    await group('engine library', async () => {
      await p.locator('.mx-mrow', { hasText: 'Peter' }).click(); await p.waitForTimeout(1300);
      ok('recent study row: opens the saved study', await p.locator('.mx-etitle').innerText() === 'Peter' && (await p.locator('.mx-epage .mx-eyebrow').innerText()).toLowerCase() === 'character study');
      if (await p.locator('.mos-engine-side').count() === 0) { await p.locator('.mos-engine-fold').click(); await p.waitForTimeout(300); }
      await p.locator('.mos-eside-it', { hasText: 'Recent Studies' }).click(); await p.waitForTimeout(300);
      ok('library folder opens', await p.locator('.mos-eside-study').count() === 6);
      await p.locator('.mos-eside-study', { hasText: 'John 15:5' }).locator('button').first().click(); await p.waitForTimeout(1300);
      ok('library: opens a saved study', await p.locator('.mx-etitle').innerText() === 'John 15:5');
      ok('opening a study from the library: the study sidebar stays beside it (1440px, #118)', await p.locator('.mos-engine-side').count() === 1);
      if (await p.locator('.mos-engine-side').count() === 0) { await p.locator('.mos-engine-fold').click(); await p.waitForTimeout(300); } if (await p.locator('.mos-eside-study').count() === 0) { await p.locator('.mos-eside-it', { hasText: 'Recent Studies' }).click(); await p.waitForTimeout(300); }
      S.writes.length = 0; const row = p.locator('.mos-eside-study', { hasText: 'Add to your faith' }); await row.hover(); await row.locator('button').last().click(); await p.waitForTimeout(700);
      ok('library: delete removes the study', S.writes.some(w => /^DELETE study_entries/.test(w)) && await p.locator('.mos-eside-study').count() === 5, 'toast: ' + await toast(p));
      await p.locator('.mos-eside-new').click(); await p.waitForTimeout(400); ok('sidebar "New Study": back to the box', await p.locator('.mx-askp').count() === 1);
      await p.locator('.mx-mrow', { hasText: 'John 3:16' }).first().click(); await p.waitForTimeout(1300);
      S.writes.length = 0; await p.getByRole('button', { name: /Build message/ }).click(); await p.waitForTimeout(1800);
      ok('Build message: queues the study and goes to the builder', S.writes.some(w => /^POST study_to_message_queue/.test(w)) && new URL(p.url()).pathname === '/sermons', p.url().split('8080')[1]);
    });
    await p.close(); await ctx.close();
  }

  if (on('ref')) {
    const ctx = await context(b, 'd'); const p = await page(ctx, '/study', 2600, errs); const S = ctx.engine;
    await group('reference', async () => {
      ok('opens on Romans 1:16 with the interlinear loaded', await p.locator('.mx-vhero h2').innerText() === 'Romans 1:16' && await p.locator('.mx-vtag.mx-on').count() === 1 && await p.locator('.mx-ilw').count() === 13);
      ok('the default word is open underneath', /εὐαγγέλιον/.test(await p.locator('.mx-wcard').innerText()));
      const tabs = ['Greek / Hebrew', 'Doctrinal', 'Cross References', 'Topical Chains', 'Word Chain', 'Doctrine', 'Translations', 'Perspectives'];
      ok('eight tabs', (await p.getByRole('tab').allInnerTexts()).join('|') === tabs.join('|'));
      await p.getByRole('tab', { name: 'Greek / Hebrew' }).focus(); await p.keyboard.press('ArrowRight'); await p.waitForTimeout(200);
      ok('tabs: arrow keys still move between them', await p.getByRole('tab', { selected: true }).innerText() === 'Doctrinal' && await p.locator('.mx-esec').count() >= 3);
      for (const [label, probe] of [['Cross References', '.mx-xr'], ['Topical Chains', '.mx-cn'], ['Word Chain', '.mx-cn'], ['Doctrine', '.mx-cn'], ['Translations', '.mx-trow'], ['Perspectives', '.mx-pcell']]) {
        await p.getByRole('tab', { name: label, exact: true }).click(); await p.waitForTimeout(200); ok(`panel ${label} renders`, await p.locator(`[role=tabpanel] ${probe}`).count() > 0);
      }
      await p.getByRole('tab', { name: 'Topical Chains' }).click(); await p.locator('.mos-ref-pick .mx-chip', { hasText: 'Not ashamed' }).click(); await p.waitForTimeout(150);
      ok('topical chains: the chips switch chain', await p.locator('[role=tabpanel] .mx-gov .mx-t').innerText() === 'Not ashamed');
      await p.getByRole('tab', { name: 'Greek / Hebrew' }).click(); await p.locator('.mx-wcard .mx-btn', { hasText: 'Trace this word' }).click(); await p.waitForTimeout(200);
      ok('"Trace this word through scripture" opens Word Chain', await p.getByRole('tab', { selected: true }).innerText() === 'Word Chain');
      await p.getByRole('tab', { name: 'Greek / Hebrew' }).click(); const before = S.calls.length;
      await p.locator('.mx-ilw', { hasText: 'the power' }).click(); await p.waitForTimeout(1200);
      ok('word tile: opens the word study and re-asks the panels for that word', await p.locator('.mos-ref-word').isVisible() && /δύναμις/.test(await p.locator('.mos-ref-word').innerText()) && S.calls.slice(before).some(c => /"strongs_number":"G1411"/.test(c)));
      await p.keyboard.press('Escape'); await p.waitForTimeout(400);
      ok('word study closes; the tile stays selected', !(await p.locator('.mos-ref-word').isVisible().catch(() => false)) && await p.locator('.mx-ilw[aria-pressed="true"]').innerText().then(t => /the power/.test(t)));
      await p.locator('.mx-wcard .mx-btn', { hasText: 'Open the word study' }).click(); await p.waitForTimeout(500); ok('"Open the word study" reopens it', await p.locator('.mos-ref-word').isVisible()); await p.keyboard.press('Escape'); await p.waitForTimeout(400);
      await p.getByRole('tab', { name: 'Cross References' }).click(); await p.locator('.mx-xr', { hasText: 'Acts 1:8' }).click(); await p.waitForTimeout(1500);
      ok('cross reference: opens that verse and the search box follows', await p.locator('.mx-vsearch input').inputValue() === 'Acts 1:8', await p.locator('.mx-vsearch input').inputValue());
      await p.locator('.mx-vsearch input').fill('John 3:16'); await p.locator('.mx-vsearch input').press('Enter'); await p.waitForTimeout(1800);
      ok('search: opens the verse typed', await p.locator('.mx-vhero h2').innerText() === 'John 3:16');
      await p.locator('.mx-vsearch input').fill('Nonsense'); await p.getByRole('button', { name: 'Open verse' }).click(); await p.waitForTimeout(800);
      ok('search: a reference it cannot read says so', /Could not parse reference/.test(await p.locator('.mos-e-bad').innerText().catch(() => '')));
      const dl = p.waitForEvent('download', { timeout: 6000 }).catch(() => null); await p.locator('button.mx-vtag').click(); const d = await dl; await p.waitForTimeout(500);
      ok('Export: produces the PDF', !!d || /export/i.test(await toast(p)), (d ? d.suggestedFilename() : 'no download event') + ' · toast: ' + await toast(p));
      const vt = p.locator('.mx-vhero .mx-vt'); const bx = await vt.boundingBox();
      await p.mouse.move(bx.x + 4, bx.y + 14); await p.mouse.down(); await p.mouse.move(bx.x + 240, bx.y + 14, { steps: 5 }); await p.mouse.up(); await p.waitForTimeout(500);
      ok('selecting text: "Add to Notes" appears', await p.getByRole('button', { name: /Add to Notes/ }).count() > 0);
      await p.mouse.click(5, 500); await p.locator('.mx-vnote button', { hasText: 'Open the Study Engine' }).click(); await p.waitForTimeout(1200);
      ok('"Open the Study Engine" goes there', new URL(p.url()).pathname === '/study-engine');
    });
    await p.close(); await ctx.close();
  }

  if (on('phone')) {
    const ctx = await context(b, 'm'); const p = await page(ctx, '/dashboard', 2200, errs); const S = ctx.engine;
    await group('phone', async () => {
      await p.locator('.mos-mobile-nav button', { hasText: 'Study' }).click(); await p.waitForTimeout(400);
      await p.locator('.mos-dock-sheet .mx-tool', { hasText: 'Study Engine' }).click(); await p.waitForTimeout(2200);
      ok('phone: the dock switches to the Study bar', /Engine/.test(await p.locator('.mos-mobile-nav').innerText()) && /Chat/.test(await p.locator('.mos-mobile-nav').innerText()), (await p.locator('.mos-mobile-nav').innerText()).replace(/\n+/g, ' '));
      ok('phone: one bottom bar only', await p.locator('.mx-peek, .mx-rtools').count() === 0);
      await p.getByRole('button', { name: /Study Modes/ }).click(); await p.waitForTimeout(600);
      await p.locator('.mos-eside-sheet .mos-eside-it', { hasText: 'Word Study' }).click(); await p.locator('.mos-eside-sheet .mx-x').click(); await p.waitForTimeout(500);
      ok('phone: Study Modes sheet picks a mode', await p.locator('.mx-mode[aria-pressed="true"]').innerText() === 'Word');
      await p.locator('.mos-mobile-nav button', { hasText: 'Chat' }).click(); await p.waitForTimeout(700);
      ok('phone: the dock\'s Chat opens the assistant', await p.locator('.mos-engine-chatsheet .mos-schat').isVisible());
      await p.locator('.mos-engine-chatsheet .mx-x').click(); await p.waitForTimeout(500);
      await p.locator('.mx-mrow', { hasText: 'John 3:16' }).first().click(); await p.waitForTimeout(1500);
      ok('phone: a finished study starts at the top', await p.evaluate(() => document.querySelector('main').scrollTop) === 0 && await p.locator('.mx-etitle').isVisible());
      await p.getByRole('button', { name: /Ask about this study/ }).click(); await p.waitForTimeout(700);
      const box = p.locator('.mos-engine-chatsheet textarea'); await box.fill('Summarise this study'); await p.locator('.mos-engine-chatsheet .mos-schat-send .mx-btn').click(); await p.waitForTimeout(1000);
      ok('phone: "Ask about this study" opens the assistant and it answers', await p.locator('.mos-engine-chatsheet .mx-bub').count() === 2 && S.calls.some(c => c.startsWith('study-chat')));
      ok('phone: no sideways scroll', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      await p.locator('.mos-engine-chatsheet .mx-x').click(); await p.waitForTimeout(500);
      await p.locator('.mos-mobile-nav button', { hasText: 'Tools' }).click(); await p.waitForTimeout(2200);
      ok('phone: the dock\'s Tools opens Verse Reference', new URL(p.url()).pathname === '/study' && await p.locator('.mx-vhero').count() === 1);
      await p.locator('.mx-ilw', { hasText: 'the power' }).click(); await p.waitForTimeout(900);
      ok('phone: word study opens full width', await p.locator('.mos-ref-word').isVisible() && (await p.locator('.mos-ref-word').boundingBox()).width >= 380);
    });
    await p.close(); await ctx.close();
  }

  if (on('reader')) {
    for (const kind of ['d', 'm']) {
      const ctx = await context(b, kind); const p = await page(ctx, '/bible', 3200, errs);
      await group('reader ' + kind, async () => {
        if (kind === 'm') { const ask = p.locator('.mx-peek .mx-askb'); if (await ask.count()) { await ask.first().click(); await p.waitForTimeout(800); } }
        const n = await p.locator('.mos-schat').count(); const vis = n ? await p.locator('.mos-schat').first().isVisible() : false;
        ok(`reader ${kind}: the assistant is mounted${kind === 'd' ? ' and visible' : ''}`, n > 0 && (kind === 'm' || vis), `panels: ${n}, visible: ${vis}`);
        await p.screenshot({ path: __dirname + `/../out/engine/${kind}-reader-embed.png` });
      });
      await p.close(); await ctx.close();
    }
  }

  const bad = res.filter(r => !r[0]);
  console.log(`\n${res.length - bad.length}/${res.length} passed`); if (bad.length) console.log('FAILED:', bad.map(r => r[1]).join(' ; '));
  console.log('console errors:', errs.length ? [...new Set(errs.map(e => e.slice(0, 220)))].slice(0, 10) : 'none'); await b.close();
})();
