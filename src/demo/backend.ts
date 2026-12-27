/**
 * The demo's stand-in for Supabase. It wraps window.fetch and answers every request the app
 * makes to the backend URL inside the browser:
 *
 *   /auth/v1/*       one signed-in demo member (any email and password sign in as them)
 *   /rest/v1/<t>     a small PostgREST over in-memory tables (filters, order, ranges, counts,
 *                    single rows, inserts, upserts, updates, deletes). Writes last until reload.
 *   /rest/v1/rpc/*   the read functions screens use (credits, Bible search, cross-references…)
 *   /functions/v1/*  look-ups that need no model (interlinear, PIN, plan status) are answered;
 *                    every writing or study tool answers 403 with DEMO_TOOL_MESSAGE.
 *   /storage/v1/*    nothing stored; uploads refused.
 *
 * bible-api.com (the Reader's text) is answered from the same local KJV, since the demo page
 * may not reach other hosts. Nothing here ever leaves the browser.
 */
import { DEMO_EMAIL, DEMO_TOOL_MESSAGE, DEMO_USER_ID } from "./config";
import {
  BOOKS, bookOrder, crossRefRows, dataUrl, loadAllBooks, loadBook, loadLexicon, lookupStrongs, parseRef, strongsRows, verseRows,
  type BookData,
} from "./bible";
import { sampleVictoryWatches } from "./sampleVictory";
import { sampleStudies } from "./sampleStudies";

type Row = Record<string, any>;

const BASE = String(import.meta.env.VITE_SUPABASE_URL ?? "").replace(/\/$/, "");

// ------------------------------------------------------------------ auth

const b64url = (o: unknown) =>
  btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/=+$/, "").replace(/\+/g, "-").replace(/\//g, "_");
const EXP = 4102444800; // 2100-01-01
const ACCESS_TOKEN = `${b64url({ alg: "HS256", typ: "JWT" })}.${b64url({
  sub: DEMO_USER_ID, role: "authenticated", aud: "authenticated", email: DEMO_EMAIL, exp: EXP, iat: 1766102400, session_id: "demo",
})}.demo`;

export const DEMO_AUTH_USER = {
  id: DEMO_USER_ID,
  aud: "authenticated",
  role: "authenticated",
  email: DEMO_EMAIL,
  email_confirmed_at: "2026-12-01T00:00:00Z",
  confirmed_at: "2026-12-01T00:00:00Z",
  last_sign_in_at: new Date().toISOString(),
  app_metadata: { provider: "email", providers: ["email"] },
  user_metadata: { display_name: "Troy Johnson" },
  identities: [],
  created_at: "2026-04-10T18:30:05Z",
  updated_at: new Date().toISOString(),
};
export const DEMO_SESSION = {
  access_token: ACCESS_TOKEN,
  token_type: "bearer",
  expires_in: EXP - Math.floor(Date.now() / 1000),
  expires_at: EXP,
  refresh_token: "demo-refresh",
  user: DEMO_AUTH_USER,
};

/** Supabase's auth storage for the demo: starts signed in; signing out lasts until reload. */
export function demoAuthStorage() {
  const mem = new Map<string, string>();
  const removed = new Set<string>();
  return {
    getItem: (key: string) => {
      if (mem.has(key)) return mem.get(key)!;
      if (key.endsWith("-auth-token") && !removed.has(key)) return JSON.stringify(DEMO_SESSION);
      return null;
    },
    setItem: (key: string, value: string) => { mem.set(key, value); removed.delete(key); },
    removeItem: (key: string) => { mem.delete(key); removed.add(key); },
  };
}

// ------------------------------------------------------------------ data

const db: Record<string, Row[]> = {};
let ready: Promise<void> | null = null;

function seed(user: Record<string, Row[]>) {
  for (const [t, rows] of Object.entries(user)) db[t] = rows;
  const now = new Date();
  const periodEnd = new Date(now.getTime() + 30 * 864e5).toISOString();
  db.subscriptions = [{
    id: "de000000-0000-4000-8000-0000000000a1", user_id: DEMO_USER_ID, plan: "minister", victory_addon: true,
    stripe_customer_id: null, stripe_subscription_id: null, sermon_generations_used: 0, sermon_generations_limit: -1,
    current_period_start: now.toISOString(), current_period_end: periodEnd, created_at: "2026-04-10T18:30:05Z", updated_at: now.toISOString(),
  }];
  db.credit_balances = [{ user_id: DEMO_USER_ID, trial_credits: 0, plan_credits: 3640, plan_allowance: 4000, plan_period_end: periodEnd, pack_credits: 0 }];
  db.victory_watches = sampleVictoryWatches();
  Object.assign(db, sampleStudies());
  db.user_roles = [];
  for (const p of db.profiles ?? []) p.onboarding_completed = true;
}

function ensureData() {
  if (!ready) {
    ready = fetch(dataUrl("user.json"))
      .then((r) => (r.ok ? r.json() : {}))
      .catch(() => ({}))
      .then((u) => seed(u as Record<string, Row[]>));
  }
  return ready;
}

const BIBLE_TABLES = new Set(["verses", "kjv_strongs", "cross_references", "lexicon"]);

async function bibleTable(table: string, filters: Filter[]): Promise<Row[]> {
  if (table === "lexicon") {
    const lex = await loadLexicon();
    const f = filters.find((x) => x.col === "strongs_number" && (x.op === "eq" || x.op === "in"));
    const keys = f ? (f.op === "eq" ? [f.val] : parseList(f.val)) : Object.keys(lex);
    return keys.filter((k) => lex[k]).map((k) => ({ strongs_number: k, word: lex[k][0], definition: lex[k][1], extended_definition: null }));
  }
  // Which books does the query touch? A book filter, or the book inside an id / verse reference.
  const books = new Set<number>();
  for (const f of filters) {
    if (f.col === "book" && f.op === "eq") books.add(bookOrder(f.val));
    if (f.col === "book" && f.op === "in") parseList(f.val).forEach((b) => books.add(bookOrder(b)));
    if (["id", "source_verse"].includes(f.col) && (f.op === "eq" || f.op === "in")) {
      for (const v of f.op === "eq" ? [f.val] : parseList(f.val)) {
        const r = parseRef(v);
        if (r) books.add(bookOrder(r.book));
      }
    }
  }
  const data: BookData[] = books.size
    ? (await Promise.all([...books].filter((n) => n >= 1 && n <= 66).map((n) => loadBook(n)))).filter((b): b is BookData => !!b)
    : await loadAllBooks();
  const make = table === "verses" ? verseRows : table === "kjv_strongs" ? strongsRows : crossRefRows;
  return data.flatMap((b) => make(b) as Row[]);
}

// ------------------------------------------------------------------ PostgREST

interface Filter { col: string; op: string; val: string; not: boolean }

function parseList(v: string): string[] {
  const inner = v.replace(/^\(/, "").replace(/\)$/, "");
  const out: string[] = [];
  let cur = "", q = false;
  for (let i = 0; i < inner.length; i++) {
    const c = inner[i];
    if (c === '"') { q = !q; continue; }
    if (c === "\\" && q) { cur += inner[++i] ?? ""; continue; }
    if (c === "," && !q) { out.push(cur); cur = ""; continue; }
    cur += c;
  }
  if (cur !== "" || inner.endsWith(",")) out.push(cur);
  return out;
}

/** Split "a.eq.1,and(b.eq.2,c.eq.3)" at top-level commas. */
function splitTop(s: string): string[] {
  const out: string[] = [];
  let depth = 0, cur = "", q = false;
  for (const c of s) {
    if (c === '"') q = !q;
    if (!q && c === "(") depth++;
    if (!q && c === ")") depth--;
    if (!q && depth === 0 && c === ",") { out.push(cur); cur = ""; continue; }
    cur += c;
  }
  if (cur) out.push(cur);
  return out;
}

function parseFilter(col: string, expr: string): Filter {
  let not = false;
  if (expr.startsWith("not.")) { not = true; expr = expr.slice(4); }
  const dot = expr.indexOf(".");
  const op = dot < 0 ? expr : expr.slice(0, dot);
  const val = dot < 0 ? "" : expr.slice(dot + 1);
  return { col, op, val, not };
}

function getCol(row: Row, col: string): any {
  const m = /^([^-]+)((?:->>?[^-]+)*)$/.exec(col);
  if (!m || !m[2]) return row[col];
  let v: any = row[m[1]];
  for (const step of m[2].match(/->>?[^-]+/g) ?? []) {
    const key = step.replace(/^->>?/, "");
    if (v && typeof v === "object") v = v[key];
    else return undefined;
    if (step.startsWith("->>") && v != null && typeof v === "object") v = JSON.stringify(v);
  }
  return v;
}

const asNum = (x: any) => (typeof x === "number" ? x : x !== "" && x != null && !isNaN(Number(x)) ? Number(x) : null);
function cmp(a: any, b: string): number {
  const na = asNum(a), nb = asNum(b);
  if (na !== null && nb !== null && typeof a !== "string") return na - nb;
  const sa = String(a ?? "");
  return sa < b ? -1 : sa > b ? 1 : 0;
}
const likeRx = (pat: string, flags: string) =>
  new RegExp("^" + pat.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/[%*]/g, ".*").replace(/_/g, ".") + "$", flags);

function test(row: Row, f: Filter): boolean {
  const v = getCol(row, f.col);
  let ok: boolean;
  switch (f.op) {
    case "eq": ok = v != null && (typeof v === "boolean" ? String(v) === f.val : cmp(v, f.val) === 0); break;
    case "neq": ok = v == null ? false : String(v) !== f.val; break;
    case "gt": ok = v != null && cmp(v, f.val) > 0; break;
    case "gte": ok = v != null && cmp(v, f.val) >= 0; break;
    case "lt": ok = v != null && cmp(v, f.val) < 0; break;
    case "lte": ok = v != null && cmp(v, f.val) <= 0; break;
    case "like": ok = v != null && likeRx(f.val, "s").test(String(v)); break;
    case "ilike": ok = v != null && likeRx(f.val, "is").test(String(v)); break;
    case "in": ok = parseList(f.val).some((x) => v != null && String(v) === x); break;
    case "is": ok = f.val === "null" ? v == null : f.val === "true" ? v === true : f.val === "false" ? v === false : v == null; break;
    case "cs": {
      let want: any;
      try { want = JSON.parse(f.val); } catch { want = parseList(f.val.replace(/^\{/, "(").replace(/\}$/, ")")); }
      if (Array.isArray(v)) ok = (Array.isArray(want) ? want : [want]).every((w) => v.some((x) => JSON.stringify(x) === JSON.stringify(w) || String(x) === String(w)));
      else if (v && typeof v === "object" && want && typeof want === "object") ok = Object.entries(want).every(([k, w]) => JSON.stringify(v[k]) === JSON.stringify(w));
      else ok = false;
      break;
    }
    case "ov": {
      const want = parseList(f.val.replace(/^\{/, "(").replace(/\}$/, ")"));
      ok = Array.isArray(v) && v.some((x) => want.includes(String(x)));
      break;
    }
    case "fts": case "plfts": case "phfts": case "wfts": {
      const words = f.val.replace(/^\([^)]*\)/, "").split(/[\s&|]+/).filter(Boolean).map((w) => w.toLowerCase().replace(/[^a-z0-9]/g, ""));
      const s = String(v ?? "").toLowerCase();
      ok = words.every((w) => !w || s.includes(w));
      break;
    }
    default: ok = true;
  }
  return f.not ? !ok : ok;
}

function logical(row: Row, kind: "or" | "and", body: string): boolean {
  const parts = splitTop(body.replace(/^\(/, "").replace(/\)$/, ""));
  const results = parts.map((p) => {
    const m = /^(not\.)?(or|and)\((.*)\)$/.exec(p);
    if (m) { const r = logical(row, m[2] as "or" | "and", `(${m[3]})`); return m[1] ? !r : r; }
    const i = p.indexOf(".");
    return test(row, parseFilter(p.slice(0, i), p.slice(i + 1)));
  });
  return kind === "or" ? results.some(Boolean) : results.every(Boolean);
}

const RESERVED = new Set(["select", "order", "limit", "offset", "on_conflict", "columns"]);

function readQuery(params: URLSearchParams) {
  const filters: Filter[] = [];
  const logic: { kind: "or" | "and"; body: string }[] = [];
  for (const [k, v] of params) {
    if (RESERVED.has(k) || k.includes(".")) continue; // "table.limit" etc. belong to embeds
    if (k === "or" || k === "and") { logic.push({ kind: k, body: v }); continue; }
    if (k === "not.or" || k === "not.and") continue;
    filters.push(parseFilter(k, v));
  }
  return { filters, logic };
}

function applyOrder(rows: Row[], order: string | null): Row[] {
  if (!order) return rows;
  const keys = order.split(",").filter((s) => !s.includes("(")).map((s) => {
    const [col, ...mods] = s.split(".");
    return { col, desc: mods.includes("desc"), nullsFirst: mods.includes("nullsfirst") ? true : mods.includes("nullslast") ? false : mods.includes("desc") };
  });
  return [...rows].sort((a, b) => {
    for (const k of keys) {
      const va = getCol(a, k.col), vb = getCol(b, k.col);
      if (va == null && vb == null) continue;
      if (va == null) return k.nullsFirst ? -1 : 1;
      if (vb == null) return k.nullsFirst ? 1 : -1;
      const c = typeof va === "number" && typeof vb === "number" ? va - vb : String(va).localeCompare(String(vb));
      if (c) return k.desc ? -c : c;
    }
    return 0;
  });
}

/** Child tables a query may embed ("lessons:bible_study_lessons(status)") -> the column that points at the parent. */
const CHILD_OF: Record<string, string> = { bible_study_lessons: "study_id" };

/** Keep the selected columns ("a, b:c, d::text"); "*" or an embed keeps the whole row. */
function project(rows: Row[], select: string | null): Row[] {
  if (!select || select.trim() === "*") return rows;
  const parts = splitTop(select.replace(/\s+/g, ""));
  const cols: { as: string; col: string }[] = [];
  const embeds: { as: string; table: string; inner: string }[] = [];
  let all = false;
  for (const p of parts) {
    if (p === "*") { all = true; continue; }
    const em = /^(?:([\w]+):)?([\w]+)(?:!\w+)?\((.*)\)$/.exec(p);
    if (em) { embeds.push({ as: em[1] ?? em[2], table: em[2], inner: em[3] }); continue; }
    const m = /^(?:([\w]+):)?([\w>-]+?)(?:::\w+)?$/.exec(p);
    if (m) cols.push({ as: m[1] ?? m[2].split(/->>?/).pop()!, col: m[2] });
  }
  return rows.map((r) => {
    const o: Row = all ? { ...r } : {};
    for (const c of cols) o[c.as] = getCol(r, c.col);
    for (const e of embeds) {
      const key = CHILD_OF[e.table];
      if (key) o[e.as] = project((db[e.table] ?? []).filter((c) => c[key] === r.id), e.inner);
      else if (!(e.as in o)) o[e.as] = null;
    }
    return o;
  });
}

function json(body: unknown, status = 200, headers: Record<string, string> = {}) {
  return new Response(status === 204 ? null : JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", ...headers },
  });
}

const uuid = () =>
  (crypto as any).randomUUID?.() ?? "10000000-1000-4000-8000-100000000000".replace(/[018]/g, (c: any) => (c ^ (Math.random() * 16) >> (c / 4)).toString(16));

async function rest(table: string, method: string, url: URL, headers: Headers, body: any): Promise<Response> {
  const params = url.searchParams;
  const { filters, logic } = readQuery(params);
  const prefer = headers.get("Prefer") ?? "";
  const single = (headers.get("Accept") ?? "").includes("vnd.pgrst.object");
  const match = (r: Row) => filters.every((f) => test(r, f)) && logic.every((l) => logical(r, l.kind, l.body));

  if (method === "GET" || method === "HEAD") {
    const source = BIBLE_TABLES.has(table) ? await bibleTable(table, filters) : db[table] ?? [];
    let rows = applyOrder(source.filter(match), params.get("order"));
    const total = rows.length;
    let offset = Number(params.get("offset") ?? 0);
    let limit = params.has("limit") ? Number(params.get("limit")) : Infinity;
    const range = headers.get("Range");
    if (range) {
      const [a, b] = range.split("-").map(Number);
      offset = a; limit = Number.isFinite(b) ? b - a + 1 : Infinity;
    }
    rows = rows.slice(offset, offset + limit);
    const out = project(rows, params.get("select"));
    const extra: Record<string, string> = {
      "Content-Range": `${out.length ? `${offset}-${offset + out.length - 1}` : "*"}/${prefer.includes("count=") ? total : "*"}`,
    };
    if (method === "HEAD") return new Response(null, { status: 200, headers: extra });
    if (single) {
      if (out.length !== 1) return json({ code: "PGRST116", details: `The result contains ${out.length} rows`, hint: null, message: "JSON object requested, multiple (or no) rows returned" }, 406);
      return json(out[0], 200, extra);
    }
    return json(out, 200, extra);
  }

  if (BIBLE_TABLES.has(table)) return json({ message: "read only" }, 403);
  const rows = (db[table] ??= []);
  const now = new Date().toISOString();
  const wantRows = prefer.includes("return=representation");
  const reply = (changed: Row[], status: number) => {
    const out = project(changed, params.get("select"));
    if (!wantRows) return new Response(null, { status: 204 });
    if (single) return out.length === 1 ? json(out[0], status) : json({ code: "PGRST116", message: "JSON object requested, multiple (or no) rows returned" }, 406);
    return json(out, status);
  };

  if (method === "POST") {
    const items: Row[] = Array.isArray(body) ? body : [body ?? {}];
    const upsert = prefer.includes("resolution=merge-duplicates") || prefer.includes("resolution=ignore-duplicates");
    const ignore = prefer.includes("resolution=ignore-duplicates");
    const keys = (params.get("on_conflict") ?? "id").split(",").map((s) => s.trim());
    const changed: Row[] = [];
    for (const item of items) {
      const existing = upsert ? rows.find((r) => keys.every((k) => item[k] !== undefined && String(r[k]) === String(item[k]))) : undefined;
      if (existing) {
        if (!ignore) Object.assign(existing, item, { updated_at: item.updated_at ?? now });
        changed.push(existing);
        continue;
      }
      const row: Row = { id: uuid(), created_at: now, updated_at: now, user_id: DEMO_USER_ID, ...item };
      rows.unshift(row);
      changed.push(row);
    }
    return reply(changed, 201);
  }
  if (method === "PATCH") {
    const changed = rows.filter(match);
    for (const r of changed) Object.assign(r, body ?? {}, { updated_at: body?.updated_at ?? now });
    return reply(changed, 200);
  }
  if (method === "DELETE") {
    const gone = rows.filter(match);
    db[table] = rows.filter((r) => !match(r));
    return reply(gone, 200);
  }
  return json({ message: "Method not allowed" }, 405);
}

// ------------------------------------------------------------------ RPCs

function creditSummary() {
  const b = db.credit_balances?.[0] ?? {};
  const s = db.subscriptions?.[0] ?? {};
  return {
    exempt: false, plan: s.plan ?? "minister", victory_addon: !!s.victory_addon,
    trial: 0, trial_ends_at: null, plan_credits: b.plan_credits ?? 0, plan_allowance: b.plan_allowance ?? 0,
    plan_period_end: b.plan_period_end ?? null, pack: 0, pack_expires_at: null, total: b.plan_credits ?? 0,
  };
}

async function rpc(name: string, args: Row): Promise<Response> {
  switch (name) {
    case "my_credits": return json(creditSummary());
    case "my_byo": return json({ eligible: false, has_key: false, last4: null, active: false });
    case "my_support_unread": case "admin_support_unread": return json(0);
    case "_can_impersonate": return json(false);
    case "bible_book_order": return json(bookOrder(args.p_book));
    case "bible_search": {
      const raw = String(args.p_query ?? "").trim();
      if (raw.length < 2) return json([]);
      const rx = new RegExp("\\b" + raw.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "\\s+") + "\\b", "i");
      const all = (await loadAllBooks()).flatMap(verseRows).filter((v) => rx.test(v.text_kjv));
      const limit = Math.min(Math.max(Number(args.p_limit ?? 200), 1), 1000);
      return json(all.slice(0, limit).map((v) => ({ book: v.book, chapter: v.chapter, verse: v.verse, text: v.text_kjv, total: all.length })));
    }
    case "bible_cross_references": {
      const r = parseRef(args.p_ref);
      if (!r) return json([]);
      const b = await loadBook(r.book);
      const targets = [...new Set(b?.x[`${r.chapter}:${r.verse}`] ?? [])];
      const rows: Row[] = [];
      for (const t of targets) {
        const p = parseRef(t);
        if (!p) continue;
        const tb = await loadBook(p.book);
        const v = tb?.v.find(([c, n]) => c === p.chapter && n === p.verse);
        if (v) rows.push({ ref: t, book: tb!.book, chapter: p.chapter, verse: p.verse, text: v[2] });
      }
      rows.sort((a, b) => bookOrder(a.book) - bookOrder(b.book) || a.chapter - b.chapter || a.verse - b.verse);
      return json(rows);
    }
    case "bible_cross_reference_counts": {
      const b = await loadBook(args.p_book);
      if (!b) return json([]);
      const out: Row[] = [];
      for (const [k, t] of Object.entries(b.x)) {
        const [c, v] = k.split(":").map(Number);
        if (c === Number(args.p_chapter)) out.push({ verse: v, refs: t.length });
      }
      return json(out);
    }
    case "bible_concordance": {
      const want = String(args.p_strongs ?? "").trim().toUpperCase();
      const hits = (await loadAllBooks()).flatMap(strongsRows)
        .filter((r) => r.words.some((w) => String(w.strongs ?? "").split("+").map((s) => s.trim()).includes(want)));
      const limit = Math.min(Math.max(Number(args.p_limit ?? 500), 1), 2000);
      return json(hits.slice(0, limit).map((r) => ({ book: r.book, chapter: r.chapter, verse: r.verse, words: r.words, total: hits.length })));
    }
    case "bible_word_strongs": {
      const norm = (s: string) => s.toLowerCase().replace(/[^a-z]/g, "");
      const target = norm(String(args.p_word ?? ""));
      const counts = new Map<string, number>();
      for (const r of (await loadAllBooks()).flatMap(strongsRows)) {
        for (const w of r.words) {
          if (!w.strongs || norm(w.word) !== target) continue;
          for (const sn of w.strongs.split("+").map((s) => s.trim()).filter(Boolean)) counts.set(sn, (counts.get(sn) ?? 0) + 1);
        }
      }
      const lex = await loadLexicon();
      const limit = Math.min(Math.max(Number(args.p_limit ?? 5), 1), 20);
      return json([...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, limit)
        .map(([sn, uses]) => ({ strongs: sn, uses, original: lex[sn]?.[0] ?? null, definition: lex[sn]?.[1]?.trim() ?? null })));
    }
    case "voice_corpus_overview":
      return json((db.knowledge_base_entries ?? [])
        .map((k) => ({ id: k.id, title: k.title, chars: String(k.content ?? "").length, score: Math.min(100, Math.round(String(k.content ?? "").length / 400)), components: {}, voice_rank: k.voice_rank ?? null, created_at: k.created_at }))
        .sort((a, b) => (a.voice_rank ?? 1e9) - (b.voice_rank ?? 1e9) || b.score - a.score));
    case "search_app_knowledge": return json([]);
    case "my_referrals": return json(null);
    case "my_affiliate_dashboard": return json(null);
    default: return json(null);
  }
}

// ------------------------------------------------------------------ functions

const toolListeners = new Set<() => void>();
/** Called when a visitor presses something that would run a writing or study tool. */
export function onDemoToolBlocked(fn: () => void) { toolListeners.add(fn); return () => { toolListeners.delete(fn); }; }

async function fn(name: string, body: Row): Promise<Response> {
  switch (name) {
    case "generate-interlinear": {
      const b = await loadBook(body.book);
      if (!b) return json({ data: { verses: [] }, strongs_available: false });
      const want = Array.isArray(body.verses) && body.verses.length ? new Set(body.verses.map((v: Row) => v.verse)) : null;
      const lex = await loadLexicon();
      const verses = strongsRows(b)
        .filter((r) => r.chapter === Number(body.chapter) && (!want || want.has(r.verse)))
        .map((r) => ({
          verse: r.verse,
          words: r.words.map((w) => ({ english: w.word, ...lookupStrongs(lex, w.strongs), transliteration: "", strongs: w.strongs ?? "" })),
        }));
      return json({ data: { verses }, strongs_available: verses.length > 0, cached: false });
    }
    case "victory-pin":
      if (body.action === "status") return json({ ok: true, hasPin: true });
      if (body.action === "verify") return json({ ok: true });
      return json({ ok: false, error: "demo" });
    case "check-subscription":
      return json({ subscribed: true, plan: "minister", subscription_end: db.subscriptions?.[0]?.current_period_end ?? null });
    case "report-error":
      return json({ ok: true });
    case "manage-plan":
    case "account-billing":
    case "create-checkout":
    case "customer-portal":
      return json({ error: "Plans and billing are not part of the demo.", code: "payments_not_ready" }, 503);
    case "analyze-voice":
      if (body.action === "get_profile") {
        const vp = db.voice_profiles?.[0];
        return json(vp ? { ok: true, exists: true, ...vp, preaching_mind: vp.preaching_mind || {}, upload_guidance: vp.upload_guidance || [], analysis_log: vp.analysis_log || [] } : { ok: true, exists: false });
      }
      break;
  }
  toolListeners.forEach((f) => { try { f(); } catch { /* ignore */ } });
  return json({ error: DEMO_TOOL_MESSAGE, message: DEMO_TOOL_MESSAGE, code: "demo" }, 403);
}

// ------------------------------------------------------------------ bible-api.com

async function bibleApi(url: URL): Promise<Response> {
  // "/John+3" or "/john%203:16-18"
  const q = decodeURIComponent(url.pathname.slice(1)).replace(/\+/g, " ").trim();
  const m = /^(.+?)\s+(\d+)(?::(\d+)(?:-(\d+))?)?$/.exec(q);
  if (!m) return json({ error: "not found" }, 404);
  const book = BOOKS.find((b) => b.toLowerCase() === m[1].toLowerCase());
  const b = book ? await loadBook(book) : null;
  if (!b) return json({ error: "not found" }, 404);
  const ch = Number(m[2]);
  const from = m[3] ? Number(m[3]) : 1, to = m[4] ? Number(m[4]) : m[3] ? Number(m[3]) : 999;
  const verses = b.v.filter(([c, v]) => c === ch && v >= from && v <= to)
    .map(([c, v, text]) => ({ book_id: book!.slice(0, 3).toUpperCase(), book_name: book, chapter: c, verse: v, text: text + "\n" }));
  if (!verses.length) return json({ error: "not found" }, 404);
  return json({
    reference: m[3] ? `${book} ${ch}:${from}${to !== from ? `-${to}` : ""}` : `${book} ${ch}`,
    verses,
    text: verses.map((v) => v.text).join(""),
    translation_id: "kjv",
    translation_name: "King James Version",
    translation_note: "Public Domain",
  });
}

// ------------------------------------------------------------------ the wrapper

async function readBody(input: RequestInfo | URL, init?: RequestInit): Promise<any> {
  const raw = init?.body ?? (input instanceof Request ? await input.clone().text() : null);
  if (raw == null) return null;
  if (typeof raw === "string") { try { return JSON.parse(raw); } catch { return raw; } }
  return null; // FormData / Blob (uploads): nothing to read
}

let installed = false;
export function installDemoBackend() {
  if (installed || typeof window === "undefined") return;
  installed = true;
  const original = window.fetch.bind(window);
  window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
    const href = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    const method = (init?.method ?? (input instanceof Request ? input.method : "GET")).toUpperCase();
    let url: URL;
    try { url = new URL(href, document.baseURI); } catch { return original(input, init); }

    if (url.hostname === "bible-api.com") return bibleApi(url);
    if (url.hostname === "bolls.life") return json([]);
    if (!BASE || !href.startsWith(BASE)) return original(input, init);

    const headers = new Headers(init?.headers ?? (input instanceof Request ? input.headers : undefined));
    const path = url.pathname;
    try {
      if (path.startsWith("/auth/v1/")) {
        const p = path.slice(8);
        if (p.startsWith("logout")) return new Response(null, { status: 204 });
        if (p.startsWith("user")) return json(DEMO_AUTH_USER);
        if (p.startsWith("token") || p.startsWith("signup")) return json(DEMO_SESSION);
        return json({});
      }
      await ensureData();
      if (path.startsWith("/rest/v1/rpc/")) return rpc(decodeURIComponent(path.slice(13)), (await readBody(input, init)) ?? {});
      if (path.startsWith("/rest/v1/")) {
        const table = decodeURIComponent(path.slice(9).split("/")[0]);
        return rest(table, method, url, headers, method === "GET" || method === "HEAD" ? null : await readBody(input, init));
      }
      if (path.startsWith("/functions/v1/")) {
        const name = path.slice(14).split("/")[0];
        return fn(name, (await readBody(input, init)) ?? {});
      }
      if (path.startsWith("/storage/v1/")) {
        if (method === "GET" || method === "HEAD" || /\/object\/(list|sign)\//.test(path)) return json([]);
        toolListeners.forEach((f) => { try { f(); } catch { /* ignore */ } });
        return json({ error: "Uploads are switched off in the demo.", message: "Uploads are switched off in the demo.", statusCode: "403" }, 403);
      }
      return json({});
    } catch (e) {
      console.error("[demo] request failed", path, e);
      return json({ message: e instanceof Error ? e.message : "demo error" }, 500);
    }
  };
}
