/**
 * Admin "View As" — the browser half.
 *
 * The admin's sign-in never changes. While viewing, this module:
 *   1. adds `x-view-as: <impersonation_log id>` to every database request, which the
 *      server turns into the viewed member's id (public.view_as_target()) and uses to
 *      show only that member's rows. Since 2026-12-16 (owner) the admin may also edit
 *      that member's own records; the server allows it only on their rows, re-checks
 *      the admin on every statement and logs each change (impersonation_edits);
 *   2. stops what must stay closed before it leaves the browser: tables that stay
 *      read-only or sealed (Walk in Victory, PIN, roles, credits, billing, jobs, help
 *      desk), RPCs not on the list, every edge function (AI, credits, Stripe, PIN, own
 *      key…) except plain look-ups, storage uploads and account changes. A stopped
 *      request answers 403 `view_only`, so each screen shows its normal error.
 *
 * The guard wraps window.fetch once (installViewAsGuard, called from main.tsx). The
 * Supabase client resolves fetch at call time (see integrations/supabase/client.ts),
 * and the app's direct fetch() calls to /functions/v1 go through window.fetch too.
 */

const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.replace(/\/$/, "") ?? "";

export const VIEW_AS_KEY = "mos.viewAs";
/** A saved session is restored after a reload only if it was active this recently. */
export const MAX_VIEW_AS_AGE_MS = 30 * 60 * 1000;
export const VIEW_ONLY_MESSAGE = "You can see this member's credits, usage, plan and billing, but member actions are closed while viewing: spending credits, paying, changing a plan, saving a key, uploads and anything in Walk in Victory. Exit View As to do those from your own account.";

/** Tables an admin may read but never change while viewing (the server refuses them too). */
const NO_EDIT_TABLE = /^(referral_.*|referrals|victory_.*|victory_pin_credentials|byo_plans|user_roles|credit_balances|credit_ledger|subscriptions|ai_usage_events|ai_jobs|ai_job_sections|app_errors|support_.*|impersonation_.*)$/;

/** Database functions that only read, and the View As functions themselves. */
const READ_RPCS = new Set([
  "my_credits", "my_byo", "my_founder", "voice_corpus_overview", "my_referrals", "my_affiliate_dashboard", "referral_lookup",
  "bible_search", "bible_cross_references", "bible_cross_reference_counts", "bible_concordance",
  "bible_book_order", "bible_word_strongs", "strongs_of",
  "my_support_unread", "admin_support_unread", "search_app_knowledge",
  "_can_impersonate", "list_impersonation_candidates", "get_impersonation_context",
  "start_impersonation", "stop_impersonation", "log_impersonation_page_view",
]);
/** Edge functions that only look things up (no credits, nothing saved for the member). */
const READ_FUNCTIONS = new Set(["generate-interlinear"]);
/** Functions that show a member's billing and plan status. They get the View As header and the SERVER allows
 *  only their read actions (manage-plan and affiliate-payouts: status; account-billing never writes), so an admin sees the member's
 *  figures but cannot change or pay anything. */
const VIEW_READ_FUNCTIONS = new Set(["account-billing", "manage-plan", "affiliate-payouts"]);

let activeLogId: string | null = null;

export function setViewAsLog(logId: string | null) { activeLogId = logId; }
export function viewAsLogId() { return activeLogId; }
export function isViewingAs() { return activeLogId !== null; }

export interface SavedViewAs { target_id: string; log_id: string; started_at: number; active_at: number }

export function readSavedViewAs(): SavedViewAs | null {
  try {
    const raw = sessionStorage.getItem(VIEW_AS_KEY);
    if (!raw) return null;
    const s = JSON.parse(raw);
    if (typeof s?.target_id !== "string" || typeof s?.log_id !== "string" || !Number.isFinite(s?.started_at)) return null;
    return { target_id: s.target_id, log_id: s.log_id, started_at: s.started_at, active_at: Number.isFinite(s.active_at) ? s.active_at : s.started_at };
  } catch { return null; }
}
export function saveViewAs(target_id: string, log_id: string) {
  const now = Date.now();
  try { sessionStorage.setItem(VIEW_AS_KEY, JSON.stringify({ target_id, log_id, started_at: now, active_at: now })); } catch { /* private mode */ }
}
/** Called on each page change while viewing, so the 30 minutes count from the last use. */
export function touchSavedViewAs() {
  const s = readSavedViewAs();
  if (!s) return;
  try { sessionStorage.setItem(VIEW_AS_KEY, JSON.stringify({ ...s, active_at: Date.now() })); } catch { /* ignore */ }
}
export function clearSavedViewAs() {
  try { sessionStorage.removeItem(VIEW_AS_KEY); } catch { /* ignore */ }
}
export function savedViewAsIsFresh(s: SavedViewAs, now = Date.now()) {
  return now - s.active_at < MAX_VIEW_AS_AGE_MS && now >= s.started_at;
}

// ---------------------------------------------------------------- the guard

type Decision = { kind: "pass" } | { kind: "header" } | { kind: "block"; quiet?: boolean };

/** What to do with one request while viewing. Pure, so it can be tested. */
export function decideViewAs(url: string, method: string, base = SUPABASE_URL): Decision {
  if (!base || !url.startsWith(base)) return { kind: "pass" };
  const m = method.toUpperCase();
  const read = m === "GET" || m === "HEAD" || m === "OPTIONS";
  const path = url.slice(base.length).split("?")[0];

  if (path.startsWith("/rest/v1/")) {
    if (read) return { kind: "header" };
    const rpc = path.match(/^\/rest\/v1\/rpc\/([^/]+)$/);
    if (rpc) return READ_RPCS.has(decodeURIComponent(rpc[1])) ? { kind: "header" } : { kind: "block" };
    const table = decodeURIComponent(path.slice("/rest/v1/".length).split("/")[0]);
    return NO_EDIT_TABLE.test(table) ? { kind: "block" } : { kind: "header" };
  }
  if (path.startsWith("/functions/v1/")) {
    const name = path.slice("/functions/v1/".length).split("/")[0];
    if (READ_FUNCTIONS.has(name)) return { kind: "pass" };
    if (VIEW_READ_FUNCTIONS.has(name)) return { kind: "header" };
    return { kind: "block", quiet: name === "report-error" };
  }
  if (path.startsWith("/storage/v1/")) {
    if (read) return { kind: "pass" };
    if (/^\/storage\/v1\/object\/(sign|list)\//.test(path)) return { kind: "pass" };
    return { kind: "block" };
  }
  if (path.startsWith("/auth/v1/")) {
    // Keep the admin's own sign-in alive (token refresh, sign out); refuse account changes.
    if (read || path.startsWith("/auth/v1/token") || path.startsWith("/auth/v1/logout")) return { kind: "pass" };
    return { kind: "block" };
  }
  if (path.startsWith("/realtime/")) return { kind: "pass" };
  return read ? { kind: "pass" } : { kind: "block" };
}

const listeners = new Set<() => void>();
/** Called when a request was stopped (for the "View-only" notice). */
export function onViewOnlyBlocked(fn: () => void) { listeners.add(fn); return () => { listeners.delete(fn); }; }

function blocked() {
  return new Response(JSON.stringify({ error: VIEW_ONLY_MESSAGE, message: VIEW_ONLY_MESSAGE, code: "view_only" }), {
    status: 403, headers: { "Content-Type": "application/json" },
  });
}

let installed = false;
let lastGesture = 0;
export function installViewAsGuard() {
  if (installed || typeof window === "undefined" || typeof window.fetch !== "function") return;
  installed = true;
  const mark = () => { lastGesture = Date.now(); };
  window.addEventListener("pointerdown", mark, true);
  window.addEventListener("keydown", mark, true);
  const original = window.fetch.bind(window);
  window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
    const logId = activeLogId;
    if (!logId) return original(input, init);
    const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    const method = init?.method ?? (input instanceof Request ? input.method : "GET");
    const d = decideViewAs(url, method);
    if (d.kind === "pass") return original(input, init);
    if (d.kind === "block") {
      try { window.dispatchEvent(new CustomEvent("mos:view-only-blocked", { detail: { method, url: url.split("?")[0] } })); } catch { /* ignore */ }
      // Say "View-only" only for something the admin just did. Screens also read through
      // edge functions and save drafts on their own as they load; those are stopped quietly.
      if (!d.quiet && Date.now() - lastGesture < 2000) listeners.forEach((fn) => { try { fn(); } catch { /* ignore */ } });
      return blocked();
    }
    const headers = new Headers(init?.headers ?? (input instanceof Request ? input.headers : undefined));
    headers.set("x-view-as", logId);
    return original(input, { ...init, headers });
  };
}
