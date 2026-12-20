/**
 * How long Walk in Victory stays open (owner's choice, 2026-12-20).
 *
 * Once the PIN is entered, Victory stays open while the member moves around the
 * app or switches tabs, and locks after the minutes they choose (1, 5, 15 or 30;
 * 5 by default) with no activity in Victory, counted from when they last used it
 * or left it. Closing or reloading the app always locks it: the open state lives
 * only in this tab's memory and is never written anywhere.
 *
 * The chosen minutes are kept on the device (localStorage), per account.
 */
export const LOCK_CHOICES = [1, 5, 15, 30] as const;
export type LockMinutes = (typeof LOCK_CHOICES)[number];
export const DEFAULT_LOCK: LockMinutes = 5;

const key = (uid: string) => `mos-victory-lock-min:${uid}`;

export function lockMinutes(uid: string | null | undefined): LockMinutes {
  if (!uid) return DEFAULT_LOCK;
  try {
    const n = Number(localStorage.getItem(key(uid)));
    return (LOCK_CHOICES as readonly number[]).includes(n) ? (n as LockMinutes) : DEFAULT_LOCK;
  } catch { return DEFAULT_LOCK; }
}

export function setLockMinutes(uid: string, m: LockMinutes) {
  try { localStorage.setItem(key(uid), String(m)); } catch { /* private mode: the default stands */ }
}

/** True while the time since the member last used Victory is under their limit. */
export function stillOpen(lastActive: number, now: number, minutes: number) {
  return now - lastActive >= 0 && now - lastActive < minutes * 60_000;
}

// In memory only. A reload or a closed app starts with nothing here: locked.
let open: { uid: string; lastActive: number } | null = null;

export function markUnlocked(uid: string, now = Date.now()) { open = { uid, lastActive: now }; }
export function touchVictory(uid: string | null | undefined, now = Date.now()) {
  if (open && uid && open.uid === uid) open.lastActive = now;
}
export function isVictoryOpen(uid: string | null | undefined, now = Date.now()) {
  if (!open || !uid || open.uid !== uid) return false;
  if (stillOpen(open.lastActive, now, lockMinutes(uid))) return true;
  open = null;
  return false;
}
export function lockVictory() { open = null; }
