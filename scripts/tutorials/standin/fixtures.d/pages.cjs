// Example data for the "pages" screens: Getting Started guides, Resource Library, Topics,
// Illustrations, Settings and My Account.
//
// Only My Account and Settings read anything of their own. The guides read
// message_builder_guide_sections / victory_guide_sections; leaving those tables empty is the
// real default state (the built-in text shows), so nothing is added for them here.
//
// Switches, for the other states of My Account and Settings:
//   PAGES_PLAN=free        a free account that is not the owner (no subscription row, no owner role)
//   PAGES_PLAN=paid        a paying subscriber who is not the owner (so Settings shows a renewal date)
//   PAGES_BILLING=none     Stripe answers "no customer yet" (no invoices, no packs)
//   PAGES_BILLING=fail     the billing function answers with an error
//   PAGES_BILLING=bare     the billing function answers 200 with an empty object (the case that used to crash)
//   PAGES_USAGE=none       no usage recorded yet
module.exports = (UID, t) => {
  const free = process.env.PAGES_PLAN === 'free', paid = process.env.PAGES_PLAN === 'paid';
  const periodEnd = new Date(Date.UTC(2027, 0, 1, 9, 30)).toISOString();
  const billing = process.env.PAGES_BILLING || '';
  const ts = (y, m, d) => Math.floor(Date.UTC(y, m, d, 9, 30) / 1000);

  // What account-billing really returns (supabase/functions/account-billing/index.ts):
  // { billing_configured, invoices[], total_paid?, packs[], note? } — or { error } with a 5xx.
  const invoices = [
    ['in_1QdEx3', 'MOS-0003', ts(2026, 11, 1)], ['in_1QcEx2', 'MOS-0002', ts(2026, 10, 1)], ['in_1QbEx1', 'MOS-0001', ts(2026, 9, 1)],
  ].map(([id, number, created]) => ({ id, number, created, status: 'paid', amount_paid: 2999, amount_due: 2999, currency: 'usd', pdf: 'https://example.com/invoice/' + number + '.pdf', url: 'https://example.com/invoice/' + number, description: 'Subscription' }));
  const packs = [{ id: 'small', label: '10 generations' }, { id: 'medium', label: '25 generations' }];
  const accountBilling =
    billing === 'bare' ? {} :
    billing === 'fail' ? { error: 'Error: Stripe request failed' } :
    billing === 'none' || free ? { billing_configured: true, invoices: [], packs: [], note: 'No Stripe customer yet — nothing has been billed to this account.' } :
    { billing_configured: true, invoices, total_paid: invoices.reduce((a, i) => a + i.amount_paid, 0), packs };

  // ai_usage_events: what My Account groups into "Where your usage went".
  const mix = [['generate-direct', 14, 5200, 6900], ['job-worker', 9, 4100, 3800], ['study-chat', 22, 1500, 700], ['victory-teach', 6, 1900, 1100], ['extract-phrasebook-v2', 3, 8800, 2100], ['sermon-chat', 11, 1700, 900]];
  const usage = process.env.PAGES_USAGE === 'none' ? [] : mix.flatMap(([fn, n, i, o], k) => Array.from({ length: n }, (_, j) => ({
    id: `u${k}-${j}`, user_id: UID, job_id: null, function_name: fn, label: null, model: 'example', input_tokens: i + j * 37, output_tokens: o + j * 21,
    cache_read_tokens: 0, cache_write_tokens: 0, cost_usd: null, duration_ms: 4000, created_at: t(1 + ((k * 3 + j) % 12), 10),
  })));

  const tables = {
    subscriptions: free ? [] : [{ id: 'sub1', user_id: UID, plan: 'minister_plus', status: 'active', sermon_generations_used: 37, sermon_generations_limit: 150, current_period_start: t(1), current_period_end: periodEnd, stripe_customer_id: 'cus_example', created_at: t(1), updated_at: t(1) }],
    ai_usage_events: usage,
    // job_type is 'study' on purpose: the Message Builder looks for a recent job_type = 'sermon' to recover, and must not find these.
    ai_jobs: Array.from({ length: 23 }, (_, i) => ({ id: 'acct-job-' + i, user_id: UID, job_type: 'study', status: 'completed', error_message: null, created_at: t(1 + (i % 12)), updated_at: t(1 + (i % 12)) })),
  };
  const fn = { 'account-billing': accountBilling };
  if (free || paid) tables.user_roles = [];
  if (free) fn['check-subscription'] = { subscribed: false, plan: 'free', subscription_end: null };
  if (paid) fn['check-subscription'] = { subscribed: true, plan: 'minister_plus', subscription_end: periodEnd };
  return { tables, fn };
};
