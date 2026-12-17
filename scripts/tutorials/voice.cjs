// Makes Parker's narration, one clip per step: node voice.cjs guided [--only 3,7]
// Cartesia's key is added to each request by the session's network proxy (a saved network
// secret for api.cartesia.ai), so it never appears here; the header below is a placeholder. On your own
// computer, set CARTESIA_API_KEY in the environment instead (never in a file in the repo).
const fs = require('fs'); const path = require('path'); const { spawnSync } = require('child_process');
const tut = require('./' + (process.argv[2] || 'guided') + '.cjs');
const only = (process.argv.find((a) => a.startsWith('--only=')) || '').slice(7).split(',').filter(Boolean).map(Number);
const VOICE = '30894953-bcce-41fe-892c-15ce19c843ff'; // Parker
const AUD = path.join(__dirname, 'audio', tut.name); fs.mkdirSync(AUD, { recursive: true });
(async () => {
  for (let i = 0; i < tut.steps.length; i++) {
    // `speak` is how Parker should say the line, where it differs from the caption (`say`): MinistryOS as
    // "Ministry O.S.", a Greek word spelled the way it sounds.
    const say = tut.steps[i].speak || tut.steps[i].say; if (!say || (only.length && !only.includes(i + 1))) continue;
    // curl, not fetch: Node's fetch does not go through the session's network proxy.
    // With tut.voice.takes > 1, write several takes for pick-takes.py to choose from (takes/NN-tK.wav).
    // A step may override the tutorial's delivery: step.voice = { emotion, speed, takes }.
    const V = { ...(tut.voice || {}), ...(tut.steps[i].voice || {}) };
    const nTakes = V.takes || 1;
    for (let k = 1; k <= nTakes; k++) {
    const f = nTakes > 1 ? path.join(AUD, 'takes', String(i + 1).padStart(2, '0') + `-t${k}.wav`) : path.join(AUD, String(i + 1).padStart(2, '0') + '.wav');
    fs.mkdirSync(path.dirname(f), { recursive: true });
    // A tutorial may set Parker's delivery: tut.voice = { emotion, speed } → Cartesia's generation_config
    // (speed 0.6–1.5; an emotion Cartesia does not know is silently ignored, so test a new one first).
    const gc = (V.emotion || V.speed) ? { ...(V.emotion ? { emotion: V.emotion } : {}), ...(V.speed ? { speed: V.speed } : {}) } : null;
    const body = JSON.stringify({ model_id: 'sonic-latest', transcript: say, voice: { mode: 'id', id: VOICE }, language: 'en', output_format: { container: 'wav', encoding: 'pcm_s16le', sample_rate: 44100 }, ...(gc ? { generation_config: gc } : {}) });
    const r = spawnSync('curl', ['-sS', '-o', f, '-w', '%{http_code}', '-X', 'POST', 'https://api.cartesia.ai/tts/bytes',
      '-H', 'Cartesia-Version: 2025-04-16', '-H', `X-API-Key: ${process.env.CARTESIA_API_KEY || 'set-by-proxy'}`, '-H', 'Content-Type: application/json', '--data-binary', '@-'], { input: body });
    const code = r.stdout.toString().trim();
    if (code !== '200') { console.error(`step ${i + 1}: HTTP ${code} ${fs.existsSync(f) ? fs.readFileSync(f, 'utf8').slice(0, 300) : r.stderr.toString()}`); fs.rmSync(f, { force: true }); process.exit(1); }
    console.log(`step ${i + 1}: ${f}`);
    }
  }
  // Several takes: keep the most upbeat of each and tighten it (needs Python with librosa; TUT_PYTHON to choose).
  if ((tut.voice && tut.voice.takes) > 1 || tut.steps.some((st) => st.voice && st.voice.takes > 1)) require('child_process').execFileSync(process.env.TUT_PYTHON || 'python3', [path.join(__dirname, 'pick-takes.py'), AUD], { stdio: 'inherit' });
})();
