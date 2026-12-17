// Runs the database tests (db-*.sql) against a Supabase project through the
// Management API. Each file is one DO block that raises its results as an exception,
// so the test user and every row it touched are rolled back: safe on production.
//
//   SUPABASE_ACCESS_TOKEN=… node scripts/smoke/db-tests.mjs [project-ref]
// (In the Claude cloud environment the proxy injects the token: run with NODE_USE_ENV_PROXY=1.)
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const ref = process.argv[2] || process.env.SUPABASE_PROJECT_REF || "bxsoxypoztuahqffutge";
const token = process.env.SUPABASE_ACCESS_TOKEN || "injected-by-proxy";
let failed = 0, total = 0;
for (const f of fs.readdirSync(here).filter((x) => /^db-.*\.sql$/.test(x)).sort()) {
  const res = await fetch(`https://api.supabase.com/v1/projects/${ref}/database/query`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ query: fs.readFileSync(path.join(here, f), "utf8") }),
  });
  const body = await res.json().catch(() => ({}));
  const msg = String(body.message ?? "");
  const i = msg.indexOf("RESULTS:");
  console.log(`\n== ${f}`);
  if (i < 0) { console.log("ERROR (test did not run):", msg.slice(0, 500) || res.status); failed++; total++; continue; }
  const rows = JSON.parse(msg.slice(i + 8).split("\nCONTEXT")[0]);
  for (const r of rows) {
    total++; if (!r.pass) failed++;
    console.log(`${r.pass ? "PASS" : "FAIL"} ${r.t}${r.pass ? "" : "  got: " + JSON.stringify(r.got)}`);
  }
}
console.log(`\n${total - failed}/${total} passed`);
process.exit(failed ? 1 : 0);
