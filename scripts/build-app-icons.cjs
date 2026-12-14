// Draws the Ministry OS app icon from the site's own flame logo at every size needed.
// Set CHROME=<path to a Chromium> to use a browser other than Playwright's own download.
// Run from the repo root with Playwright available: node scripts/build-app-icons.cjs (writes out-*.png and out-favicon.ico into the current folder; copy them into public/ without the out- prefix).
const { chromium } = require('playwright'); const fs = require('fs');
const LOGO = 'data:image/webp;base64,' + fs.readFileSync('src/assets/flame-logo.webp').toString('base64');
// kind: "tile" = rounded tile on transparent (browser tab); "full" = square edge to edge (iOS, Android "any");
// "mask" = full bleed with the flame inside the 80% safe circle (Android adaptive icons).
const JOBS = [
  ['favicon-16.png', 16, 'tile', 0.88], ['favicon-32.png', 32, 'tile', 0.8], ['favicon-48.png', 48, 'tile', 0.70],
  ['apple-touch-icon.png', 180, 'full', 0.62], ['icon-192.png', 192, 'full', 0.62], ['icon-512.png', 512, 'full', 0.62],
  ['icon-maskable-512.png', 512, 'mask', 0.50], ['preview-1024.png', 1024, 'full', 0.62],
];
(async () => {
  const b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {}); const p = await b.newPage();
  await p.setContent(`<img id="logo" src="${LOGO}">`); await p.waitForFunction(() => document.getElementById('logo').complete);
  for (const [name, size, kind, scale] of JOBS) {
    const data = await p.evaluate(({ size, kind, scale }) => {
      const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d');
      const r = kind === 'tile' ? size * 0.22 : 0;
      g.beginPath(); g.roundRect(0, 0, size, size, r); g.clip();
      const bg = g.createLinearGradient(0, 0, size * 0.55, size); bg.addColorStop(0, '#1d2632'); bg.addColorStop(1, '#0c1117');
      g.fillStyle = bg; g.fillRect(0, 0, size, size);
      if (size >= 48) { // lamplight behind the flame
        const glow = g.createRadialGradient(size / 2, size * 0.6, 0, size / 2, size * 0.6, size * 0.48);
        glow.addColorStop(0, 'rgba(213,187,137,0.26)'); glow.addColorStop(1, 'rgba(213,187,137,0)');
        g.fillStyle = glow; g.fillRect(0, 0, size, size);
      }
      const img = document.getElementById('logo'); const s = size * scale;
      g.imageSmoothingQuality = 'high'; g.drawImage(img, (size - s) / 2, (size - s) / 2 + size * 0.01, s, s);
      if (kind === 'tile' && size >= 32) { g.strokeStyle = 'rgba(213,187,137,0.28)'; g.lineWidth = Math.max(1, size / 32); g.beginPath(); g.roundRect(g.lineWidth / 2, g.lineWidth / 2, size - g.lineWidth, size - g.lineWidth, r); g.stroke(); }
      return c.toDataURL('image/png');
    }, { size, kind, scale });
    fs.writeFileSync('out-' + name, Buffer.from(data.split(',')[1], 'base64'));
  }
  // An .ico holding the 16, 32 and 48 PNGs (the ICO format allows PNG entries).
  const imgs = [16, 32, 48].map((s) => [s, fs.readFileSync(`out-favicon-${s}.png`)]);
  const head = Buffer.alloc(6); head.writeUInt16LE(0, 0); head.writeUInt16LE(1, 2); head.writeUInt16LE(imgs.length, 4);
  let off = 6 + 16 * imgs.length; const dir = [];
  for (const [s, buf] of imgs) { const e = Buffer.alloc(16); e.writeUInt8(s, 0); e.writeUInt8(s, 1); e.writeUInt8(0, 2); e.writeUInt8(0, 3); e.writeUInt16LE(1, 4); e.writeUInt16LE(32, 6); e.writeUInt32LE(buf.length, 8); e.writeUInt32LE(off, 12); off += buf.length; dir.push(e); }
  fs.writeFileSync('out-favicon.ico', Buffer.concat([head, ...dir, ...imgs.map((x) => x[1])]));
  // A contact sheet: every size, on light and dark, plus the phone home-screen mask shapes.
  const f = (n) => 'data:image/png;base64,' + fs.readFileSync('out-' + n).toString('base64');
  await p.setViewportSize({ width: 1100, height: 520 });
  await p.setContent(`<body style="margin:0;font:12px system-ui;display:grid;grid-template-columns:1fr 1fr;height:100vh">
   ${['#f3f1ec', '#15181d'].map((bg) => `<div style="background:${bg};display:flex;flex-wrap:wrap;align-items:center;gap:22px;padding:24px">
     <img src="${f('favicon-16.png')}" width=16><img src="${f('favicon-32.png')}" width=32><img src="${f('favicon-48.png')}" width=48>
     <img src="${f('apple-touch-icon.png')}" width=120 style="border-radius:27px">
     <img src="${f('icon-maskable-512.png')}" width=120 style="border-radius:50%">
     <img src="${f('icon-512.png')}" width=180 style="border-radius:40px"></div>`).join('')}</body>`);
  await p.waitForTimeout(300); await p.screenshot({ path: 'out-sheet.png' });
  await b.close(); console.log(fs.readdirSync('.').filter((x) => x.startsWith('out-')).map((x) => x + ' ' + fs.statSync(x).size).join('\n'));
})();
