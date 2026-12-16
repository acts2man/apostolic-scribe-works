// The Study Engine video for inside the app (Study → Getting started), 2026-12-16. The same video as
// study-deep (the public one), with line 2 reworded: in-app wording never says "AI" (CLAUDE.md, Design
// System). Everything else, including the claims checked in study-deep.cjs, is shared.
const base = require('./study-deep.cjs');
const steps = base.steps.map((s, i) => (i === 1
  ? { ...s, voice: { takes: 9 }, say: 'Now, maybe you’re wondering: can I trust what it writes? Absolutely! It writes your study for you, but it never writes from memory.' }
  : s));
module.exports = { ...base, name: 'study-deep-app', steps };
