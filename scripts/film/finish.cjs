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

// 1 · music under the voice (owner, 2026-12-17): a calm track only under the opening, then upbeat music with a beat
//     all the way through, a lift into the finale track at the rapid-fire close, and no ducking once Parker has
//     finished: the music swells as the logo comes in, then fades. Ducking is light, so the music stays audible.
const fps = 30, at = (id) => m.scenes.find((s) => s.id === id);
const S = at('surface').from / fps, R = at('rapid').from / fps;
const pres = at('present'), VEND = (pres.from + pres.lead + pres.voice) / fps;
const M = (k) => path.join(here, '../tutorials/music', lib.tracks[k].file);
const len = (k) => lib.tracks[k].seconds;
// [track, start in the film, offset into the track, length, fade in, fade out]
const segs = [];
segs.push(['lofi-15', 0, 0, S + 1.5, 0, 3]);                  // the calm one, under the opening only
// then the owner's style (2026-12-17, his sample was lofi-04): felt piano hook, swung drums and shaker, deep bass
let t = S - 1.5;
segs.push(['groove-23', t, 18, len('groove-23') - 18 - 6, 3, 4]); t += len('groove-23') - 18 - 6 - 4;   // skip its quiet intro and fade-out
segs.push(['groove-21', t, 10, len('groove-21') - 10 - 8, 4, 4]); t += len('groove-21') - 10 - 8 - 4;
segs.push(['groove-22', t, 18, R + 1 - t, 4, 2.5]);
const FIN = R - 1, finLen = dur - FIN;
segs.push(['finale-24', FIN, Math.max(0, 58 - finLen), finLen, 2, 0]);  // the track is fullest from 40 to 58 s: the logo and the swell land there (its own fade-out after 60 s is not used)
if (segs[3][3] <= 0 || segs[3][3] > len('groove-22') - 18) throw new Error('the beds do not fit the film: change the tracks');
const ins = [], parts = [];
segs.forEach(([k, start, off, L, fi, fo], i) => {
  ins.push('-i', M(k));
  parts.push(`[${i + 1}:a]atrim=${off.toFixed(3)}:${(off + L).toFixed(3)},asetpts=PTS-STARTPTS,aresample=48000,aformat=channel_layouts=stereo,` +
    `loudnorm=I=${k === 'lofi-15' ? -28 : -26}:TP=-5:LRA=9,aresample=48000` + (fi ? `,afade=t=in:d=${fi}` : '') + (fo ? `,afade=t=out:st=${(L - fo).toFixed(3)}:d=${fo}` : '') +
    `,adelay=${Math.round(start * 1000)}|${Math.round(start * 1000)}[m${i}]`);
});
const T = dur.toFixed(3);
const swellAt = VEND + 0.2;
ff(['-i', path.join(out, 'film.mp4'), ...ins, '-filter_complex',
  `[0:a]aresample=48000,aformat=channel_layouts=stereo,loudnorm=I=-16:TP=-2:LRA=11,aresample=48000,asplit=2[v1][v2];` + parts.join(';') + ';' +
  `${segs.map((_, i) => `[m${i}]`).join('')}amix=inputs=${segs.length}:normalize=0:duration=longest,atrim=0:${T},` +
  `volume=eval=frame:volume='if(lt(t,${swellAt.toFixed(2)}),1,1+1.0*min(1,(t-${swellAt.toFixed(2)})/1.6))',` +
  `afade=t=out:st=${(dur - 4.5).toFixed(3)}:d=4.5[mus];` +
  `[mus][v2]sidechaincompress=threshold=0.04:ratio=2.5:attack=60:release=700:makeup=1[bed];` +
  `[v1][bed]amix=inputs=2:normalize=0,alimiter=limit=0.89:level=false,aresample=48000[aout]`,
  '-map', '0:v', '-map', '[aout]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-t', T, path.join(out, 'film-final.mp4')]);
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
