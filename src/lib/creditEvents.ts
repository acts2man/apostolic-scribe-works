/**
 * Small window events so any part of the app can tell the credit balance to refresh,
 * or tell the member they are out. Nothing here talks to the server.
 */
export const CREDITS_CHANGED = "mos:credits-changed";
export const CREDITS_OUT = "mos:credits-out";

let last = 0;
/** A call that may have spent credits just finished: refresh the balance (at most every 2 seconds). */
export function emitCreditsChanged() {
  const now = Date.now();
  if (now - last < 2000) return;
  last = now;
  try { window.dispatchEvent(new Event(CREDITS_CHANGED)); } catch { /* no window */ }
}

/** The server refused a call because the member is out of credits. */
export function emitOutOfCredits() {
  try { window.dispatchEvent(new Event(CREDITS_OUT)); } catch { /* no window */ }
}
