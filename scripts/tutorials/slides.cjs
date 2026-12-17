// Designed slides for tutorials that talk before they show (2026-12-14). A tutorial lists its slides;
// the recorder serves each at /__slide/<name> on the app's own origin (so the zoom and the drawn
// pointer apply, and the screencast carries on), and T.slide(name) goes there. Inside a slide,
// any element with data-at="n" fades in when the step calls T.at(n).
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');

function page(body) {
  return `<!doctype html><html><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;1,500&family=Manrope:wght@400;500;600;700;800&display=block" rel="stylesheet">
<style>
  html, body { margin: 0; height: 100%; }
  body { min-height: 100vh; display: flex; align-items: center; justify-content: center; overflow: hidden;
    background: radial-gradient(ellipse at 50% 38%, #26344c 0%, #1a2332 52%, #111925 100%); color: #f3ede2; font-family: Manrope, sans-serif; }
  .w { width: min(1080px, 86vw); text-align: center; }
  .eb { letter-spacing: .3em; text-transform: uppercase; font-size: 14px; color: #c9952b; font-weight: 600; }
  .rule { width: 60px; height: 1px; background: #c9952b; margin: 24px auto; opacity: .7; }
  h1 { font-family: 'Cormorant Garamond', serif; font-weight: 500; font-size: 64px; line-height: 1.08; margin: 0; }
  h1 em { color: #d9b46a; font-style: italic; }
  .sub { margin-top: 22px; font-size: 21px; line-height: 1.55; color: #c8c1b4; }
  .list { margin: 34px auto 0; display: grid; gap: 14px; max-width: 760px; text-align: left; }
  .item { display: flex; gap: 18px; align-items: baseline; padding: 16px 22px; border: 1px solid rgba(201,149,43,.28); border-radius: 14px; background: rgba(255,255,255,.03);
    font-family: 'Cormorant Garamond', serif; font-size: 30px; line-height: 1.2; }
  .item b { font-family: Manrope, sans-serif; font-size: 13px; letter-spacing: .2em; color: #c9952b; font-weight: 600; min-width: 26px; }
  .cols { margin-top: 36px; display: grid; grid-template-columns: repeat(var(--n, 3), 1fr); gap: 16px; text-align: left; }
  .col { padding: 20px 20px 22px; border-radius: 14px; background: rgba(255,255,255,.04); border: 1px solid rgba(255,255,255,.08); }
  .col h3 { margin: 0 0 8px; font-family: 'Cormorant Garamond', serif; font-weight: 600; font-size: 26px; color: #f3ede2; }
  .col p { margin: 0; font-size: 16px; line-height: 1.55; color: #bdb5a7; }
  [data-at] { opacity: 0; transform: translateY(14px); transition: opacity .7s ease, transform .7s ease; }
  [data-at].on { opacity: 1; transform: none; }
  .enter { animation: enter .9s ease both; }
  @keyframes enter { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: none; } }
</style></head><body><div class="w enter">${body}</div>
<script>window.__at = (n) => document.querySelectorAll('[data-at]').forEach((e) => { if (+e.dataset.at <= n) e.classList.add('on'); });</script>
</body></html>`;
}

/** A heading slide: eyebrow, title (may contain <em>), optional sub, optional list or columns. */
function slide({ eyebrow = '', title = '', sub = '', items = null, cols = null }) {
  let body = (eyebrow ? `<div class="eb">${esc(eyebrow)}</div><div class="rule"></div>` : '') + `<h1>${title}</h1>` + (sub ? `<div class="sub">${sub}</div>` : '');
  if (items) body += `<div class="list">${items.map((t, i) => `<div class="item" data-at="${i + 1}"><b>0${i + 1}</b><span>${esc(t)}</span></div>`).join('')}</div>`;
  if (cols) body += `<div class="cols" style="--n:${cols.length}">${cols.map((c, i) => `<div class="col" data-at="${i + 1}"><h3>${esc(c[0])}</h3><p>${esc(c[1])}</p></div>`).join('')}</div>`;
  return page(body);
}

/** A full-bleed photograph with the words over its dark side (the history eras of the flagship video, 2026-12-17).
 *  `img` is a path the dev server serves (e.g. /src/assets/site/timeline-1611.jpg); it drifts slowly closer. */
function photo({ img, eyebrow = '', title = '', sub = '' }) {
  return `<!doctype html><html><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;1,500&family=Manrope:wght@400;500;600&display=block" rel="stylesheet">
<style>
  html, body { margin: 0; height: 100%; overflow: hidden; background: #0d131c; color: #f3ede2; font-family: Manrope, sans-serif; }
  .bg { position: fixed; inset: 0; background: url('${img}') center / cover no-repeat; animation: drift 16s ease-out both; }
  @keyframes drift { from { transform: scale(1.02); } to { transform: scale(1.12); } }
  .sh { position: fixed; inset: 0; background: linear-gradient(90deg, rgba(10,14,20,.92) 0%, rgba(10,14,20,.78) 34%, rgba(10,14,20,.18) 68%, rgba(10,14,20,.05) 100%); }
  .w { position: fixed; left: 7vw; top: 50%; transform: translateY(-50%); width: min(620px, 46vw); animation: enter 1s ease both .2s; }
  @keyframes enter { from { opacity: 0; transform: translateY(calc(-50% + 12px)); } to { opacity: 1; transform: translateY(-50%); } }
  .eb { letter-spacing: .3em; text-transform: uppercase; font-size: 15px; color: #d9b46a; font-weight: 600; }
  .rule { width: 56px; height: 1px; background: #c9952b; margin: 22px 0; opacity: .8; }
  h1 { font-family: 'Cormorant Garamond', serif; font-weight: 500; font-size: 64px; line-height: 1.05; margin: 0; }
  h1 em { color: #d9b46a; font-style: italic; }
  .sub { margin-top: 20px; font-size: 20px; line-height: 1.55; color: #d6cfc2; }
</style></head><body><div class="bg"></div><div class="sh"></div>
<div class="w">${eyebrow ? `<div class="eb">${esc(eyebrow)}</div><div class="rule"></div>` : ''}<h1>${title}</h1>${sub ? `<div class="sub">${sub}</div>` : ''}</div>
<script>window.__at = () => {};</script></body></html>`;
}

/** The wordmark, presented: Ministry<b>OS</b>, one word (owner, 2026-12-17), over a quiet line. */
function brand({ sub = '' } = {}) {
  return page(`<div class="eb">We present</div><div class="rule"></div>
<div style="font-family: Manrope, sans-serif; font-weight: 600; font-size: 112px; letter-spacing: -.045em; line-height: 1;">Ministry<b style="font-weight: 800; color: #d9b46a;">OS</b></div>
${sub ? `<div class="sub" style="margin-top: 30px;">${sub}</div>` : ''}`);
}

module.exports = { slide, page, photo, brand };
