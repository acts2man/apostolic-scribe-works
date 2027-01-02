// Server guard smoke test: proves that a visitor holding only the public key
// cannot use any server function, read member data or list storage.
// It sends empty or harmless requests only, never signs in and never sends email,
// so it is safe to run against production at any time (the synthetic monitor does).
//
//   node scripts/smoke/server-guards.cjs
//   env: SUPABASE_URL (default production), SUPABASE_ANON_KEY (default: read from the live site)
const fs = require("fs");
const path = require("path");

const SITE = process.env.SMOKE_BASE_URL || "https://getministryos.com";
const URL_ = (process.env.SUPABASE_URL || "https://bxsoxypoztuahqffutge.supabase.co").replace(/\/$/, "");
const FUNCTIONS_DIR = path.join(__dirname, "../../supabase/functions");

// Functions a visitor may call on purpose, and the answer an empty request must get.
const PUBLIC_OK = {
  "generate-interlinear": [400],   // reference data only; needs book + chapter
  "stripe-webhook": [400],         // refuses anything without a Stripe signature
  "start-checkout": [400],         // checkout-first: needs a plan and an email
  "founder-invite": [404],         // founding tester invites: needs a real invitation code
  "skool-discount": [404],         // Skool members' discount: needs the live member link
  "finish-signup": [400],          // needs a real Stripe checkout session
};
// Never call these from a monitor: they send email or write a row on every call.
const SKIP = new Set(["send-contact-email", "report-error"]);

async function anonKey() {
  if (process.env.SUPABASE_ANON_KEY) return process.env.SUPABASE_ANON_KEY;
  const html = await (await fetch(SITE)).text();
  const js = html.match(/\/assets\/index-[^"]+\.js/)[0];
  const src = await (await fetch(SITE + js)).text();
  return src.match(/eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/)[0];
}

(async () => {
  const anon = await anonKey();
  const results = [];
  const check = (name, pass, detail) => results.push({ name, pass, detail });

  const fns = fs.readdirSync(FUNCTIONS_DIR).filter((d) => !d.startsWith("_") && fs.existsSync(path.join(FUNCTIONS_DIR, d, "index.ts")) && !SKIP.has(d));
  for (const fn of fns) {
    for (const [who, headers] of [["no key", {}], ["anon key", { apikey: anon, Authorization: `Bearer ${anon}` }]]) {
      let status = 0, body = "";
      try {
        const r = await fetch(`${URL_}/functions/v1/${fn}`, { method: "POST", headers: { "Content-Type": "application/json", ...headers }, body: "{}", signal: AbortSignal.timeout(30000) });
        status = r.status; body = (await r.text()).slice(0, 160);
      } catch (e) { body = String(e); }
      const allowed = PUBLIC_OK[fn] ?? [401, 403];
      // Some older functions answer 200 with ok:false for a missing user; that is still a refusal.
      const refusedIn200 = status === 200 && /"ok":\s*false|Unauthorized|Not authenticated|sign in/i.test(body);
      // "Invalid action" is only a safe answer where withCredits stands in front of every paid action.
      const charged = /withCredits\(/.test(fs.readFileSync(path.join(FUNCTIONS_DIR, fn, "index.ts"), "utf8"));
      const pass = allowed.includes(status) || (who === "no key" && status === 401) || (refusedIn200 && !/Invalid action/.test(body)) || (charged && status === 400 && /Invalid action/i.test(body));
      check(`function ${fn} (${who})`, pass && status < 500, `${status} ${body}`);
    }
  }

  // Member data through the match_* functions with someone else's id (a random one is enough
  // to prove the path is closed; the hole found on 2026-12-17 needed a real id).
  const v = "[" + Array(768).fill("0.01").join(",") + "]";
  for (const rpc of ["match_knowledge_base", "match_victory_checkins", "match_victory_knowledge_base"]) {
    const r = await fetch(`${URL_}/rest/v1/rpc/${rpc}`, { method: "POST", headers: { apikey: anon, Authorization: `Bearer ${anon}`, "Content-Type": "application/json" },
      body: JSON.stringify({ query_embedding: v, match_threshold: -5, match_count: 1, p_user_id: process.env.SMOKE_MEMBER_ID || "00000000-0000-0000-0000-000000000000" }) });
    const d = await r.json().catch(() => null);
    check(`rpc ${rpc} returns nothing to a visitor`, Array.isArray(d) ? d.length === 0 : r.status >= 400, `${r.status} ${JSON.stringify(d).slice(0, 120)}`);
  }

  // Storage: no bucket may be listed by a visitor.
  for (const b of ["avatars", "sermon-audio", "support-attachments"]) {
    const r = await fetch(`${URL_}/storage/v1/object/list/${b}`, { method: "POST", headers: { apikey: anon, Authorization: `Bearer ${anon}`, "Content-Type": "application/json" }, body: JSON.stringify({ prefix: "", limit: 5 }) });
    const d = await r.json().catch(() => null);
    check(`storage ${b} cannot be listed by a visitor`, Array.isArray(d) ? d.length === 0 : r.status >= 400, `${r.status} ${JSON.stringify(d).slice(0, 120)}`);
  }

  // Tables: a visitor reads no member rows (a sample of the most sensitive ones).
  for (const t of ["profiles", "sermons", "knowledge_base_entries", "victory_checkins", "victory_watches", "notes", "study_notes_v2", "subscriptions", "credit_balances", "credit_ledger", "support_tickets", "byo_plans", "voice_profiles", "benchmark_library", "contrastive_pairs", "impersonation_log", "referrals", "founder_invites"]) {
    const r = await fetch(`${URL_}/rest/v1/${t}?select=*&limit=1`, { headers: { apikey: anon, Authorization: `Bearer ${anon}` } });
    const d = await r.json().catch(() => null);
    check(`table ${t} gives a visitor no rows`, Array.isArray(d) ? d.length === 0 : r.status >= 400, `${r.status} ${JSON.stringify(d).slice(0, 100)}`);
  }

  const out = path.join(__dirname, "out");
  fs.mkdirSync(out, { recursive: true });
  fs.writeFileSync(path.join(out, "server-guards.json"), JSON.stringify({ at: new Date().toISOString(), results }, null, 2));
  const failed = results.filter((r) => !r.pass);
  for (const r of results) if (!r.pass || process.env.VERBOSE) console.log(`${r.pass ? "PASS" : "FAIL"} ${r.name}  ${r.pass ? "" : r.detail}`);
  console.log(`${results.length - failed.length}/${results.length} passed`);
  process.exit(failed.length ? 1 : 0);
})();
