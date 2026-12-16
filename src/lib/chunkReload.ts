/**
 * A new release replaces the page's script files under new names. A tab opened before the
 * release still points at the old names, so the next page it opens fails with "Failed to
 * fetch dynamically imported module". Reloading fetches the new version, so do that once,
 * automatically, instead of showing an error. The timestamp stops a reload loop if the
 * failure is something else (offline, blocked file): a second failure within a minute shows
 * the normal error screen.
 */
const KEY = "mos-chunk-reload-at";

export function isChunkLoadError(err: unknown): boolean {
  const msg = String((err as { message?: string } | null)?.message ?? err ?? "");
  return /Failed to fetch dynamically imported module|error loading dynamically imported module|Importing a module script failed|Loading chunk [\w-]+ failed|Unable to preload CSS/i.test(msg);
}

/** Reloads once. Returns false when it already did in the last minute (so the caller shows the error). */
export function reloadForNewVersion(): boolean {
  try {
    const last = Number(sessionStorage.getItem(KEY) || 0);
    if (Date.now() - last < 60_000) return false;
    sessionStorage.setItem(KEY, String(Date.now()));
  } catch { /* storage blocked: reload once anyway */ }
  window.location.reload();
  return true;
}
