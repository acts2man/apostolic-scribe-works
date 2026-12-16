import { recordUsage } from "./usage.ts";
import { unmetered } from "./meter.ts";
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
// ─── CONTEXT TIERS — how much of the preacher's own preaching goes in ────────
//
// The tier controls INPUT only: how many of the preacher's own messages are put
// in front of the engine as voice reference. It does NOT control how long the
// generated sermon is — that is max_tokens plus LENGTH_TARGET in generate-direct,
// and it is identical on every tier. A cheaper tier means less voice material to
// study, never a shorter message.
//
// Sized from the owner's real curated ten (measured 2026-12-12): 200,433 chars,
// 69,120 tokens, averaging 6,912 tokens each. The budget fills rank 1 first then
// smallest-first, so the cumulative fill is:
//
//   1 msg  8,505     4 msgs 22,897     7 msgs 43,093    10 msgs 69,120
//   2 msgs 12,269    5 msgs 28,829     8 msgs 51,444
//   3 msgs 17,311    6 msgs 34,930     9 msgs 60,268
//
// The tiers are set to land ON those boundaries rather than at round numbers,
// because a budget that stops 300 tokens short of a message wastes the whole
// message:
//
//   tier       budget   his messages   cold $   warm $
//   Quick      18,000         3         0.37     0.20
//   Standard   35,000         6         0.51     0.21
//   Full       90,000        10         0.78     0.22
//
// Cold = (context + 3,774 fixed prefix) at $8.00/MTok for the 1h cache write,
// plus ~10,000 output tokens at $20/MTok. The 3,774 is measured, not assumed:
// 2,403 tokens of instructions plus ~1,370 for this owner's 28 phrasebook
// phrases. An earlier version of this table omitted the phrasebook and
// understated every tier.
//
// THE $0.50 CEILING IS GONE, DELIBERATELY. The owner's original rule was a $0.50
// cold maximum, which capped Full at 30,000 tokens — five of his ten messages.
// He judged that one message (Quick, as first shipped) was not enough reference
// to carry his rhythm, cadence and way of thinking, and chose all ten over the
// price ceiling. Full is now sized so all ten always fit.
//
// What bounds cost now is MAX_CORPUS_ENTRIES, not the token budget: ten messages
// of this owner's size is $0.78, and ten unusually long ones would approach
// $0.95. If a cold ceiling is ever wanted again, lower Full — do not lower
// max_tokens, which would truncate a long message rather than make it cheaper.
//
// Warm runs barely move with the tier (cache read is $0.20/MTok, so even 72,000
// tokens of context is 1.5 cents) — the tier is purely a COLD-cost control.
// Each tier is its own cached prefix, so switching tiers costs one cold write.
export type ContextTier = "quick" | "standard" | "full";

export const TIER_TOKEN_BUDGET: Record<ContextTier, number> = {
  quick: 18_000,
  standard: 35_000,
  full: 90_000,
};

export const DEFAULT_TIER: ContextTier = "standard";

/** The tier a request asked for, or the default when it named none or named one we don't have. */
export function resolveTier(tier?: string | null): ContextTier {
  const t = (tier ?? "").trim().toLowerCase();
  return (t in TIER_TOKEN_BUDGET ? t : DEFAULT_TIER) as ContextTier;
}

export function budgetForTier(tier?: string | null): number {
  return TIER_TOKEN_BUDGET[resolveTier(tier)];
}

/**
 * Hard ceiling, independent of tier. Nothing may exceed this even if a tier value
 * is mis-set or a caller passes its own budget: at $8.00/MTok a runaway context is
 * the one failure mode that costs real money per request, silently.
 *
 * Equal to the Full tier by design — Full must fit all ten messages, so the
 * ceiling's job is only to stop a caller going beyond Full, not to trim Full.
 */
export const CORPUS_TOKEN_BUDGET = TIER_TOKEN_BUDGET.full;

/**
 * Hard cap on how many sermons may teach the voice. With the token ceiling raised
 * to fit all ten, THIS is now the real bound on what a cold generation can cost.
 *
 * It also protects a user with a large library: the second user has 146 entries,
 * and before the cap his voice training was whichever of them happened to be
 * longest — chosen by nobody, and changing every time he uploaded.
 */
export const MAX_CORPUS_ENTRIES = 10;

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

    // recordUsage below records this call; the metering wrapper stays out.
    const send = (withEffort: boolean) =>
      unmetered(() => fetch(ANTHROPIC_API_URL, {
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
      }));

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
  /** 1-based curation order set by the preacher. Null = not chosen for voice training. */
  voice_rank?: number | null;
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

export function selectCorpus(
  rows: KbRow[],
  /** Token ceiling for this run. Defaults to the hard cap; pass budgetForTier(tier). */
  budget: number = CORPUS_TOKEN_BUDGET,
): CorpusSelection {
  // Never exceed the hard ceiling, whatever a caller passes. At $8.00/MTok a
  // runaway context is the one failure mode that quietly costs money per request.
  const effectiveBudget = Math.min(budget, CORPUS_TOKEN_BUDGET);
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
    // 1. The preacher's own curation wins. voice_rank is set when he marks an
    //    entry as voice training; lower rank = the order he wants them used, and
    //    the budget fills greedily in that order.
    const ar = a.voice_rank ?? Number.MAX_SAFE_INTEGER;
    const br = b.voice_rank ?? Number.MAX_SAFE_INTEGER;
    if (ar !== br) return ar - br;
    // 2. Manuscripts over fragments.
    const am = isManuscriptRegister(a.register) ? 1 : 0;
    const bm = isManuscriptRegister(b.register) ? 1 : 0;
    if (am !== bm) return bm - am;
    // 3. For UNCURATED entries, recency — NOT length.
    //
    //    Longest-first was the old behaviour and it is actively bad here. The cap
    //    is applied before the budget, so ranking by length hands the ten longest
    //    documents to a budget that then only fits three or four of them: the
    //    preacher gets the fewest, longest messages his library contains. Measured
    //    on the owner's own corpus, longest-first filled the full tier with 4
    //    entries where recency fits 8. Recency also tracks his CURRENT voice,
    //    which is what the engine should be imitating.
    const ad = a.created_at ?? "";
    const bd = b.created_at ?? "";
    if (ad !== bd) return bd.localeCompare(ad);
    const al = a.content?.length ?? 0;
    const bl = b.content?.length ?? 0;
    return bl - al;
  });

  // Ten messages at most. When the preacher has curated (any voice_rank set),
  // ONLY his curated entries are eligible — an uncurated entry must never slip
  // into voice training just because a tier had room left over. With no curation
  // at all, fall back to the top ten of the ranking above so the cap still holds.
  const curated = ranked.filter((r) => r.voice_rank != null);
  const eligible = (curated.length > 0 ? curated : ranked).slice(0, MAX_CORPUS_ENTRIES);
  for (const r of ranked) {
    if (!eligible.includes(r)) {
      excluded.push({
        title: r.title,
        reason: curated.length > 0 ? "not_selected_for_voice_training" : "entry_cap",
      });
    }
  }

  // Fill order inside the eligible ten: rank 1 first, then the rest SMALLEST
  // FIRST — not in rank order.
  //
  // Rank order looks like the obvious choice and wastes most of the budget. The
  // scorer ranks by voice density, and this preacher's densest messages are also
  // his longest, so rank-order fill put three 8,000-token manuscripts in and then
  // had no room: the quick tier came out as ONE message and the full tier as four
  // out of ten. Smallest-first fits far more WHOLE messages into the same budget,
  // and every one of the ten is already a curated best — so more of them is
  // strictly better voice training than fewer.
  //
  // Rank 1 is pinned regardless, so the preacher's top message is never traded
  // away for two smaller ones. Nothing is ever truncated: an entry is included
  // whole or not at all.
  const fillOrder = eligible.length
    ? [
        eligible[0],
        ...eligible.slice(1).sort((a, b) => {
          const al = a.content?.length ?? 0;
          const bl = b.content?.length ?? 0;
          if (al !== bl) return al - bl;
          return (a.voice_rank ?? 0) - (b.voice_rank ?? 0);
        }),
      ]
    : [];

  const included: KbRow[] = [];
  let includedTokens = 0;
  for (const r of fillOrder) {
    const t = estimateTokens(r.content ?? "");
    if (includedTokens + t <= effectiveBudget) {
      included.push(r);
      includedTokens += t;
    } else {
      excluded.push({ title: r.title, reason: "budget" });
    }
  }
  // Present them back in the preacher's own order, not in fill order — the prompt
  // should read best-first even though the budget was packed smallest-first.
  included.sort((a, b) => (a.voice_rank ?? Number.MAX_SAFE_INTEGER) - (b.voice_rank ?? Number.MAX_SAFE_INTEGER));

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

/**
 * Standing rules the preacher has given, as opposed to sermons he has written.
 *
 * WHY THIS EXISTS: until 2026-12-12 generate-direct read none of this. The voice
 * coach told the preacher "I'll keep this rule active across future messages"
 * and the path that actually writes his messages never looked. 83 corrections
 * and 2 preferences sat inert.
 *
 * WHY correction_memory IS FILTERED: LiveVoiceCoach used to fire
 * ingest_correction on every chat message over 20 characters, filed as
 * correction_type "conversational". For this owner that produced 82 rows of
 * transcript — questions, a brief for a different sermon, compliments — not
 * rules. Injecting those would put another message's scripture and unanswered
 * questions into the prompt as standing instructions about his voice. So
 * "conversational" rows are excluded here, and the auto-capture that created
 * them is gone from the client. Only deliberately saved rules qualify.
 */
export interface PreferenceRow {
  content: string | null;
  context: string | null;
  preference_type: string | null;
  is_preferred: boolean | null;
  strength: number | null;
}

export interface CorrectionRow {
  correction_text: string | null;
  preferred_pattern: string | null;
  correction_type: string | null;
  context: string | null;
}

/**
 * Ceiling for the rules block. Small on purpose: these are instructions, and a
 * long list of them starts competing with the sermons for the model's attention.
 * Anything over the cap is dropped whole and logged, never truncated mid-rule.
 */
export const RULES_TOKEN_BUDGET = 3_000;

/**
 * Is this text actually a rule, or is it a scrap of conversation?
 *
 * Measured against the live table on 2026-12-13: every row that would have
 * reached generation was junk. The one correction not typed "conversational"
 * read "Alright, I gave you your system and updates and now you have full
 * control... do you remember what I told you?" — a question, mid-chat. Both
 * voice_preferences rows were content notes captured off a single vine-and-
 * fruit message, which as a STANDING rule would push John 15 imagery into
 * every unrelated sermon forever.
 *
 * So nothing is admitted on type alone. A standing rule has to look like an
 * instruction: short, not a question, not first-person chat at the assistant.
 */
function looksLikeRule(text: string): boolean {
  const t = text.trim();
  if (t.length < 8 || t.length > 320) return false;
  if (t.includes("?")) return false;
  // "I told you", "do you remember", "you're doing", "let me" — chat, not a rule.
  if (/\b(i (told|gave|said|asked)|do you remember|you'?re doing|let me|thanks|thank you)\b/i.test(t)) return false;
  return true;
}

export function buildRulesBlock(
  prefs: PreferenceRow[],
  corrections: CorrectionRow[],
): { block: string; included: number; dropped: number } {
  const lines: string[] = [];

  for (const p of prefs) {
    const text = (p.content ?? "").trim();
    if (!text || !looksLikeRule(text)) continue;
    const section = (p.context ?? "").startsWith("section:")
      ? `[${(p.context ?? "").slice("section:".length)}] `
      : "";
    lines.push(`- ${p.is_preferred === false ? "AVOID" : "PREFER"}: ${section}${text}`);
  }

  for (const c of corrections) {
    const text = (c.correction_text ?? "").trim();
    if (!text || !looksLikeRule(text)) continue;
    const prefer = (c.preferred_pattern ?? "").trim();
    lines.push(`- ${text}${prefer ? ` | PREFER INSTEAD: ${prefer}` : ""}`);
  }

  if (!lines.length) return { block: "", included: 0, dropped: 0 };

  const kept: string[] = [];
  let used = 0;
  let dropped = 0;
  for (const line of lines) {
    const t = estimateTokens(line);
    if (used + t <= RULES_TOKEN_BUDGET) {
      kept.push(line);
      used += t;
    } else {
      dropped++;
    }
  }
  if (!kept.length) return { block: "", included: 0, dropped };

  return {
    block: `THIS PREACHER'S STANDING RULES
These are instructions this preacher has given about how to write for him, saved
deliberately over time. They are NOT examples of his preaching — they are rules
about it, and they override anything inferred from the sermons above. Where a
rule names a section, apply it in that section.

${kept.join("\n")}`,
    included: kept.length,
    dropped,
  };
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
): Promise<{
  rows: KbRow[];
  phraseRows: PhraseRow[];
  directions: string[];
  prefs: PreferenceRow[];
  corrections: CorrectionRow[];
}> {
  const [entriesRes, phrasesRes, directionsRes, prefsRes, correctionsRes] = await Promise.all([
    admin
      .from("knowledge_base_entries")
      .select("id, title, content, register, created_at, voice_extract, voice_rank")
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
    admin
      .from("voice_preferences")
      .select("content, context, preference_type, is_preferred, strength")
      .eq("user_id", userId)
      // Same opt-in rule as corrections. The auto-captured "section_rule" rows
      // describe one message, not how to write every message.
      .eq("preference_type", "standing_rule")
      .order("strength", { ascending: false }),
    // "conversational" is the old indiscriminate auto-capture — transcript, not
    // rules. See buildRulesBlock. Only deliberately saved corrections qualify.
    admin
      .from("correction_memory")
      .select("correction_text, preferred_pattern, correction_type, context")
      .eq("user_id", userId)
      .eq("active", true)
      // Opt-in only. "not conversational" was too loose — it let a mid-chat
      // question through as a standing rule. A rule has to have been saved as
      // one deliberately.
      .eq("correction_type", "standing_rule")
      .order("confidence_level", { ascending: false }),
  ]);

  const rows = (entriesRes.data ?? []) as KbRow[];
  const phraseRows = (phrasesRes.data ?? []) as PhraseRow[];
  const directions = ((directionsRes.data ?? []) as Array<{ direction_text: string | null }>)
    .map((d) => (d.direction_text ?? "").trim())
    .filter(Boolean);

  const prefs = (prefsRes.data ?? []) as PreferenceRow[];
  const corrections = (correctionsRes.data ?? []) as CorrectionRow[];

  return { rows, phraseRows, directions, prefs, corrections };
}
