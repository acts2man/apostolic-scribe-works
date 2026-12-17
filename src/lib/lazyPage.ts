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
export function lazyPage<T extends ComponentType<any>>(load: () => Promise<{ default: T }>) {
  return lazy(() => loadOrReload(load));
}

/** The loader inside lazyPage, exported for its test. */
export function loadOrReload<M>(load: () => Promise<M>): Promise<M> {
  return load().catch((err: unknown) => {
    if (isChunkLoadError(err) && reloadForNewVersion()) return new Promise<M>(() => {});
    throw err;
  });
}
