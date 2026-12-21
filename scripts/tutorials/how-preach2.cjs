// "How Preach works" with the research step (2026-12-21): how-preach's first 19 steps, then preach-research's.
// Made by splice-preach.cjs; built with build.cjs and web.cjs like any other.
const old = require('./how-preach.cjs');
const pr = require('./preach-research.cjs');
module.exports = { ...old, name: 'how-preach2', steps: [...old.steps.slice(0, 19), ...pr.steps] };
