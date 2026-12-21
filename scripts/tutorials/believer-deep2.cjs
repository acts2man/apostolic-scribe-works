// "For every believer" with its Walk in Victory part remade (2026-12-21): believer-deep's steps 1–15 and its close,
// around believer-victory's five steps. Made by splice-believer.cjs; built with build.cjs and web.cjs like any other.
const old = require('./believer-deep.cjs');
const v = require('./believer-victory.cjs');
module.exports = { ...old, name: 'believer-deep2', steps: [...old.steps.slice(0, 15), ...v.steps, ...old.steps.slice(18)] };
