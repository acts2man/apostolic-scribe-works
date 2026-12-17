// After `node render.mjs Film out/film.mp4`: lay the music bed under the voice, write captions, make the web copy.
//   node finish.cjs            → out/film-final.mp4, out/film.vtt, ../../public/video/what-is-ministryos.{mp4,vtt} + poster
// Voice −16 LUFS, music bed −37 LUFS and ducked under the voice (as scripts/tutorials/build.cjs does).
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const here = __dirname, out = path.join(here, 'out'), web = path.join(here, '../../public/video');
const lib = JSON.parse(fs.readFileSync(path.join(here, '../tutorials/music/library.json'), 'utf8'));
const m = JSON.parse(fs.readFileSync(path.join(here, 'src/manifest.json'), 'utf8'));
const NAME = 'what-is-ministryos';
const ff = (args) => execFileSync('ffmpeg', ['-v', 'error', '-y', ...args], { stdio: 'inherit' });
// PREVIEW=out/part.mp4 mixes just that render (from the film's start) into out/preview.mp4, nothing else.
const SRC = process.env.PREVIEW ? path.resolve(process.env.PREVIEW) : path.join(out, 'film.mp4');
const dur = Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', SRC]).toString());

// 1 · music (owner, 2026-12-17, third round): simple drums-and-bass beds with no melody on top, a different one for
//     each section of the film, changing where the section changes; one steady level under the narration, NO ducking
//     ("just keep it and lower the music"); when Parker finishes, the music rises as the logo comes in, then fades.
const fps = 30, sc = m.scenes, at = (id) => sc.find((s) => s.id === id);
const M = (k) => path.join(here, '../tutorials/music', lib.tracks[k].file);
const LEVEL = -33;                                   // LUFS for every bed: about 17 dB under the voice (−16)
// [first scene of the section, track, seconds to skip at the track's start (a quiet intro)]
const SECTIONS = [['open', 'open-a', 0], ['notfirst', 'road-b', 24], ['allinone', 'demo-b', 6], ['arcs', 'link-b', 6], ['built', 'built-a', 0], ['rapid', 'close-a', null]];
const X = 1.5;                                       // crossfade at each change of section
const pres = at('present'), VEND = (pres.from + pres.lead + pres.voice) / fps;
// A preview can start later in the film: PREVIEW_FROM = its first second in film time (the render must start there too).
const T0 = Number(process.env.PREVIEW_FROM || 0), FEND = T0 + dur, FULL = m.total / fps;
const segs = SECTIONS.map(([id, k, skip], i) => {
  const start = at(id).from / fps, end = i + 1 < SECTIONS.length ? at(SECTIONS[i + 1][0]).from / fps : FULL;
  const a0 = Math.max(0, start - X / 2), b0 = Math.min(FULL, end + X / 2);
  // the close: line the track up so its fullest stretch (about 48–56 s in) is playing when the logo lands
  const off0 = skip == null ? Math.max(0, Math.min(lib.tracks[k].seconds - (b0 - a0), 56 - (VEND + 3 - a0))) : skip;
  if (off0 + (b0 - a0) > lib.tracks[k].seconds) console.warn(`music: ${k} is ${(off0 + b0 - a0 - lib.tracks[k].seconds).toFixed(1)} s short for its section; it loops`);
  const a = Math.max(T0, a0), b = Math.min(FEND, b0);
  if (b <= a) return null;
  return [k, a - T0, off0 + (a - a0), b - a, a > a0 ? 0 : i ? X : 0.5, b < b0 ? 0 : i + 1 < SECTIONS.length ? X : 0];
}).filter(Boolean);
const ins = [], parts = [];
segs.forEach(([k, start, off, L, fi, fo], i) => {
  ins.push('-stream_loop', '-1', '-i', M(k));
  parts.push(`[${i + 1}:a]atrim=${off.toFixed(3)}:${(off + L).toFixed(3)},asetpts=PTS-STARTPTS,aresample=48000,aformat=channel_layouts=stereo,` +
    `loudnorm=I=${LEVEL}:TP=-12:LRA=7,aresample=48000` + (fi ? `,afade=t=in:d=${fi}` : '') + (fo ? `,afade=t=out:st=${(L - fo).toFixed(3)}:d=${fo}` : '') +
    `,adelay=${Math.round(start * 1000)}|${Math.round(start * 1000)}[m${i}]`);
});
const T = dur.toFixed(3);
const swellAt = VEND + 0.2 - T0;
ff(['-i', SRC, ...ins, '-filter_complex',
  `[0:a]aresample=48000,aformat=channel_layouts=stereo,loudnorm=I=-16:TP=-2:LRA=11,aresample=48000[v1];` + parts.join(';') + ';' +
  `${segs.map((_, i) => `[m${i}]`).join('')}amix=inputs=${segs.length}:normalize=0:duration=longest,atrim=0:${T},` +
  `volume=eval=frame:volume='if(lt(t,${swellAt.toFixed(2)}),1,1+1.8*min(1,(t-${swellAt.toFixed(2)})/1.6))',` +
  `afade=t=out:st=${(dur - 4.5).toFixed(3)}:d=4.5[bed];` +
  `[v1][bed]amix=inputs=2:normalize=0,alimiter=limit=0.89:level=false,aresample=48000[aout]`,
  '-map', '0:v', '-map', '[aout]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-t', T, process.env.PREVIEW ? path.join(out, 'preview.mp4') : path.join(out, 'film-final.mp4')]);
if (process.env.PREVIEW) { console.log('preview:', path.join(out, 'preview.mp4')); process.exit(0); }
console.log('music:', segs.map(([k, st, off, L]) => `${k} @${st.toFixed(1)}s (+${off.toFixed(1)}) ${L.toFixed(1)}s`).join(' · '));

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
