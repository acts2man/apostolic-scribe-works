// Caller checks shared by edge functions.
//
// Why this exists: with `verify_jwt = true` the Supabase gateway only checks that
// the request carries a JWT signed by this project. The public anon key that ships
// in the website bundle IS such a JWT, so a gateway check alone lets anyone who
// opens the site's code call a function. Every function that spends Anthropic or
// OpenAI credits, or writes with the service role, must check the caller itself.
//
// - requireUser:            a real signed-in user (the anon key is refused).
// - requireServiceRole:     the server's own service-role key only (internal jobs).
// - requireAdminOrService:  the service-role key, or a signed-in owner/admin.
//
// Each returns `{ ok: true, ... }` or `{ ok: false, response }`; on failure the
// caller returns `response` unchanged (401/403 JSON with the CORS headers given).

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

export type CallerCheck =
  | { ok: true; userId: string | null; isService: boolean }
  | { ok: false; response: Response };

function bearerToken(req: Request): string {
  const header = req.headers.get("Authorization") ?? "";
  return header.startsWith("Bearer ") ? header.slice(7).trim() : "";
}

function deny(status: 401 | 403, message: string, cors: Record<string, string>): CallerCheck {
  return {
    ok: false,
    response: new Response(JSON.stringify({ error: message }), {
      status,
      headers: { ...cors, "Content-Type": "application/json" },
    }),
  };
}

function serviceKey(): string {
  return Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
}

function adminClient() {
  return createClient(Deno.env.get("SUPABASE_URL") ?? "", serviceKey(), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

/** A real signed-in user. The public anon key is not a user and is refused. */
export async function requireUser(req: Request, cors: Record<string, string>): Promise<CallerCheck> {
  const token = bearerToken(req);
  if (!token) return deny(401, "Please sign in to use this.", cors);
  try {
    const { data, error } = await adminClient().auth.getUser(token);
    if (error || !data?.user?.id) return deny(401, "Please sign in to use this.", cors);
    return { ok: true, userId: data.user.id, isService: false };
  } catch (err) {
    console.error("[auth] getUser failed:", err instanceof Error ? err.message : err);
    return deny(401, "Please sign in to use this.", cors);
  }
}

/** Only the server's own service-role key (internal and one-off admin jobs). */
export function requireServiceRole(req: Request, cors: Record<string, string>): CallerCheck {
  const key = serviceKey();
  const token = bearerToken(req);
  if (!key || !token || token !== key) return deny(401, "Not authorized.", cors);
  return { ok: true, userId: null, isService: true };
}

/** The service-role key, or a signed-in user holding the owner or admin role. */
export async function requireAdminOrService(req: Request, cors: Record<string, string>): Promise<CallerCheck> {
  const service = requireServiceRole(req, cors);
  if (service.ok) return service;

  const user = await requireUser(req, cors);
  if (!user.ok) return user;

  const { data, error } = await adminClient()
    .from("user_roles")
    .select("role")
    .eq("user_id", user.userId!)
    .in("role", ["owner", "admin"])
    .limit(1);
  if (error || !data || data.length === 0) return deny(403, "Not authorized.", cors);
  return user;
}
