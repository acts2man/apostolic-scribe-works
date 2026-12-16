/**
 * What a help request records about where the member was, so they never have to describe it:
 * the page and address, the page's title, screen and window size, browser, time zone and the
 * app's release. Query strings are kept only for known harmless keys (a verse reference, a view),
 * never tokens or ids from a sign-in link.
 */
const SAFE_PARAMS = ["ref", "view", "tab", "mode", "book", "chapter", "q"];

let lastPath = typeof window !== "undefined" ? window.location.pathname : "";
let previousPath = "";

/** Called by the router on every navigation, so a request filed from /help still knows where they came from. */
export function noteRoute(path: string) {
  if (path === lastPath) return;
  if (!path.startsWith("/help")) {
    previousPath = lastPath && !lastPath.startsWith("/help") ? lastPath : previousPath;
    lastPath = path;
  }
}

export function capturePageContext(fromPath?: string | null) {
  const url = new URL(window.location.href);
  const params: Record<string, string> = {};
  for (const k of SAFE_PARAMS) {
    const v = url.searchParams.get(k);
    if (v) params[k] = v.slice(0, 80);
  }
  return {
    reported_from: url.pathname,
    page: fromPath || (url.pathname.startsWith("/help") ? lastPath : url.pathname) || url.pathname,
    previous_page: previousPath || null,
    params,
    title: document.title.slice(0, 120),
  };
}

export function captureEnvironment() {
  const nav = navigator as Navigator & { userAgentData?: { platform?: string; mobile?: boolean } };
  return {
    user_agent: navigator.userAgent.slice(0, 300),
    platform: nav.userAgentData?.platform ?? null,
    mobile: nav.userAgentData?.mobile ?? /Mobi|Android|iPhone/i.test(navigator.userAgent),
    language: navigator.language,
    time_zone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    local_time: new Date().toString().slice(0, 33),
    viewport: `${window.innerWidth}x${window.innerHeight}`,
    screen: `${window.screen.width}x${window.screen.height}@${window.devicePixelRatio}`,
    online: navigator.onLine,
    release: (import.meta.env.VITE_RELEASE as string | undefined) ?? null,
  };
}
