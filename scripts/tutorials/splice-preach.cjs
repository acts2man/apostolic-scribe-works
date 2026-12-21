// Splices the research step (preach-research) into "How Preach works" (how-preach), 2026-12-21.
//   node splice-preach.cjs   → out/how-preach2 + audio/how-preach2, then: node build.cjs how-preach2
// how-preach keeps its first 19 steps (frames, Parker's clips) exactly as recorded; from "Then it builds the
// message" on, the picture and the new research lines come from preach-research, which re-recorded those steps
// with how-preach's own clips. The music is laid again over the whole video by build.cjs, as before.
const fs = require('fs'); const path = require('path');
const OLD = 'how-preach', NEW = 'preach-research', OUTN = 'how-preach2', KEEP = 19;
const out = (n) => path.join(__dirname, 'out', n), aud = (n) => path.join(__dirname, 'audio', n);
const o = JSON.parse(fs.readFileSync(path.join(out(OLD), 'timeline.json'), 'utf8'));
const n = JSON.parse(fs.readFileSync(path.join(out(NEW), 'timeline.json'), 'utf8'));
const cutA = o.timeline[KEEP].start, n0 = Math.max(0, n.timeline[0].start - 0.35);
fs.rmSync(out(OUTN), { recursive: true, force: true }); fs.mkdirSync(path.join(out(OUTN), 'frames'), { recursive: true });
fs.rmSync(aud(OUTN), { recursive: true, force: true }); fs.mkdirSync(aud(OUTN), { recursive: true });
const frames = []; let k = 0;
const take = (src, f, t) => { const name = String(k++).padStart(6, '0') + '.jpg'; fs.symlinkSync(path.join(out(src), 'frames', f.file), path.join(out(OUTN), 'frames', name)); frames.push({ file: name, t }); };
o.frames.filter((f) => f.t < cutA).forEach((f) => take(OLD, f, f.t));
n.frames.filter((f) => f.t >= n0).forEach((f) => take(NEW, f, cutA + f.t - n0));
const timeline = []; const clip = (src, i, j) => fs.copyFileSync(path.join(aud(src), String(i + 1).padStart(2, '0') + '.wav'), path.join(aud(OUTN), String(j + 1).padStart(2, '0') + '.wav'));
const json = (src, i, j) => { const f = path.join(aud(src), String(i + 1).padStart(2, '0') + '.json'); if (fs.existsSync(f)) fs.copyFileSync(f, path.join(aud(OUTN), String(j + 1).padStart(2, '0') + '.json')); };
o.timeline.slice(0, KEEP).forEach((s) => { timeline.push({ ...s, i: timeline.length }); if (s.say) clip(OLD, s.i, s.i); });
n.timeline.forEach((s, x) => { const j = timeline.length; timeline.push({ ...s, i: j, start: cutA + s.start - n0, end: cutA + s.end - n0 }); if (s.say) { clip(NEW, x, j); json(NEW, x, j); } });
for (const c of ['card-start.jpg', 'card-end.jpg']) fs.copyFileSync(path.join(out(OLD), c), path.join(out(OUTN), c));
const end = cutA + n.end - n0;
fs.writeFileSync(path.join(out(OUTN), 'timeline.json'), JSON.stringify({ end, timeline, frames }, null, 1));
console.log(`spliced: ${o.end.toFixed(1)} s → ${end.toFixed(1)} s; ${frames.length} frames`);
