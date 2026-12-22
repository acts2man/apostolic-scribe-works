/**
 * Pulls the human-readable message out of a failed edge-function call.
 *
 * supabase-js wraps a non-2xx response in a FunctionsHttpError whose own
 * `message` is the useless "Edge Function returned a non-2xx status code".
 * The message the function actually sent is in the response body, reachable
 * only through `error.context`. Without unwrapping it, a user who clicks
 * "Manage billing" with no subscription is told the action failed instead of
 * being told they have no billing account yet.
 */

import { emitOutOfCredits } from "@/lib/creditEvents";

/** Messages that are true but meant for us, not for the person using the app. */
const INTERNAL = [
  /API[_ ]?KEY/i,
  /is not set/i,
  /^Authentication error:/i,
  /service[_ ]role/i,
  /PGRST/i,
  /relation .* does not exist/i,
  /row[- ]level security/i,
  /violates .* constraint/i,
  /duplicate key value/i,
  /permission denied/i,
  /JWT/i,
  /\bundefined\b|\bnull\b/i,
  // Provider internals already stored in ai_jobs / ai_job_sections before the
  // server-side filter existed: 21 study tabs rendered text like
  // `Claude error 529: {"type":"overloaded_error",...}`. Naming the model also
  // breaks the product rule against surfacing AI framing.
  /\bclaude\b|\banthropic\b|\bopenai\b|\bgpt-/i,
  /\berror \d{3}\b/i,
  /\{"type"\s*:/,
  /unterminated|unexpected token|position \d+/i,
  // Internal pipeline jargon. "prior analysis did not return a JSON object"
  // is accurate and completely meaningless to the person reading it.
  /\bjson\b|prior analysis|prompt|token limit|max_tokens/i,
  // String(someObject) when the thrown value is not an Error — a PostgrestError
  // stringifies to this, which is worse than useless on screen.
  /^\[object \w+\]$/,
];

function usable(msg: unknown): msg is string {
  if (typeof msg !== "string") return false;
  const m = msg.trim();
  if (m.length < 4 || m.length > 300) return false;
  if (/non-2xx status code/i.test(m)) return false;
  return !INTERNAL.some((re) => re.test(m));
}

/** What each browser calls a request that never got an answer. */
const NETWORK = /failed to fetch|networkerror|load failed|network request failed|failed to send a request|fetch failed/i;

/** The page's own sentence, plus the one thing the member can do about it. */
function offlineMessage(fallback: string): string {
  const said = fallback.trim().replace(/[.!\s]+$/, "");
  return /try again/i.test(said) ? `${said}. Check your connection.` : `${said}. Check your connection and try again.`;
}

/**
 * @param error    the error from supabase.functions.invoke, or a thrown one
 * @param fallback shown when the server gave nothing worth showing
 */
export async function messageFromFunctionError(
  error: unknown,
  fallback: string,
): Promise<string> {
  if (!error) return fallback;

  // The body carries the function's own { error: "..." }.
  const context = (error as any)?.context;
  if (context && typeof context.json === "function") {
    try {
      const body = await context.json();
      if (context.status === 402 && body?.code === "out_of_credits") emitOutOfCredits();
      const candidate = body?.error ?? body?.message;
      if (usable(candidate)) return candidate;
    } catch {
      // Body already consumed or not JSON — fall through to the plain message.
    }
  }

  const direct = (error as any)?.message;
  if (typeof direct === "string" && NETWORK.test(direct)) return offlineMessage(fallback);
  if (usable(direct)) return direct;

  return fallback;
}

/**
 * Synchronous counterpart for the many call sites that just need a safe string.
 *
 * It cannot read the response body (that requires await), so it does not
 * recover the function's own message — but it guarantees the raw
 * "Edge Function returned a non-2xx status code", API key names and other
 * internals never reach a user. Where the server's message genuinely matters,
 * use messageFromFunctionError instead.
 */
export function displayError(error: unknown, fallback: string): string {
  if (!error) return fallback;
  const direct = (error as any)?.message ?? (typeof error === "string" ? error : null);
  if (typeof direct === "string" && NETWORK.test(direct)) return offlineMessage(fallback);
  return usable(direct) ? (direct as string) : fallback;
}
