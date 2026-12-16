// "Pulpit Mode" — the in-depth walkthrough for the public site (How it works · Pulpit Mode), 2026-12-15, in
// the style of the other public videos. Public pages may say "AI".
// Claims checked against the code on 2026-12-15 (src/components/manuscript/PulpitMode.tsx, useVoiceFollow.ts):
//   - opened from the Preach editor ("Pulpit Mode" in ManuscriptEditor); full screen, the reading line across
//     the middle, the spoken sentence lit; 30px type on a phone, 40px elsewhere;
//   - voice-follow: the microphone is captured in short windows, transcribed (transcribe-audio) and matched as
//     runs of words against the manuscript; it never advances on its own in silence (silence gate + a run of 2+
//     words); a manual scroll or a skip re-anchors it, and it finds the preacher again in what is on screen;
//   - "Heard": the last words it transcribed; tap a word to jump; nudge up/down; arrow keys, Page and Space;
//     Esc exits;
//   - Reading settings: reading size 28–64, line spacing, sensitivity (how many words ahead it looks), hold
//     delay, lead offset, chunk size, Midnight or Sepia, Mirror (teleprompter glass).
// In the recording a fake microphone (pink noise) passes the silence gate and the stand-in answers
// transcribe-audio with the manuscript's own words, a few at a time, so the real follow engine moves the page.
const fs = require('fs'); const path = require('path'); const { execFileSync } = require('child_process');
const B = require('./standin/builder.cjs');
const { slide } = require('./slides.cjs');

const MIC = path.join(__dirname, 'out', 'pulpit-deep-mic.wav');
if (!fs.existsSync(MIC)) { fs.mkdirSync(path.dirname(MIC), { recursive: true }); execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', 'anoisesrc=color=pink:amplitude=0.25:duration=30', '-ar', '48000', '-ac', '1', MIC]); }

// What the "preacher" says: the manuscript's own words, read from the screen once Pulpit Mode is open.
const FEED = { words: [], pos: 0, on: false, per: 4 };
const readWords = async (T) => { FEED.words = (await T.page.locator('.mx-pl-text').innerText()).split(/\s+/).filter(Boolean); };
const startAt = (phrase) => { const w = phrase.toLowerCase().split(' '); const i = FEED.words.findIndex((_, k) => w.every((x, j) => (FEED.words[k + j] || '').toLowerCase().replace(/[^a-z']/g, '') === x)); FEED.pos = Math.max(0, i); };

async function setup(ctx) {
  await B.setupBuilder(ctx, {
    sessions: [B.sessionRow(B.workPayload())],
    fn: {
      'transcribe-audio': () => {
        if (!FEED.on || FEED.pos >= FEED.words.length) return { transcript: '', noSpeech: true };
        const text = FEED.words.slice(FEED.pos, FEED.pos + FEED.per).join(' '); FEED.pos += FEED.per;
        return { transcript: text };
      },
    },
  });
}

const slides = {
  open: slide({ eyebrow: 'Ministry OS · Preach', title: 'Pulpit <em>Mode.</em>', sub: 'Preach the message. Never hunt for your place.' }),
  close: slide({ eyebrow: 'Ministry OS · Pulpit Mode', title: 'Eyes up. <em>Preach it.</em>', sub: 'It follows your voice, holds when you stop, and finds you when you skip ahead.' }),
};

const steps = [
  { say: 'You’ve built the message. Now it’s time to preach it! Pulpit Mode turns your manuscript into a calm, clear page that’s made for the pulpit, on a laptop, a tablet, or a phone.',
    voice: { takes: 6 },
    act: async (T) => { await T.wait(1200); } },
  { say: 'Open your finished message in the Preach editor, where you can format it the way you like to read it. Then, choose Pulpit Mode.',
    voice: { takes: 5 },
    act: async (T) => { await T.goto('/message-builder', 2600); await T.click('role=button[name=/^Preach$/] >> nth=0'); await T.wait(1100); await T.hover('.mos-preach button[aria-label="Bold"]'); await T.wait(300); await T.click('.mos-preach button[aria-label="Pulpit Mode"]'); await T.wait(600); await readWords(T); } },
  { say: 'All that’s left is the Word you’re preaching: large, clear type, and a reading line across the middle of the screen, right at eye level.',
    act: async (T) => { await T.hover('.mx-pl-line'); await T.wait(1500); await T.click('.mx-pl-text >> text=/Look at where Jesus is/'); await T.wait(800); } },
  { say: 'Now tap the microphone, and start preaching. It listens, and moves down the page with you. The line you’re on stays lit, so your eyes always land in the right place.',
    act: async (T) => { startAt('look at where jesus'); FEED.on = true; await T.click('button[aria-label="Start voice-follow"]'); await T.wait(1500); await T.hover('.mx-pl-status'); } },
  { say: 'Down at the bottom, it shows you what it just heard, so you always know it’s right there with you!',
    voice: { takes: 6 },
    act: async (T) => { await T.wait(1200); await T.hover('.mx-pl-cap'); } },
  { say: 'When you stop to make a point, tell a story, or wait on the Lord, it holds your place. It never runs ahead on its own!',
    voice: { takes: 6 },  // reworded: the line started on a breathy "S"
    act: async (T) => { FEED.on = false; await T.wait(1200); await T.hover('.mx-pl-status'); } },
  { say: 'And when you leave the manuscript and jump ahead, as every preacher does, just keep preaching. It finds where you are, and follows from there!',
    act: async (T) => { await T.hover('.mx-pl-text >> text=/Every man at that table/'); for (let i = 0; i < 6; i++) { await T.page.mouse.wheel(0, 260); await T.wait(170); } await T.wait(700); startAt('this is the law of the vine'); FEED.on = true; await T.wait(3200); await T.hover('.mx-pl-status'); } },
  { say: 'You’re always in control. Tap any word to jump straight to it, nudge the page up or down, or use the arrow keys.',
    act: async (T) => { FEED.on = false; await T.click('.mx-pl-text >> text=/You cannot strain your way/'); await T.wait(900); await T.click('button[aria-label="Nudge down"]'); await T.wait(600); await T.click('button[aria-label="Nudge up"]'); await T.wait(500); } },
  { say: 'And make the page your own: the size of the type, the space between the lines, how far ahead it listens, a midnight or a sepia page, and even a mirrored view for teleprompter glass.',
    act: async (T) => { await T.click('button[aria-label="Reading settings"]'); await T.wait(700); await T.hover('input[aria-label="Reading size"]'); const s = T.page.locator('input[aria-label="Reading size"]'); for (const v of [44, 48, 52]) { await s.evaluate((el, v) => { const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; set.call(el, String(v)); el.dispatchEvent(new Event('input', { bubbles: true })); }, v); await T.wait(260); } await T.hover('input[aria-label="Line spacing"]'); await T.wait(500); await T.hover('input[aria-label="Sensitivity"]'); await T.wait(500); await T.click('.mx-pl-set button:text-is("Sepia")'); await T.wait(900); await T.click('.mx-pl-set .mx-r2:has-text("Mirror") button:text-is("On")'); await T.wait(1100); await T.click('.mx-pl-set .mx-r2:has-text("Mirror") button:text-is("Off")'); await T.wait(400); } },
  { say: 'And when the message is preached, one tap takes you right back to your manuscript!',
    voice: { takes: 6 },
    act: async (T) => { await T.click('button[aria-label="Reading settings"]'); await T.wait(400); await T.click('button[aria-label="Exit Pulpit Mode"]'); await T.wait(1000); } },
  { say: 'So you can keep your eyes up, and your heart on the people in front of you. Pulpit Mode comes with the Message Builder, in the Minister plan. Eyes up, and preach it!',
    voice: { takes: 6 },
    act: async (T) => { await T.slide('close', 900); } },
];

module.exports = {
  name: 'pulpit-deep', path: '/__slide/open', harness: 'base', music: 'lofi-11',
  launch: { args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--use-file-for-fake-audio-capture=' + MIC] },
  voice: { emotion: 'excited', speed: 1.1, takes: 3 },
  title: { eyebrow: 'Ministry OS · Preach', title: 'Pulpit Mode', sub: 'Preach the message. Never hunt for your place.' },
  end: { eyebrow: 'Ministry OS', title: 'Preach it from Pulpit Mode', sub: 'with the Minister plan — at getministryos.com' },
  setup, slides, steps,
};
