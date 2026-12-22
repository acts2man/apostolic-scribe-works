import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

// ── victory-pin ──────────────────────────────────────────────────────────────
// Server-side Victory PIN: set (first-time), verify, reset, status. All hashing
// and comparison happen here with the service role; the client only ever sends
// the PIN and gets success/fail back — never the hash.
//
// Storage: public.victory_pin_credentials (RLS-locked, client-unreadable).
// Hash: PBKDF2-HMAC-SHA256 with a per-user random salt. Throttled with a lockout
// after repeated wrong guesses (the only attack surface is online guessing,
// since the hash never leaves the server).

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY")!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

const PIN_REGEX = /^\d{4}$/;
const PBKDF2_ITERATIONS = 100_000;
const MAX_ATTEMPTS = 5;
const LOCK_MINUTES = 15;
// How recently a deliberate re-authentication must have happened to authorize a
// PIN reset (covers the password prompt and the slower Google OAuth round-trip).
const REAUTH_FRESHNESS_SECONDS = 300;

function bytesToHex(b: Uint8Array): string {
  return Array.from(b).map((x) => x.toString(16).padStart(2, "0")).join("");
}
function hexToBytes(hex: string): Uint8Array {
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  return out;
}
function randomSaltHex(bytes = 16): string {
  const a = new Uint8Array(bytes);
  crypto.getRandomValues(a);
  return bytesToHex(a);
}
async function pbkdf2Hex(pin: string, saltHex: string, iterations: number): Promise<string> {
  const enc = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey("raw", enc.encode(pin), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt: hexToBytes(saltHex) as unknown as BufferSource, iterations, hash: "SHA-256" },
    keyMaterial,
    256,
  );
  return bytesToHex(new Uint8Array(bits));
}
function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}
function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

// Decode the JWT payload (already signature-verified via getUser) to read auth
// method timestamps. amr[].timestamp reflects a DELIBERATE sign-in and is not
// refreshed by passive token refresh — so it's the right freshness signal.
function decodeJwtPayload(token: string): Record<string, unknown> | null {
  try {
    const part = token.split(".")[1];
    const b64 = part.replace(/-/g, "+").replace(/_/g, "/");
    const pad = b64.length % 4 ? "=".repeat(4 - (b64.length % 4)) : "";
    return JSON.parse(atob(b64 + pad));
  } catch {
    return null;
  }
}
function reauthIsFresh(token: string): boolean {
  const payload = decodeJwtPayload(token);
  if (!payload) return false;
  const now = Math.floor(Date.now() / 1000);
  const amr = Array.isArray(payload.amr) ? payload.amr : [];
  const amrTimes = amr
    .map((m: any) => Number(m?.timestamp))
    .filter((n: number) => Number.isFinite(n));
  if (amrTimes.length) {
    return now - Math.max(...amrTimes) <= REAUTH_FRESHNESS_SECONDS;
  }
  // Fallback only if amr timestamps are unavailable: require a very freshly
  // issued token (a deliberate sign-in produces iat ~= now).
  if (Number.isFinite(payload.iat as number)) {
    return now - Number(payload.iat) <= 60;
  }
  return false;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const authHeader = req.headers.get("Authorization") || "";
    const token = authHeader.replace(/^Bearer\s+/i, "");
    if (!token) return json({ ok: false, error: "Missing auth" }, 401);

    // Validate the JWT and resolve the user.
    const authClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
    const { data: { user }, error: userErr } = await authClient.auth.getUser(token);
    if (userErr || !user) return json({ ok: false, error: "Unauthorized" }, 401);

    const admin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
    const body = await req.json().catch(() => ({}));
    const action = String(body?.action || "");

    const { data: row } = await admin
      .from("victory_pin_credentials")
      .select("*")
      .eq("user_id", user.id)
      .maybeSingle();

    const nowMs = Date.now();
    const lockedUntilMs = row?.locked_until ? new Date(row.locked_until).getTime() : 0;
    const isLocked = lockedUntilMs > nowMs;
    const retryAfterSeconds = isLocked ? Math.ceil((lockedUntilMs - nowMs) / 1000) : 0;

    // ── status: does this user have a PIN, and are they locked out? ──
    if (action === "status") {
      return json({ ok: true, hasPin: !!row, locked: isLocked, retryAfterSeconds });
    }

    // ── set: first-time setup only (use reset to change an existing PIN) ──
    if (action === "set") {
      if (row) return json({ ok: false, error: "already_set" });
      const pin = String(body?.pin || "");
      if (!PIN_REGEX.test(pin)) return json({ ok: false, error: "invalid_pin" });
      const salt = randomSaltHex();
      const hash = await pbkdf2Hex(pin, salt, PBKDF2_ITERATIONS);
      const { error } = await admin.from("victory_pin_credentials").insert({
        user_id: user.id,
        pin_hash: hash,
        pin_salt: salt,
        iterations: PBKDF2_ITERATIONS,
        failed_attempts: 0,
        locked_until: null,
      });
      if (error) return json({ ok: false, error: "save_failed" }, 500);
      return json({ ok: true });
    }

    // ── verify: check a PIN, with lockout throttling ──
    if (action === "verify") {
      if (!row) return json({ ok: false, hasPin: false });
      if (isLocked) return json({ ok: false, locked: true, retryAfterSeconds });
      const pin = String(body?.pin || "");
      if (!PIN_REGEX.test(pin)) return json({ ok: false, error: "invalid_pin" });

      // The try is counted before the PIN is checked, one at a time in the database, so guesses sent
      // all at once cannot share a count (production audit, 2026-12-22).
      const { data: turn, error: turnErr } = await admin.rpc("victory_pin_take_attempt", {
        p_user: user.id, p_max: MAX_ATTEMPTS, p_lock_minutes: LOCK_MINUTES,
      });
      if (turnErr || !turn) return json({ ok: false, error: "server_error" }, 500);
      if (turn.locked) return json({ ok: false, locked: true, retryAfterSeconds: turn.retry_after });
      if (!turn.ok) return json({ ok: false, hasPin: false });

      const candidate = await pbkdf2Hex(pin, row.pin_salt, row.iterations || PBKDF2_ITERATIONS);
      if (timingSafeEqual(candidate, row.pin_hash)) {
        await admin
          .from("victory_pin_credentials")
          .update({ failed_attempts: 0, locked_until: null })
          .eq("user_id", user.id);
        return json({ ok: true });
      }

      if (turn.locks) return json({ ok: false, locked: true, retryAfterSeconds: LOCK_MINUTES * 60 });
      return json({ ok: false, remainingAttempts: turn.remaining });
    }

    // ── reset: clear the PIN after a fresh step-up re-authentication ──
    // The re-auth itself is done client-side via the user's EXISTING login method
    // (password or Google). We only verify, server-side, that it happened recently.
    if (action === "reset") {
      if (!reauthIsFresh(token)) return json({ ok: false, error: "reauth_required" });
      await admin.from("victory_pin_credentials").delete().eq("user_id", user.id);
      // Also clear any legacy client-side hash for this user.
      await admin.from("profiles").update({ victory_pin_hash: null }).eq("user_id", user.id);
      return json({ ok: true });
    }

    return json({ ok: false, error: "unknown_action" }, 400);
  } catch (e) {
    console.error("victory-pin error", e instanceof Error ? e.message : String(e));
    return json({ ok: false, error: "server_error" }, 500);
  }
});
