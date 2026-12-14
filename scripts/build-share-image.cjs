// The share card (1200x630): the site's ink band, the gold flame, the name and promise,
// Set CHROME=<path to a Chromium> to use a browser other than Playwright's own download.
// over the homepage's real arcs — the 1,000 strongest chapter-to-chapter cross-reference links.
const { chromium } = require('playwright'); const fs = require('fs');
const LOGO = 'data:image/webp;base64,' + fs.readFileSync('src/assets/flame-logo.webp').toString('base64');
// Run from the repo root: node scripts/build-share-image.cjs  → writes og-image.jpg here; copy it to public/.
const PAIRS = fs.readFileSync('src/data/crossRefArcs.ts', 'utf8').match(/ARC_PAIRS = "([^"]+)"/)[1].split(' ').map(Number);
(async () => {
  const b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {}); const p = await b.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
  await p.setContent(`<!doctype html><html><head>
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;1,500&family=Manrope:wght@500;600;700&display=block">
  <style>
    html,body{margin:0;width:1200px;height:630px;overflow:hidden}
    body{background:radial-gradient(120% 90% at 50% 18%,#1f2935 0%,#121821 55%,#0b1016 100%);color:#efe7d6;font-family:Manrope,sans-serif;position:relative}
    canvas{position:absolute;inset:0}
    .glow{position:absolute;left:50%;top:150px;width:520px;height:360px;transform:translate(-50%,-50%);background:radial-gradient(closest-side,rgba(213,187,137,.22),rgba(213,187,137,0));}
    .c{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;padding-top:58px;text-align:center}
    .mark{width:92px;height:92px}
    h1{font-family:'Cormorant Garamond',serif;font-weight:600;font-size:96px;line-height:1;letter-spacing:-.01em;margin:14px 0 0;color:#f4ecdc}
    h1 b{font-weight:600;color:#d5bb89}
    .rule{width:64px;height:1px;background:#d5bb8999;margin:22px 0 20px}
    p{margin:0;font-size:29px;font-weight:600;letter-spacing:.005em;color:#e8dfcd}
    p i{font-family:'Cormorant Garamond',serif;font-style:italic;font-weight:500;font-size:33px;color:#d5bb89}
    .url{position:absolute;left:0;right:0;bottom:26px;text-align:center;font-size:15px;font-weight:700;letter-spacing:.26em;text-transform:uppercase;color:#d5bb89cc}
  </style></head><body>
  <canvas id="arcs" width="1200" height="630"></canvas>
  <div class="glow"></div>
  <div class="c">
    <img class="mark" src="${LOGO}">
    <h1>Ministry <b>OS</b></h1>
    <div class="rule"></div>
    <p>Study deeper. <i>Preach clearer.</i> Walk stronger.</p>
  </div>
  <div class="url">getministryos.com</div>
  <script>
    const pairs = ${JSON.stringify(PAIRS)}; const N = 1189;
    const g = document.getElementById('arcs').getContext('2d');
    const x0 = 70, x1 = 1130, base = 568, X = (i) => x0 + (x1 - x0) * i / (N - 1);
    // faint baseline: the Bible, Genesis 1 to Revelation 22
    g.strokeStyle = 'rgba(213,187,137,.22)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x0, base); g.lineTo(x1, base); g.stroke();
    pairs.slice().reverse().forEach((v, k) => {
      const rank = pairs.length - 1 - k; // 0 = strongest
      const lo = Math.floor(v / N), hi = v % N; const a = X(lo), c = X(hi), r = (c - a) / 2;
      const w = 1 - rank / pairs.length;
      g.strokeStyle = 'rgba(213,187,137,' + (0.05 + 0.22 * w * w).toFixed(3) + ')'; g.lineWidth = 0.6 + 0.9 * w;
      g.beginPath(); g.ellipse((a + c) / 2, base, r, Math.min(r * 0.62, 200), 0, Math.PI, 2 * Math.PI); g.stroke();
    });
  </script></body></html>`, { waitUntil: 'networkidle' });
  await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(500);
  const fonts = await p.evaluate(() => [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family + ' ' + f.weight + ' ' + f.style));
  console.log('fonts loaded:', [...new Set(fonts)].join(', '));
  await p.screenshot({ path: 'og-image.jpg', type: 'jpeg', quality: 92 }); await b.close();
  console.log('size', fs.statSync('og-image.jpg').size);
})();
