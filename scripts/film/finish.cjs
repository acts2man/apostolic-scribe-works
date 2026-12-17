// After `node render.mjs Film out/film.mp4`: lay the music bed under the voice, write captions, make the web copy.
//   node finish.cjs            → out/film-final.mp4, out/film.vtt, ../../public/video/what-is-ministryos.{mp4,vtt} + poster
// Voice −16 LUFS, music bed −37 LUFS and ducked under the voice (as scripts/tutorials/build.cjs does).
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const here = __dirname, out = path.join(here, 'out'), web = path.join(here, '../../public/video');
const lib = JSON.parse(fs.readFileSync(path.join(here, '../tutorials/music/library.json'), 'utf8'));
const m = JSON.parse(fs.readFileSync(path.join(here, 'src/manifest.json'), 'utf8'));
const NAME = 'what-is-ministryos';
const ff = (args) => execFileSync('ffmpeg', ['-v', 'error', '-y', ...args], { stdio: 'inherit' });
const dur = Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', path.join(out, 'film.mp4')]).toString());

// 1 · music under the voice
const musicFile = path.join(here, '../tutorials/music', lib.tracks['mix-15-16-15'].file);
const T = dur.toFixed(3);
ff(['-i', path.join(out, 'film.mp4'), '-i', musicFile, '-filter_complex',
  `[0:a]aresample=48000,aformat=channel_layouts=stereo,loudnorm=I=-16:TP=-2:LRA=11,aresample=48000,asplit=2[v1][v2];` +
  `[1:a]aresample=48000,aformat=channel_layouts=stereo,loudnorm=I=-37:TP=-9:LRA=7,aresample=48000,atrim=0:${T},afade=t=in:st=0:d=2.5,afade=t=out:st=${(dur - 5).toFixed(3)}:d=5[mus];` +
  `[mus][v2]sidechaincompress=threshold=0.012:ratio=12:attack=40:release=900:makeup=1[bed];` +
  `[v1][bed]amix=inputs=2:normalize=0,alimiter=limit=0.89:level=false,aresample=48000[aout]`,
  '-map', '0:v', '-map', '[aout]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-t', T, path.join(out, 'film-final.mp4')]);

// 2 · captions: each narration line split into sentences (≤ ~110 characters a cue), timed by length
const ts = (s) => { const h = Math.floor(s / 3600), mi = Math.floor((s % 3600) / 60), se = (s % 60).toFixed(3).padStart(6, '0'); return `${h ? String(h).padStart(2, '0') + ':' : ''}${String(mi).padStart(2, '0')}:${se}`; };
let vtt = 'WEBVTT\n';
for (const s of m.scenes) {
  const start = (s.from + s.lead) / 30, len = s.voice / 30;
  const sentences = s.say.match(/[^.!?…]+[.!?…]+[”’"]?|[^.!?…]+$/g).map((x) => x.trim()).filter(Boolean);
  const cues = [];
  for (const x of sentences) { const last = cues[cues.length - 1]; if (last && (last + ' ' + x).length <= 110) cues[cues.length - 1] = last + ' ' + x; else cues.push(x); }
  const total = cues.reduce((a, c) => a + c.length, 0); let t = start;
  for (const c of cues) { const d = (c.length / total) * len; vtt += `\n${ts(t)} --> ${ts(t + d)}\n${c}\n`; t += d; }
}
fs.writeFileSync(path.join(out, 'film.vtt'), vtt);

// 3 · web copy (CRF 23, faststart), captions and poster (the wordmark from the last scene)
fs.mkdirSync(web, { recursive: true });
ff(['-i', path.join(out, 'film-final.mp4'), '-c:v', 'libx264', '-preset', 'slow', '-crf', '23', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', path.join(web, `${NAME}.mp4`)]);
fs.copyFileSync(path.join(out, 'film.vtt'), path.join(web, `${NAME}.vtt`));
const last = m.scenes[m.scenes.length - 1];
ff(['-ss', ((last.from + last.dur * 0.5) / 30).toFixed(2), '-i', path.join(out, 'film-final.mp4'), '-frames:v', '1', '-vf', 'scale=1280:-2', '-q:v', '4', path.join(web, `${NAME}-poster.jpg`)]);
console.log(`${NAME}: ${dur.toFixed(1)} s →`, fs.readdirSync(web).filter((f) => f.startsWith(NAME)).join(', '));
