const fs = require('fs'), path = require('path');
module.exports = UID => {
  const t = (d, h = 9) => new Date(Date.UTC(2026, 11, d, h, 30)).toISOString();
  const base = {
    tables: {
      profiles: [{ id: 'p1', user_id: UID, display_name: 'Troy Johnson', avatar_url: null, role: 'minister', intent: 'build_message', preaching_style: 'revelatory', context_tier: 'standard', kb_entry_limit: null, experience_level: null, onboarding_completed: true, victory_pin_hash: 'x', created_at: t(1), updated_at: t(1) }],
      user_roles: [{ user_id: UID, role: 'owner' }],
      subscriptions: [],
      kjv_strongs: [{ id: 1 }],
      sermons: [
        ['The Vine and the Branches', 'John 15:1-8', 'in_progress', 12], ['He Must Needs Go Through Samaria', 'John 4:4', 'draft', 9], ['The Sound of Abundance of Rain', '1 Kings 18:41', 'draft', 6],
        ['The Oil Stayed', '2 Kings 4:6', 'idea', 5], ['Can These Bones Live?', 'Ezekiel 37:3', 'complete', 3], ['Tarry Until', 'Luke 24:49', 'complete', 2], ['Not Ashamed', 'Romans 1:16', 'ready', 1],
      ].map(([title, scripture, status, d], i) => ({ id: 's' + i, user_id: UID, title, scripture, status, topic: null, tone: null, audience: null, goal: null, prep_stage: 'draft', use_voice: true, content: {}, created_at: t(d), updated_at: t(d) })),
      knowledge_base_entries: Array.from({ length: 10 }, (_, i) => ({ id: 'k' + i, user_id: UID, title: 'Message ' + (i + 1), content: 'Example content.', content_type: 'sermon', tags: [], created_at: t(1), updated_at: t(1) })),
      voice_profiles: [{ id: 'v1', emphasis_style: null, user_id: UID, overall_confidence: 78, confidence_stage: 'strong', total_uploads_analyzed: 10, created_at: t(1), updated_at: t(1) }],
    },
    // my_credits decides which screens open (useAccess, since 2026-12-15): a Minister member mid-month.
    rpc: { my_credits: { exempt: false, plan: 'minister', victory_addon: true, trial: 0, trial_ends_at: null, plan_credits: 3120, plan_allowance: 4000, plan_period_end: t(31), pack: 0, pack_expires_at: null, total: 3120 } }, fn: { 'check-subscription': { subscribed: true, plan: 'minister_plus', subscription_end: null }, 'victory-pin': { ok: true, unlocked: true, hasPin: true } },
    bible: u => ({ reference: 'John 15', verses: Array.from({ length: 27 }, (_, i) => ({ book_id: 'JHN', book_name: 'John', chapter: 15, verse: i + 1, text: ['I am the true vine, and my Father is the husbandman.', 'Every branch in me that beareth not fruit he taketh away: and every branch that beareth fruit, he purgeth it, that it may bring forth more fruit.', 'Now ye are clean through the word which I have spoken unto you.', 'Abide in me, and I in you. As the branch cannot bear fruit of itself, except it abide in the vine; no more can ye, except ye abide in me.', 'I am the vine, ye are the branches: He that abideth in me, and I in him, the same bringeth forth much fruit: for without me ye can do nothing.'][i % 5] })), text: '', translation_id: 'kjv', translation_name: 'King James Version' }),
  };
  // Each screen keeps its own example data in fixtures.d/<name>.cjs: module.exports = (UID, t) => ({ tables, rpc, fn })
  const dir = path.join(__dirname, 'fixtures.d');
  for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.cjs')).sort()) {
    const extra = require(path.join(dir, f))(UID, t) || {};
    Object.assign(base.tables, extra.tables || {}); Object.assign(base.rpc, extra.rpc || {}); Object.assign(base.fn, extra.fn || {});
    if (extra.bible) base.bible = extra.bible;
  }
  return base;
};
