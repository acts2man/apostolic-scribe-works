/**
 * Referral program, browser side. A referral link (/r/CODE) or the code box keeps the code in
 * this browser for the program's window (60 days). Checkout sends it to Stripe, and a member who
 * signs up the ordinary way is tied to the referrer the first time they are signed in
 * (referral_attach, in AppLayout). The server checks every code; nothing here is trusted.
 */
import { supabase } from "@/integrations/supabase/client";

export interface StoredReferral { code: string; name: string | null; gift: number; source: "link" | "code"; at: number; days: number; channel?: string | null }

const KEY = "mos-referral";
const DAY = 24 * 60 * 60 * 1000;

export const normalizeCode = (code: unknown) => String(code ?? "").replace(/[^A-Za-z0-9]/g, "").toUpperCase().slice(0, 16);
/** A link's channel (?via=facebook). Same rule as the server's referral_channel(). */
export const normalizeChannel = (c: unknown) => String(c ?? "").toLowerCase().replace(/[^a-z0-9_-]/g, "").slice(0, 24);

export function readReferral(): StoredReferral | null {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || "null");
    if (!v || !normalizeCode(v.code)) return null;
    if (Date.now() - Number(v.at) > (Number(v.days) || 60) * DAY) { localStorage.removeItem(KEY); return null; }
    return { code: normalizeCode(v.code), name: v.name ?? null, gift: Number(v.gift) || 0, source: v.source === "code" ? "code" : "link", at: Number(v.at), days: Number(v.days) || 60, channel: normalizeChannel(v.channel) || null };
  } catch { return null; }
}

export function clearReferral() {
  try { localStorage.removeItem(KEY); } catch { /* nothing to clear */ }
}

export interface ReferralLookup { valid: boolean; code?: string; name?: string | null; gift_credits?: number; window_days?: number }

/** Asks the server whether a code is live (and who it belongs to). `count` records a link visit. */
export async function lookupReferral(code: string, count = false, channel?: string | null): Promise<ReferralLookup> {
  const c = normalizeCode(code);
  if (c.length < 4) return { valid: false };
  const { data, error } = await (supabase.rpc as any)("referral_lookup", { p_code: c, p_count: count, p_channel: normalizeChannel(channel) || null });
  if (error || !data) return { valid: false };
  return data as ReferralLookup;
}

/** Checks a code and keeps it in this browser. Returns what was stored, or null for a code that is not live. */
export async function saveReferral(code: string, source: "link" | "code", count = false, channel?: string | null): Promise<StoredReferral | null> {
  const r = await lookupReferral(code, count, channel);
  if (!r.valid || !r.code) return null;
  const v: StoredReferral = { code: r.code, name: r.name ?? null, gift: Number(r.gift_credits) || 0, source, at: Date.now(), days: Number(r.window_days) || 60, channel: normalizeChannel(channel) || null };
  try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* private mode: checkout still gets the code from the page */ }
  window.dispatchEvent(new Event("mos-referral"));
  return v;
}

/** The fields checkout sends with a plan, when this browser has a referral. */
export function referralCheckoutFields(): { referral_code?: string; referral_source?: "link" | "code"; referral_channel?: string } {
  const r = readReferral();
  return r ? { referral_code: r.code, referral_source: r.source, ...(r.channel ? { referral_channel: r.channel } : {}) } : {};
}

/** Signed in with a referral waiting: tie the account to the referrer once, then forget the code. */
export async function attachStoredReferral(): Promise<void> {
  const r = readReferral();
  if (!r) return;
  const { data, error } = await (supabase.rpc as any)("referral_attach", { p_code: r.code, p_source: r.source, p_channel: r.channel ?? null });
  if (error) return; // try again next time the app opens
  // Done, or not applicable (already referred, already paying, own code): either way it is settled.
  if (data && (data.ok || ["already", "already_paying", "self", "staff", "bad_code"].includes(data.reason))) clearReferral();
}
