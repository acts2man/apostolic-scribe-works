// The research step for the in-app cut (2026-12-21): preach-research with one line more, after the research is
// shown woven into the manuscript: "check every story and every fact" (owner: in the app tutorial, not the public
// video). The slide is laid over the builder (an iframe), so the manuscript on screen is not lost.
const fs = require('fs'); const path = require('path');
const PR = require('./preach-research.cjs');
const { slide } = require('./slides.cjs');
const V = [{ emotion: 'excited', speed: 1.1 }, { emotion: 'happy', speed: 1.08 }];
const VET = slide({ eyebrow: 'Your part', title: 'You stay <em>the minister.</em>', sub: 'Check every story and every fact before you preach it.' });
const overlay = (p, html) => p.evaluate((html) => { const f = document.createElement('iframe'); f.className = 'tut-slide'; f.srcdoc = html;
  Object.assign(f.style, { position: 'fixed', left: '0', top: '0', width: '100%', height: '100%', border: '0', zIndex: '2147483640', background: '#1a2332', opacity: '0', transition: 'opacity .6s ease' });
  document.body.appendChild(f); f.addEventListener('load', () => requestAnimationFrame(() => { f.style.opacity = '1'; })); }, html);
const unOverlay = (p) => p.evaluate(() => document.querySelectorAll('.tut-slide').forEach((f) => { f.style.opacity = '0'; setTimeout(() => f.remove(), 650); }));
const vet = { parts: ['And you stay the minister: check every story and every fact before you preach it.'], partVoice: V,
  say: 'And you stay the minister: check every story and every fact before you preach it.', caps: ['And you stay the minister: check every story and every fact before you preach it.'],
  act: async (T) => { await overlay(T.page, VET); await T.wait(3800); await unOverlay(T.page); await T.wait(700); await T.reveal('text=/What are you connected to|Look at where Jesus is/', 'center', 600); } };
const steps = [...PR.steps.slice(0, 8), vet, ...PR.steps.slice(8)];
module.exports = { ...PR, name: 'preach-research-app', steps, VET_AT: 8,
  lines: steps.map((s, i) => ({ id: String(i + 1), parts: s === vet ? s.parts : undefined, partVoice: s.partVoice })) };
