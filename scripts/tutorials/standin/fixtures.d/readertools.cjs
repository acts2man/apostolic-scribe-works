// Bible Reader tools: real answers from production (John 3:16 refs, John 3 counts, "born again", G25).
module.exports = (UID) => {
  const real = require('../tools-real.json');
  const base = (() => { try { return require('./reader.cjs')(UID, {}).tables.verses || []; } catch { return []; } })();
  return {
    tables: {
      bible_highlights: [
        { user_id: UID, book: 'John', chapter: 3, verse: 16, color: 'gold', created_at: '2026-12-13T10:00:00Z', updated_at: '2026-12-13T10:00:00Z' },
        { user_id: UID, book: 'John', chapter: 3, verse: 5, color: 'blue', created_at: '2026-12-12T10:00:00Z', updated_at: '2026-12-12T10:00:00Z' },
      ],
      bible_bookmarks: [
        { user_id: UID, book: 'John', chapter: 3, verse: 3, created_at: '2026-12-13T09:00:00Z' },
        { user_id: UID, book: 'Romans', chapter: 8, verse: 28, created_at: '2026-12-11T09:00:00Z' },
      ],
      verses: [...base,
        { id: 'John 3:3', book: 'John', chapter: 3, verse: 3, text_kjv: 'Jesus answered and said unto him, Verily, verily, I say unto thee, Except a man be born again, he cannot see the kingdom of God.' },
        { id: 'John 3:5', book: 'John', chapter: 3, verse: 5, text_kjv: 'Jesus answered, Verily, verily, I say unto thee, Except a man be born of water and of the Spirit, he cannot enter into the kingdom of God.' },
        { id: 'John 3:16', book: 'John', chapter: 3, verse: 16, text_kjv: 'For God so loved the world, that he gave his only begotten Son, that whosoever believeth in him should not perish, but have everlasting life.' },
        { id: 'Romans 8:28', book: 'Romans', chapter: 8, verse: 28, text_kjv: 'And we know that all things work together for good to them that love God, to them who are the called according to his purpose.' },
        { id: 'Psalms 23:1', book: 'Psalms', chapter: 23, verse: 1, text_kjv: 'The LORD is my shepherd; I shall not want.' },
        { id: 'Psalms 23:2', book: 'Psalms', chapter: 23, verse: 2, text_kjv: 'He maketh me to lie down in green pastures: he leadeth me beside the still waters.' },
        { id: 'Psalms 23:3', book: 'Psalms', chapter: 23, verse: 3, text_kjv: 'He restoreth my soul: he leadeth me in the paths of righteousness for his name’s sake.' },
        { id: 'Romans 5:8', book: 'Romans', chapter: 5, verse: 8, text_kjv: 'But God commendeth his love toward us, in that, while we were yet sinners, Christ died for us.' },
      ],
    },
    rpc: {
      bible_cross_references: real.refs,
      bible_cross_reference_counts: real.counts,
      bible_search: real.search,
      bible_concordance: real.conc,
    },
  };
};
