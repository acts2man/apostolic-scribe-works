// Receives errors from the browser (src/lib/reportError.ts) and stores them in
// public.app_errors for the admin Errors page. Open to signed-out visitors too
// (a crash on the sign-in page matters), so it is defensive: sizes are capped,
// and it stops writing when more than 120 reports arrived in the last minute.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
const ok = () => new Response(JSON.stringify({ ok: true }), { headers: { ...cors, "Content-Type": "application/json" } });
const cut = (s: unknown, n: number) => (typeof s === "string" ? s.slice(0, n) : null);
function smallContext(c: unknown): Record<string, unknown> {
  if (!c || typeof c !== "object") return {};
  try {
    const text = JSON.stringify(c);
    return text.length <= 4000 ? (c as Record<string, unknown>) : { truncated: text.slice(0, 4000) };
  } catch {
    return {};
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return ok();
  let body: any = null;
  try { body = await req.json(); } catch { return ok(); }
  const items: any[] = Array.isArray(body?.errors) ? body.errors.slice(0, 10) : [body];

  const db = createClient(Deno.env.get("SUPABASE_URL") ?? "", Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "", {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  // Who sent it, if signed in (never trusted from the body).
  let userId: string | null = null;
  const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (token) {
    try { const { data } = await db.auth.getUser(token); userId = data?.user?.id ?? null; } catch { /* anon */ }
  }

  // Flood guard.
  const since = new Date(Date.now() - 60_000).toISOString();
  const { count } = await db.from("app_errors").select("id", { count: "exact", head: true }).gte("created_at", since);
  if ((count ?? 0) > 120) return ok();

  const rows = items
    .filter((e) => e && typeof e.message === "string" && e.message.trim())
    .map((e) => ({
      source: "client",
      where_: cut(e.where, 300),
      message: cut(e.message, 2000)!,
      stack: cut(e.stack, 8000),
      context: smallContext(e.context),
      user_id: userId,
      user_agent: cut(req.headers.get("user-agent"), 300),
      release: cut(e.release, 60),
    }));
  if (rows.length) {
    const { error } = await db.from("app_errors").insert(rows);
    if (error) console.error("[report-error] insert failed:", error.message);
  }
  if (Math.random() < 0.02) await db.rpc("prune_app_errors");
  return ok();
});
