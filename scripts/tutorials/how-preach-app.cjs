// The in-app cut of "How Preach works" with the research step (2026-12-21), for Message Builder → Getting started.
// Spliced by `node splice.cjs how-preach-app` from three recordings: preach-app-intro (the opening, no "AI"),
// how-preach (its steps 6–19, as recorded) and preach-research-app (the research step and the rest).
const HP = require('./how-preach.cjs'), A = require('./preach-app-intro.cjs'), R = require('./preach-research-app.cjs');
module.exports = { ...HP, name: 'how-preach-app', steps: [...A.steps, ...HP.steps.slice(5, 19), ...R.steps],
  segments: [{ src: 'preach-app-intro' }, { src: 'how-preach', from: 5, to: 19 }, { src: 'preach-research-app' }] };
