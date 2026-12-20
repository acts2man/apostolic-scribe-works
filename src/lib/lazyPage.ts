import { lazy, type ComponentType } from "react";
import { isChunkLoadError, reloadForNewVersion } from "./chunkReload";

/**
 * React.lazy for the app's page files, made safe across a release.
 *
 * A tab opened before a release asks for page files by their old names. Those are
 * gone, so the import fails. Until 2026-12-17 a `vite:preloadError` listener in
 * main.tsx reloaded the page and called `preventDefault()`, which makes Vite resolve
 * the import with `undefined` instead of failing. React.lazy then read `.default` of
 * undefined and crashed the page for the moment before the reload landed: the member
 * saw an error screen flash, then the page they asked for (app_errors #3 on /auth,
 * #5 on /study, "Cannot read properties of undefined (reading 'default')").
 *
 * Here the failure is caught where the page is loaded: start the reload once and
 * hand React a promise that never settles, so the route keeps showing its quiet
 * loading space until the new version arrives. Nothing in between is drawn. If a
 * reload already happened in the last minute, the error goes on to the error
 * boundary as before, so a real outage still says so.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function lazyPage<T extends ComponentType<any>>(load: () => Promise<{ default: T }>, opts: { warm?: boolean } = {}) {
  // One shared download: warming in the background and opening the page use the same file.
  let pending: Promise<{ default: T }> | null = null;
  const fetchOnce = () => {
    if (!pending) pending = load().catch((e) => { pending = null; throw e; });
    return pending;
  };
  if (opts.warm) WARM.push(() => { void fetchOnce().catch(() => { /* opening it will deal with it */ }); });
  // Only a page someone is waiting on is watched for a stall; a background warm never reloads.
  return lazy(() => loadOrReload(fetchOnce));
}

/**
 * A page file that has not arrived after this long is treated as stuck.
 *
 * 2026-12-20: a member opened the affiliate page on a phone and it sat blank until she
 * refreshed. The server logs show the app's own reads that moment, then nothing for 11
 * seconds, then a fresh load that asked for the affiliate data at once: the page's file
 * never arrived and no error was raised, so nothing could act on it. A dropped mobile
 * connection does that. Reloading is what fixed it by hand, so do it for them, once a
 * minute at most (reloadForNewVersion's guard); PageLoading offers Reload as well.
 */
export const STALL_MS = 12_000;

/** The loader inside lazyPage, exported for its test. */
export function loadOrReload<M>(load: () => Promise<M>, stallMs = STALL_MS): Promise<M> {
  let settled = false;
  const timer = setTimeout(() => { if (!settled) reloadForNewVersion(); }, stallMs);
  const done = () => { settled = true; clearTimeout(timer); };
  return load().then((m) => { done(); return m; }, (err: unknown) => {
    done();
    if (isChunkLoadError(err) && reloadForNewVersion()) return new Promise<M>(() => {});
    throw err;
  });
}

const WARM: (() => void)[] = [];

/**
 * Fetches the everyday pages' files in the background once the app is idle, so the
 * first tap on them opens at once instead of waiting on a download (2026-12-20). Not on
 * a data-saver or 2G connection, where the member's data matters more.
 */
export function warmPages() {
  const c = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  if (c?.saveData || /(^|-)2g$/.test(c?.effectiveType ?? "")) return;
  const run = () => { for (const w of WARM.splice(0)) w(); };
  const idle = (window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number }).requestIdleCallback;
  if (idle) idle(run, { timeout: 8000 }); else setTimeout(run, 3000);
}
