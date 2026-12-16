#!/usr/bin/env node
// Sync the app knowledge base (public.app_knowledge) that the AI Developer searches.
//
// Sources, each becoming one or more entries:
//   docs/app-knowledge/*.md         one entry per "## " section          source "repo"
//   CLAUDE.md                       one entry per "## " section (split)   source "engineering"
//   Getting started guides + tours  what members are told on screen       source "repo"
//   the repository                  routes, pages, hooks, edge functions  source "code_index"
//   the live database               plans, credit prices, settings, tables source "code_index"
//
// It owns only rows with source repo / engineering / code_index: those it no longer
// produces are archived. Admin-written (admin) and approved AI proposals (learned) are
// never touched.
//
// Runs through the Supabase Management API:
//   NODE_USE_ENV_PROXY=1 node scripts/sync-app-knowledge.mjs   (Claude cloud session: the proxy adds the token)
//   SUPABASE_ACCESS_TOKEN=sbp_… node scripts/sync-app-knowledge.mjs
//   node scripts/sync-app-knowledge.mjs --dry      (print what it would write)

import { readFileSync, readdirSync, existsSync, statSync } from "node:fs";
import { join, basename } from "node:path";

const ROOT = new URL("..", import.meta.url).pathname;
const REF = process.env.SUPABASE_PROJECT_REF || "bxsoxypoztuahqffutge";
const TOKEN = process.env.SUPABASE_ACCESS_TOKEN || "proxy-injected";
const DRY = process.argv.includes("--dry");
const MAX = 6000;

const read = (p) => readFileSync(join(ROOT, p), "utf8");
const slugify = (s) => s.toLowerCase().replace(/<[^>]+>/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 70);
const htmlToText = (h) => h
  .replace(/<li>/g, "\n- ").replace(/<\/(p|ol|ul|h\d)>/g, "\n").replace(/<br\s*\/?>/g, "\n")
  .replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&nbsp;/g, " ").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
  .replace(/&[lr]squo;|&#39;/g, "'").replace(/&[lr]dquo;/g, '"').replace(/\n{3,}/g, "\n\n").trim();

async function sql(query) {
  const res = await fetch(`https://api.supabase.com/v1/projects/${REF}/database/query`, {
    method: "POST",
    headers: { Authorization: `Bearer ${TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify({ query }),
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`SQL failed ${res.status}: ${text.slice(0, 500)}`);
  return JSON.parse(text);
}

/** Split long text at the best boundary (### heading, then a bold lead, then a blank line) into ≤ MAX pieces. */
function chunk(text) {
  if (text.length <= MAX) return [text];
  for (const sep of ["\n### ", "\n**", "\n\n"]) {
    const parts = text.split(sep);
    if (parts.length < 2) continue;
    const out = [];
    let cur = parts[0];
    for (const p of parts.slice(1)) {
      const next = sep.trimStart() + p;
      if ((cur + "\n" + next).length > MAX && cur.trim()) { out.push(cur.trim()); cur = next; } else cur += "\n" + next;
    }
    if (cur.trim()) out.push(cur.trim());
    if (out.every((o) => o.length <= MAX * 1.5)) return out;
  }
  const out = [];
  for (let i = 0; i < text.length; i += MAX) out.push(text.slice(i, i + MAX));
  return out;
}

/** "## " sections of a markdown file. */
function sections(md) {
  const out = [];
  const parts = md.split(/\n(?=## )/);
  for (const p of parts) {
    const m = p.match(/^## (.+)\n([\s\S]*)$/);
    if (m) out.push({ heading: m[1].trim(), body: m[2].trim() });
  }
  return out;
}

/** The leading comment of a source file (the block that says what it is). */
function headerComment(src) {
  const lines = src.split("\n");
  const out = [];
  let started = false;
  for (const raw of lines.slice(0, 120)) {
    const l = raw.trim();
    const isComment = /^(\/\/|\/\*|\*|\*\/)/.test(l);
    if (!started && (l === "" || l.startsWith("import ") || l.startsWith("} from") || /^[A-Za-z_{},\s]+$/.test(l) && !isComment && l.length < 60 && !/[=(]/.test(l))) continue;
    if (isComment) {
      started = true;
      out.push(l.replace(/^\/\*\*?|\*\/$|^\*\/|^\/\/\s?|^\*\s?/g, "").replace(/─+/g, "").trimEnd());
    } else if (started) break;
    else if (l) break;
  }
  return out.join("\n").replace(/\n{3,}/g, "\n\n").trim();
}

const entries = [];
const add = (slug, area, title, body, source) => {
  body = String(body ?? "").trim();
  if (!body) return;
  const pieces = chunk(body);
  pieces.forEach((b, i) => entries.push({
    slug: pieces.length > 1 ? `${slug}~${i + 1}` : slug,
    area, title: pieces.length > 1 ? `${title} (${i + 1}/${pieces.length})` : title, body: b, source,
  }));
};

// 1. Hand-written docs.
const DOCS = "docs/app-knowledge";
const AREA = { overview: "general", "plans-and-credits": "plans-credits", "account-and-sign-in": "account", "help-desk": "support", troubleshooting: "support" };
for (const f of readdirSync(join(ROOT, DOCS)).filter((f) => f.endsWith(".md") && f !== "README.md").sort()) {
  const name = basename(f, ".md");
  for (const s of sections(read(`${DOCS}/${f}`))) add(`repo/${name}#${slugify(s.heading)}`, AREA[name] ?? name, s.heading, s.body, "repo");
}

// 2. CLAUDE.md, the engineering record.
for (const s of sections(read("CLAUDE.md"))) add(`engineering/claude-md#${slugify(s.heading)}`, "engineering", `Engineering notes: ${s.heading}`, s.body, "engineering");

// 3. Getting started guides.
{
  const study = read("src/pages/StudyGettingStarted.tsx");
  for (const m of study.matchAll(/title:\s*"([^"]+)",[\s\S]*?html:\s*`([\s\S]*?)`/g)) {
    add(`repo/guide-study#${slugify(m[1])}`, "study", `Study getting started: ${m[1]}`, htmlToText(m[2]), "repo");
  }
  for (const [file, area, label] of [["src/lib/messageBuilderGuideContent.ts", "preach", "Message Builder guide"], ["src/lib/victoryGuideContent.ts", "victory", "Walk in Victory guide"]]) {
    if (!existsSync(join(ROOT, file))) continue;
    for (const m of read(file).matchAll(/title:\s*"([^"]+)",[\s\S]*?defaultHtml:\s*`([\s\S]*?)`/g)) {
      add(`repo/guide-${area}#${slugify(m[1])}`, area, `${label}: ${m[1]}`, htmlToText(m[2]), "repo");
    }
  }
}

// 4. The first-visit tours: what each screen's controls do, in the words members see.
{
  const tours = read("src/components/tour/tours.ts");
  const blocks = tours.split(/\n\s*\{\s*\n\s*id:\s*"/).slice(1);
  for (const b of blocks) {
    const id = b.slice(0, b.indexOf('"'));
    const paths = (b.match(/paths:\s*\[([^\]]*)\]/)?.[1] ?? "").replace(/"/g, "").trim();
    const steps = [...b.matchAll(/title:\s*"([^"]+)",\s*body:\s*"((?:[^"\\]|\\.)*)"/g)].map((m) => `- ${m[1]}: ${m[2].replace(/\\"/g, '"')}`);
    if (steps.length) add(`repo/tour#${id}`, "general", `Screen tour: ${id} (${paths})`, `What the first-visit tour of ${paths} points out:\n${steps.join("\n")}`, "repo");
  }
}

// 5. Code index.
{
  const app = read("src/App.tsx");
  const routes = [...app.matchAll(/<Route\s+path="([^"]+)"\s+element=\{<([A-Za-z]+)/g)].map((m) => `${m[1]} → ${m[2]}`);
  add("code/routes", "engineering", "Code index: every route (address → component)", `From src/App.tsx. /admin/* sits inside AdminShell + AdminGuard; app routes inside AppLayout.\n\n${routes.join("\n")}`, "code_index");

  const listDir = (dir, exts = [".ts", ".tsx"]) => {
    const out = [];
    const walk = (d) => {
      for (const f of readdirSync(join(ROOT, d))) {
        const p = `${d}/${f}`;
        if (statSync(join(ROOT, p)).isDirectory()) walk(p);
        else if (exts.some((e) => f.endsWith(e)) && !f.endsWith(".test.ts")) out.push(p);
      }
    };
    walk(dir);
    return out.sort();
  };
  const describe = (files, cap) => files.map((p) => {
    const c = headerComment(read(p));
    return `### ${p}\n${c ? c.slice(0, cap) : "(no header comment)"}`;
  }).join("\n\n");

  add("code/pages", "engineering", "Code index: pages (src/pages)", describe(listDir("src/pages"), 500), "code_index");
  add("code/hooks", "engineering", "Code index: hooks (src/hooks)", describe(listDir("src/hooks"), 350), "code_index");
  add("code/services-lib", "engineering", "Code index: services and lib (src/services, src/lib)", describe([...listDir("src/services"), ...listDir("src/lib")], 300), "code_index");
  const compDirs = readdirSync(join(ROOT, "src/components")).filter((d) => statSync(join(ROOT, "src/components", d)).isDirectory());
  add("code/components", "engineering", "Code index: component folders", compDirs.map((d) => `- src/components/${d}/: ${readdirSync(join(ROOT, "src/components", d)).filter((f) => /\.tsx?$/.test(f)).join(", ")}`).join("\n"), "code_index");

  const fnDir = "supabase/functions";
  const toml = read("supabase/config.toml");
  for (const fn of readdirSync(join(ROOT, fnDir)).sort()) {
    const idx = `${fnDir}/${fn}/index.ts`;
    if (fn === "_shared" || !existsSync(join(ROOT, idx))) continue;
    const src = read(idx);
    const actions = [...new Set([...src.matchAll(/case\s+"([a-z_]+)"/g)].map((m) => m[1]))].slice(0, 30);
    const meter = /withCredits/.test(src) ? "charged in credits (withCredits)" : /withMeter/.test(src) ? "metered, not charged (withMeter)" : "calls no model";
    const jwt = new RegExp(`\\[functions\\.${fn}\\][^\\[]*verify_jwt\\s*=\\s*false`).test(toml) ? "gateway JWT off (checks the caller in code)" : "gateway JWT on";
    const tables = [...new Set([...src.matchAll(/from\("([a-z_]+)"/g)].map((m) => m[1]))].slice(0, 30);
    add(`code/function/${fn}`, "engineering", `Edge function: ${fn}`,
      `${idx} — ${src.split("\n").length} lines; ${meter}; ${jwt}.${actions.length ? `\nActions/cases: ${actions.join(", ")}.` : ""}${tables.length ? `\nTables it touches: ${tables.join(", ")}.` : ""}\n\n${headerComment(src) || "(no header comment)"}`.slice(0, 5000), "code_index");
  }
  add("code/shared", "engineering", "Code index: shared edge-function modules (supabase/functions/_shared)", describe(listDir(`${fnDir}/_shared`), 700), "code_index");

  const migs = readdirSync(join(ROOT, "supabase/migrations")).filter((f) => f.endsWith(".sql")).sort();
  add("code/migrations", "engineering", "Code index: recent database migrations", `${migs.length} migrations in supabase/migrations. The newest 60:\n${migs.slice(-60).join("\n")}`, "code_index");
}

// 6. Live reference rows.
const live = async () => {
  const [prices, plans, settings, tables] = await Promise.all([
    sql("select feature, credits, grp, label from public.credit_prices order by grp, feature"),
    sql("select plan, label, monthly_credits, groups from public.plan_catalog order by sort"),
    sql("select key, value from public.credit_settings order by key"),
    sql(`select c.relname as t, c.relrowsecurity as rls,
           (select string_agg(a.attname, ', ' order by a.attnum) from pg_attribute a where a.attrelid = c.oid and a.attnum > 0 and not a.attisdropped) as cols
         from pg_class c join pg_namespace n on n.oid = c.relnamespace
         where n.nspname = 'public' and c.relkind = 'r' order by c.relname`),
  ]);
  add("live/credit-prices", "plans-credits", "Credit prices (what each action costs)",
    `From the credit_prices table (the server's truth). grp: study = Believer and up, sermon = Minister, victory = the Walk in Victory add-on, any = every paid plan.\n\n${prices.map((p) => `- ${p.label} (${p.feature}, ${p.grp}): ${p.credits} credit${Number(p.credits) === 1 ? "" : "s"}`).join("\n")}\n\nA sermon draft costs its credit units, set by the draft's writing complexity and context tier (sermonCredits in _shared/writing-complexity.ts).`, "code_index");
  add("live/plans", "plans-credits", "Plan catalog (credits and tool groups per plan)", plans.map((p) => `- ${p.label} (${p.plan}): ${p.monthly_credits} credits a month; tool groups ${JSON.stringify(p.groups)}`).join("\n"), "code_index");
  add("live/credit-settings", "plans-credits", "Credit settings (trial, add-on, packs, rate limits)", settings.map((s) => `- ${s.key}: ${JSON.stringify(s.value)}`).join("\n"), "code_index");
  add("live/tables", "engineering", "Database tables (public schema) and their columns",
    tables.map((t) => `- ${t.t}${t.rls ? "" : " (RLS OFF)"}: ${t.cols}`).join("\n"), "code_index");
};

try {
  await live();
} catch (e) {
  console.warn(`Live rows skipped: ${e.message}`);
}

// De-duplicate slugs (two sections with the same heading).
const seen = new Map();
for (const e of entries) {
  const n = (seen.get(e.slug) ?? 0) + 1;
  seen.set(e.slug, n);
  if (n > 1) e.slug = `${e.slug}-${n}`;
}

console.log(`${entries.length} entries (${Object.entries(entries.reduce((m, e) => ((m[e.source] = (m[e.source] ?? 0) + 1), m), {})).map(([k, v]) => `${k} ${v}`).join(", ")})`);
if (DRY) {
  for (const e of entries) console.log(`${e.slug.padEnd(60)} ${e.body.length}`);
  process.exit(0);
}

const tag = `kb${Math.random().toString(36).slice(2, 10)}`;
const payload = JSON.stringify(entries);
if (payload.includes(`$${tag}$`)) throw new Error("dollar-quote tag collision; run again");
const result = await sql(`
with src as (
  select * from jsonb_to_recordset($${tag}$${payload}$${tag}$::jsonb) as x(slug text, area text, title text, body text, source text)
), up as (
  insert into public.app_knowledge (slug, area, title, body, source, status)
  select slug, area, title, body, source, 'active' from src
  on conflict (slug) do update
     set area = excluded.area, title = excluded.title, body = excluded.body, source = excluded.source, status = 'active'
   where public.app_knowledge.source in ('repo', 'engineering', 'code_index')
     and (public.app_knowledge.body, public.app_knowledge.title, public.app_knowledge.area, public.app_knowledge.status)
         is distinct from (excluded.body, excluded.title, excluded.area, 'active')
  returning 1
), gone as (
  update public.app_knowledge k set status = 'archived'
   where k.source in ('repo', 'engineering', 'code_index') and k.status = 'active'
     and not exists (select 1 from src where src.slug = k.slug)
  returning 1
)
select (select count(*) from up) as written, (select count(*) from gone) as archived,
       (select count(*) from public.app_knowledge where status = 'active') as active_now;`);
console.log(result[0]);
