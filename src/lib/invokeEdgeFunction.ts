// Raw fetch wrapper for long-running Supabase edge functions.
// supabase.functions.invoke uses a fetch with no explicit timeout control and
// can be aborted by the browser before multi-step pipelines finish. This helper
// keeps the connection alive with a configurable AbortController timeout.
import { supabase } from "@/integrations/supabase/client";
import { displayError } from "@/lib/edgeFunctionError";
import { reportError } from "@/lib/reportError";
import { emitCreditsChanged, emitOutOfCredits } from "@/lib/creditEvents";

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string;

export interface InvokeResult<T> {
  data: T | null;
  /** code and status come from the function's own reply, when it sent them. */
  error: { message: string; code?: string; status?: number } | null;
}

/**
 * Timeout budgets by how long the user is reasonably asked to wait.
 *
 * The edge runtime cuts a function off at roughly 150s, so nothing benefits
 * from waiting longer than that — past the ceiling the request is already dead
 * and the spinner is just lying. GENERATION sits above it deliberately, to
 * cover a job that returns right at the limit.
 */
export const TIMEOUT = {
  /** A lookup the user expects to feel instant. */
  QUICK: 30_000,
  /** A reply the user is actively waiting on: chat, coaching. */
  INTERACTIVE: 60_000,
  /** A single AI pass: a study panel, an evaluation. */
  ANALYSIS: 90_000,
  /** A full pipeline run that may legitimately approach the edge ceiling. */
  GENERATION: 180_000,
  /**
   * Speech to text. Deliberately above the edge ceiling.
   *
   * The browser budget must outlive the server's, or we abort work the server
   * would have finished and the recording is lost with it — the user has no
   * copy, and re-recording a sermon is not a reasonable ask. At 180s the
   * server always fails first, so the user gets either their transcript or a
   * real error, never a premature cut by us.
   *
   * Whisper runs far faster than real time, so this covers a long recording
   * comfortably. What it cannot cover is the server's own ~150s ceiling on a
   * very long one: that needs chunked upload, not a bigger client timeout.
   */
  TRANSCRIPTION: 180_000,
  /**
   * A whole-library pass (voice analysis / recalibration over every upload).
   * Measured 2026-12-17: an analysis of ten uploads finished on the server after
   * about four minutes (the paid plan's ceiling is ~400s, not 150s). At 180s the
   * browser gave up first, told the member it had failed, and the work still
   * completed and was charged. This outlives the server.
   */
  LONG_ANALYSIS: 420_000,
} as const;

export async function invokeEdgeFunction<T = any>(
  functionName: string,
  body: Record<string, unknown>,
  timeoutMs: number = 180_000,
): Promise<InvokeResult<T>> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  const fullUrl = `${SUPABASE_URL}/functions/v1/${functionName}`;

  try {
    const { data: { session } } = await supabase.auth.getSession();

    console.log('invokeEdgeFunction starting:', {
      url: fullUrl,
      action: (body as any)?.action,
      hasSession: !!session,
      hasAccessToken: !!session?.access_token,
      supabaseUrlPresent: !!SUPABASE_URL,
      supabaseAnonKeyPresent: !!SUPABASE_ANON_KEY,
      timestamp: new Date().toISOString(),
    });

    const response = await fetch(
      fullUrl,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${session?.access_token ?? SUPABASE_ANON_KEY}`,
          "apikey": SUPABASE_ANON_KEY,
        },
        body: JSON.stringify(body),
        signal: controller.signal,
      },
    );

    clearTimeout(timeoutId);

    console.log('invokeEdgeFunction response:', {
      url: fullUrl,
      action: (body as any)?.action,
      status: response.status,
      ok: response.ok,
      timestamp: new Date().toISOString(),
    });

    const text = await response.text();
    let data: any = null;
    try { data = text ? JSON.parse(text) : null; } catch { data = null; }

    if (!response.ok) {
      // Both halves used to leak: the server's data.error went through
      // unfiltered, and the fallback fabricated "Edge function X returned 500",
      // which is the same technical noise as the non-2xx string.
      const serverMsg = data && (data.error || data.message);
      const msg = displayError(
        serverMsg ? { message: serverMsg } : null,
        response.status >= 500
          ? "That service is temporarily unavailable. Please try again."
          : "That request could not be completed.",
      );
      console.error('invokeEdgeFunction non-OK response:', {
        url: fullUrl,
        status: response.status,
        bodyPreview: text?.slice(0, 500),
        timestamp: new Date().toISOString(),
      });
      // Server failures (5xx) are worth a report; 4xx are the member's plan,
      // credits or input, which the server already explained to them.
      // A deliberate "not switched on yet" (e.g. payments before Stripe is connected) is not a failure.
      if (response.status >= 500 && data?.code !== "payments_not_ready" && data?.code !== "connect_not_ready") reportError(`${functionName} answered ${response.status}`, { fn: functionName, action: (body as any)?.action ?? null, status: response.status, body: text?.slice(0, 500) });
      // Out of credits: the whole app can offer a top-up, whichever screen made the call.
      if (response.status === 402 && data?.code === "out_of_credits") emitOutOfCredits();
      return { data: null, error: { message: msg, code: typeof data?.code === "string" ? data.code : undefined, status: response.status } };
    }

    // A call that worked may have spent credits: refresh the balance.
    emitCreditsChanged();
    return { data: data as T, error: null };
  } catch (e: any) {
    clearTimeout(timeoutId);
    console.error('invokeEdgeFunction error:', {
      url: fullUrl,
      action: (body as any)?.action,
      name: e?.name,
      message: e?.message,
      timestamp: new Date().toISOString(),
    });
    reportError(`${functionName}: ${e?.name === "AbortError" ? `timed out after ${Math.round(timeoutMs / 1000)}s` : e?.message || "network error"}`, { fn: functionName, action: (body as any)?.action ?? null });
    if (e?.name === "AbortError") {
      return { data: null, error: { message: `Request timed out after ${Math.round(timeoutMs / 1000)}s` } };
    }
    return { data: null, error: { message: e?.message || "Network error" } };
  }
}
