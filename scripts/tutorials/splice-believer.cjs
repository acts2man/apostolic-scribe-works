// Splices the remade Walk in Victory part (believer-victory) into "For every believer" (believer-deep), 2026-12-21.
//   node splice-believer.cjs   → out/believer-deep2 + audio/believer-deep2, then: node build.cjs believer-deep2
// Every other step keeps its original frames, Parker's original clips and the same music; only steps 16–18 of
// believer-deep (the Wall-era Victory part) are replaced by the five steps of believer-victory.
const fs = require('fs'); const path = require('path');
const OLD = 'believer-deep', NEW = 'believer-victory', OUTN = 'believer-deep2';
const out = (n) => path.join(__dirname, 'out', n), aud = (n) => path.join(__dirname, 'audio', n);
const o = JSON.parse(fs.readFileSync(path.join(out(OLD), 'timeline.json'), 'utf8'));
const n = JSON.parse(fs.readFileSync(path.join(out(NEW), 'timeline.json'), 'utf8'));
const FIRST_OLD = 15, CLOSE_OLD = 18;                       // 0-based: old steps 16–18 are replaced; 19 (the close) stays
const cutA = o.timeline[FIRST_OLD].start, cutB = o.timeline[CLOSE_OLD].start;
const n0 = Math.max(0, n.timeline[0].start - 0.35), n1 = n.timeline[n.timeline.length - 1].end;
const L = n1 - n0, shift = cutA + L - cutB;

fs.rmSync(out(OUTN), { recursive: true, force: true }); fs.mkdirSync(path.join(out(OUTN), 'frames'), { recursive: true });
fs.rmSync(aud(OUTN), { recursive: true, force: true }); fs.mkdirSync(aud(OUTN), { recursive: true });
const frames = []; let k = 0;
const take = (src, f, t) => { const name = String(k++).padStart(6, '0') + '.jpg'; fs.symlinkSync(path.join(out(src), 'frames', f.file), path.join(out(OUTN), 'frames', name)); frames.push({ file: name, t }); };
o.frames.filter((f) => f.t < cutA).forEach((f) => take(OLD, f, f.t));
n.frames.filter((f) => f.t >= n0 && f.t < n1).forEach((f) => take(NEW, f, cutA + f.t - n0));
o.frames.filter((f) => f.t >= cutB).forEach((f) => take(OLD, f, f.t + shift));

const timeline = []; const clip = (src, i, j) => fs.copyFileSync(path.join(aud(src), String(i + 1).padStart(2, '0') + '.wav'), path.join(aud(OUTN), String(j + 1).padStart(2, '0') + '.wav'));
o.timeline.slice(0, FIRST_OLD).forEach((s) => { timeline.push({ ...s, i: timeline.length }); if (s.say) clip(OLD, s.i, s.i); });
n.timeline.forEach((s, x) => { const j = timeline.length; timeline.push({ ...s, i: j, start: cutA + s.start - n0, end: cutA + s.end - n0 }); clip(NEW, x, j); });
o.timeline.slice(CLOSE_OLD).forEach((s) => { const j = timeline.length; timeline.push({ ...s, i: j, start: s.start + shift, end: s.end + shift }); if (s.say) clip(OLD, s.i, j); });
for (const c of ['card-start.jpg', 'card-end.jpg']) fs.copyFileSync(path.join(out(OLD), c), path.join(out(OUTN), c));
fs.writeFileSync(path.join(out(OUTN), 'timeline.json'), JSON.stringify({ end: o.end + shift, timeline, frames }, null, 1));
console.log(`spliced: ${o.end.toFixed(1)} s → ${(o.end + shift).toFixed(1)} s; Victory part ${(cutB - cutA).toFixed(1)} s → ${L.toFixed(1)} s; ${frames.length} frames`);
