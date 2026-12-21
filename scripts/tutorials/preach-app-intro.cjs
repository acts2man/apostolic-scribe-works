// The opening of the in-app cut of "How Preach works" (2026-12-21): how-preach's first five steps, with the two
// lines that said "AI" reworded (in-app wording never says it) and the "generic AI" slide replaced.
const fs = require('fs'); const path = require('path');
const HP = require('./how-preach.cjs');
const { slide } = require('./slides.cjs');
const V = [{ emotion: 'excited', speed: 1.1 }, { emotion: 'happy', speed: 1.08 }];
const S = (parts, act) => ({ parts, partVoice: V, say: parts.join(' '), caps: parts, act });
const slides = { ...HP.slides, 'engineered-app': slide({ eyebrow: 'The team at MinistryOS', title: 'Not <em>one size fits all.</em>', sub: 'Hundreds of hours of engineering, so it studies one preacher: you.' }) };
const steps = [
  S(['If you preach, you’ve probably got real questions about letting any tool near your message.', 'And you should! So let’s start right there.'], HP.steps[0].act),
  HP.steps[1], HP.steps[2], HP.steps[3],
  S(['And this isn’t a one-size-fits-all writer.', 'Most writing tools write for everybody, and sound like nobody.', 'The team at MinistryOS has put hundreds of hours into engineering this to do one thing: study one preacher, you, and build in your voice.', 'Here’s how it works!'],
    async (T) => { await T.slide('engineered-app', 900); }),
];
module.exports = { ...HP, name: 'preach-app-intro', slides, steps, OLD_INDEX: [null, 1, 2, 3, null],
  lines: steps.map((s, i) => ({ id: String(i + 1), parts: s.parts, partVoice: s.partVoice })) };
