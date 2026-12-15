// The shared mock, plus this screen's own answers routed in on top so they do not depend on
// (or disturb) anyone else's fixtures: the reference tables for Romans 1:16, saved studies,
// and a study job that can be "running" or "finished".
//   const { chromium, context, page, UID } = require('./emock.cjs');
//   const ctx = await context(browser, 'd' | 'm', { empty, nodb, fail, done, slow });
//   ctx.engine.done = true  -> the next poll finds the job completed
const base = require('../mock.cjs'); const { UID } = base;
const t = (d, h = 9) => new Date(Date.UTC(2026, 11, d, h, 30)).toISOString();
const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*', 'access-control-expose-headers': 'content-range' };
const json = (route, body, status = 200, extra = {}) => route.fulfill({ status, headers: { ...cors, 'content-type': 'application/json', ...extra }, body: JSON.stringify(body) });
function load(opts) {
  for (const k of ['ENGINE_EMPTY', 'REF_NODB', 'REF_FAIL']) delete process.env[k];
  if (opts.empty) process.env.ENGINE_EMPTY = '1'; if (opts.nodb) process.env.REF_NODB = '1'; if (opts.fail) process.env.REF_FAIL = '1';
  delete require.cache[require.resolve('../fixtures.d/engine.cjs')];
  return require('../fixtures.d/engine.cjs')(UID, t);
}
async function context(browser, kind = 'd', opts = {}) {
  const ctx = await base.context(browser, kind, opts.ctx || {}); const E = load(opts);
  const state = { done: !!opts.done, calls: [], writes: [] }; ctx.engine = state;
  const T = { ...E.tables, kjv_strongs: E.tables.kjv_strongs.filter(r => r.book), workspace_sessions: opts.nows ? [] : [{ id: 'ws1', user_id: UID, workspace_key: 'study_engine_current', session_type: 'study_session', status: 'active', title: 'Study Session', active_payload: {}, conversation_history: [], last_active_at: t(12), created_at: t(1), updated_at: t(12) }], study_to_message_queue: [], ai_jobs: () => [E.run.job(state.done)], ai_job_sections: () => E.run.sections(state.done) };
  await ctx.route(/supabase\.co\/rest\/v1\/[a-z_0-9]+/, async route => {
    const req = route.request(); const url = new URL(req.url()); const name = url.pathname.split('/')[3]; const m = req.method();
    if (!(name in T) || m === 'OPTIONS') return route.fallback();
    if (m !== 'GET' && m !== 'HEAD') { state.writes.push(m + ' ' + name + ' ' + (req.postData() || url.search).slice(0, 200)); return route.fallback(); }
    let rows = (typeof T[name] === 'function' ? T[name]() : T[name]).slice();
    for (const [k, v] of url.searchParams) { if (['select', 'order', 'limit', 'offset'].includes(k)) continue; const mm = /^eq\.(.*)$/.exec(v); if (mm) rows = rows.filter(r => !(k in r) || String(r[k]) === mm[1]); const inn = /^in\.\((.*)\)$/.exec(v); if (inn) { const set = inn[1].split(',').map(x => x.replace(/^"|"$/g, '')); rows = rows.filter(r => !(k in r) || set.includes(String(r[k]))); } }
    const lim = url.searchParams.get('limit'); if (lim) rows = rows.slice(0, +lim);
    const cr = { 'content-range': `0-${Math.max(0, rows.length - 1)}/${rows.length}` };
    if (m === 'HEAD') return route.fulfill({ status: 200, headers: { ...cors, ...cr } });
    const single = (req.headers()['accept'] || '').includes('vnd.pgrst.object');
    if (single) return rows.length ? json(route, rows[0], 200, cr) : json(route, { code: 'PGRST116', details: 'The result contains 0 rows', hint: null, message: 'JSON object requested, multiple (or no) rows returned' }, 406);
    return json(route, rows, 200, cr);
  });
  const FN = { ...E.fn, 'job-dispatcher': E.run.dispatcher, 'transcribe-audio': { transcript: 'spoken words' } };
  await ctx.route(/supabase\.co\/functions\/v1\/[a-z-]+/, async route => {
    const req = route.request(); const name = new URL(req.url()).pathname.split('/').pop();
    if (!(name in FN) || req.method() === 'OPTIONS') return route.fallback();
    state.calls.push(name + ' ' + (req.postData() || '').slice(0, 300));
    if (opts.slow) await new Promise(r => setTimeout(r, opts.slow));
    if (opts.fnStatus && opts.fnStatus[name]) return json(route, { error: 'Something went wrong.' }, opts.fnStatus[name]);
    return json(route, typeof FN[name] === 'function' ? FN[name](req) : FN[name]);
  });
  if (opts.nodb) await ctx.route(/bible-api\.com/, route => json(route, E.bible(decodeURIComponent(route.request().url()))));
  return ctx;
}
// A whole-page picture. On the wide frame these two screens scroll inside themselves, so the window is made as tall as the page first.
async function full(p, path) {
  const vp = p.viewportSize();
  const h = await p.evaluate(() => { const s = document.querySelector('.mos-ref, .mos-engine-pane'); const m = document.querySelector('main'); return Math.max(innerWidth >= 768 && s ? s.scrollHeight : 0, m ? m.scrollHeight + (innerWidth < 768 ? 56 : 0) : 0, innerHeight); });
  if (h > vp.height) { await p.setViewportSize({ width: vp.width, height: Math.min(h, 9000) }); await p.waitForTimeout(250); }
  await p.screenshot({ path, fullPage: true });
  if (h > vp.height) { await p.setViewportSize(vp); await p.waitForTimeout(120); }
}
module.exports = { ...base, context, load, full };
