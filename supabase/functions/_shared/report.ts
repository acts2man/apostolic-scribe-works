// Server-side error reporting: write a failure to public.app_errors so it shows
// on the admin dashboard (Admin → Errors) instead of only in function logs.
// Never throws, never blocks the response for long.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const cut = (s: unknown, n: number) => (typeof s === "string" ? s.slice(0, n) : s == null ? null : String(s).slice(0, n));

export async function reportServerError(
  fn: string,
  err: unknown,
  context: Record<string, unknown> = {},
  userId?: string | null,
): Promise<void> {
  try {
    const db = createClient(Deno.env.get("SUPABASE_URL") ?? "", Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "", {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const e = err instanceof Error ? err : null;
    await Promise.race([
      db.from("app_errors").insert({
        source: "server",
        where_: cut(fn, 120),
        message: cut(e?.message ?? (typeof err === "string" ? err : JSON.stringify(err)), 2000) || "Unknown error",
        stack: cut(e?.stack, 8000),
        context,
        user_id: userId ?? null,
      }),
      new Promise((r) => setTimeout(r, 1500)),
    ]);
  } catch (e) {
    console.error("[report] could not record error:", e instanceof Error ? e.message : String(e));
  }
}

/** The function's name from its URL (…/functions/v1/<name>). */
export function fnName(req: Request): string {
  try {
    const parts = new URL(req.url).pathname.split("/").filter(Boolean);
    return parts[parts.length - 1] || "unknown";
  } catch {
    return "unknown";
  }
}
