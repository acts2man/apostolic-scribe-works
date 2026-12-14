// Example data for the Study Engine (/study-engine) and Verse Reference (/study).
// The words are the approved design's own examples (engine-data.json is a dump of its arrays),
// put into the shapes the live hooks read. Nothing here is real user data.
//   ENGINE_EMPTY=1   an account with no saved studies
// The job tables and job-dispatcher are shared with the Message Builder, so they are NOT answered
// here: `run` below is what engine-scripts/*.cjs route in for themselves when they start a study.
//   REF_NODB=1       a verse that is not in the reference tables (falls back to the Bible API)
//   REF_FAIL=1       the six written panels answer with an error
const D = require('./engine-data.json');
const strip = s => String(s).replace(/<[^>]+>/g, '');

module.exports = (UID, t) => {
  // ── a finished John 3:16 study, in the shape job-worker stores ──
  const commentary = { text: [
    '## The verse', '"For God so loved the world, that he gave his only begotten Son, that whosoever believeth in him should not perish, but have everlasting life." — John 3:16',
    ...D.COMM.flatMap(([, h, body, deep]) => ['## ' + h, strip(body), strip(deep)]),
    '## Preaching insight', 'Love is measured by what it gives. Preach the gift before you preach the response: **He gave** comes before **whosoever believeth**.',
    '- Start where Nicodemus started: at night, with a compliment.\n- Let verse 14 carry the picture before verse 16 gives the reason.\n- Land it where the chapter lands it — verse 36.',
  ].join('\n\n') };
  const greek_hebrew = { html: D.GREEK16.map(([en, g, tr, num, def]) => `<div class='word-card'><h3 class='original'>${g}</h3><p class='transliteration'>${tr} · ${num}</p><p class='english'>${en}</p><p class='definition'>${def}</p><p class='significance'>How John uses “${en}” here sets the weight of the whole sentence.</p></div>`).join('\n') };
  const cross_references = { html: D.XREF.map(([r, q, why], i) => `<div class='ref-card'><h3 class='verse'>${r}</h3><p class='text'>${q}</p><p class='connection'>${why}</p><span class='theme'>${['Love', 'Love', 'Type', 'Incarnation', 'Belief', 'Gift'][i] || 'Love'}</span></div>`).join('\n') };
  const doctrinal = { text: D.DOCT.map(([h, body, q, r]) => `## ${h}\n\n${body}\n\n> "${q}" — ${r}`).join('\n\n') };
  const topical_chains = { html: `<div class='chain'><h2 class='theme'>The love that gives</h2>${D.CHAIN.map(([r, q, cap]) => `<div class='chain-verse'><h4>${r}</h4><p class='text'>${q}</p><p class='connection'>${cap}</p></div>`).join('')}<div class='preaching-angle'>Trace the gift from the mountain to the cross, then ask what that love now asks of the one who received it.</div></div>` };
  const prior = { title: 'John 3:16', governing_truth: 'Love is measured by what it gives. God did not send help to the world — He came to it Himself, in the Son.', key_terms: ['loved', 'gave', 'only begotten', 'believeth'], context_notes: 'Spoken at night to Nicodemus.' };
  const results = { title: 'John 3:16', tabs: { commentary, greek_hebrew, cross_references, doctrinal, topical_chains }, prior_analysis: prior };

  const saved = [
    ['John 3:16', 'verse', 'John 3:16', 12], ['John 15:5', 'verse', 'John 15:5', 11], ['Grace — the gift, and the hand that takes it', 'word', 'grace in Ephesians 2:8', 9],
    ['Romans 8:28-39', 'passage', 'Romans 8:28-39', 4], ['Add to your faith', 'chain', '2 Peter 1:5-7', 2], ['Peter', 'character', 'Peter', 1],
  ].map(([title, study_mode, input_text, d], i) => ({ id: 'st' + i, user_id: UID, title, study_mode, input_text, output_style: 'deep', results: { ...results, title }, scripture_refs: [], tags: [], created_at: t(d), updated_at: t(d) }));

  // ── a run in progress: two sections back, three still being written ──
  const sec = (section_name, status, content) => ({ id: 'sec-' + section_name, job_id: 'job-1', user_id: UID, section_name, status, content: content ?? null, error_message: null });
  const sections = done => [
    sec('prior_analysis', 'completed', prior), sec('commentary', 'completed', commentary), sec('greek_hebrew', 'completed', greek_hebrew),
    sec('cross_references', done ? 'completed' : 'processing', done ? cross_references : null), sec('doctrinal', done ? 'completed' : 'pending', done ? doctrinal : null), sec('topical_chains', done ? 'completed' : 'pending', done ? topical_chains : null),
  ];
  const run = {
    dispatcher: { job_id: 'job-1', sections: ['prior_analysis', 'commentary', 'greek_hebrew', 'cross_references', 'doctrinal', 'topical_chains'] },
    job: done => ({ id: 'job-1', user_id: UID, status: done ? 'completed' : 'processing', error_message: null, updated_at: t(13) }),
    sections,
  };

  // ── Verse Reference: Romans 1:16 in the reference tables ──
  const W = D.IL.map(([en, k]) => ({ word: en, strongs: k ? D.RLEX[k][2] : null }));
  const vid = r => r.replace(/–.*$/, '').replace(/[:\s]+/g, '_');
  const verses = [
    { id: 'Romans_1_16', book: 'Romans', chapter: 1, verse: 16, text_kjv: 'For I am not ashamed of the gospel of Christ: for it is the power of God unto salvation to every one that believeth; to the Jew first, and also to the Greek.' },
    { id: 'John_3_16', book: 'John', chapter: 3, verse: 16, text_kjv: 'For God so loved the world, that he gave his only begotten Son, that whosoever believeth in him should not perish, but have everlasting life.' },
    ...D.VXREF.map(([r, q]) => { const m = /^(.+?)\s(\d+):(\d+)/.exec(r); return m ? { id: vid(r), book: m[1], chapter: +m[2], verse: +m[3], text_kjv: q } : { id: vid(r), text_kjv: q }; }),
    { id: 'Romans_5_8', book: 'Romans', chapter: 5, verse: 8, text_kjv: 'But God commendeth his love toward us, in that, while we were yet sinners, Christ died for us.' },
    { id: 'Psalms_23_1', book: 'Psalms', chapter: 23, verse: 1, text_kjv: 'The LORD is my shepherd; I shall not want.' },
    { id: 'Psalms_23_2', book: 'Psalms', chapter: 23, verse: 2, text_kjv: 'He maketh me to lie down in green pastures: he leadeth me beside the still waters.' },
    { id: 'Psalms_23_3', book: 'Psalms', chapter: 23, verse: 3, text_kjv: 'He restoreth my soul: he leadeth me in the paths of righteousness for his name’s sake.' },
  ];
  const nodb = !!process.env.REF_NODB;
  const fail = !!process.env.REF_FAIL;
  const err = { error: 'That part of the study could not be produced.' };
  const chainRows = rows => rows.map(([r, q, cap]) => ({ reference: r, verse_text_kjv: q, note: cap }));

  return {
    run, results,
    tables: {
      study_entries: process.env.ENGINE_EMPTY ? [] : saved,
      study_notes: [
        { id: 'h1', user_id: UID, note_type: 'note', content: 'The giver and the gift are not two.', highlighted_text: 'God was in Christ, reconciling the world unto himself', highlight_color: 'gold', source_verse: 'John 3:16', source_study_mode: 'verse', source_study_id: null, session_id: null, metadata: {}, created_at: t(12), updated_at: t(12) },
        { id: 'h2', user_id: UID, note_type: 'highlight', content: '', highlighted_text: 'The faith of John 3:16 is a faith that does something.', highlight_color: 'green', source_verse: 'John 3:16', source_study_mode: 'verse', source_study_id: null, session_id: null, metadata: {}, created_at: t(12), updated_at: t(12) },
      ],
      // mine first: the Reader's own rows (no book/chapter keys) still answer its questions
      verses: nodb ? [] : verses,
      kjv_strongs: [{ id: 2, book: 'Romans', chapter: 1, verse: 16, words: W }, { id: 1 }],
      lexicon: Object.values(D.RLEX).map(([word, tr, num, def]) => ({ strongs_number: num, word, definition: def, extended_definition: num === 'G2098' ? 'From eu (good) and angelos (messenger): the announcement itself, and the reward given to the one who brings it. In the New Testament, the message of what God has done in Jesus Christ.' : null })),
      words: D.VCHAIN.map(([r, q], i) => ({ id: 'w' + i, verse_id: vid(r), english_word: 'gospel', strongs_number: 'G2098', verses: { text_kjv: q } })),
      cross_references: D.VXREF.map(([r], i) => ({ id: 'x' + i, source_verse: 'Romans_1_16', target_verse: vid(r) })),
    },
    fn: {
      'study-chat': { reply: 'Start with the word **gave**. Everything else in the verse hangs from it.\n\n- *So loved* tells you the manner.\n- *Gave* tells you the measure.\n- *Whosoever believeth* tells you who receives it.\n\n> "God was in Christ, reconciling the world unto himself." — 2 Corinthians 5:19' },
      'study-engine': { response: 'You saw it: “The LORD is my shepherd” — the whole psalm hangs on that first line. Now look at verse 3: who is doing the leading, and why does it say “for his name’s sake”?', answer: 'Verse 14 gives the picture and verse 16 gives the reason.', results: { section_title: 'Deepest tension', deeper_analysis: 'Believing in this chapter is never bare agreement.' } },
      'doctrinal-insight': fail ? err : { doctrinal_insight: D.VDOCT[0][1], theological_meaning: D.VDOCT[1][1], preaching_points: D.VDOCT.map(([h]) => h), commentary: D.VDOCT[2][1] },
      'topical-chains': fail ? err : { topical_chains: Object.values(D.VTOPICS).map(([theme, rows]) => ({ theme, summary: rows.map(r => r[2]).join(' '), scriptures: rows.map(r => r[0]), progression_note: 'Promised, declared, then lived.' })) },
      'word-chain': fail ? err : { word: { english: 'gospel', original: 'εὐαγγέλιον', transliteration: 'euangelion', strongs_number: 'G2098', total_occurrences: 77 }, occurrences: D.VCHAIN.map(([r, q], i) => ({ era: ['Gospels', 'Gospels', 'Acts', 'Epistles', 'Epistles', 'Epistles'][i] || 'Epistles', reference: r, verse_text_kjv: q, usage_here: 'The word names the message itself.', adds_to_meaning: 'Each use adds what the message does to the one who hears it.' })), full_picture: { across_usages: 'The same word each time. Follow it and Romans 1:16 stops standing alone.', theological_significance: 'The gospel is announced, believed and obeyed.', changes_how_you_read_origin: 'Paul is not defending an idea. He is unashamed of something that works.' } },
      'doctrine-timeline': fail ? err : { doctrine_identified: 'Salvation to every one that believeth.', ot_foundation: [{ reference: 'Habakkuk 2:4', verse_text_kjv: 'Behold, his soul which is lifted up is not upright in him: but the just shall live by his faith.', establishes: 'Life by faith, promised before the gospel was preached.' }], progressive_development: D.VTIMELINE.slice(0, 2).map(([r, q, cap]) => ({ reference: r, verse_text_kjv: q, develops: cap })), nt_fulfillment: D.VTIMELINE.slice(2).map(([r, q, cap]) => ({ reference: r, verse_text_kjv: q, fulfills: cap })), formation_implication: 'A people unashamed, because what they carry is power.', apostolic_significance: 'One gospel for the Jew, the Samaritan and the Gentile.' },
      'translation-compare': fail ? err : { primary: { label: 'King James Version (1611)', text: verses[0].text_kjv }, comparisons: D.VTRANS.filter(([k]) => k !== 'KJV').map(([k, n, q]) => ({ label: n, abbreviation: k, text: strip(q) })), word_differences: [{ kjv_word: 'of Christ', other_renderings: [{ translation: 'ESV', rendering: 'the gospel' }, { translation: 'NKJV', rendering: 'the gospel of Christ' }], original_word: 'τοῦ Χριστοῦ', original_transliteration: 'tou Christou', more_accurate: 'KJV', explanation: 'The fuller reading names whose gospel it is.', doctrinal_impact: 'The message is tied to the person.' }], verdict: { best_preserves_meaning: 'The King James, with the New King James beside it.', weakens_doctrine: '', why_kjv_preferred: 'It keeps “of Christ”, and “unto salvation” carries the direction of the power.' } },
      'interpretive-perspectives': fail ? err : { historical_church: { summary: 'Preachers of the first centuries dwelt on where Paul was sending this letter: Rome, the capital of power and pride.', fathers: [{ name: 'Chrysostom', century: '4th century', view: 'He is unashamed there of a crucified Saviour.' }] }, reformation: { summary: 'Read this verse together with the next as the theme of the whole letter.', points: ['The righteousness of God revealed from faith to faith.'] }, evangelical_protestant: { summary: 'The gospel as the announcement that saves the one who trusts it.', agreements: ['Salvation is the work of God.'], differences_from_apostolic: ['Believing is often separated from obeying.'] }, apostolic_analysis: { interpretation: 'The gospel is power you receive, not only truth you agree with.', consistency: { original_language: 'Dynamis is power in action. The verse describes something the gospel does.', historical_context: 'Written ahead of Paul’s visit to Rome, to a church of Jews and Gentiles learning to be one body.', progressive_revelation: 'The order “Jew first, and also the Greek” is the order of Acts 2, 8 and 10.', full_counsel: '1 Corinthians 15 defines the gospel; 2 Thessalonians 1:8 speaks of obeying it.' }, what_others_miss: 'That the verse describes something the gospel does.' }, formation_question: 'What would change if you carried this as power and not only as truth?' },
    },
    ...(nodb ? { bible: () => ({ reference: 'Romans 1:16', verses: [{ book_id: 'ROM', book_name: 'Romans', chapter: 1, verse: 16, text: verses[0].text_kjv }], text: verses[0].text_kjv, translation_id: 'kjv', translation_name: 'King James Version' }) } : {}),
  };
};
