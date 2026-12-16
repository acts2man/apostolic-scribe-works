// ─────────────────────────────────────────────────────────────────────────────
// AI usage + cost recording
//
// One row per Claude call, written by the edge functions with the service role.
// Cost is computed HERE and stored on the row, so historical spend stays correct
// even after prices change. Recording must never break a generation: every
// failure is swallowed and logged.
// ─────────────────────────────────────────────────────────────────────────────

import { byoKeyFor } from "./byo.ts";

/** USD per 1,000,000 tokens. */
export interface ModelPrice {
  input: number;
  output: number;
  cacheRead: number;
  /** $/MTok to write the 5-minute cache (1.25x input). */
  cacheWrite5m: number;
  /** $/MTok to write the 1-hour cache (2x input). */
  cacheWrite1h: number;
}

export const MODEL_PRICING: Record<string, ModelPrice> = {
  // Current generation
  // cacheWrite5m = 1.25x input (5-minute TTL). cacheWrite1h = 2x input (1-hour TTL).
  // Both TTLs exist and they are priced DIFFERENTLY. generate-direct and
  // sermon-chat both request ttl: "1h", so charging the 1.25x rate understated
  // every cold generation by 0.75x of the cached prefix — on a 107k-token prefix
  // that is $0.32 a run, about 45% of the true cold cost.
  "claude-opus-5-5":   { input: 4.00, output: 20.00, cacheRead: 0.20,  cacheWrite5m: 5.000,  cacheWrite1h: 8.000 },
  "claude-sonnet-5-5": { input: 2.00, output: 10.00, cacheRead: 0.10,  cacheWrite5m: 2.500,  cacheWrite1h: 4.000 },
  "claude-haiku-5-5":  { input: 0.10, output:  0.50, cacheRead: 0.01,  cacheWrite5m: 0.125,  cacheWrite1h: 0.200 },
  // Previous generation — kept so older rows and any straggler call still price.
  "claude-sonnet-4-6": { input: 3.00, output: 15.00, cacheRead: 0.30,  cacheWrite5m: 3.750,  cacheWrite1h: 6.000 },
  "claude-haiku-4-5":  { input: 1.00, output:  5.00, cacheRead: 0.10,  cacheWrite5m: 1.250,  cacheWrite1h: 2.000 },
};

export interface TokenUsage {
  input_tokens?: number;
  output_tokens?: number;
  cache_read_input_tokens?: number;
  cache_creation_input_tokens?: number;
  /**
   * Anthropic's per-TTL breakdown of the cache write. When present this is
   * authoritative and removes the guesswork about which TTL was billed.
   */
  cache_creation?: {
    ephemeral_5m_input_tokens?: number;
    ephemeral_1h_input_tokens?: number;
  };
}

function priceFor(model: string): ModelPrice | null {
  if (MODEL_PRICING[model]) return MODEL_PRICING[model];
  // Tolerate dated ids like "claude-haiku-4-5-20251001" by prefix match.
  const key = Object.keys(MODEL_PRICING).find((k) => model.startsWith(k));
  return key ? MODEL_PRICING[key] : null;
}

/** Cost in USD for one call. Returns 0 for an unknown model rather than guessing. */
export function computeCostUsd(model: string, usage: TokenUsage): number {
  const p = priceFor(model);
  if (!p) return 0;
  const M = 1_000_000;
  // Price each cache write at the rate for the TTL it was actually written with.
  const bd = usage.cache_creation;
  const write5m = bd?.ephemeral_5m_input_tokens ?? 0;
  const write1h = bd?.ephemeral_1h_input_tokens ?? 0;
  const breakdownTotal = write5m + write1h;
  const writeTotal = usage.cache_creation_input_tokens ?? 0;

  // Without the breakdown we cannot tell which TTL was billed. Both callers that
  // cache (generate-direct, sermon-chat) request 1h, and understating cost is the
  // more damaging error for a pricing decision, so unattributed writes are charged
  // at the 1h rate rather than the cheaper one.
  const unattributed = Math.max(0, writeTotal - breakdownTotal);

  const cost =
    ((usage.input_tokens ?? 0) / M) * p.input +
    ((usage.output_tokens ?? 0) / M) * p.output +
    ((usage.cache_read_input_tokens ?? 0) / M) * p.cacheRead +
    (write5m / M) * p.cacheWrite5m +
    ((write1h + unattributed) / M) * p.cacheWrite1h;
  return Math.round(cost * 1_000_000) / 1_000_000; // 6dp, matches numeric(12,6)
}

/** OpenAI list prices (USD): embeddings per 1M tokens, Whisper per minute, speech per 1M characters. */
const OPENAI_PRICING: Record<string, { perMTokens?: number; perMinute?: number; perMChars?: number }> = {
  "text-embedding-3-small": { perMTokens: 0.02 },
  "text-embedding-3-large": { perMTokens: 0.13 },
  "text-embedding-ada-002": { perMTokens: 0.10 },
  "whisper-1": { perMinute: 0.006 },
  "tts-1": { perMChars: 15 },
  "tts-1-hd": { perMChars: 30 },
};

/** Cost in USD of one OpenAI call. 0 for a model not in the table rather than a guess. */
export function computeOpenAiCostUsd(model: string, u: { tokens?: number; seconds?: number; chars?: number }): number {
  const key = OPENAI_PRICING[model] ? model : Object.keys(OPENAI_PRICING).find((k) => model.startsWith(k + "-"));
  const p = key ? OPENAI_PRICING[key] : null;
  if (!p) return 0;
  const cost =
    ((u.tokens ?? 0) / 1_000_000) * (p.perMTokens ?? 0) +
    ((u.seconds ?? 0) / 60) * (p.perMinute ?? 0) +
    ((u.chars ?? 0) / 1_000_000) * (p.perMChars ?? 0);
  return Math.round(cost * 1_000_000) / 1_000_000;
}

export interface RecordUsageArgs {
  supabaseUrl: string;
  serviceKey: string;
  functionName: string;
  model: string;
  usage: TokenUsage | null | undefined;
  userId?: string | null;
  jobId?: string | null;
  label?: string | null;
  durationMs?: number | null;
}

/**
 * Fire-and-forget usage recording. Never throws — a failure here must not cost
 * the user their generation.
 */
export async function recordUsage(args: RecordUsageArgs): Promise<void> {
  try {
    const { supabaseUrl, serviceKey, functionName, model, usage } = args;
    if (!supabaseUrl || !serviceKey || !usage) return;

    // A member on their own key costs us nothing; keep the real figure beside it.
    const realCost = computeCostUsd(model, usage);
    const own = args.userId ? await byoKeyFor(args.userId) : null;
    const row = {
      user_id: args.userId ?? null,
      job_id: args.jobId ?? null,
      function_name: functionName,
      label: args.label ?? null,
      model,
      input_tokens: usage.input_tokens ?? 0,
      output_tokens: usage.output_tokens ?? 0,
      cache_read_tokens: usage.cache_read_input_tokens ?? 0,
      cache_write_tokens: usage.cache_creation_input_tokens ?? 0,
      cost_usd: own ? 0 : realCost,
      ...(own ? { byo: true, byo_cost_usd: realCost } : {}),
      duration_ms: args.durationMs ?? null,
    };

    const resp = await fetch(`${supabaseUrl}/rest/v1/ai_usage_events`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
        Prefer: "return=minimal",
      },
      body: JSON.stringify(row),
    });
    if (!resp.ok) {
      console.warn(
        `[usage] record failed ${resp.status}: ${(await resp.text().catch(() => "")).slice(0, 200)}`,
      );
    }
  } catch (e) {
    console.warn("[usage] record threw:", e instanceof Error ? e.message : String(e));
  }
}
