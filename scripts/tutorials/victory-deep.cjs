// "Walk in Victory" — the in-depth walkthrough for the public site (2026-12-15), in the style the owner
// approved for "How Preach works", "The Bible Reader" and "The Study Engine". Public pages may say "AI".
// The owner's brief: the goal is victory; ruling your spirit (Proverbs 25:28) against the suggestions of the
// enemy and the flesh, the gates (eyes, ears, mouth…), prayer, the Word, submission and ministry, how the tool
// tracks how well the walls are built, the knowledge base that learns you, and Michael. An add-on, highly
// recommended.
// Claims checked against the code on 2026-12-15:
//   - five gates and sixteen enemies, each gate with its KJV verse (src/lib/victoryWall.ts GATES);
//   - the nightly watch (WatchOverlay): what came, held or got through, when and where, a line; prayer (minutes,
//     when, in the Spirit), the Word (what you read, what it said), fasting; a line for tomorrow; seal;
//   - stones: one per gate held, one in the watchtower per watch kept, 52 finishes phase I; a gate that something
//     got through cracks, three held nights repair it; stones are never taken away (victoryWall.ts header);
//   - Armory field manuals (lie, practice, verses) and verse drills (victory_field_manuals, victory_drill_progress);
//     only some manuals are written, so the script says "field manuals", not "every enemy has one";
//   - Night Ride patterns (when, where, which days, prayed before it came); My Walk's five areas (ruling your
//     spirit, prayer, the Word, ministry, submission); the monthly Assembly (ministry, submission);
//   - My Foundation is the knowledge base Michael reads before he answers (victory-teach "MY FOUNDATION"), and he
//     sees the wall's record (buildWallSummary); he can read his answers aloud (CompanionChat → tts);
//   - a PIN of its own, separate from the login (VictoryGate, VictoryAssistantPage copy);
//   - an add-on to Believer or Minister (data/plans.ts VICTORY_ADDON; PlanGuard "Walk in Victory is an add-on").
const { slide } = require('./slides.cjs');

const slides = {
  open: slide({ eyebrow: 'Ministry OS · Walk in Victory', title: 'The goal is <em>victory.</em>', sub: '“He that hath no rule over his own spirit is like a city that is broken down, and without walls.” — Proverbs 25:28' }),
  gates: slide({ eyebrow: 'Five gates · one wall', title: 'Guard <em>every gate.</em>', cols: [['Eyes', 'I made a covenant with mine eyes. Job 31:1'], ['Ears', 'Take heed what ye hear. Mark 4:24'], ['Mouth', 'Keep the door of my lips. Psalm 141:3'], ['Mind', 'Every thought into captivity. 2 Cor. 10:5'], ['Company', 'Walk with wise men. Proverbs 13:20']] }),
  close: slide({ eyebrow: 'Ministry OS · Walk in Victory', title: 'Rebuild <em>the wall.</em>', sub: 'An add-on to the Believer and Minister plans, and highly recommended. Because the goal is victory.' }),
};

// Michael, answering from the user's own record (sample data: the Mouth gate went through twice at work in the
// afternoon; last night's sealed line was Psalm 141:3; the repair stands at one of three).
const MICHAEL = 'I see it on your wall, Troy. Twice in the last two weeks the Mouth gate went through, and both times it was at work, in the afternoon. And last night you sealed this for today: “Psalm 141:3 before I walk into work.” Hold on to that.\n\nBefore that afternoon meeting, pray it: *“Set a watch, O LORD, before my mouth; keep the door of my lips.”* And when you feel the pressure rise, James 1:19: be *“swift to hear, slow to speak, slow to wrath.”*\n\nYou held it yesterday. Two more held nights, and that gate stands again.';

async function setup(ctx) {
  const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
  await ctx.route(/supabase\.co\/functions\/v1\/victory-teach/, async (route) => {
    if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
    await new Promise((r) => setTimeout(r, 1200));
    return route.fulfill({ status: 200, headers: { ...cors, 'content-type': 'application/json' }, body: JSON.stringify({ success: true, mode: 'chat', markdown: MICHAEL }) });
  });
}

const nav = (name) => `.vic-nav >> text=${name}`;
const key = (d) => `button:text-is("${d}")`;

const steps = [
  // ── The idea ──
  { say: 'Victory! That’s the goal here. Not a perfect record, but a life that’s ruled by the Spirit of God. Proverbs says it plainly: he that hath no rule over his own spirit is like a city that is broken down, and without walls.',
    voice: { takes: 6 },
    act: async (T) => { await T.wait(1200); } },
  { say: 'Walk in Victory is where you rebuild those walls. Every day, the enemy and the flesh look for a way in, through five gates: your eyes, your ears, your mouth, your mind, and the company you keep.',
    act: async (T) => { await T.slide('gates', 2600); await T.at(1, 900); await T.at(2, 900); await T.at(3, 900); await T.at(4, 1000); await T.at(5, 600); } },
  { say: 'And it’s private. Walk in Victory has a PIN of its own, separate from your login, so what you write here stays between you and God.',
    act: async (T) => { await T.goto('/victory', 2000); for (const d of '2580') { await T.click(key(d)); await T.wait(150); } await T.wait(1800); } },

  // ── Today and the watch ──
  { say: 'Each day opens with a verse, a charge for your weakest gate, and exactly where your wall stands right now.',
    act: async (T) => { await T.hoverIf('.vic-canvas h1, .vic-canvas h2'); await T.wait(900); await T.hoverIf('text=/gate is open|gate is/'); await T.wait(900); } },
  { say: 'And each night, you keep the watch. It takes about two minutes. Tap whatever came at you today: lust, fear, anger, offense, whatever it was.',
    voice: { takes: 6 },  // reworded: the first takes started on a breath or fell away
    act: async (T) => { await T.click('role=button[name=/Begin the watch|Keep the watch/]'); await T.wait(900); await T.hover('.vic-watch .vic-chip >> text=/^Lust$/'); await T.wait(400); await T.click('.vic-watch .vic-chip >> text=/^Anger$/'); await T.wait(300); await T.click('.vic-watch .vic-chip >> text=/^Fear$/'); await T.wait(400); } },
  { say: 'Now be honest. Did you hold, or did it get through? When did it come, and where were you? A breach you name tonight gets repaired. One you hide stays open.',
    voice: { takes: 5 },
    act: async (T) => { await T.click('.vic-watch button >> text=/Continue/'); await T.wait(700);
      await T.click('.vic-vcard >> nth=0 >> button[data-v="held"]'); await T.click('.vic-vcard >> nth=0 >> .vic-chip >> text=Afternoon'); await T.click('.vic-vcard >> nth=0 >> .vic-chip >> text=Work');
      await T.click('.vic-vcard >> nth=1 >> button[data-v="through"]'); await T.click('.vic-vcard >> nth=1 >> .vic-chip >> text=Evening'); await T.click('.vic-vcard >> nth=1 >> .vic-chip >> text=Home'); } },
  { say: 'And what were you standing on? Your prayer: how long, and whether you prayed in the Spirit. The Word you read, and what it said to you. And whether you were fasting. Watch and pray, because the two go together.',
    voice: { takes: 6 },  // reworded: the first takes started on a breath or fell away
    act: async (T) => { await T.click('.vic-watch button >> text=/Continue/'); await T.wait(700);
      await T.click('.vic-watch .vic-chip >> text=/^15 min$/'); await T.wait(250); await T.click('.vic-watch .vic-chip >> text=/^Morning$/'); await T.click('role=button[name="Prayed in the Spirit"]');
      await T.click('role=textbox[name="What you read"]'); await T.type('role=textbox[name="What you read"]', 'James 3', 30);
      await T.click('role=textbox[name="What it said to you"]'); await T.type('role=textbox[name="What it said to you"]', 'Bridle the tongue.', 22); await T.hover('role=button[name="Fasting today"]'); } },
  { say: 'Now seal the watch, and the stones go in. Every gate you held lays a stone. A breach you name tonight gets covered, and three held nights repair it.',
    voice: { takes: 6 },  // reworded: the first takes started on a breath or fell away
    act: async (T) => { await T.click('.vic-watch button >> text=/Continue/'); await T.wait(700); await T.click('role=textbox[name="One line for tomorrow"]'); await T.type('role=textbox[name="One line for tomorrow"]', 'Psalm 141:3 before the meeting.', 30);
      await T.click('.vic-watch button >> text=/Seal the watch/'); await T.wait(1800); await T.hoverIf('.vic-watch h2'); } },

  // ── The record ──
  { say: 'Now look at your wall. Your five gates, standing, cracked or breached, and the watchtower that rises with every night you keep the watch, all the way to fifty-two. And stones are never taken away.',
    act: async (T) => { await T.clickIf('role=button[name="Close the watch"]'); await T.wait(500); await T.click(nav('The Wall')); await T.wait(1800); await T.hoverIf('text=/^Eyes$/'); await T.wait(700); await T.hoverIf('text=/^Mouth$/'); await T.wait(900); await T.hoverIf('text=/^Watchtower$/'); } },
  { say: 'The Armory is where you fight back, with field manuals for the enemies you face: the lie each one tells you, the practice that answers it, and the verses to stand on, drilled until they’re yours.',
    act: async (T) => { await T.click(nav('Armory')); await T.wait(1500); await T.clickIf('text=/^The tongue$/'); await T.wait(700); await T.hoverIf('text=/What it says/'); await T.wait(900); await T.hoverIf('text=/The practice/'); await T.wait(900); await T.hoverIf('text=/What you stand on/'); } },
  { say: 'The Night Ride shows you the patterns: when temptation comes, where you are, which days are hardest, and what happens on the days you prayed before it came.',
    act: async (T) => { await T.click(nav('Night Ride')); await T.wait(1600); await T.hoverIf('text=/prayed before it came/'); await T.wait(1200); await T.hoverIf('text=/WHEN AND WHERE|When and where/'); await T.wait(900); } },
  { say: 'And once a month, the Assembly steps back to look at the whole wall: where you’re serving God, and how you’re living under His authority, and the authority He’s placed in your life.',
    act: async (T) => { await T.click(nav('Assembly')); await T.wait(1500); await T.hoverIf('text=/NIGHTS KEPT|Nights kept/'); await T.wait(900); await T.hoverIf('text=/Not slothful in business/'); await T.wait(1000); await T.hoverIf('text=/Submitting yourselves/'); } },

  { say: 'My Walk keeps the five areas of your walk with God: ruling your spirit, prayer, the Word, ministry and submission.',
    act: async (T) => { await T.click('a.mos-wall-link >> text=/My Walk/'); await T.wait(1500); await T.hoverIf('text=/Ruling Your Spirit/'); await T.wait(700); await T.hoverIf('text=/^Prayer$/'); await T.wait(500); await T.hoverIf('text=/^Submission$/'); } },
  // ── Foundation and Michael ──
  { say: 'Underneath it all is My Foundation, your knowledge base. Tell it your story: the victories you’ve already won, and the struggles you’re facing right now. The more honest you are, the more it learns who you really are.',
    act: async (T) => { await T.click(nav('Foundation')); await T.wait(1600); await T.hoverIf('text=/If any of this is wrong/'); await T.wait(1200); await T.hoverIf('text=/The season you.re in/'); await T.wait(1000); await T.hoverIf('text=/Knowledge base/'); } },
  { say: 'And that’s where Michael comes in. Michael is your Victory assistant, right there on every screen. He reads your foundation and your wall, so he knows you, and he gives you specific biblical direction for the battle you’re actually in.',
    act: async (T) => { await T.click('.mos-wall-fab'); await T.wait(1200); await T.click('textarea >> nth=-1'); await T.type('textarea >> nth=-1', 'My mouth keeps getting me at work. What do I do?', 32); await T.key('Enter'); await T.wait(2600); } },
  { say: 'Talk to him like you’d talk to a mentor. Ask him for help, tell him how the week went, and he can even read his answers aloud.',
    act: async (T) => { await T.hoverIf('text=/I see it on your wall/'); await T.wait(1500); await T.hoverIf('text=/Two more held nights/'); } },

  // ── Close ──
  { say: 'Walk in Victory is an add-on to the Believer and Minister plans, and we highly recommend it. Because the goal isn’t just knowing more. The goal is victory! Rebuild the wall.',
    voice: { takes: 6 },
    act: async (T) => { await T.slide('close', 900); } },
];

module.exports = {
  name: 'victory-deep', path: '/__slide/open', harness: 'base', music: 'mix-09-10',
  voice: { emotion: 'excited', speed: 1.1, takes: 3 },
  title: { eyebrow: 'Ministry OS · Walk', title: 'Walk in Victory', sub: 'Rule your spirit. Rebuild the wall.' },
  end: { eyebrow: 'Ministry OS', title: 'Add Walk in Victory', sub: 'and rebuild the wall — at getministryos.com' },
  setup, slides, steps,
};
