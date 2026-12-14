// Walk in Victory — "Rebuild the Wall". Example data for the stand-in user.
//
// Twenty-two watches across the last twenty-four nights, ending last night, so the wall,
// its cracks and repairs, Today's charge and the Night Ride have something true to compute.
//   WALL_TODAY=YYYY-MM-DD  the watch day the data is laid out back from (default: today, local)
//   WALL_EMPTY=1           a user with no watches at all
//   WALL_AWAY=1            the same watches, but the last one ten nights ago (returning)
//   WALL_DRAFT=1           this morning's prayer already logged (an unsealed row for today)
//   WALL_FAST=1            a fast set: sunrise to sunset, Mon and Thu, against the Mouth
//   WALL_PIN=setup|locked  first-time PIN setup, or locked after five wrong PINs
//                          (default: a PIN exists; 0000 is wrong, anything else opens it)
module.exports = (UID) => {
  const pad = (n) => String(n).padStart(2, '0');
  const base = (() => {
    if (process.env.WALL_TODAY) { const [y, m, d] = process.env.WALL_TODAY.split('-').map(Number); return Date.UTC(y, m - 1, d); }
    const n = new Date(); if (n.getHours() < 4) n.setDate(n.getDate() - 1); return Date.UTC(n.getFullYear(), n.getMonth(), n.getDate());
  })();
  const shift = process.env.WALL_AWAY ? 10 : 0;
  const day = (ago) => { const d = new Date(base - (ago + shift) * 86400000); return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`; };
  const today = day(-shift);
  const G = { Lust: 'eyes', Comparison: 'eyes', Fear: 'ears', 'The tongue': 'mouth', Anger: 'mouth', Discouragement: 'mind', Offense: 'mind', Temptation: 'company' };
  const m = (enemy, verdict, when, where, line) => ({ enemy, gate: G[enemy], verdict, when, where, ...(line ? { line } : {}) });
  const P = (mins, when = 'Morning', spirit = false) => ({ prayer_minutes: mins, prayer_when: mins ? when : null, prayed_in_spirit: spirit });
  const nights = [
    [24, [m('Lust', 'through', 'Night', 'Online')], P(0)],
    [23, [m('Fear', 'through', 'Evening', 'Home'), m('Comparison', 'held', 'Afternoon', 'Work')], P(0)],
    [22, [], P(10), { thanks: 'A quiet Sunday. Thank You for the house of God.' }],
    [21, [m('Lust', 'held', 'Night', 'Online', 'Phone in the kitchen by ten.')], P(10)],
    [19, [m('The tongue', 'through', 'Afternoon', 'Work', 'The three o’clock meeting.'), m('Anger', 'through', 'Afternoon', 'Work')], P(0)],
    [18, [m('Fear', 'held', 'Evening', 'Home')], P(15)],
    [17, [m('Lust', 'held', 'Night', 'Home'), m('Temptation', 'held', 'Evening', 'Out')], P(10)],
    [16, [m('Discouragement', 'through', 'Evening', 'Home')], P(0)],
    [15, [m('The tongue', 'held', 'Afternoon', 'Work')], P(10), { fasted: true }],
    [14, [m('Fear', 'held', 'Evening', 'Home')], P(10)],
    [12, [m('Offense', 'held', 'Evening', 'Church'), m('Lust', 'held', 'Night', 'Online')], P(20, 'Morning', true)],
    [11, [m('Comparison', 'held', 'Afternoon', 'Out')], P(5, 'Afternoon')],
    [10, [m('The tongue', 'through', 'Afternoon', 'Work', 'Answered him before he finished.')], P(0)],
    [9, [m('Fear', 'held', 'Evening', 'Home'), m('Discouragement', 'held', 'Evening', 'Home')], P(10)],
    [8, [m('Lust', 'held', 'Night', 'Online')], P(10)],
    [7, [m('The tongue', 'held', 'Afternoon', 'Work'), m('Anger', 'held', 'Afternoon', 'Work')], P(10), { fasted: true }],
    [5, [m('Discouragement', 'held', 'Evening', 'Home')], P(10)],
    [4, [m('The tongue', 'through', 'Afternoon', 'Work'), m('Offense', 'through', 'Evening', 'Home', 'Same name again.')], P(0)],
    [3, [m('Fear', 'held', 'Evening', 'Home')], P(10, 'Morning', true)],
    [2, [m('Lust', 'held', 'Night', 'Online'), m('Offense', 'held', 'Evening', 'Home')], P(15)],
    [1, [m('The tongue', 'held', 'Afternoon', 'Work')], P(10), { sealed_line: 'Psalm 141:3 before I walk into work.' }],
  ];
  const watches = process.env.WALL_EMPTY ? [] : nights.map(([ago, marks, p, extra], i) => ({
    id: 'w' + i, user_id: UID, watch_date: day(ago), marks, nothing_came: !marks.length, thanks: null, ...p, prayer_note: null,
    word_read: p.prayer_minutes ? 'James 3' : null, word_said: null, word_answers: {}, fasted: false, sealed_line: null,
    sealed_at: day(ago) + 'T21:40:00Z', created_at: day(ago) + 'T21:40:00Z', updated_at: day(ago) + 'T21:40:00Z', ...(extra || {}),
  }));
  if (process.env.WALL_DRAFT) watches.push({ id: 'wd', user_id: UID, watch_date: today, marks: [], nothing_came: false, ...P(10, 'Morning', true), prayer_note: 'The meeting.', word_read: null, word_said: null, word_answers: {}, fasted: false, sealed_line: null, sealed_at: null, created_at: today + 'T07:10:00Z', updated_at: today + 'T07:10:00Z' });

  const V = (ref, text) => ({ ref, text });
  const written = {
    Lust: ['“It’s only looking.”', 'Decide at the gate, not in the room. Name tonight what you will not set before your eyes tomorrow, and where it usually finds you.', [V('Job 31:1', 'I made a covenant with mine eyes; why then should I think upon a maid?'), V('Psalm 101:3', 'I will set no wicked thing before mine eyes:'), V('1 Corinthians 10:13', 'There hath no temptation taken you but such as is common to man: but God is faithful, who will not suffer you to be tempted above that ye are able; but will with the temptation also make a way to escape, that ye may be able to bear it.')]],
    Fear: ['“What you heard is what will happen.”', 'Fear comes by hearing too. Before you count what you’re afraid of, count what you listened to today — and turn one of those voices off tomorrow.', [V('2 Timothy 1:7', 'For God hath not given us the spirit of fear; but of power, and of love, and of a sound mind.'), V('Psalm 56:3', 'What time I am afraid, I will trust in thee.'), V('Isaiah 41:10', 'Fear thou not; for I am with thee: be not dismayed; for I am thy God: I will strengthen thee; yea, I will help thee; yea, I will uphold thee with the right hand of my righteousness.')]],
    'The tongue': ['“If you don’t say it now, you lose.”', 'Before you answer anyone who has pushed you, take one full breath and ask: does this need saying, and does it need saying by me, now? If the answer is no, the silence is the victory.', [V('Psalm 141:3', 'Set a watch, O LORD, before my mouth; keep the door of my lips.'), V('Proverbs 15:1', 'A soft answer turneth away wrath: but grievous words stir up anger.'), V('James 3:2', 'For in many things we offend all. If any man offend not in word, the same is a perfect man, and able also to bridle the whole body.')]],
    Anger: ['“You have a right to be angry, so you have a right to act on it.”', 'Don’t let the sun go down on it. Anything still hot when you keep the watch gets named tonight, not carried to bed.', [V('Ephesians 4:26', 'Be ye angry, and sin not: let not the sun go down upon your wrath:'), V('Proverbs 16:32', 'He that is slow to anger is better than the mighty; and he that ruleth his spirit than he that taketh a city.'), V('James 1:19', 'Wherefore, my beloved brethren, let every man be swift to hear, slow to speak, slow to wrath:')]],
    Discouragement: ['“Nothing is changing. Look at the record.”', 'Look at the record — really look. Open the wall and count the stones you laid on the nights you were sure nothing was changing.', [V('Galatians 6:9', 'And let us not be weary in well doing: for in due season we shall reap, if we faint not.'), V('Psalm 42:11', 'Why art thou cast down, O my soul? and why art thou disquieted within me? hope thou in God: for I shall yet praise him, who is the health of my countenance, and my God.'), V('Isaiah 40:31', 'But they that wait upon the LORD shall renew their strength; they shall mount up with wings as eagles; they shall run, and not be weary; and they shall walk, and not faint.')]],
    Offense: ['“Rehearse it. Get it right for when you see them.”', 'Rehearsing is how offense moves in. The moment you catch yourself replaying it, say the verse out loud and put it down.', [V('Proverbs 19:11', 'The discretion of a man deferreth his anger; and it is his glory to pass over a transgression.'), V('Ephesians 4:32', 'And be ye kind one to another, tenderhearted, forgiving one another, even as God for Christ’s sake hath forgiven you.')]],
  };
  const order = [['eyes', ['Lust', 'Comparison', 'Worldliness']], ['ears', ['Fear', 'Anxiety', 'Confusion']], ['mouth', ['The tongue', 'Anger', 'Complaining']], ['mind', ['Discouragement', 'Offense', 'Shame', 'Pride']], ['company', ['Temptation', 'Idleness', 'Compromise']]];
  const manuals = order.flatMap(([gate, es], gi) => es.map((enemy, i) => {
    const w = written[enemy];
    return { id: 'fm-' + enemy, enemy, gate, is_written: !!w, lie: w ? w[0] : null, practice: w ? w[1] : null, verses: w ? w[2] : [], display_order: (gi + 1) * 10 + i, is_published: true };
  }));

  const areas = [['ruling-your-spirit', 'Ruling Your Spirit', 'daily-vigilance', true, 'daily'], ['prayer', 'Prayer', 'ladder', false, 'daily'], ['the-word', 'The Word', 'ladder', false, 'weekly'], ['ministry', 'Ministry', 'commitment', false, 'weekly'], ['submission', 'Submission', 'reflection', false, 'weekly']];
  const iso = (ago, h = 8) => new Date(base - ago * 86400000 + h * 3600000).toISOString();
  const pinMode = process.env.WALL_PIN || '';
  let tries = 5;
  return {
    tables: {
      victory_watches: watches,
      victory_field_manuals: manuals,
      victory_drill_progress: process.env.WALL_EMPTY ? [] : [{ enemy: 'The tongue', verse_ref: 'Proverbs 15:1', times_said: 2, last_said_at: iso(3) }, { enemy: 'Lust', verse_ref: 'Job 31:1', times_said: 3, last_said_at: iso(8) }, { enemy: 'Fear', verse_ref: '2 Timothy 1:7', times_said: 1, last_said_at: iso(9) }],
      victory_fasts: process.env.WALL_FAST ? [{ id: 'f1', user_id: UID, kind: 'Sunrise to sunset', days: ['Mon', 'Thu'], gate: 'mouth', started_on: day(6), ended_on: null }] : [],
      victory_assemblies: [],
      victory_knowledge_base: process.env.WALL_EMPTY ? [] : [
        { id: 'vk1', user_id: UID, title: 'Where my temper comes from', content: 'My father answered everything with volume. I promised I wouldn’t, and then I did it to my own boys…', category: 'struggle_history', tags: [], created_at: iso(70), updated_at: iso(70) },
        { id: 'vk2', user_id: UID, title: 'Reading consistency', content: 'I struggle to finish what I start, especially sitting down with the Word without distraction…', category: 'life_context', tags: [], created_at: iso(240), updated_at: iso(240) },
        { id: 'vk3', user_id: UID, title: 'What I’m believing God for', content: 'A house where my sons hear me pray more than they hear me raise my voice.', category: 'goal', tags: [], created_at: iso(29), updated_at: iso(29) },
      ],
      victory_profiles: process.env.WALL_EMPTY ? [] : [{ id: 'vp1', user_id: UID, background_summary: 'Raised in church, came back to God at 31. Married, two sons. Works in operations; long days.', spiritual_journey: null, current_season: 'Rebuilding. “I start things and I don’t finish them, and I’m done living like that.”', strengths: ['Faithful in the house of God', 'Honest when it costs', 'Generous'], weakness_areas: ['The tongue under pressure', 'Finishing what he starts in the Word'], life_themes: [], baptized_in_jesus_name: null, filled_with_holy_ghost: null, church_connected: null, church_name: null, profile_depth: 40, raw_context: null, created_at: iso(200), updated_at: iso(20) }],
      victory_area_teachings: areas.map(([slug, title, archetype, is_keystone, cadence], i) => ({ id: 'vt' + i, slug, title, tagline: null, archetype, is_keystone, display_order: i, is_published: true, why_html: null, principle_html: null, accountability_html: null, progression: [], practice: { cadence }, scripture_anchor: [], created_at: iso(300), updated_at: iso(300) })),
      victory_area_plans: areas.map(([slug, , archetype], i) => ({ id: 'vpl' + i, user_id: UID, area_slug: slug, archetype, progress: {}, status: 'active', last_activity_at: iso(2), created_at: iso(120), updated_at: iso(2) })),
      victory_area_activity: [[1, 'prayer', 'practice'], [2, 'ruling-your-spirit', 'reflection'], [3, 'prayer', 'practice'], [5, 'the-word', 'practice'], [9, 'prayer', 'practice'], [12, 'ministry', 'commitment'], [15, 'prayer', 'practice']].map(([ago, area_slug, event_type], i) => ({ id: 'va' + i, user_id: UID, plan_id: 'vpl0', area_slug, event_type, detail: {}, created_at: iso(ago) })),
      victory_battles: [], victory_entries: [], victory_teachings: [],
    },
    fn: {
      'victory-pin': (req) => {
        let body = {}; try { body = JSON.parse(req.postData() || '{}'); } catch (e) {}
        if (body.action === 'status') return pinMode === 'locked' ? { locked: true, retryAfterSeconds: 840, hasPin: true } : { hasPin: pinMode !== 'setup' };
        if (body.action === 'verify') {
          if (pinMode === 'locked' || tries <= 0) return { ok: false, locked: true, retryAfterSeconds: 900 };
          if (body.pin === '0000') { tries -= 1; return tries <= 0 ? { ok: false, locked: true, retryAfterSeconds: 900 } : { ok: false, remainingAttempts: tries }; }
          return { ok: true };
        }
        if (body.action === 'set' || body.action === 'reset') return { ok: true };
        return { ok: true };
      },
      'victory-teach': { success: true, mode: 'chat', markdown: 'Troy, I can see the Mouth gate on your wall. Psalm 141:3 before you walk into work tomorrow.' },
    },
  };
};
