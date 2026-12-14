// Tutorial 2 — the Bible Reader. Sample data: the stand-in's real KJV text of John 3 and its real
// Greek interlinear (REAL_KJV, IL_REAL), the stand-in's saved highlights, bookmarks and look-ups,
// plus two answers written here: the lexicon entry for G25 (copied from the production lexicon
// on 2026-12-14) and the study assistant's reply.
const G25 = { strongs_number: 'G25', word: 'ἀγαπάω', definition: ' to love (in a social or moral sense)', extended_definition: 'perhaps from (much) (or compare G5689); — (be-)love(-ed) —  to love (in a social or moral sense)' };
const REPLY = 'Nicodemus was “a man of the Pharisees … a ruler of the Jews” (John 3:1), and Jesus calls him “a master of Israel” (John 3:10). He came to Jesus by night, and Jesus told him plainly: “Except a man be born of water and of the Spirit, he cannot enter into the kingdom of God” (John 3:5).\n\nHe appears twice more in John: speaking up for Jesus before the Pharisees (John 7:50–51), and bringing “about an hundred pound weight” of myrrh and aloes for His burial (John 19:39).';

async function setup(ctx) {
  const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*', 'access-control-expose-headers': 'content-range' };
  await ctx.route(/supabase\.co\/rest\/v1\/lexicon\?.*strongs_number=eq\.G25/, (route) => {
    const single = (route.request().headers()['accept'] || '').includes('vnd.pgrst.object');
    return route.fulfill({ status: 200, headers: { ...cors, 'content-type': 'application/json', 'content-range': '0-0/1' }, body: JSON.stringify(single ? G25 : [G25]) });
  });
  await ctx.route(/supabase\.co\/functions\/v1\/study-chat/, async (route) => {
    if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
    await new Promise((r) => setTimeout(r, 1500));
    return route.fulfill({ status: 200, headers: { ...cors, 'content-type': 'application/json' }, body: JSON.stringify({ reply: REPLY }) });
  });
}

const tool = (name) => `.mx-rbar .mx-tbtn >> text=${name}`;
const steps = [
  { say: 'This is the Bible Reader in Ministry OS: the King James Bible, with your study tools built in around the text.',
    act: async (T) => { await T.wait(900); await T.hover('.mx-chap h1'); await T.wait(900); await T.hover('#verse-1 .mx-vt'); await T.wait(900); await T.hover(tool('Search')); await T.wait(500); await T.hover(tool('Greek')); } },
  { say: 'To go anywhere in scripture, tap the book name. Every book has its own tile, coloured by kind — law and Gospels, history, wisdom and the letters, the prophets — so you find your place at a glance.',
    act: async (T) => { await T.click('.mx-rbar button >> text=/John\\s*3/'); await T.wait(1400); await T.hover('.mos-bookgrid button >> text=/^GEN$/'); await T.wait(1000); await T.hover('.mos-bookgrid button >> text=/^PSA$/'); await T.wait(1000); await T.hover('.mos-bookgrid button >> text=/^ISA$/'); await T.wait(900); } },
  { say: 'Choose the book, the chapter, then the verse — John three sixteen — and you’re there.',
    act: async (T) => { await T.click('.mos-bookgrid button >> text=/^JHN$/'); await T.wait(700); await T.click('.mx-chaps button >> text=/^3$/'); await T.wait(450); await T.click('.mx-chaps button >> text=/^16$/'); await T.wait(1000); await T.click('.mos-vbar-x'); } },
  { say: 'The words of Jesus are printed in red.',
    act: async (T) => { await T.reveal('#verse-14', 'start', 700); await T.hover('#verse-16 .mx-vt'); await T.wait(600); } },
  { say: 'Tap any verse and a bar opens. Highlight it in one of five colours, save it as a bookmark, add a note, or copy it to share.',
    act: async (T) => { await T.click('#verse-16 .mx-vt'); await T.wait(600); await T.hover('.mos-vbar-dots [data-hl="gold"]'); await T.wait(250); await T.click('.mos-vbar-dots [data-hl="green"]'); await T.wait(500); await T.click('.mos-vbar > button >> text=/Save/'); await T.wait(400); await T.hover('.mos-vbar > button >> text=/Note/'); await T.wait(400); await T.hover('.mos-vbar > button >> text=/Copy/'); } },
  { say: 'Refs shows every cross-reference for the verse, in Bible order — looked up from more than half a million links between verses.',
    act: async (T) => { await T.click('.mos-vbar > button >> text=/Refs/'); await T.wait(1400); await T.hover('.mos-tool-sheet .mos-vrow >> nth=0'); await T.wait(1200); await T.hover('.mos-tool-sheet .mos-vrow >> nth=3'); } },
  { say: 'Choose Greek, and the original word appears under every English word — Greek in the New Testament, Hebrew in the Old.',
    act: async (T) => { await T.key('Escape'); await T.click('.mos-vbar-x'); await T.click(tool('Greek')); await T.wait(1600); await T.reveal('#verse-16', 'center', 700); await T.hover('#verse-16 .mx-w >> text=/^God$/'); await T.wait(900); await T.hover('#verse-16 .mx-w >> text=/^world,?$/'); } },
  { say: 'Tap a word to see the Greek behind it, with its Strong’s number and what it means.',
    act: async (T) => { await T.click('#verse-16 .mx-w >> text=/^loved$/'); await T.wait(1200); await T.hover('.mx-lex-word'); await T.wait(900); await T.hover('.mx-lex-def'); } },
  { say: 'Then see every verse where that same Greek word is used.',
    act: async (T) => { await T.click('role=button[name=/Every verse with/]'); await T.wait(1500); await T.hover('.mos-tool-sheet .mos-vrow >> nth=1'); } },
  { say: 'Search finds any word or phrase across the whole Bible, and marks it in every verse it finds.',
    act: async (T) => { await T.key('Escape'); await T.click(tool('Greek')); await T.wait(600); await T.click(tool('Search')); await T.wait(700); await T.click('.mos-tool-sheet input'); await T.type('.mos-tool-sheet input', 'born again', 60); await T.key('Enter'); await T.wait(1300); await T.hover('.mos-tool-sheet .mos-vrow >> nth=0'); } },
  { say: 'Compare sets another translation beside the King James, verse by verse, so you can see exactly where they differ.',
    act: async (T) => { await T.key('Escape'); await T.click(tool('Compare')); await T.wait(1800); await T.hover('.mos-vcmp >> nth=2'); await T.wait(1500); } },
  { say: 'And everything you highlight or save is kept under Saved: your bookmarks in one list, and your highlights, by colour, in another.',
    act: async (T) => { await T.click('.mos-cmp-off'); await T.wait(500); await T.click(tool('Saved')); await T.wait(1300); await T.hover('.mos-tool-sheet .mos-vrow >> nth=0'); await T.wait(700); await T.click('.mos-tool-sheet .mx-seg button >> nth=1'); await T.wait(900); } },
  { say: 'On the right, the study assistant reads the chapter with you. Ask it about the passage, and it answers from the text.',
    act: async (T) => { await T.key('Escape'); await T.click('textarea >> nth=-1'); await T.type('textarea >> nth=-1', 'Who was Nicodemus?', 75); await T.key('Enter'); await T.wait(2600); await T.hover('.mos-schat-reply >> nth=-1'); } },
  { say: 'That’s the Bible Reader: the text first, and every tool one tap away.',
    act: async (T) => { await T.wait(600); await T.hover(tool('Study')); await T.wait(800); await T.hover('.mx-chap h1'); } },
];

module.exports = {
  name: 'bible-reader', path: '/bible', harness: 'base', env: { REAL_KJV: '1', IL_REAL: '1' }, music: 'lofi-02',
  title: { eyebrow: 'Ministry OS · Study', title: 'The Bible Reader', sub: 'The King James text, with every study tool one tap away' },
  end: { eyebrow: 'Ministry OS', title: 'Open the Bible Reader', sub: 'and read with it this week' },
  setup, steps,
};
