// Browser error reporting. Crashes, unhandled errors and failed server calls are
// sent to the report-error function and stored in public.app_errors, which the
// admin dashboard shows under Admin → Errors. Reports are batched, de-duplicated
// and capped per page load, and sending one can never throw.

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string;
const MAX_PER_PAGE = 20;

type Report = { where: string; message: string; stack?: string | null; context?: Record<string, unknown>; release?: string };

let sent = 0;
const seen = new Set<string>();
let queue: Report[] = [];
let timer: ReturnType<typeof setTimeout> | null = null;

function tokenFromStorage(): string | null {
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i) ?? "";
      if (k.startsWith("sb-") && k.endsWith("-auth-token")) {
        const v = JSON.parse(localStorage.getItem(k) ?? "null");
        return v?.access_token ?? null;
      }
    }
  } catch { /* storage blocked */ }
  return null;
}

function flush() {
  timer = null;
  const errors = queue; queue = [];
  if (!errors.length || !SUPABASE_URL) return;
  try {
    void fetch(`${SUPABASE_URL}/functions/v1/report-error`, {
      method: "POST",
      keepalive: true,
      headers: {
        "Content-Type": "application/json",
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${tokenFromStorage() ?? SUPABASE_ANON_KEY}`,
      },
      body: JSON.stringify({ errors }),
    }).catch(() => { /* never surface a reporting failure */ });
  } catch { /* ignore */ }
}

export function reportError(err: unknown, context: Record<string, unknown> = {}): void {
  try {
    if (import.meta.env.DEV) return;
    const e = err instanceof Error ? err : null;
    const message = (e?.message ?? (typeof err === "string" ? err : JSON.stringify(err ?? "Unknown error"))).slice(0, 2000);
    if (!message || /ResizeObserver loop|Load failed$|Script error\.?$/i.test(message)) return; // browser noise
    const key = `${location.pathname}|${message}`;
    if (seen.has(key) || sent >= MAX_PER_PAGE) return;
    seen.add(key); sent++;
    queue.push({ where: location.pathname + location.search.slice(0, 120), message, stack: e?.stack?.slice(0, 8000) ?? null, context, release: import.meta.env.VITE_RELEASE ?? undefined });
    if (!timer) timer = setTimeout(flush, 2000);
  } catch { /* ignore */ }
}

/** Catch what nothing else catches. Called once from main.tsx. */
export function installErrorReporting(): void {
  window.addEventListener("error", (ev) => reportError(ev.error ?? ev.message, { kind: "window.error" }));
  window.addEventListener("unhandledrejection", (ev) => reportError(ev.reason, { kind: "unhandledrejection" }));
  window.addEventListener("pagehide", () => { if (queue.length) flush(); });
}
