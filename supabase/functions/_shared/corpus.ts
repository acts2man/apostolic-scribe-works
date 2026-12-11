import { recordUsage } from "./usage.ts";
// _shared/corpus.ts
//
// Shared corpus + phrasebook loading, token-budget selection, prompt-block
// builders, and a cache-aware Anthropic caller. Extracted verbatim from
// generate-direct (PR 5) so sermon-chat can edit in the preacher's voice using
// the SAME corpus, the SAME token budget, and the SAME 1h prompt-cache structure
// (stable content first, cache breakpoint on the last stable block, variable
// input last). generate-direct imports these too — see its index.ts.
//
// This module deliberately does NOT touch _shared/doctrinal-voice.ts's callClaude
// (string-only system, no cache_control) — other functions depend on that helper
// unchanged.

const ANTHROPIC_API_URL = "https://api.anthropic.com/v1/messages";
const ANTHROPIC_VERSION = "2023-06-01"; // prompt caching is GA on this version — no beta header needed

// ~4 chars per token — rough, but stable, and only used for budgeting + logging.
// Measured against real traffic, not assumed. On 2026-12-11 a generation sent
// 306,726 chars of this owner's sermons and Anthropic billed ~104,500 tokens for
// them: 2.94 chars per token. The old value of 4 under-counted by ~36%, which
// meant CORPUS_TOKEN_BUDGET never fired — the prefix was already ~4,500 tokens
// OVER its own limit and would have kept growing unchecked as sermons were added.
// 2.9 is deliberately on the conservative side of the measurement so the guard
// errs toward trimming rather than toward silent overrun.
export const CHARS_PER_TOKEN = 2.9;
// Target ceiling for sermon-corpus text. Above this, whole entries are dropped
// (never truncated mid-document) to fit.
// Raised from 100,000 when the estimator was corrected. This is a deliberate
// choice, not a silent one: at the honest ratio the owner's 25 sermons measure
// ~105,800 tokens, so leaving the budget at 100,000 would have started dropping
// his shortest sermons the moment the estimator was fixed — a quality change
// disguised as a bug fix.
//
// COST OF THIS NUMBER: the cached prefix is written at 2x input ($8.00/MTok on
// Opus 5.5) on every cold generation. 120,000 tokens is therefore a ceiling of
// about $0.96 per cold run for the corpus alone, and each further sermon added to
// the knowledge base costs roughly $0.03 on every cold generation, forever.
export const CORPUS_TOKEN_BUDGET = 120_000;

// Registers that indicate a fragment rather than a full manuscript.
const FRAGMENT_REGISTERS = new Set(["fragment", "snippet", "note", "voice_direction"]);

export function estimateTokens(text: string): number {
  return Math.ceil((text?.length ?? 0) / CHARS_PER_TOKEN);
}

// ─── ANTHROPIC CALL (system-as-blocks + cache_control; optional tools) ────────

export interface AnthropicUsage {
  input_tokens?: number;
  output_tokens?: number;
  cache_read_input_tokens?: number;
  cache_creation_input_tokens?: number;
}

export interface AnthropicContentBlock {
  type: string;
  text?: string;
  name?: string;
  id?: string;
  input?: Record<string, unknown>;
}

/**
 * Cache-aware Anthropic call. `system` is an array of content blocks so a
 * `cache_control` breakpoint can sit on the last stable block. Returns the raw
 * content blocks (so tool_use can be read), the joined text, stop_reason, and
 * usage. Logs input/output/cache_write/cache_read tokens + wall-clock per call,
 * prefixed with `logPrefix`.
 */
export async function callAnthropicCached(opts: {
  apiKey: string;
  model: string;
  maxTokens: number;
  system: Array<Record<string, unknown>> | string;
  userText?: string;
  messages?: Array<{ role: string; content: unknown }>;
  tools?: unknown[];
  toolChoice?: Record<string, unknown>;
  label: string;
  logPrefix: string;
  timeoutMs?: number;
  /** Optional 5.x reasoning effort ("low" | "medium" | "high"). Omit to send none. */
  effort?: string;
  /** Attribution for usage/cost tracking. */
  userId?: string | null;
  jobId?: string | null;
}): Promise<{ text: string; content: AnthropicContentBlock[]; stop_reason: string | null; usage: AnthropicUsage }> {
  const {
    apiKey, model, maxTokens, system, userText, messages, tools, toolChoice,
    label, logPrefix, timeoutMs = 180_000, effort, userId, jobId,
  } = opts;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const callStartedAt = Date.now();
  try {
    const body: Record<string, unknown> = {
      model,
      max_tokens: maxTokens,
      system,
      messages: messages ?? [{ role: "user", content: userText ?? "" }],
    };
    if (tools) body.tools = tools;
    if (toolChoice) body.tool_choice = toolChoice;

    const send = (withEffort: boolean) =>
      fetch(ANTHROPIC_API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": apiKey,
          "anthropic-version": ANTHROPIC_VERSION,
        },
        body: JSON.stringify(
          withEffort && effort ? { ...body, output_config: { effort } } : body,
        ),
        signal: controller.signal,
      });

    let resp = await send(true);

    // Defensive: if this API version rejects output_config/effort, retry once
    // without it rather than failing the generation.
    if (!resp.ok && resp.status === 400 && effort) {
      const errText = await resp.text().catch(() => "");
      if (/output_config|effort/i.test(errText)) {
        console.warn(`[${logPrefix}] output_config.effort rejected; retrying without it`);
        resp = await send(false);
      } else {
        throw new Error(`Anthropic 400: ${errText.slice(0, 300)}`);
      }
    }

    const data = await resp.json().catch(() => ({}));
    if (!resp.ok) {
      throw new Error(
        `Anthropic ${resp.status}: ${JSON.stringify(data?.error ?? data).slice(0, 300)}`,
      );
    }
    const content: AnthropicContentBlock[] = data.content ?? [];
    const text = content
      .map((b) => (b.type === "text" ? (b.text ?? "") : ""))
      .join("");
    const u: AnthropicUsage = data.usage ?? {};
    const elapsedMs = Date.now() - callStartedAt;
    console.log(
      `[${logPrefix}] ${label} usage — input:${u.input_tokens ?? 0} output:${u.output_tokens ?? 0} ` +
        `cache_write:${u.cache_creation_input_tokens ?? 0} cache_read:${u.cache_read_input_tokens ?? 0} ` +
        `— wall-clock ${elapsedMs}ms of ${timeoutMs}ms ceiling`,
    );
    // Record spend. Fire-and-forget: never let bookkeeping break a generation.
    recordUsage({
      supabaseUrl: Deno.env.get("SUPABASE_URL") ?? "",
      serviceKey: Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
      functionName: logPrefix,
      label,
      model,
      usage: u,
      userId: userId ?? null,
      jobId: jobId ?? null,
      durationMs: elapsedMs,
    });

    return { text, content, stop_reason: data.stop_reason ?? null, usage: u };
  } finally {
    clearTimeout(timer);
  }
}

// ─── CORPUS SELECTION + TOKEN BUDGET ──────────────────────────────────────────

export interface KbRow {
  id: string;
  title: string;
  content: string | null;
  register: string | null;
  created_at: string | null;
  /** Verbatim voice-dense passages, produced once by distill-voice. Null = not distilled. */
  voice_extract?: string | null;
}

function isManuscriptRegister(register: string | null): boolean {
  // Manuscripts (and entries with no register set) rank above fragments.
  return !register || !FRAGMENT_REGISTERS.has(register.toLowerCase());
}

export interface CorpusSelection {
  included: KbRow[];
  excluded: Array<{ title: string; reason: string }>;
  totalCharsAll: number;
  totalTokensAll: number;
  includedTokens: number;
  selectionApplied: boolean;
}

export function selectCorpus(rows: KbRow[]): CorpusSelection {
  const excluded: Array<{ title: string; reason: string }> = [];

  const usable: KbRow[] = [];
  for (const r of rows) {
    if ((r.register ?? "").toLowerCase() === "voice_direction") {
      excluded.push({ title: r.title, reason: "voice_direction" });
      continue;
    }
    if (!r.content || r.content.trim().length === 0) {
      excluded.push({ title: r.title, reason: "empty" });
      continue;
    }
    usable.push(r);
  }

  const totalCharsAll = usable.reduce((n, r) => n + (r.content?.length ?? 0), 0);
  const totalTokensAll = estimateTokens(usable.map((r) => r.content ?? "").join(""));

  const ranked = usable.slice().sort((a, b) => {
    const am = isManuscriptRegister(a.register) ? 1 : 0;
    const bm = isManuscriptRegister(b.register) ? 1 : 0;
    if (am !== bm) return bm - am;
    const al = a.content?.length ?? 0;
    const bl = b.content?.length ?? 0;
    if (al !== bl) return bl - al;
    return (b.created_at ?? "").localeCompare(a.created_at ?? "");
  });

  const included: KbRow[] = [];
  let includedTokens = 0;
  for (const r of ranked) {
    const t = estimateTokens(r.content ?? "");
    if (includedTokens + t <= CORPUS_TOKEN_BUDGET) {
      included.push(r);
      includedTokens += t;
    } else {
      excluded.push({ title: r.title, reason: "budget" });
    }
  }

  const selectionApplied = included.length < usable.length;
  return { included, excluded, totalCharsAll, totalTokensAll, includedTokens, selectionApplied };
}

// ─── PROMPT SECTION BUILDERS (stable prefix — cached) ─────────────────────────

const PHRASEBOOK_V2_CATEGORIES = [
  "opener", "burden_declaration", "transition", "call_response", "drumbeat",
  "scripture_intro", "altar_call_opener", "stage_direction", "closing",
] as const;

const CATEGORY_LABELS: Record<string, string> = {
  opener: "OPENERS",
  burden_declaration: "BURDEN DECLARATIONS",
  transition: "TRANSITIONS (incl. written pause/breath cues)",
  call_response: "CALL-AND-RESPONSE TRIGGERS",
  drumbeat: "DRUMBEATS (repeated refrains)",
  scripture_intro: "SCRIPTURE INTROS",
  altar_call_opener: "ALTAR CALL OPENERS",
  stage_direction: "STAGE DIRECTIONS",
  closing: "CLOSINGS",
};

export interface PhraseRow {
  phrase_text: string;
  function_category: string;
  occurrence_count: number;
}

export function buildPhrasebookBlock(rows: PhraseRow[]): string {
  if (!rows.length) return "";
  const byCat = new Map<string, PhraseRow[]>();
  for (const r of rows) {
    const list = byCat.get(r.function_category) ?? [];
    list.push(r);
    byCat.set(r.function_category, list);
  }
  const parts: string[] = [];
  for (const cat of PHRASEBOOK_V2_CATEGORIES) {
    const list = (byCat.get(cat) ?? []).sort(
      (a, b) => (b.occurrence_count ?? 0) - (a.occurrence_count ?? 0),
    );
    if (!list.length) continue;
    const lines = list.map((r) => {
      const n = r.occurrence_count ?? 0;
      return `  - "${r.phrase_text}" (used ${n} time${n === 1 ? "" : "s"})`;
    });
    parts.push(`${CATEGORY_LABELS[cat] ?? cat.toUpperCase()}:\n${lines.join("\n")}`);
  }
  if (!parts.length) return "";
  return `SIGNATURE LANGUAGE LIBRARY\nThese are recurring phrases this preacher uses across their sermons, grouped by function. Use them naturally and often in their appropriate function contexts — this is their voice.\n\n${parts.join("\n\n")}`;
}

export function buildDirectionsBlock(directions: string[]): string {
  if (!directions.length) return "";
  const body = directions.map((d) => `- ${d}`).join("\n");
  return `USER VOICE DIRECTION\nThe preacher has given these explicit voice constraints. Treat them as direct instructions that override inferred patterns:\n\n${body}`;
}

/**
 * Which text of each sermon goes into the prompt.
 *
 *  "full"    — the whole manuscript. Current production behaviour, and the control
 *              in the A/B. ~105,000 tokens for this owner, $0.85 per cold run.
 *  "extract" — the verbatim voice-dense passages produced by distill-voice. His
 *              own words, fewer of them. Falls back to the full manuscript for any
 *              entry not yet distilled, so a partial corpus can never silently
 *              shrink the voice signal to nothing.
 */
export type CorpusMode = "full" | "extract";

/** The text this entry contributes under the given mode. */
export function corpusTextFor(e: KbRow, mode: CorpusMode = "full"): string {
  if (mode === "extract") {
    const x = (e.voice_extract ?? "").trim();
    if (x.length > 0) return x;
  }
  return (e.content ?? "").trim();
}

export function buildCorpusBlock(included: KbRow[], mode: CorpusMode = "full"): string {
  const intro =
    `Below are complete sermons this preacher has written and delivered. Study them for how this preacher thinks, builds an argument, moves between exposition and declaration, paces sentences, handles scripture, and closes. Everything about how the new sermon should sound is in these documents. Write as this preacher writes.`;
  const body = included
    .map((e, i) => `━━━ SERMON ${i + 1}: ${e.title} ━━━\n${corpusTextFor(e, mode)}`)
    .join("\n\n");
  return `THE PREACHER'S SERMONS\n${intro}\n\n${body}`;
}

// ─── CONCURRENT LOADER ────────────────────────────────────────────────────────

/**
 * Load the three voice sources for a user concurrently: sermon corpus
 * (knowledge_base_entries), phrasebook_v2, and active voice_directions.
 * Uses whatever supabase client is passed (callers pass a service-role client).
 */
export async function loadCorpusBundle(
  admin: {
    from: (t: string) => any;
  },
  userId: string,
): Promise<{ rows: KbRow[]; phraseRows: PhraseRow[]; directions: string[] }> {
  const [entriesRes, phrasesRes, directionsRes] = await Promise.all([
    admin
      .from("knowledge_base_entries")
      .select("id, title, content, register, created_at, voice_extract")
      .eq("user_id", userId)
      .not("content", "is", null)
      .order("created_at", { ascending: false }),
    admin
      .from("phrasebook_v2")
      .select("phrase_text, function_category, occurrence_count")
      .eq("user_id", userId),
    admin
      .from("voice_directions")
      .select("direction_text")
      .eq("user_id", userId)
      .eq("is_active", true),
  ]);

  const rows = (entriesRes.data ?? []) as KbRow[];
  const phraseRows = (phrasesRes.data ?? []) as PhraseRow[];
  const directions = ((directionsRes.data ?? []) as Array<{ direction_text: string | null }>)
    .map((d) => (d.direction_text ?? "").trim())
    .filter(Boolean);

  return { rows, phraseRows, directions };
}
