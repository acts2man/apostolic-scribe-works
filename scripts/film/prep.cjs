// Gathers what the film needs into public/ and writes src/manifest.json (the scene timeline):
//   node prep.cjs        (after voice.cjs film and record.cjs film-app in scripts/tutorials)
const fs = require('fs'); const path = require('path'); const { execFileSync } = require('child_process');
const T = path.join(__dirname, '..', 'tutorials');
const film = require(path.join(T, 'film.cjs'));
const FPS = 30;
const dur = (f) => +execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).toString().trim();
const mk = (d) => fs.mkdirSync(path.join(__dirname, 'public', d), { recursive: true });
['voice', 'clips', 'img'].forEach(mk);

// photographs (the site's own)
const IMG = ['open-word.jpg', 'timeline-1455.jpg', 'timeline-1611.jpg', 'timeline-1737.jpg', 'timeline-1890.jpg', 'timeline-1908.jpg', 'timeline-1980s.jpg', 'timeline-2008.jpg', 'timeline-today.jpg', 'victory-soldier.jpg'];
for (const f of IMG) fs.copyFileSync(path.join(__dirname, '..', '..', 'src', 'assets', 'site', f), path.join(__dirname, 'public', 'img', f));

// the app recording → one constant-rate clip; its steps' boundaries cut it into the app scenes
const out = path.join(T, 'out', 'film-app'); const tl = JSON.parse(fs.readFileSync(path.join(out, 'timeline.json'), 'utf8'));
const clip = path.join(__dirname, 'public', 'clips', 'app.mp4');
if (!fs.existsSync(clip) || process.argv.includes('--clip')) {
  const fr = tl.frames; const lines = ['ffconcat version 1.0'];
  fr.forEach((x, i) => { lines.push(`file '${path.join(out, 'frames', x.file)}'`); lines.push(`duration ${((i + 1 < fr.length ? fr[i + 1].t : tl.end) - x.t).toFixed(4)}`); });
  lines.push(`file '${path.join(out, 'frames', fr[fr.length - 1].file)}'`);
  fs.writeFileSync(path.join(out, 'film.ffconcat'), lines.join('\n'));
  execFileSync('ffmpeg', ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', path.join(out, 'film.ffconcat'), '-vf', 'fps=30,format=yuv420p', '-c:v', 'libx264', '-preset', 'medium', '-crf', '16', clip]);
}

// the scenes
const LEAD = { open: 0.4 }, TAIL = { present: 8.5, rapid: 0.4, era2008: 0.4 };
let appI = 0; let at = 0; const scenes = [];
film.lines.forEach((l, i) => {
  if (l.cut) return;  // a line cut from the film keeps its number, so the audio files keep theirs
  const n = String(i + 1).padStart(2, '0'); fs.copyFileSync(path.join(T, 'audio', 'film', n + '.wav'), path.join(__dirname, 'public', 'voice', n + '.wav'));
  const v = dur(path.join(T, 'audio', 'film', n + '.wav'));
  let lead, len, clipFrom;
  if (l.kind === 'app') { const st = tl.timeline[appI++]; lead = 0; len = st.end - st.start; clipFrom = st.start; }
  else { lead = LEAD[l.id] ?? 0.45; len = lead + v + (TAIL[l.id] ?? 0.75); }
  const s = { id: l.id, kind: l.kind, say: l.say, voiceFile: `voice/${n}.wav`, lead: Math.round(lead * FPS), voice: Math.round(v * FPS), dur: Math.round(len * FPS), from: at, ...(clipFrom != null ? { clipFrom } : {}) };
  scenes.push(s); at += s.dur;
});
fs.writeFileSync(path.join(__dirname, 'src', 'manifest.json'), JSON.stringify({ fps: FPS, total: at, scenes }, null, 1));
// captions: each line while it is spoken
const ts = (f) => { const t = f / FPS; const h = Math.floor(t / 3600), m = Math.floor(t / 60) % 60, s = (t % 60); return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${s.toFixed(3).padStart(6, '0').replace('.', ',')}`; };
fs.mkdirSync(path.join(__dirname, 'out'), { recursive: true });
fs.writeFileSync(path.join(__dirname, 'out', 'film.srt'), scenes.map((s, i) => `${i + 1}\n${ts(s.from + s.lead)} --> ${ts(s.from + s.lead + s.voice)}\n${s.say}\n`).join('\n'));
console.log(`${scenes.length} scenes, ${(at / FPS).toFixed(1)} s`);
