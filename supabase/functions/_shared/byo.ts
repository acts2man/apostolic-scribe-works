// Bring-your-own-key: a flagged member's own Anthropic key, stored encrypted and used for their calls.
//
// The key is encrypted with AES-GCM before it is stored (table byo_plans, no browser access) and is only
// decrypted here, on the server, to put in the x-api-key header of a call to Anthropic. It is never
// logged and never returned to the browser.
//
// The encryption secret is the edge-function secret BYO_KEY_SECRET when it is set, otherwise a value
// derived from the project's service-role key (so it needs no setup, and never leaves the server).

const enc = new TextEncoder();
const dec = new TextDecoder();

const b64 = (u: Uint8Array) => btoa(String.fromCharCode(...u));
const unb64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

async function aesKey(): Promise<CryptoKey> {
  const secret = Deno.env.get("BYO_KEY_SECRET") || `byo-v1:${Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""}`;
  const digest = await crypto.subtle.digest("SHA-256", enc.encode(secret));
  return crypto.subtle.importKey("raw", digest, "AES-GCM", false, ["encrypt", "decrypt"]);
}

export async function encryptKey(plain: string): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await aesKey(), enc.encode(plain)));
  return `v1.${b64(iv)}.${b64(ct)}`;
}

export async function decryptKey(cipher: string): Promise<string | null> {
  try {
    const [v, iv, ct] = cipher.split(".");
    if (v !== "v1") return null;
    const pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv: unb64(iv) }, await aesKey(), unb64(ct));
    return dec.decode(pt);
  } catch {
    return null;
  }
}

/** Does this look like an Anthropic API key? (Not proof it works: byo-key checks that with Anthropic.) */
export const looksLikeAnthropicKey = (k: string) => /^sk-ant-[A-Za-z0-9_\-]{20,}$/.test(k);

// A member's key and whether it is in use, kept for a minute so a job's many calls do one lookup.
const cache = new Map<string, { at: number; key: string | null }>();
const TTL_MS = 60_000;

/** The member's own key if their BYO subscription is live and a key is saved, else null. Never throws. */
export async function byoKeyFor(userId: string | null | undefined): Promise<string | null> {
  if (!userId) return null;
  const hit = cache.get(userId);
  if (hit && Date.now() - hit.at < TTL_MS) return hit.key;
  let key: string | null = null;
  try {
    const url = Deno.env.get("SUPABASE_URL") ?? "";
    const sk = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
    if (url && sk) {
      const r = await fetch(
        `${url}/rest/v1/byo_plans?user_id=eq.${encodeURIComponent(userId)}&eligible=eq.true&active=eq.true&select=key_cipher`,
        { headers: { apikey: sk, Authorization: `Bearer ${sk}` } },
      );
      if (r.ok) {
        const rows = await r.json();
        const cipher = rows?.[0]?.key_cipher as string | undefined;
        key = cipher ? await decryptKey(cipher) : null;
      }
    }
  } catch { /* fall back to our own key */ }
  cache.set(userId, { at: Date.now(), key });
  return key;
}

/** Forget a member's cached key (after they save or remove one). */
export const forgetByoKey = (userId: string) => { cache.delete(userId); };
