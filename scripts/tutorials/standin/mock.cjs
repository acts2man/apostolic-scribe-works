// A stand-in for a signed-in user: a stored session plus canned answers for every
// call the app makes to Supabase. Nothing here touches the real project.
const pw = require('playwright');
// The repo pins its own Playwright, which may not find this machine's browser; fall back to the
// pre-installed Chromium (Claude cloud sessions keep it at /opt/pw-browsers/chromium).
const chromium = { launch: async (o = {}) => { try { return await pw.chromium.launch(o); } catch (e) {
  const alt = process.env.PW_CHROMIUM || '/opt/pw-browsers/chromium'; if (!require('fs').existsSync(alt)) throw e; return pw.chromium.launch({ ...o, executablePath: alt }); } } };
const fs = require('fs');
const UID = '00000000-0000-4000-8000-000000000001';
const now = Math.floor(Date.now() / 1000);
const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url');
const user = { id: UID, aud: 'authenticated', role: 'authenticated', email: 'minister@example.com', email_confirmed_at: '2026-01-01T00:00:00Z', phone: '', app_metadata: { provider: 'email', providers: ['email'] }, user_metadata: { display_name: 'Troy Johnson' }, identities: [], created_at: '2026-01-01T00:00:00Z', updated_at: '2026-01-01T00:00:00Z' };
const access_token = b64({ alg: 'HS256', typ: 'JWT' }) + '.' + b64({ sub: UID, aud: 'authenticated', role: 'authenticated', email: user.email, exp: now + 31536000, iat: now, session_id: 's1' }) + '.sig';
const session = { access_token, token_type: 'bearer', expires_in: 31536000, expires_at: now + 31536000, refresh_token: 'r', user };
const F = require('./fixtures.cjs')(UID);
const seen = { tables: new Set(), fn: new Set(), rpc: new Set(), writes: [] };
const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*', 'access-control-expose-headers': 'content-range' };
const json = (route, body, status = 200, extra = {}) => route.fulfill({ status, headers: { ...cors, 'content-type': 'application/json', ...extra }, body: JSON.stringify(body) });

async function context(browser, kind = 'd', extra = {}) {
  const opts = kind === 'm' ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true } : { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 };
  const ctx = await browser.newContext({ ...opts, ...extra });
  await ctx.addInitScript(s => { try { localStorage.setItem('sb-bxsoxypoztuahqffutge-auth-token', s); } catch (e) {} }, JSON.stringify(session));
  // The first-visit section tours (2026-12-16) would cover every screen: the stand-in member has seen them all
  // (useTours reads this browser copy as well as profiles.tours_seen). STANDIN_TOURS=1 shows them.
  if (!process.env.STANDIN_TOURS) await ctx.addInitScript((uid) => { try { const all = {}; for (const t of ['overview', 'bible', 'study', 'builder', 'knowledge', 'notes', 'victory']) all[t] = '2026-12-16T00:00:00Z'; localStorage.setItem('mos-tours-seen:' + uid, JSON.stringify(all)); } catch (e) {} }, UID);
  await ctx.route(/supabase\.co\//, async route => {
    const req = route.request(); const url = new URL(req.url()); const p = url.pathname; const m = req.method();
    if (m === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
    if (p.startsWith('/auth/v1/user')) return json(route, user);
    if (p.startsWith('/auth/v1/token')) return json(route, session);
    if (p.startsWith('/auth/v1/')) return json(route, {});
    if (p.startsWith('/rest/v1/rpc/')) { const n = p.split('/').pop(); seen.rpc.add(n); return json(route, F.rpc[n] ?? []); }
    if (p.startsWith('/rest/v1/')) {
      const t = p.split('/')[3]; seen.tables.add(t);
      const single = (req.headers()['accept'] || '').includes('vnd.pgrst.object');
      if (m === 'GET' || m === 'HEAD') {
        let rows = (F.tables[t] ?? []).slice();
        for (const [k, v] of url.searchParams) { if (['select', 'order', 'limit', 'offset'].includes(k)) continue; const mm = /^eq\.(.*)$/.exec(v); if (mm) rows = rows.filter(r => !(k in r) || String(r[k]) === mm[1]); if (v === 'not.is.null') rows = rows.filter(r => !(k in r) || r[k] !== null); const inn = /^in\.\((.*)\)$/.exec(v); if (inn) { const set = inn[1].split(',').map(x => x.replace(/^"|"$/g, '')); rows = rows.filter(r => !(k in r) || set.includes(String(r[k]))); } }
        const lim = url.searchParams.get('limit'); if (lim) rows = rows.slice(0, +lim);
        const cr = { 'content-range': `0-${Math.max(0, rows.length - 1)}/${rows.length}` };
        if (m === 'HEAD') return route.fulfill({ status: 200, headers: { ...cors, ...cr } });
        if (single) return rows.length ? json(route, rows[0], 200, cr) : json(route, { code: 'PGRST116', details: 'The result contains 0 rows', hint: null, message: 'JSON object requested, multiple (or no) rows returned' }, 406);
        return json(route, rows, 200, cr);
      }
      let body = null; try { body = JSON.parse(req.postData() || 'null'); } catch (e) {}
      seen.writes.push(m + ' ' + t);
      const row = Array.isArray(body) ? body.map((b, i) => ({ id: 'new-' + i, ...b })) : body ? { id: 'new-0', created_at: new Date().toISOString(), updated_at: new Date().toISOString(), ...body } : {};
      return json(route, single ? (Array.isArray(row) ? row[0] : row) : (Array.isArray(row) ? row : [row]), m === 'POST' ? 201 : 200);
    }
    if (p.startsWith('/functions/v1/')) { const n = p.split('/').pop(); seen.fn.add(n); const f = F.fn[n]; return json(route, typeof f === 'function' ? f(req) : f ?? {}); }
    if (p.startsWith('/storage/v1/')) return json(route, []);
    return route.abort();
  });
  await ctx.route(/bible-api\.com/, route => { const u = decodeURIComponent(route.request().url()); return json(route, F.bible(u)); });
  return ctx;
}
async function page(ctx, path, wait = 1800, errs) {
  const p = await ctx.newPage();
  if (errs) { p.on('pageerror', e => errs.push(path + ': ' + e.message)); p.on('console', c => { if (c.type() === 'error' && !/WebSocket|realtime|net::ERR|Failed to load resource|favicon/i.test(c.text())) errs.push(path + ' console: ' + c.text().slice(0, 240)); }); }
  await p.goto((process.env.BASE || 'http://127.0.0.1:8080') + path, { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(wait);
  return p;
}
module.exports = { chromium, context, page, seen, UID, F };
