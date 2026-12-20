// ─────────────────────────────────────────────────────────────────────────────
// API metering: every call to Anthropic or OpenAI is recorded on ai_usage_events
// with who made it, what feature it served, which model, the tokens (or audio
// seconds, or characters) and what it really cost.
//
// How: importing this module wraps the global fetch ONCE. A call to a provider is
// measured from its own response and written with the service role. Who made it
// comes from an AsyncLocalStorage context that withCredits() / withMeter() set at
// the start of each request, so no call site has to remember to record anything.
//
// Recording never breaks a request: every failure is swallowed and logged.
// ─────────────────────────────────────────────────────────────────────────────

import { AsyncLocalStorage } from "node:async_hooks";
import { byoKeyFor } from "./byo.ts";
import { computeCostUsd, computeOpenAiCostUsd, type TokenUsage } from "./usage.ts";

export interface MeterContext {
  fn: string;
  userId: string | null;
  feature: string | null;
  requestId: string;
  jobId?: string | null;
  label?: string | null;
  /** Set where a call site already records itself (see recordUsage); the wrapper then stays out. */
  skip?: boolean;
}

const store = new AsyncLocalStorage<MeterContext>();

const nameOf = (req: Request): string => {
  try {
    const parts = new URL(req.url).pathname.split("/").filter(Boolean);
    return parts[parts.length - 1] || "unknown";
  } catch {
    return "unknown";
  }
};

/** The signed-in user named by the request's token, or null (anon key, service key, no token). Attribution only. */
export function userFromRequest(req: Request): string | null {
  try {
    const h = req.headers.get("Authorization") ?? "";
    const token = h.startsWith("Bearer ") ? h.slice(7).trim() : "";
    const payload = token.split(".")[1];
    if (!payload) return null;
    const json = JSON.parse(atob(payload.replace(/-/g, "+").replace(/_/g, "/")));
    return json?.role === "authenticated" && typeof json.sub === "string" ? json.sub : null;
  } catch {
    return null;
  }
}

export function newMeterContext(req: Request, feature: string | null = null): MeterContext {
  return { fn: nameOf(req), userId: userFromRequest(req), feature, requestId: crypto.randomUUID() };
}

/** Run a request handler with a metering context. withCredits does this itself; use this where it is not used. */
export function withMeter(
  handler: (req: Request) => Response | Promise<Response>,
  feature: string | null = null,
): (req: Request) => Promise<Response> {
  return (req: Request) => Promise.resolve(store.run(newMeterContext(req, feature), () => handler(req)));
}

export const runWithMeter = <T>(ctx: MeterContext, fn: () => T): T => store.run(ctx, fn);
export const currentMeter = (): MeterContext | undefined => store.getStore();

/** Fill in details a later step learns (the user behind a service-key call, a job id, a label). */
export function annotateMeter(patch: Partial<MeterContext>): void {
  const c = store.getStore();
  if (c) Object.assign(c, patch);
}

/** Run a call that records its own usage (job-worker, corpus) so the wrapper does not count it twice. */
export const unmetered = <T>(fn: () => T): T => {
  const c = store.getStore();
  return store.run({ ...(c ?? { fn: "unknown", userId: null, feature: null, requestId: crypto.randomUUID() }), skip: true }, fn);
};

// ── the wrapper ──────────────────────────────────────────────────────────────

type Target = "anthropic" | "openai-embed" | "openai-whisper" | "openai-tts" | null;
const targetOf = (url: string): Target => {
  if (url.startsWith("https://api.anthropic.com/v1/messages")) return "anthropic";
  if (url.startsWith("https://api.openai.com/v1/embeddings")) return "openai-embed";
  if (url.startsWith("https://api.openai.com/v1/audio/transcriptions")) return "openai-whisper";
  if (url.startsWith("https://api.openai.com/v1/audio/speech")) return "openai-tts";
  return null;
};

const SUPABASE_URL = () => Deno.env.get("SUPABASE_URL") ?? "";
const SERVICE_KEY = () => Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";

function keepAlive(p: Promise<unknown>) {
  try {
    // deno-lint-ignore no-explicit-any
    const rt = (globalThis as any).EdgeRuntime;
    if (rt?.waitUntil) rt.waitUntil(p);
  } catch { /* not on the edge runtime */ }
}

async function writeRow(row: Record<string, unknown>, orig: typeof fetch) {
  try {
    const resp = await orig(`${SUPABASE_URL()}/rest/v1/ai_usage_events`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: SERVICE_KEY(),
        Authorization: `Bearer ${SERVICE_KEY()}`,
        Prefer: "return=minimal",
      },
      body: JSON.stringify(row),
    });
    if (!resp.ok) console.warn(`[meter] record failed ${resp.status}: ${(await resp.text().catch(() => "")).slice(0, 200)}`);
  } catch (e) {
    console.warn("[meter] record threw:", e instanceof Error ? e.message : String(e));
  }
}

/** Anthropic answers either one JSON body or a stream of events; both carry the usage. */
export async function readAnthropic(res: Response): Promise<{ model: string | null; usage: TokenUsage | null }> {
  const type = res.headers.get("content-type") ?? "";
  if (!type.includes("text/event-stream")) {
    const j = await res.json();
    return { model: j?.model ?? null, usage: j?.usage ?? null };
  }
  let model: string | null = null;
  const usage: TokenUsage = {};
  const reader = res.body?.getReader();
  if (!reader) return { model, usage: null };
  const dec = new TextDecoder();
  let buf = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    let nl: number;
    while ((nl = buf.indexOf("\n")) >= 0) {
      const line = buf.slice(0, nl).trim();
      buf = buf.slice(nl + 1);
      if (!line.startsWith("data:")) continue;
      try {
        const ev = JSON.parse(line.slice(5).trim());
        if (ev.type === "message_start") {
          model = ev.message?.model ?? model;
          Object.assign(usage, ev.message?.usage ?? {});
        } else if (ev.type === "message_delta" && ev.usage) {
          if (ev.usage.output_tokens != null) usage.output_tokens = ev.usage.output_tokens;
          if (ev.usage.input_tokens != null) usage.input_tokens = ev.usage.input_tokens;
        }
      } catch { /* a partial or non-JSON line */ }
    }
  }
  return { model, usage: usage.output_tokens != null || usage.input_tokens != null ? usage : null };
}

const requestJson = (init?: RequestInit): Record<string, unknown> | null => {
  try {
    return typeof init?.body === "string" ? JSON.parse(init.body) : null;
  } catch {
    return null;
  }
};

async function track(target: Exclude<Target, null>, init: RequestInit | undefined, res: Response, started: number, ctx: MeterContext | undefined, orig: typeof fetch, byo = false) {
  if (!res.ok || ctx?.skip) return;
  const base = {
    user_id: ctx?.userId ?? null,
    job_id: ctx?.jobId ?? null,
    function_name: ctx?.fn ?? "unknown",
    label: ctx?.label ?? null,
    feature: ctx?.feature ?? null,
    request_id: ctx?.requestId ?? null,
    duration_ms: Date.now() - started,
    status_code: res.status,
  };
  const reqBody = requestJson(init);

  if (target === "anthropic") {
    const { model: m, usage } = await readAnthropic(res);
    if (!usage) return;
    const model = m ?? (reqBody?.model as string) ?? "unknown";
    await writeRow({
      ...base, provider: "anthropic", operation: "messages", model,
      input_tokens: usage.input_tokens ?? 0, output_tokens: usage.output_tokens ?? 0,
      cache_read_tokens: usage.cache_read_input_tokens ?? 0, cache_write_tokens: usage.cache_creation_input_tokens ?? 0,
      // A member on their own key costs us nothing: the real figure is kept beside it.
      cost_usd: byo ? 0 : computeCostUsd(model, usage),
      ...(byo ? { byo: true, byo_cost_usd: computeCostUsd(model, usage) } : {}),
    }, orig);
    return;
  }

  if (target === "openai-embed") {
    const j = await res.json();
    const tokens = Number(j?.usage?.total_tokens ?? j?.usage?.prompt_tokens ?? 0);
    const model = (j?.model as string) ?? (reqBody?.model as string) ?? "text-embedding-3-small";
    await writeRow({
      ...base, provider: "openai", operation: "embedding", model, input_tokens: tokens, output_tokens: 0,
      cache_read_tokens: 0, cache_write_tokens: 0, units: tokens, units_kind: "tokens",
      cost_usd: computeOpenAiCostUsd(model, { tokens }),
    }, orig);
    return;
  }

  if (target === "openai-whisper") {
    let seconds = 0;
    let estimated = false;
    try {
      const j = await res.json();
      seconds = Number(j?.duration ?? 0);
    } catch { /* plain-text answer */ }
    if (!seconds) {
      // No duration in the answer: estimate from the upload (about 16 KB a second for speech audio).
      try {
        const f = (init?.body as FormData | undefined)?.get?.("file") as Blob | null;
        if (f?.size) { seconds = f.size / 16000; estimated = true; }
      } catch { /* leave it at 0 */ }
    }
    await writeRow({
      ...base, provider: "openai", operation: "transcription", model: "whisper-1", input_tokens: 0, output_tokens: 0,
      cache_read_tokens: 0, cache_write_tokens: 0, units: Math.round(seconds * 10) / 10,
      units_kind: estimated ? "audio_seconds_est" : "audio_seconds",
      cost_usd: computeOpenAiCostUsd("whisper-1", { seconds }),
    }, orig);
    return;
  }

  // openai-tts: priced by characters of text spoken
  const chars = String(reqBody?.input ?? "").length;
  const model = (reqBody?.model as string) ?? "tts-1";
  // The audio is not read here (it is passed on to the caller untouched).
  await writeRow({
    ...base, provider: "openai", operation: "speech", model, input_tokens: 0, output_tokens: 0,
    cache_read_tokens: 0, cache_write_tokens: 0, units: chars, units_kind: "characters",
    cost_usd: computeOpenAiCostUsd(model, { chars }),
  }, orig);
}

const INSTALLED = Symbol.for("mos.meter.installed");
// deno-lint-ignore no-explicit-any
const g = globalThis as any;
if (!g[INSTALLED]) {
  g[INSTALLED] = true;
  const orig: typeof fetch = g.fetch.bind(globalThis);
  g.fetch = async (input: string | URL | Request, init?: RequestInit): Promise<Response> => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    const target = targetOf(url);
    if (!target) return orig(input, init);
    const started = Date.now();
    // A member on the bring-your-own-key plan: their own Anthropic key makes the call.
    let byo = false;
    if (target === "anthropic") {
      const own = await byoKeyFor(store.getStore()?.userId);
      if (own) {
        const h = new Headers(init?.headers ?? (input instanceof Request ? input.headers : undefined));
        h.set("x-api-key", own);
        init = { ...(init ?? {}), headers: h };
        byo = true;
      }
    }
    let res = await orig(input, init);
    // Busy or rate limited (429, 529 overloaded): wait and send again, twice at most, so a
    // burst of members at the same moment slows down instead of failing (launch audit,
    // 2026-12-20). Every model call in every function comes through here. Waits follow
    // retry-after, capped at 10 s. Only a body that can be sent again (a string) is retried.
    const resendable = typeof input === "string" || input instanceof URL;
    for (let attempt = 1; target === "anthropic" && resendable && typeof init?.body === "string" && attempt <= 2 && (res.status === 429 || res.status === 529); attempt++) {
      const after = Number(res.headers.get("retry-after"));
      const waitMs = Math.min(10_000, Number.isFinite(after) && after > 0 ? after * 1000 : attempt * 3_000);
      await res.body?.cancel().catch(() => {});
      console.warn(`[meter] anthropic answered ${res.status}; retry ${attempt} in ${waitMs} ms`);
      await new Promise((r) => setTimeout(r, waitMs));
      res = await orig(input, init);
    }
    try {
      const ctx = store.getStore();
      if (!ctx?.skip) {
        // Read a copy: the caller gets the original response, untouched and unread.
        // (Speech audio is never read, so it is not copied.)
        const copy = target === "openai-tts" ? res : res.clone();
        keepAlive(track(target, init, copy, started, ctx, orig, byo).catch((e) =>
          console.warn("[meter] track failed:", e instanceof Error ? e.message : String(e))));
      }
    } catch (e) {
      console.warn("[meter] could not copy response:", e instanceof Error ? e.message : String(e));
    }
    return res;
  };
}
