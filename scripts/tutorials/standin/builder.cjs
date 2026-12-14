// Message Builder: a driver for looking at the live screen in its different states.
// Uses the shared stand-in user (mock.cjs) and adds this screen's own answers on top,
// per scenario, without touching the shared fixtures.
const { chromium, context, page, UID } = require('./mock.cjs');
const fs = require('fs');
const OUT = __dirname + '/out/builder';

const t = (d, h = 9, m = 30) => new Date(Date.UTC(2026, 11, d, h, m)).toISOString();
const plain = html => html.replace(/<\/p>\s*<p>/g, '\n\n').replace(/<[^>]+>/g, '');

const VINE = [
  ['scripture', 'Scripture', '📖', `<p>“Abide in me, and I in you. As the branch cannot bear fruit of itself, except it abide in the vine; no more can ye, except ye abide in me. I am the vine, ye are the branches: He that abideth in me, and I in him, the same bringeth forth much fruit: for without me ye can do nothing.”</p><p>John 15:4–5</p>`],
  ['opening', 'Opening', '🚪', `<p>Look at where Jesus is when He says this. It is the last night. The supper is over. Judas has already gone out into the dark… and the cross is hours away.</p><p>He does not use that night to teach them a method. He does not hand them a plan for the church. He takes eleven men who are about to be scattered, and He tells them one thing… stay.</p><p>Say it with me, church. <strong>Stay.</strong></p>`],
  ['context', 'Context', '🌍', `<p>Every man at that table knew what a vine was. Israel was called the vine. The prophets said it. The psalmist sang it — “Thou hast brought a vine out of Egypt.”</p><p>So when Jesus says “I am the true vine,” He is not handing them a picture from the garden. He is telling them where the life has been all along. Not in the nation. Not in the building. In Him.</p>`],
  ['tension', 'Tension', '⚡', `<p>Now here is where it presses on us. We have learned to measure ourselves by fruit. How much did I do? How many did I reach? How busy was I for God this week?</p><p>And a branch can look busy. A branch can keep its leaves for days after it has been cut.</p><p>That is the danger in this room. Not that we stopped working… but that we kept working after we stopped abiding. Activity is not life. Leaves are not fruit.</p>`],
  ['revelation', 'Revelation', '💡', `<p>This is the law of the vine: <strong>connection comes before production.</strong> Every time.</p><p>The branch does not produce fruit. The branch bears it. The life is in the vine… the sap is in the vine… the fruit is the vine’s fruit, hanging on a branch that stayed.</p><p>That is why He says “without me ye can do nothing.” Not less. Not a little. Nothing.</p><p>You cannot strain your way into fruit. You can only stay your way into it.</p>`],
  ['application', 'Deep Application', '💬', `<p>So the question tonight is not “what am I producing?” The question is “what am I connected to?”</p><p>Where did the prayer go? When did the Word become something you prepare from, and not something you live in?</p><p>Abiding has an address. It is a place you stay… and you know whether you have been staying there.</p>`],
  ['propheticBuild', 'Prophetic Build', '🔥', `<p>I hear the Lord saying to somebody… you are not barren. You are disconnected.</p><p>There is nothing wrong with the vine. The vine has never had a dry season. The life is still flowing… and it will flow into the first branch that comes back and stays.</p><p>Fruit is coming back to this house. Not because we are going to work harder… because we are going to abide deeper.</p>`],
  ['altarCall', 'Altar Call', '🙏', `<p>Nobody comes to the vine carrying grapes. You come as a branch. You come to be joined.</p><p>If you have been working without abiding… if the leaves are still on but the life is gone… this altar is where you get connected again.</p><p>Come. Don’t bring Him your fruit. Bring Him your branch.</p>`],
  ['apostolicInsight', 'Apostolic Insight', '✝', `<p>The life in the branch is not borrowed from a distance. The same Spirit that dwelt in Christ dwells in the believer — “Christ in you, the hope of glory” (Colossians 1:27).</p>`],
  ['extraNotes', 'Extra Notes', '📝', ``],
].map(([id, label, icon, html]) => ({ id, label, icon, content: plain(html), contentHtml: html, visible: !!html, suppressed: false }));

const sermon = (over = {}) => ({
  scriptureText: 'John 15:1-8', title: 'The Vine and the Branches', openingConnection: '', context: '', tension: '',
  
  anchorStatement: 'Connection comes before production.', application: '', propheticBuild: '', altarCall: '', fullText: '',
  manuscript: { title: 'The Vine and the Branches', anchorStatement: 'Connection comes before production.', sections: VINE, updated_at: t(12) },
  ...over,
});

const THREAD = [
  { role: 'user', content: 'I have a burden about people working for God without staying connected to Him. John 15.' },
  { role: 'assistant', content: 'That is a diagnosis before it is an encouragement, and John 15 will carry it.\n\nThe governing law I built from: **connection comes before production.** The message stays inside that one law. It does not move on to a second point.\n\nTell me where it doesn’t sound like you, and I’ll press there.' },
];

const sessionRow = (payload, extra = {}) => ({ id: 'ws-builder', user_id: UID, session_type: 'sermon_builder', workspace_key: 'sermon_builder_current', title: 'The Vine and the Branches', status: 'active', active_payload: payload, ui_state: {}, conversation_history: [], generated_artifacts: [], current_focus: null, last_active_at: t(12, 10, 42), created_at: t(12), archived_at: null, ...extra });
const coachRow = (key, history) => ({ id: 'ws-coach', user_id: UID, session_type: 'voice_studio', workspace_key: key, title: 'Message Assistant', status: 'active', active_payload: {}, ui_state: {}, conversation_history: history, generated_artifacts: [], current_focus: null, last_active_at: t(12, 10, 40), created_at: t(12), archived_at: null });

const workPayload = (over = {}) => ({ sermon: sermon(), draftTitle: 'The Vine and the Branches', draftSections: VINE, anchorStatement: 'Connection comes before production.', activeSermonId: 's0', activeStyle: 'revelatory', workspaceMode: 'manuscript', currentStatus: 'in_progress', ...over });

const VOICE = { ok: true, exists: true, overall_confidence: 78, confidence_stage: 'strong', total_uploads_analyzed: 10, total_words_analyzed: 42000, category_confidence: {}, preaching_mind: {}, upload_guidance: [], analysis_log: [] };

const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*', 'access-control-expose-headers': 'content-range' };
const json = (route, body, status = 200) => route.fulfill({ status, headers: { ...cors, 'content-type': 'application/json', 'content-range': Array.isArray(body) ? `0-${Math.max(0, body.length - 1)}/${body.length}` : '0-0/1' }, body: JSON.stringify(body) });

/**
 * opts: { voice (default true), sessions: [rows], profile: {...overrides}, sermons: rows | undefined,
 *         fn: { name: json | (req) => json | { status, body } }, tables: { name: rows }, log: [] }
 */
// The builder's own answers (sessions, voice profile, functions, tables), added to a context.
// Split out of open() so a tutorial can put them on the recorder's context (2026-12-14).
async function setupBuilder(ctx, opts = {}) {
  const writes = opts.writes || [], calls = opts.calls || [];
  const sessions = opts.sessions || [];
  await ctx.route(/supabase\.co\/rest\/v1\/workspace_sessions/, async route => {
    const req = route.request(); const url = new URL(req.url()); const m = req.method();
    if (m === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
    const single = (req.headers()['accept'] || '').includes('vnd.pgrst.object');
    if (m === 'GET') {
      let rows = sessions.slice();
      for (const [k, v] of url.searchParams) { const mm = /^eq\.(.*)$/.exec(v); if (mm && !['select', 'order', 'limit'].includes(k)) rows = rows.filter(r => String(r[k]) === mm[1]); }
      rows = rows.slice(0, 1);
      if (single) return rows.length ? json(route, rows[0]) : json(route, { code: 'PGRST116', details: 'The result contains 0 rows', hint: null, message: 'JSON object requested, multiple (or no) rows returned' }, 406);
      return json(route, rows);
    }
    let body = null; try { body = JSON.parse(req.postData() || 'null'); } catch (e) {}
    writes.push(m + ' workspace_sessions ' + (body && (body.workspace_key || body.status || Object.keys(body).join('+'))));
    const row = { id: 'ws-new', created_at: new Date().toISOString(), ...(body || {}) };
    return json(route, single ? row : [row], m === 'POST' ? 201 : 200);
  });
  await ctx.route(/supabase\.co\/functions\/v1\/analyze-voice/, route => route.request().method() === 'OPTIONS' ? route.fulfill({ status: 204, headers: cors }) : json(route, opts.voice === false ? { ok: true, exists: false } : VOICE));
  for (const [name, f] of Object.entries(opts.fn || {})) {
    await ctx.route(new RegExp('supabase\\.co/functions/v1/' + name), async route => {
      const req = route.request(); if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
      calls.push(name);
      const v = await (typeof f === 'function' ? f(req) : f); // an answer may be delayed (a Promise)
      if (v && v.__status) return json(route, v.body, v.__status);
      return json(route, v);
    });
  }
  for (const [name, f] of Object.entries(opts.tables || {})) {
    await ctx.route(new RegExp('supabase\\.co/rest/v1/' + name + '(\\?|$)'), route => {
      const req = route.request(); const m = req.method(); if (m === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
      const single = (req.headers()['accept'] || '').includes('vnd.pgrst.object');
      if (m !== 'GET' && m !== 'HEAD') { writes.push(m + ' ' + name); }
      const v = typeof f === 'function' ? f(req, m) : f;
      if (v && v.__status) return json(route, v.body, v.__status);
      if (m !== 'GET' && m !== 'HEAD') { let body = null; try { body = JSON.parse(req.postData() || 'null'); } catch (e) {} const row = { id: 'new-0', ...(body || {}) }; return json(route, single ? row : [row], m === 'POST' ? 201 : 200); }
      if (single) return Array.isArray(v) ? (v.length ? json(route, v[0]) : json(route, { code: 'PGRST116', message: 'no rows' }, 406)) : json(route, v);
      return json(route, v);
    });
  }
  return { writes, calls };
}
async function open(browser, kind, path, opts = {}, wait = 2600) {
  const ctx = await context(browser, kind, opts.ctx || {});
  const errs = [], writes = [], calls = [];
  await setupBuilder(ctx, { ...opts, writes, calls });
  const p = await page(ctx, path, wait, errs);
  p.on('request', r => { const u = r.url(); if (/supabase\.co\/rest\/v1\/(sermons|profiles)/.test(u) && !['GET', 'HEAD', 'OPTIONS'].includes(r.method())) writes.push(r.method() + ' ' + u.split('/rest/v1/')[1].split('?')[0] + ' ' + (r.postData() || '').slice(0, 90)); });
  return { ctx, p, errs, writes, calls };
}

const shot = (p, name, full) => { fs.mkdirSync(OUT, { recursive: true }); return p.screenshot({ path: `${OUT}/${name}.png`, fullPage: !!full }); };

module.exports = { chromium, open, setupBuilder, shot, OUT, UID, VINE, THREAD, sermon, sessionRow, coachRow, workPayload, VOICE, t, json, cors };
