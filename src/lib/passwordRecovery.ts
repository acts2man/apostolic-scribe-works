/**
 * Password recovery state, decided BEFORE the app renders.
 *
 * A link from the "Reset your password" email signs the person in with a temporary
 * recovery session. A session alone must never open the dashboard or onboarding,
 * so recovery is tracked here and the router keeps the person on /reset-password
 * (see components/RecoveryRedirect.tsx) until the new password is saved or they
 * choose to go back to sign in.
 *
 * Imported first in main.tsx: it has to read the address before the Supabase client
 * consumes the tokens in the hash, and it moves a recovery link that landed on any
 * other page (for example the Site URL fallback "/") to /reset-password before the
 * router starts, so no other screen renders even once.
 *
 * The flag lives in sessionStorage: a refresh of the reset page keeps the reset
 * screen, and it is removed after a successful save, so a refresh afterwards does
 * not reopen recovery.
 */
import { supabase } from "@/integrations/supabase/client";

export const RESET_PATH = "/reset-password";
const KEY = "mos-password-recovery";

let active = readFlag();
const listeners = new Set<() => void>();

function readFlag(): boolean {
  try {
    return typeof window !== "undefined" && window.sessionStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
}

function setActive(next: boolean) {
  try {
    if (next) window.sessionStorage.setItem(KEY, "1");
    else window.sessionStorage.removeItem(KEY);
  } catch {
    /* storage blocked: the in-memory flag still works for this page load */
  }
  if (active === next) return;
  active = next;
  listeners.forEach((l) => l());
}

/** True for an implicit-flow recovery link: `#access_token=…&type=recovery`. Errors do not count. */
export function isRecoveryHash(hash: string): boolean {
  const params = new URLSearchParams(hash.replace(/^#/, ""));
  return params.get("type") === "recovery" && !params.get("error");
}

/**
 * Runs once at module load. Exported (with injectable location/history) for tests.
 * Returns true when the address showed a recovery link.
 */
export function captureRecoveryFromUrl(
  loc: Pick<Location, "pathname" | "search" | "hash"> = window.location,
  history: Pick<History, "replaceState"> = window.history,
): boolean {
  const onResetPage = loc.pathname === RESET_PATH;
  const recoveryHash = isRecoveryHash(loc.hash || "");
  // PKCE links come back as ?code=… on the redirect we asked for (/reset-password).
  const recoveryCode = onResetPage && new URLSearchParams(loc.search).has("code");

  if (!recoveryHash && !recoveryCode) return false;
  setActive(true);
  if (recoveryHash && !onResetPage) {
    // Keep the hash: the Supabase client reads it to start the recovery session.
    history.replaceState(null, "", RESET_PATH + loc.hash);
  }
  return true;
}

export function isRecoveryActive(): boolean {
  return active;
}

export function subscribeRecovery(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Only after the new password is saved, or when the person leaves recovery on purpose. */
export function clearRecovery() {
  setActive(false);
}

if (typeof window !== "undefined") {
  captureRecoveryFromUrl();
  // Registered right after the client is created, before its async start-up finishes,
  // so the PASSWORD_RECOVERY event from the link is never missed.
  supabase.auth.onAuthStateChange((event) => {
    if (event === "PASSWORD_RECOVERY") setActive(true);
  });
}
