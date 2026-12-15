// Example data for the Bible Reader: John 15 (KJV) for whatever chapter is asked for, plus the
// interlinear rows (verses + words) and the lexicon entries the Greek popup reads.
// READER_FAIL=1 makes the Bible service answer with an error, to see the error state.
const VERSES = [
  "I am the true vine, and my Father is the husbandman.",
  "Every branch in me that beareth not fruit he taketh away: and every branch that beareth fruit, he purgeth it, that it may bring forth more fruit.",
  "Now ye are clean through the word which I have spoken unto you.",
  "Abide in me, and I in you. As the branch cannot bear fruit of itself, except it abide in the vine; no more can ye, except ye abide in me.",
  "I am the vine, ye are the branches: He that abideth in me, and I in him, the same bringeth forth much fruit: for without me ye can do nothing.",
  "If a man abide not in me, he is cast forth as a branch, and is withered; and men gather them, and cast them into the fire, and they are burned.",
  "If ye abide in me, and my words abide in you, ye shall ask what ye will, and it shall be done unto you.",
  "Herein is my Father glorified, that ye bear much fruit; so shall ye be my disciples.",
  "As the Father hath loved me, so have I loved you: continue ye in my love.",
  "If ye keep my commandments, ye shall abide in my love; even as I have kept my Father's commandments, and abide in his love.",
  "These things have I spoken unto you, that my joy might remain in you, and that your joy might be full.",
  "This is my commandment, That ye love one another, as I have loved you.",
  "Greater love hath no man than this, that a man lay down his life for his friends.",
  "Ye are my friends, if ye do whatsoever I command you.",
  "Henceforth I call you not servants; for the servant knoweth not what his lord doeth: but I have called you friends; for all things that I have heard of my Father I have made known unto you.",
  "Ye have not chosen me, but I have chosen you, and ordained you, that ye should go and bring forth fruit, and that your fruit should remain: that whatsoever ye shall ask of the Father in my name, he may give it you.",
  "These things I command you, that ye love one another.",
];
const LEX = {
  vine: ["ἄμπελος", "ampelos", "G288", "A vine; the grapevine."],
  true: ["ἀληθινός", "alēthinos", "G228", "True in the sense of real and genuine — the reality that every earlier picture pointed to."],
  husbandman: ["γεωργός", "geōrgos", "G1092", "One who works the ground; a vinedresser."],
  branch: ["κλῆμα", "klēma", "G2814", "A tender, flexible shoot of the vine; a branch."],
  branches: ["κλῆμα", "klēma", "G2814", ""],
  fruit: ["καρπός", "karpos", "G2590", "Fruit; what a life produces."],
  abide: ["μένω", "menō", "G3306", "To stay, to remain, to dwell. In this chapter the King James renders this one word three ways: abide, continue and remain."],
  abideth: ["μένω", "menō", "G3306", ""], continue: ["μένω", "menō", "G3306", ""], remain: ["μένω", "menō", "G3306", ""],
  purgeth: ["καθαίρω", "kathairō", "G2508", "To cleanse; of a vine, to prune."],
  clean: ["καθαρός", "katharos", "G2513", "Clean, pure."],
  word: ["λόγος", "logos", "G3056", "A word; what is spoken; the message."],
  glorified: ["δοξάζω", "doxazō", "G1392", "To glorify; to honour; to make glorious."],
  disciples: ["μαθητής", "mathētēs", "G3101", "A learner; a disciple."],
  loved: ["ἀγαπάω", "agapaō", "G25", "To love."], love: ["ἀγάπη", "agapē", "G26", "Love."],
  joy: ["χαρά", "chara", "G5479", "Joy; gladness."], friends: ["φίλος", "philos", "G5384", "A friend; one dearly loved."],
  Father: ["πατήρ", "patēr", "G3962", "A father."],
};
module.exports = (UID, t) => {
  const chapters = [3, 14, 15, 16];
  const verses = [], words = [];
  for (const c of chapters) VERSES.forEach((text, i) => {
    const id = `John.${c}.${i + 1}`;
    verses.push({ id, book: 'John', chapter: c, verse: i + 1, text_kjv: text });
    text.split(' ').forEach((tok, p) => {
      const bare = tok.replace(/[^A-Za-z']/g, ''); const lx = LEX[bare];
      words.push({ id: `${id}.${p}`, verse_id: id, position: p, english_word: tok, greek_word: lx ? lx[0] : null, transliteration: lx ? lx[1] : null, strongs_number: lx ? lx[2] : null });
    });
  });
  const seen = new Set();
  const lexicon = Object.values(LEX).filter(l => l[3] && !seen.has(l[2]) && seen.add(l[2])).map(l => ({ strongs_number: l[2], word: l[0], definition: l[3], extended_definition: null }));
  return {
    tables: process.env.IL_REAL ? { verses: [], words: [], lexicon: [], interlinear_cache: [] } : process.env.READER_NO_INTERLINEAR ? { verses: [], words: [], lexicon: [], interlinear_cache: [] } : { verses, words, lexicon, interlinear_cache: [] },
    fn: {
      'study-chat': { reply: 'John 15 is the last of the “I am” sayings, spoken on the way out of the upper room.\n\n**The governing truth:** fruit is borne, not produced. The branch has one work — to stay.\n\n- Verse 2: every fruitful branch is pruned\n- Verse 5: without me ye can do nothing\n- Verse 8: fruit is how the Father is glorified' },
      'generate-interlinear': process.env.IL_REAL ? { data: require('../il-john3.json') } : { data: { verses: [] } },
    },
    bible: u => {
      if (process.env.READER_FAIL) return { error: 'not found' };
      const m = /bible-api\.com\/(.+?)\+(\d+)\?/.exec(u) || []; const book = (m[1] || 'John').replace(/\+/g, ' '); const ch = +(m[2] || 15);
      if (process.env.REAL_KJV) { const K = require('../kjv-sample.json'); const ab = { John: 'John', Matthew: 'Matt', Luke: 'Luke', Revelation: 'Rev', Acts: 'Acts', Genesis: 'Gen' }[book]; const vs = K[`${ab}.${ch}`]; if (vs) return { reference: `${book} ${ch}`, verses: vs.map((text, i) => ({ book_id: 'X', book_name: book, chapter: ch, verse: i + 1, text: text + '\n' })), text: '', translation_id: 'kjv', translation_name: 'King James Version' }; }
      return { reference: `${book} ${ch}`, verses: VERSES.map((text, i) => ({ book_id: 'JHN', book_name: book, chapter: ch, verse: i + 1, text })), text: '', translation_id: 'kjv', translation_name: 'King James Version' };
    },
  };
};
