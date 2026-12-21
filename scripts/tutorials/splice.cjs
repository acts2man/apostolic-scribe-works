// Joins recorded segments of tutorials into one (2026-12-21): node splice.cjs <plan>.cjs
// A plan module exports { name, segments: [{ src, from, to }] }: the steps [from, to) of out/<src>, in order
// (to omitted = through the end of that recording). Frames are linked, Parker's clips and their sentence
// timings copied, and timeline.json written to out/<name>, ready for build.cjs <name> and web.cjs.
const fs = require('fs'); const path = require('path');
const plan = require('./' + process.argv[2] + '.cjs'); const OUTN = plan.name;
const out = (n) => path.join(__dirname, 'out', n), aud = (n) => path.join(__dirname, 'audio', n);
fs.rmSync(out(OUTN), { recursive: true, force: true }); fs.mkdirSync(path.join(out(OUTN), 'frames'), { recursive: true });
fs.rmSync(aud(OUTN), { recursive: true, force: true }); fs.mkdirSync(aud(OUTN), { recursive: true });
const frames = [], timeline = []; let k = 0, at = 0;
const nn = (i) => String(i + 1).padStart(2, '0');
plan.segments.forEach(({ src, from = 0, to }, si) => {
  const t = JSON.parse(fs.readFileSync(path.join(out(src), 'timeline.json'), 'utf8'));
  const a = from === 0 && si > 0 ? Math.max(0, t.timeline[0].start - 0.35) : (from === 0 ? 0 : t.timeline[from].start);
  const b = to == null || to >= t.timeline.length ? t.end : t.timeline[to].start;
  t.frames.filter((f) => f.t >= a && f.t < b).forEach((f) => { const name = String(k++).padStart(6, '0') + '.jpg';
    fs.symlinkSync(path.join(out(src), 'frames', f.file), path.join(out(OUTN), 'frames', name)); frames.push({ file: name, t: at + f.t - a }); });
  t.timeline.slice(from, to == null ? undefined : to).forEach((s) => { const j = timeline.length;
    timeline.push({ ...s, i: j, start: at + s.start - a, end: at + s.end - a });
    for (const ext of ['wav', 'json']) { const f = path.join(aud(src), nn(s.i) + '.' + ext); if (s.say && fs.existsSync(f)) fs.copyFileSync(f, path.join(aud(OUTN), nn(j) + '.' + ext)); } });
  at += b - a;
});
for (const c of ['card-start.jpg', 'card-end.jpg']) fs.copyFileSync(path.join(out(plan.segments[0].src), c), path.join(out(OUTN), c));
fs.writeFileSync(path.join(out(OUTN), 'timeline.json'), JSON.stringify({ end: at, timeline, frames }, null, 1));
console.log(`${OUTN}: ${at.toFixed(1)} s, ${timeline.length} steps, ${frames.length} frames`);
