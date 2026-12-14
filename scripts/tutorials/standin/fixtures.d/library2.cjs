// Example data for My Sermons and the Knowledge Base (library, upload, voice report).
//
// What each screen reads, so the rows below make sense:
//   My Sermons         table sermons (user_id = me, updated_at desc — the mock does not sort, so rows are newest first)
//   KB library         table knowledge_base_entries (user_id = me, created_at desc)
//                      rpc   voice_corpus_overview  -> [{ id, title, chars, score, voice_rank }]  (useVoiceTraining)
//                      rpc   rank_voice_corpus / add_to_voice_training / remove_from_voice_training
//                      counts (HEAD, count=exact): knowledge_base_entries where voice_rank is not null,
//                             phrasebook_v2, voice_preferences, correction_memory (active, not conversational)
//   Standing rules     table voice_preferences where preference_type = 'standing_rule' (useVoiceRules)
//   Voice report       NOT a table read. useVoiceProfile POSTs to the edge function `analyze-voice`
//                      with { action: "get_profile" } and expects { ok: true, exists: true, ...profile }.
//                      The base fixture put a row in tables.voice_profiles, which nothing in the browser
//                      asks for; the function answered {} so `exists` was falsy and every screen that
//                      shows voice confidence (the Overview too) read 0%. The `fn` entry below fixes that.
//
// Switches. L2_PROFILE is read when the request arrives, so a script can flip it between pages; the
// others are read once, when mock.cjs loads (a script can still replace F.tables.* / F.rpc.* itself):
//   L2_PROFILE=none    the account has no voice report yet      L2_PROFILE=error   the report fails to load
//   L2_KB=empty        an empty library                         L2_KB=extra        two more entries that do not teach the voice
//   L2_RULES=none      no standing rules                        L2_SERMONS=empty   no messages at all
// Notes:
//  - mock.cjs ignores `not.is.null`, so with L2_KB=extra the "of 10" count would read 12 under plain
//    look.cjs. library2-shots.cjs answers that one count itself.
//  - `sermons` is the one table another screen is likely to want its own rows for (the Message Builder).
//    If a fixture that loads before this one defines it, this file leaves it alone unless L2_SERMONS is set
//    (L2_SERMONS=mine forces these rows).
module.exports = (UID, t) => {
  const env = k => process.env[k] || '';
  const fs = require('fs'), path = require('path');
  const claimedEarlier = name => fs.readdirSync(__dirname).filter(f => f.endsWith('.cjs') && f < path.basename(__filename))
    .some(f => new RegExp('\\b' + name + '\\s*:').test(fs.readFileSync(path.join(__dirname, f), 'utf8')));

  /* ── My Sermons ── */
  const sermons = [
    ['s0', 'The Vine and the Branches', 'John 15:1-8', 'in_progress', 12, 9, 'People working for God without staying connected to Him. Connection comes before production.'],
    ['s7', 'Nothing But Leaves', 'Mark 11:13', 'idea', 12, 7, 'A tree can look alive from the road. He came looking for fruit.'],
    ['s6', 'Not Ashamed', 'Romans 1:16', 'ready', 11, 9, 'The gospel is not a description of the power of God. It is the power of God.'],
    ['s1', 'He Must Needs Go Through Samaria', 'John 4:4', 'draft', 9, 9, 'The detour that was an appointment. He went where the need was, not where the road was.'],
    ['s2', 'The Sound of Abundance of Rain', '1 Kings 18:41', 'draft', 6, 9, 'Elijah heard it before a cloud was in the sky. Faith hears what the eye cannot yet see.'],
    ['s3', 'The Oil Stayed', '2 Kings 4:6', 'idea', 2, 9, 'The oil flowed as long as there was a vessel to fill. The supply was never the limit.'],
    ['s4', 'Can These Bones Live?', 'Ezekiel 37:3', 'complete', -1, 9, 'The word comes first. Then the shaking. Then the breath.'],
    ['s5', 'Tarry Until', 'Luke 24:49', 'complete', -8, 9, 'Power is promised to those who wait for it. The waiting is part of the receiving.'],
  ].map(([id, title, scripture, status, d, h, topic]) => ({ id, user_id: UID, title, scripture, status, topic, tone: null, audience: null, goal: null, prep_stage: 'draft', use_voice: true, preaching_style: null, content: {}, created_at: t(d, h), updated_at: t(d, h) }));

  /* ── Knowledge Base ── */
  const kb = [
    ['k1', 'Can These Bones Live?', 1, 4.6, '2026-11-29', 'prophetic', ['Ezekiel 37:1-14'], ['Revival', 'The Word', 'sunday-night', 'manuscript'], 'Look at where God puts the prophet. Not on the edge of the valley. In the midst of it. He makes him walk round about the bones… and he says they were very dry. God does not hide the condition from the man He is about to use.\n\nAnd then the question. “Son of man, can these bones live?” God is not asking for information. He is asking what the prophet believes about the word he is about to speak.'],
    ['k2', 'Tarry Ye in the City', 2, 4.4, '2026-11-22', 'teaching', ['Luke 24:49', 'Acts 1:8'], ['Holy Ghost', 'Waiting', 'sunday-morning', 'manuscript'], 'He did not say go. Not yet. He said tarry. The same Lord who gave them the whole world as their field told them not to take one step into it without power.\n\nThis is the order. Power before witness. Every time.'],
    ['k3', 'The Law of the Seed', 3, 4.3, '2026-11-08', 'teaching', ['Galatians 6:7-9', 'Genesis 8:22'], ['Seed and harvest', 'Patience', 'sunday-night'], '“Be not deceived; God is not mocked: for whatsoever a man soweth, that shall he also reap.” This is not a threat. This is a law. And a law does not care whether you believe in it.\n\nSeed does three things. It reproduces after its kind. It multiplies. And it takes time.'],
    ['k4', 'Root and Fruit', 4, 4.1, '2026-10-25', 'pastoral', ['Matthew 7:16-20'], ['Root and fruit', 'Diagnosis', 'sunday-morning'], 'We keep trying to change the fruit. We pick it off. We paint it. We apologise for it. And next season the same tree gives the same fruit… because nobody went to the root.'],
    ['k5', 'Rivers, Not Reservoirs', 5, 4.0, '2026-10-11', 'revival', ['John 7:37-39'], ['Source and flow', 'Holy Ghost', 'revival'], 'He did not say a river. He said rivers. And He did not say they would flow into you. He said out of you. What God puts in a man was never meant to stop there.'],
    ['k6', 'Faith in the Fire', 6, 3.9, '2026-09-27', 'prophetic', ['Daniel 3:16-18'], ['Faith', 'Perseverance', 'youth'], '“But if not.” Three words. That is the difference between faith and a bargain. They did not say God will. They said God is able… and if He does not, we still will not bow.'],
    ['k7', 'What Is in Thine Hand?', 7, 3.8, '2026-09-13', 'teaching', ['Exodus 4:1-5'], ['Calling', 'Obedience', 'conference'], 'God did not ask Moses what he lacked. He asked him what he had. A rod. A shepherd’s stick. And God said, cast it on the ground.'],
    ['k8', 'He Must Needs Go Through Samaria', 8, 3.7, '2026-08-30', 'evangelistic', ['John 4:4-26'], ['Evangelism', 'The one', 'sunday-night'], 'There was another road. Every Jew knew it. You went around. But the scripture says He must needs go through… because there was a woman at a well who did not know she had an appointment.'],
    ['k9', 'The Sound of Abundance of Rain', 9, 3.6, '2026-08-16', 'revival', ['1 Kings 18:41-45'], ['Faith', 'Prayer', 'revival'], 'There was not a cloud in the sky. Three and a half years without rain. And the prophet said, I hear something. Faith has ears before it has eyes.'],
    ['k10', 'The Oil Stayed', 10, 3.5, '2026-08-02', 'pastoral', ['2 Kings 4:1-7'], ['Provision', 'Capacity', 'sunday-morning'], 'Read it slowly. “And the oil stayed.” It did not run out. It stayed… when there was not a vessel more. The supply was never the problem. The room was.'],
  ];
  const kbExtra = [
    ['k11', 'Wednesday teaching notes — Acts 2', null, 1.6, '2026-07-22', 'teaching', ['Acts 2:1-41'], ['outline', 'teaching'], '1. The promise (v.1-4)\n2. The crowd (v.5-13)\n3. The sermon (v.14-36)\n4. The response (v.37-41)\n\nTie back to Luke 24:49.'],
    ['k12', 'My Preaching Style', null, 2.4, null, null, [], ['Style', 'Structure'], 'I start in the text, not with a story about my week. I stay with one truth and go down into it rather than giving three points. I diagnose before I encourage. I slow down before the altar.'],
  ];
  const kbRow = ([id, title, voice_rank, , date_preached, tone, scripture_refs, tags, content], i) => ({ id, user_id: UID, title, content, tags, scripture_refs, tone, date_preached, voice_rank, register: null, embedding: null, voice_extract: null, voice_extract_at: null, voice_extract_tokens: null, created_at: t(10 - i, 9), updated_at: t(10 - i, 9) });
  const corpusRow = ([id, title, voice_rank, score, , , , , content]) => ({ id, title, chars: content.length, score, voice_rank });
  const all = env('L2_KB') === 'empty' ? [] : env('L2_KB') === 'extra' ? [...kb, ...kbExtra] : kb;

  const rules = env('L2_RULES') === 'none' ? [] : [
    ['Never open with a generic statement like “We all tend to…” — start in the text or in the burden.', false],
    ['Keep the altar call slow. Decelerate before the call, revisit the burden, then draw.', true],
    ['Use KJV wording in every quotation, and never paraphrase a verse as though it were quoted.', true],
  ].map(([content, is_preferred], i) => ({ id: 'vr' + i, user_id: UID, preference_type: 'standing_rule', content, is_preferred, strength: 1, context: null, source_feedback_ids: null, created_at: t(3 + i), updated_at: t(3 + i) }));

  /* ── The voice report, in the shape `analyze-voice` returns it ── */
  const profile = {
    core_identity: { dominant_opening: 'context_first', revelation_method: 'law_and_principle', application_approach: 'diagnostic', intensity_pattern: 'slow_build', scripture_approach: 'verse_to_verse' },
    structural_profile: {
      opening_style: { observed_patterns: ['Scene-setting', 'Direct address'] },
      intensity_curve: { wave_description: 'You build slowly, peak in the revelation, and rise a second time at the prophetic build.', opening_energy: 'Slow build', peak_placement: 'Two peaks', deceleration_style: 'Slows before the altar' },
      transition_style: { observed_patterns: ['“Now here is where it presses on us.”', '“So the question tonight is not… the question is…”'] },
    },
    tone_profile: { warmth: 6, urgency: 8, directness: 9, tenderness: 5, confrontation: 8 },
    theme_map: {
      revelation_style: { observed_methods: ['One law'] },
      burden_pattern: { burden_introduction_style: 'The burdens that return: connection before activity, obedience before feeling, and the cost of delay.', recurring_burdens: ['Connection', 'Obedience', 'Delay'] },
    },
    application_style: { pronoun_tendency: 'Direct “you”', pressure_method: 'Identity shift', listener_experience: 'Confrontation' },
    altar_call_profile: { dominant_style: 'slow_draw', draw_method: 'Invitation by need', deceleration_before_call: true, burden_revisited: true, categories_addressed: true },
    phrasebook: { verified_phrases: [{ phrase: 'Say it with me, church.' }, { phrase: 'Every time.' }, { phrase: 'This is what Jesus is saying.' }, { phrase: 'Not less. Nothing.' }] },
    delivery_variation: { scripture_handling: { scripture_placement: 'Text first', explanation_depth: 'Quoted, not paraphrased' } },
    emotional_arc: {}, context_coverage: {},
    preaching_mind: {
      entry_pattern: { dominant_pattern: 'context_first', how_burden_enters: 'You enter through the setting of the text or through the revelation itself. You do not open with a general remark about people.', observed_patterns: ['Context-first', 'Revelation-first'] },
      revelation_development: { dominant_method: 'law_and_principle', how_truth_unfolds: 'Truth unfolds through a governing law, set beside a second system that works the same way, and unveiled a layer at a time.', observed_methods: ['Parallel systems', 'Law and principle', 'Progressive unveiling'] },
      concept_expansion: { dominant_style: 'single_concept_depth', expansion_method: 'You stay deep inside one concept before moving. A message of yours is one truth taken all the way down, not several points.', dwell_time: 'long', observed_styles: ['One concept'] },
      interpretive_habit: { dominant_approach: 'verse_to_verse', scripture_reasoning: 'You connect verse to verse, name the law that governs them, and move from the context to the doctrine.', observed_approaches: ['Verse to verse', 'Context to doctrine'] },
      burden_framing: { dominant_frame: 'diagnostic', how_burden_crystallizes: 'A burden becomes a diagnosis in your hands: what is actually wrong is named before any comfort is offered.', observed_frames: ['Diagnostic', 'Internal'] },
      application_logic: {},
      governing_metaphors: { dominant_framework: 'cause_and_effect', how_systems_are_used: 'Your reasoning is built on paired laws of cause and effect.', recurring_frameworks: [{ framework: 'seed_and_harvest' }, { framework: 'source_and_flow' }, { framework: 'root_and_fruit' }, { framework: 'connection_and_production' }] },
    },
    category_confidence: { structural: 'strong', cadence: 'strong', tone: 'moderate', phrase: 'moderate', theological: 'deeply_verified', application: 'early_pattern', altar_call: 'insufficient_evidence', context_coverage: 'moderate', overall: 'strong' },
    cadence_profile: {
      sentence_rhythm: { dominant_rhythm: 'short_declarative', impact_shortening: true, avg_sentence_length: 'Short declaratives', short_long_ratio: 'Ellipses for breath', flowing_layered: false, confidence_score: 88 },
      repetition_mechanics: { repetition_frequency: 'frequent', repetition_purpose: 'conviction', repetition_type: 'Drumbeat', escalation_pattern: 'rising', spacing: 'Callback' },
      clause_stacking: { uses_multi_clause: true, stacking_style: 'negation_then_turn', long_to_short_shift: true, typical_stack_depth: 'Three deep' },
      emphasis_placement: { emphasis_position: 'at_the_peak', declarative_frequency: 'high', emphasis_style: 'Declarative' },
      pressure_curve: { section_pattern: 'rising', release_style: 'late', paragraph_build: 'Late release', build_method: 'Tension first' },
      delivery_mode_shifts: { dominant_mode: 'teaching', shift_frequency: 'at_the_turn', detected_modes: ['Teaching', 'Direct address', 'Pressing'] },
    },
    overall_confidence: 78, confidence_stage: 'strong', total_uploads_analyzed: 10, total_words_analyzed: 41200,
    upload_guidance: ['A message with the altar call written out in full.', 'An evangelistic message, to read how you build toward salvation.'],
    analysis_log: [{ at: t(11), words_added: 4720, confidence_delta: 6 }],
  };
  const voice = req => {
    let body = {}; try { body = JSON.parse(req.postData() || '{}'); } catch (e) {}
    if (body.action === 'analyze_tone') return { ok: true, tone: 'prophetic', reason: 'declarative, text-driven, and pressing toward a response' };
    if (body.action === 'analyze' || body.action === 'recalibrate') return { ok: true, ...profile };
    if (env('L2_PROFILE') === 'error') return { ok: false, error: 'The voice report could not be read just now.' };
    if (env('L2_PROFILE') === 'none') return { ok: true, exists: false };
    return { ok: true, exists: true, ...profile };
  };

  return {
    tables: {
      ...(!env('L2_SERMONS') && claimedEarlier('sermons') ? {} : { sermons: env('L2_SERMONS') === 'empty' ? [] : sermons }),
      knowledge_base_entries: all.map(kbRow),
      voice_preferences: rules,
      phrasebook_v2: Array.from({ length: all.length ? 184 : 0 }, (_, i) => ({ id: 'ph' + i, user_id: UID, phrase_text: 'Every time.', function_category: 'emphasis', confidence: 'verified', occurrence_count: 3, source_entry_ids: null, first_seen_at: t(1), last_seen_at: t(1) })),
    },
    rpc: {
      voice_corpus_overview: all.map(corpusRow),
      rank_voice_corpus: all.filter(r => r[2] != null).map(r => ({ id: r[0] })),
      add_to_voice_training: 1,
      remove_from_voice_training: [],
    },
    fn: { 'analyze-voice': voice },
  };
};
