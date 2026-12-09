// ─────────────────────────────────────────────────────────────────────────────
// AI usage + cost recording
//
// One row per Claude call, written by the edge functions with the service role.
// Cost is computed HERE and stored on the row, so historical spend stays correct
// even after prices change. Recording must never break a generation: every
// failure is swallowed and logged.
// ─────────────────────────────────────────────────────────────────────────────

/** USD per 1,000,000 tokens. */
export interface ModelPrice {
  input: number;
  output: number;
  cacheRead: number;
  cacheWrite: number;
}

export const MODEL_PRICING: Record<string, ModelPrice> = {
  // Current generation
  "claude-opus-5-5":   { input: 4.00, output: 20.00, cacheRead: 0.20,  cacheWrite: 5.000 },
  "claude-sonnet-5-5": { input: 2.00, output: 10.00, cacheRead: 0.10,  cacheWrite: 2.500 },
  "claude-haiku-5-5":  { input: 0.10, output:  0.50, cacheRead: 0.01,  cacheWrite: 0.125 },
  // Previous generation — kept so older rows and any straggler call still price.
  "claude-sonnet-4-6": { input: 3.00, output: 15.00, cacheRead: 0.30,  cacheWrite: 3.750 },
  "claude-haiku-4-5":  { input: 1.00, output:  5.00, cacheRead: 0.10,  cacheWrite: 1.250 },
};

export interface TokenUsage {
  input_tokens?: number;
  output_tokens?: number;
  cache_read_input_tokens?: number;
  cache_creation_input_tokens?: number;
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
  const cost =
    ((usage.input_tokens ?? 0) / M) * p.input +
    ((usage.output_tokens ?? 0) / M) * p.output +
    ((usage.cache_read_input_tokens ?? 0) / M) * p.cacheRead +
    ((usage.cache_creation_input_tokens ?? 0) / M) * p.cacheWrite;
  return Math.round(cost * 1_000_000) / 1_000_000; // 6dp, matches numeric(12,6)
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
      cost_usd: computeCostUsd(model, usage),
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
