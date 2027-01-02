// "Build Your Own Bible Study": lesson 4 of the MinistryOS course for the owner's Skool community (2027-01-02).
// The words are the owner's approved script, as written ("The script for lesson 4" in the course doc), with its
// table of what is on screen. Recorded from the stand-in; the finished lesson is the app's own Joseph sample.
// Claims checked against the code on 2027-01-02:
//   - starts: a topic, a person, a passage, a book (STARTS); typed or spoken (MicButton);
//   - one lesson or 4, 6, 8 weeks; adults, new converts, youth, children; 15 to 60 minutes; five flows (FLOW_LABEL);
//   - the outline: rename, move, take out, and nothing is written until "Write all" (StudyBuilderStudy, Outline);
//   - one lesson makes both papers, so a changed line changes on both (_shared/study-lesson.ts);
//   - Print, Download PDF, Download Word (PrintDialog); the samples never use credits;
//   - 2 Timothy 2:2 and the Joseph outline's passages are KJV.
const fs = require('fs'); const path = require('path');
const { slide, page } = require('./slides.cjs');
const NAME = 'study-builder';
const V = [{ emotion: 'excited', speed: 1.05 }, { emotion: 'happy', speed: 1.05 }];

// ── A member's own study, kept in memory, so the outline really changes when a week is moved ──
const UID = '00000000-0000-4000-8000-000000000001', SID = '5b000000-0000-4000-8000-000000000001', at = '2027-01-02T08:00:00Z';
const study = { id: SID, user_id: UID, title: 'Joseph: The Lord Was with Him', subtitle: 'From the pit to the palace, and who was with him all the way.', start_kind: 'character', subject: 'Joseph',
  weeks: 4, audience: 'adults', minutes: 30, flow: 'own', direction: '', church_name: 'Grace Chapel', teacher_name: '', show_blanks: true, created_at: at, updated_at: at };
const WEEKS = [
  ['The Dreamer and the Pit', 'Genesis 37:3-28', 'Being hated by his brothers did not change what God had shown him.'],
  ['Faithful in Potiphar’s House', 'Genesis 39:1-23', 'The Lord was with Joseph in the house, and He was with him in the prison.'],
  ['From the Prison to Pharaoh', 'Genesis 41:14-46', 'When the time came, Joseph gave God the credit for the answer.'],
  ['“God Meant It Unto Good”', 'Genesis 50:15-21', 'Joseph could forgive his brothers because he saw what God had done with it.'],
];
let made = false, lessons = [];
const reset = () => { made = false; lessons = WEEKS.map(([title, scripture, main_point], i) => ({ id: `5b000000-0000-4000-8000-00000000001${i}`, study_id: SID, user_id: UID, position: i + 1, title, scripture, main_point, status: 'planned', job_id: null, content: null, previous: null, updated_at: at })); };
const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*', 'access-control-expose-headers': 'content-range' };
async function setup(ctx) {
  reset();
  await ctx.addInitScript((uid) => { try { const k = 'mos-tours-seen:' + uid; const a = JSON.parse(localStorage.getItem(k) || '{}'); for (const t of ['studybuilder', 'study-builder', 'builder']) a[t] = '2026-12-16T00:00:00Z'; localStorage.setItem(k, JSON.stringify(a)); } catch (e) {} }, UID);
  // The print window blurs the page behind it, which slows the pointer to a crawl while recording; the dimming stays.
  await ctx.addInitScript(() => { addEventListener('DOMContentLoaded', () => { const st = document.createElement('style'); st.textContent = '.fixed.inset-0{backdrop-filter:none!important;-webkit-backdrop-filter:none!important}'; document.head.appendChild(st); }); });
  const send = (route, body) => route.fulfill({ status: 200, headers: { ...cors, 'content-type': 'application/json' }, body: JSON.stringify(body) });
  const table = (rows) => async (route) => {
    const r = route.request(), m = r.method(), u = new URL(r.url()); if (m === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
    const id = (u.searchParams.get('id') || '').replace(/^eq\./, ''); let out = rows().filter((x) => !id || x.id === id);
    if (m === 'PATCH') { const b = JSON.parse(r.postData() || '{}'); out.forEach((x) => Object.assign(x, b)); }
    if (m === 'DELETE') lessons = lessons.filter((x) => x.id !== id);
    out = [...out].sort((a, b) => (a.position || 0) - (b.position || 0));
    return send(route, (r.headers().accept || '').includes('vnd.pgrst.object') ? out[0] : out);
  };
  await ctx.route(/supabase\.co\/rest\/v1\/bible_studies/, table(() => (made ? [study] : []).map((s) => Object.assign(s, { lessons: lessons.map((l) => ({ status: l.status })) }))));
  await ctx.route(/supabase\.co\/rest\/v1\/bible_study_lessons/, table(() => lessons));
  await ctx.route(/supabase\.co\/functions\/v1\/study-builder/, async (route) => {
    if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
    await new Promise((r) => setTimeout(r, 250)); made = true; return send(route, { study_id: SID, success: true });
  });
}

const slides = {
  verse: page(`<div class="eb">2 Timothy 2:2</div><div class="rule"></div>
<style>.v{font-family:'Cormorant Garamond',serif;font-weight:500;font-size:50px;line-height:1.3}.v mark{color:inherit;background:linear-gradient(rgba(201,149,43,.5),rgba(201,149,43,.5)) no-repeat 0 88%/0% 46%;transition:background-size 1.1s ease,color .8s ease;padding:0 .08em}.v mark.on{background-size:100% 46%;color:#fff}mark[data-at]{opacity:1;transform:none}</style>
<div class="v">“And the things that thou hast heard of me among many witnesses, the same commit thou to faithful men, who shall be able to <mark data-at="1">teach others also</mark>.”</div>`),
  ask: slide({ eyebrow: 'Before you print', title: 'Open your Bible. <em>Ask three questions.</em>', items: ['Does the verse say it?', 'Does the context agree?', 'Does the rest of the Bible agree?'] }),
  close: slide({ eyebrow: 'MinistryOS · The Study Builder', title: 'You bring the subject. <em>You check every line.</em>', sub: 'The Study Builder puts it on paper.' }),
};

const S = (parts, act, caps) => ({ parts, partVoice: V, say: (caps || parts).join(' '), caps: caps || parts, act });
const chip = (t) => `.sb-shape .mx-chip >> text=/^${t}$/`;
const flow = (t) => `.sb-flow >> text=${t}`;
const steps = [
  S(['This is MinistryOS, part 4: Build Your Own Bible Study.', 'The purpose of this video is to help you walk into a class ready to teach.', 'In this video, we’ll ask what you want to teach, who you’re teaching, and what you should check before you print.', 'By the end, you’ll be able to build a lesson with a teacher’s guide and a student handout.'],
    async (T, cue) => { await cue(1); await T.hover('.sb-top .mx-greet'); await cue(2); await T.wait(600); await T.hover('.mx-big'); await T.wait(700); await T.reveal('.sb-shape', 'center', 900); await T.hover(chip('Adults')); await cue(3); await T.reveal('.sb-top', 'start', 700); await T.hover('.sb-mini'); }),
  S(['Has anyone ever asked you to teach a class, and you didn’t know where to begin?', 'Paul told Timothy, in Second Timothy chapter 2, verse 2:', '“And the things that thou hast heard of me among many witnesses, the same commit thou to faithful men, who shall be able to teach others also.”', 'What you’ve learned is meant to be passed on.'],
    async (T, cue) => { await T.slide('verse', 600); await cue(2); await T.wait(7000); await T.at(1); },
    ['Has anyone ever asked you to teach a class, and you didn’t know where to begin?', 'Paul told Timothy, in 2 Timothy chapter 2, verse 2:', '“And the things that thou hast heard of me among many witnesses, the same commit thou to faithful men, who shall be able to teach others also.”', 'What you’ve learned is meant to be passed on.']),
  S(['Open the Study Builder.', 'First, say where your study starts.', 'You can pick a topic, a person, a passage, or a whole book of the Bible.', 'Type it in, or say it out loud.'],
    async (T, cue) => { await T.goto('/study-builder', 1500); await cue(2); for (const t of ['A topic', 'A person', 'A passage', 'A book']) { await T.hover(`.sb-starts .mx-mode >> text=${t}`); await T.wait(260); } await cue(3); await T.click('.sb-starts .mx-mode >> text=A person'); await T.click('.mx-big'); await T.type('', 'Joseph', 50); await T.hover('.sb-voice'); }),
  S(['Next, shape it for your class.', 'Choose one lesson, or four, six or eight weeks.', 'Choose who it’s for: adults, new converts, youth or children.', 'Then choose how much class time you have, from 15 minutes to an hour.'],
    async (T, cue) => { await T.reveal('.sb-shape', 'center', 900); await cue(1); for (const t of ['One lesson', '4 weeks', '6 weeks', '8 weeks']) { await T.hover(chip(t)); await T.wait(90); } await T.click(chip('4 weeks')); await cue(2); await T.wait(350); for (const t of ['Adults', 'New converts', 'Youth', 'Children']) { await T.hover(chip(t)); await T.wait(200); } await cue(3); await T.click(chip('Adults')); await T.wait(250); await T.hover(chip('15 minutes')); await T.wait(250); await T.hover(chip('60 minutes')); await T.click(chip('30 minutes')); }),
  S(['Now choose how the class moves.', 'You can tell the story, walk through the passage, follow the topic, or talk it through.', 'If you already have notes, choose My own direction, and it follows yours.'],
    async (T, cue) => { await T.reveal('.sb-flows', 'center', 900); await cue(1); await T.wait(300); for (const t of ['Tell the story', 'Walk through the passage', 'Follow the topic', 'Talk it through']) { await T.hover(flow(t)); await T.wait(450); } await cue(2); await T.wait(300); await T.click(flow('My own direction')); await T.click('.sb-own textarea'); await T.type('', 'Show that the Lord was with Joseph in every place. End with Genesis 50:20.', 5); }),
  S(['You’ll see the outline before any lesson is written.', 'Rename a week, move it, or take it out.', 'The lessons aren’t written until you approve it.'],
    async (T, cue) => { await T.click('.sb-go'); await T.page.locator('.sb-outline').waitFor({ timeout: 20000 }); await cue(1); await T.hover('[aria-label="Week 2 title"]'); await T.wait(150); await T.hover('[aria-label="Move week 2 earlier"]'); await T.wait(100); await T.hover('[aria-label="Take week 2 out"]'); await cue(2); await T.reveal('.sb-approve', 'center', 650); await T.hover('.sb-approve .mx-lamp'); }),
  S(['Here’s a finished one, on Joseph, from Genesis 39.', 'This is the teacher’s guide.', 'It has the main point, the key verse, the minutes for each part, and questions to ask your class.'],
    async (T, cue) => { await T.goto('/study-builder/sample/joseph', 1700); await cue(1); await T.hover('.sb-bar .mx-seg button >> nth=0'); await cue(2); await T.hover('.sb-main'); await T.hover('.sb-verse'); await T.reveal('.sb-min >> nth=1', 'center', 650); await T.hover('.sb-min >> nth=1'); await T.reveal('.sb-qs li >> nth=0', 'center', 650); await T.hover('.sb-q >> nth=0'); }),
  S(['And this is the student handout for the same lesson.', 'The key words are blanks for your students to fill in.', 'When you change a line, it changes on both papers.', 'Then you can print them, or save them as a PDF or a Word file.'],
    async (T, cue) => { await T.reveal('.sb-stitle', 'center', 700); await T.click('.sb-bar .mx-seg button >> nth=1'); await cue(1); await T.reveal('.sb-points li >> nth=2', 'center', 700); await T.hover('.sb-points li >> nth=2'); await cue(2); await T.wait(700); await T.reveal('.sb-stitle', 'center', 650); await T.hover('.sb-bar .mx-lamp'); await cue(3); await T.click('.sb-bar .mx-lamp'); for (const t of ['Print', 'Download PDF', 'Download Word']) { await T.hover(`.sb-dialog-acts >> role=button[name="${t}"]`); await T.wait(150); } }),
  S(['Before you print, slow down.', 'This lesson was written with artificial intelligence, and you’re the one who will answer for what you teach.', 'So open your Bible and run the three questions.', 'Does the verse say it?', 'Does the context agree?', 'Does the rest of the Bible agree?', 'If a line doesn’t pass, change it or take it out.'],
    async (T, cue) => { await cue(1); await T.hover('.sb-remind'); await cue(2); await T.slide('ask', 500); for (const k of [3, 4, 5]) { await cue(k); await T.at(k - 2); } }),
  S(['You can read the sample studies for free before you build anything.', 'So ask yourself: who has God put in front of you to teach?'],
    async (T, cue) => { await T.goto('/study-builder', 1100); await T.reveal('.sb-samples', 'center', 800); for (const n of [0, 1, 2]) { await T.hover(`.sb-samples li >> nth=${n}`); await T.wait(450); } }),
  S(['You bring the subject and you check every line, and the Study Builder puts it on paper.', 'Next, in part 5, we’ll prepare a message.'],
    async (T) => { await T.slide('close', 900); }),
];

// What happens on screen is timed to each sentence (the NN.json files pick-parts.py writes), or estimated before there is a voice.
const AUD = path.join(__dirname, 'audio', NAME);
steps.forEach((s, i) => { const fn = s.act; s.act = async (T) => {
  const t0 = Date.now(); const j = path.join(AUD, String(i + 1).padStart(2, '0') + '.json');
  let offs; if (fs.existsSync(j)) { const { parts, gap } = JSON.parse(fs.readFileSync(j, 'utf8')); offs = parts.map((_, k) => parts.slice(0, k).reduce((a, d) => a + d + gap, 0)); }
  else { const w = s.parts.map((x) => x.split(/\s+/).length / 2.6); offs = w.map((_, k) => w.slice(0, k).reduce((a, d) => a + d + 0.22, 0)); }
  const cue = async (k) => { const left = t0 + offs[k] * 1000 - Date.now(); if (left > 0) await T.wait(left); else if (left < -400) console.log(`  step ${i + 1}: sentence ${k + 1} reached ${(-left / 1000).toFixed(1)}s late`); };
  await fn(T, cue);
}; });

module.exports = {
  name: NAME, path: '/study-builder', harness: 'base', setup, slides, steps, music: 'lofi-15',
  lines: steps.map((s, i) => ({ id: String(i + 1), parts: s.parts, partVoice: s.partVoice })),
  title: { eyebrow: 'MinistryOS · Part 4', title: 'Build Your Own Bible Study', sub: 'A lesson, a teacher’s guide and a student handout.' },
  end: { eyebrow: 'MinistryOS · Part 5', title: 'Next: Prepare a Message', sub: 'getministryos.com' },
};
