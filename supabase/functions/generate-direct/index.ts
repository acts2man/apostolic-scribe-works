import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";
import { DOCTRINAL_ENGINE } from "../_shared/doctrinal-voice.ts";

// ═══════════════════════════════════════════════════════════════════════════
// GENERATE-DIRECT (PR 5) — single-call "direct corpus" generation path
//
// The existing live path (job-dispatcher → job-worker) runs three sequential
// Claude calls: an outline/detect pass, a scaffold writing pass, then a doctrine
// pass that REWRITES the draft. Voice averages out at every hop.
//
// This path is one WRITING call plus one VERIFY-ONLY doctrine call. The writing
// call is given the user's brief AND the user's actual sermon manuscripts, whole,
// and writes the finished sermon in one shot — the way a human assistant who had
// read all of someone's sermons would write in their voice. The sermons ARE the
// voice signal; there is no intermediate voice representation, no outline hop, and
// NO structural classification labels (preaching_mind / cadence_profile /
// tone_profile / governing metaphors) — those enum tokens expand into abstraction
// vocabulary and are deliberately excluded here.
//
// This function is a PURE GENERATOR. It performs exactly two Claude calls and
// returns { success, manuscript, meta }. It does NOT write the database — the
// caller (job-worker) owns persistence for both the old and the new path, so the
// result lands in the identical shape (sermon_results / ai_job_sections / ai_jobs)
// and the UI needs no changes. On any failure here, job-worker falls back to the
// existing three-call pipeline.
//
// Own request builder (does not touch the shared callClaude used by the old path)
// so the writing call can send `system` as an array of content blocks with a
// prompt-cache breakpoint on the last stable block. The corpus is byte-identical
// across generations for a user, which is exactly what prompt caching is for.
// ═══════════════════════════════════════════════════════════════════════════

const ANTHROPIC_API_URL = "https://api.anthropic.com/v1/messages";
const ANTHROPIC_VERSION = "2023-06-01"; // prompt caching is GA on this version — no beta header needed

// Large-context model for the writing call (whole corpus in context); fast model
// for the verify-only scan (input is just the finished manuscript). Matches the
// models the existing path already uses.
const MODEL_WRITE = "claude-sonnet-4-6";
const MODEL_VERIFY = "claude-haiku-4-5-20251001";

// ~4 chars per token — rough, but stable, and only used for budgeting + logging.
const CHARS_PER_TOKEN = 4;
// Target ceiling for sermon-corpus text per generation. Above this, whole entries
// are dropped (never truncated mid-document) to fit.
const CORPUS_TOKEN_BUDGET = 100_000;

// Registers that indicate a fragment rather than a full manuscript. Manuscripts
// (including entries with no register set) are prioritized over these.
const FRAGMENT_REGISTERS = new Set(["fragment", "snippet", "note", "voice_direction"]);

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

function estimateTokens(text: string): number {
  return Math.ceil((text?.length ?? 0) / CHARS_PER_TOKEN);
}

function getErrorMessage(e: unknown): string {
  if (e instanceof Error) return e.message;
  if (typeof e === "string") return e;
  try {
    return JSON.stringify(e);
  } catch {
    return "Unknown error";
  }
}

function extractJSON(text: string): string {
  let clean = (text ?? "").trim();
  if (clean.startsWith("```")) {
    clean = clean.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "");
  }
  const start = clean.indexOf("{");
  const end = clean.lastIndexOf("}");
  if (start >= 0 && end > start) return clean.slice(start, end + 1);
  return clean;
}

// ─── ANTHROPIC CALL (own builder; supports system-as-blocks + cache_control) ──

interface AnthropicUsage {
  input_tokens?: number;
  output_tokens?: number;
  cache_read_input_tokens?: number;
  cache_creation_input_tokens?: number;
}

async function callAnthropic(opts: {
  apiKey: string;
  model: string;
  maxTokens: number;
  // string OR an array of content blocks (blocks carry the cache_control breakpoint)
  system: string | Array<Record<string, unknown>>;
  userText: string;
  label: string;
  timeoutMs?: number;
}): Promise<{ text: string; usage: AnthropicUsage }> {
  const { apiKey, model, maxTokens, system, userText, label, timeoutMs = 180_000 } = opts;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const callStartedAt = Date.now();
  try {
    const resp = await fetch(ANTHROPIC_API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": ANTHROPIC_VERSION,
      },
      body: JSON.stringify({
        model,
        max_tokens: maxTokens,
        system,
        messages: [{ role: "user", content: userText }],
      }),
      signal: controller.signal,
    });
    const data = await resp.json().catch(() => ({}));
    if (!resp.ok) {
      throw new Error(
        `Anthropic ${resp.status}: ${JSON.stringify(data?.error ?? data).slice(0, 300)}`,
      );
    }
    const text = (data.content ?? [])
      .map((b: { type: string; text?: string }) => (b.type === "text" ? (b.text ?? "") : ""))
      .join("");
    const u: AnthropicUsage = data.usage ?? {};
    const elapsedMs = Date.now() - callStartedAt;
    // Token logging is absent from the rest of this codebase; this path has it from
    // day one, including cache read vs. write so cache effectiveness is measurable.
    // Wall-clock is logged per call so we can see how close real runs come to the
    // internal timeout ceilings (write 180s, verify 45s) rather than guess.
    console.log(
      `[generate-direct] ${label} usage — input:${u.input_tokens ?? 0} output:${u.output_tokens ?? 0} ` +
        `cache_write:${u.cache_creation_input_tokens ?? 0} cache_read:${u.cache_read_input_tokens ?? 0} ` +
        `— wall-clock ${elapsedMs}ms of ${timeoutMs}ms ceiling`,
    );
    return { text, usage: u };
  } finally {
    clearTimeout(timer);
  }
}

// ─── CORPUS SELECTION + TOKEN BUDGET (Change 2 + Amendment C) ─────────────────

interface KbRow {
  id: string;
  title: string;
  content: string | null;
  register: string | null;
  created_at: string | null;
}

function isManuscriptRegister(register: string | null): boolean {
  // Manuscripts (and entries with no register set) rank above fragments.
  return !register || !FRAGMENT_REGISTERS.has(register.toLowerCase());
}

interface CorpusSelection {
  included: KbRow[];
  excluded: Array<{ title: string; reason: string }>;
  totalCharsAll: number;
  totalTokensAll: number;
  includedTokens: number;
  selectionApplied: boolean;
}

function selectCorpus(rows: KbRow[]): CorpusSelection {
  const excluded: Array<{ title: string; reason: string }> = [];

  // Exclude voice_direction entries (those belong to the voice-direction path) and
  // empties before ranking.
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

  // Priority: (a) manuscript register over fragments, (b) longer/more complete,
  // (c) recency.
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
    // Never truncate a sermon mid-document — include or exclude the whole entry.
    if (includedTokens + t <= CORPUS_TOKEN_BUDGET) {
      included.push(r);
      includedTokens += t;
    } else {
      excluded.push({ title: r.title, reason: "budget" });
    }
  }

  const selectionApplied = included.length < usable.length;
  return {
    included,
    excluded,
    totalCharsAll,
    totalTokensAll,
    includedTokens,
    selectionApplied,
  };
}

// ─── PROMPT SECTION BUILDERS (stable prefix — cached) ─────────────────────────

const PHRASEBOOK_V2_CATEGORIES = [
  "opener",
  "burden_declaration",
  "transition",
  "call_response",
  "drumbeat",
  "scripture_intro",
  "altar_call_opener",
  "stage_direction",
  "closing",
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

interface PhraseRow {
  phrase_text: string;
  function_category: string;
  occurrence_count: number;
}

function buildPhrasebookBlock(rows: PhraseRow[]): string {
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

function buildDirectionsBlock(directions: string[]): string {
  if (!directions.length) return "";
  const body = directions.map((d) => `- ${d}`).join("\n");
  return `USER VOICE DIRECTION\nThe preacher has given these explicit voice constraints. Treat them as direct instructions that override inferred patterns:\n\n${body}`;
}

// NOTE: This path intentionally has NO anaphora / repetition-cap craft block.
// The old scaffold pipeline enforces a fixed universal cap (buildAnaphoraConstraint,
// DEFAULT_ANAPHORA_CAP in _shared/preaching-styles.ts) and keeps it. This path
// exists to reproduce ONE preacher's rhythm learned from that preacher's own
// corpus, so repetition patterns are learned per-preacher from the sermons in
// context — a fixed number would argue with that corpus signal (another preacher
// may legitimately run longer sequences). No craft block is assembled below.

const ANTI_PLAGIARISM_GUARD =
  `ANTI-PLAGIARISM GUARD
You may — and should — freely echo this preacher's signature phrases and reproduce their rhythm, structure, pacing, scripture handling, and characteristic moves. But you must NOT reproduce whole sentences or paragraphs verbatim from the reference sermons above. The new sermon is NEW content in this preacher's EXISTING voice: their cadence and language carried into a fresh message on the brief. Echoing a short signature phrase is voice fidelity; lifting a sentence or paragraph is plagiarism.`;

const ROLE_TASK =
  `You are a sermon ghostwriter. Write a complete, finished sermon manuscript in THIS preacher's voice, based on the brief at the end of this prompt, using the preacher's own sermons below as the voice reference. Produce the whole manuscript from opening through altar call — flowing prose, not an outline, not notes, not bullet points, and not commentary about the sermon. Output ONLY the sermon manuscript itself.`;

// PR 6: the frontend splits the stored manuscript into seven display sections by
// detecting these markdown H2 headers (see src/lib/parseSermonSections.ts). Without
// them the whole message collapses into one card, so the headers are a hard output
// contract — required, exact, in order, no variations or extras. This is the ONLY
// structure imposed on this path; it is NOT a scaffold and carries no structural
// labels or per-section coaching beyond naming the seven headers.
const OUTPUT_FORMAT =
  `OUTPUT FORMAT — REQUIRED
Structure the manuscript under EXACTLY these seven markdown section headers, in this order, each on its own line, written EXACTLY as shown:

## Opening
## Context
## Tension
## Revelation
## Application
## Prophetic Build
## Altar Call

Rules for the headers:
- Use all seven, in this exact order, spelled exactly as above (markdown "## " + the exact title).
- Do NOT rename, translate, renumber, merge, split, omit, or add headers, and do NOT add any other headers or sub-headers.
- The sermon content flows as prose under each header. A short message title may appear as a single "# Title" line at the very top, before "## Opening"; everything after that must fall under one of the seven headers.
- These headers organize the manuscript for display only — they do not change the voice, and the writing under them must still read as one continuous sermon in this preacher's voice, not a labeled outline.`;

// Given the same cached treatment as OUTPUT_FORMAT (a plain top-level const pushed
// unconditionally into the stable prefix), so it is stable across generations and
// cannot be dropped when the brief varies. The engine cannot distinguish genuine
// recall from invention, so any invented autobiography would be presented as the
// preacher's real personal history — a conversion timeline that never happened.
// This bars generating NEW biography; it does NOT bar the preacher's first-person
// voice in general, nor material the preacher actually wrote in the corpus sermons.
const NO_INVENTED_TESTIMONY =
  `TESTIMONY — DO NOT INVENT THE PREACHER'S LIFE
The model must NOT invent:
  - Autobiographical narrative about the preacher (conversion stories, personal struggles, family events, past circumstances)
  - Durations or timelines attached to the preacher ("twenty-five years later," "when I was nineteen," "back in 2003")
  - First-person eyewitness claims ("I've watched," "I've seen," "I remember when," "I can tell you")
  - Specific named people, places, or events from the preacher's life

Instead, where the message's flow calls for the preacher's own testimony, emit a clearly marked placeholder on its own line, in this exact form:

> **[TESTIMONY — insert your own]** _<one sentence naming what this moment calls for and why it belongs here>_

The bracketed note describes the RHETORICAL FUNCTION only (e.g. "a testimony of deliverance from something long-standing, to make the preceding point concrete") — never invented content, never a suggested story.

IMPORTANT DISTINCTION — general observations about the congregation or about believers broadly are NOT autobiographical and remain allowed — e.g. "there are people in this building who can tell you it works," or "every transformed life in this room is evidence." What is barred is FIRST-PERSON claims about the preacher's OWN history or what he personally witnessed. Do not over-restrict into removing the preacher's voice; the ban is on invented biography, not on first person generally.

It is also fine and expected to reference material the preacher actually wrote in the corpus sermons above. The bar is on generating NEW biographical claims not present in the source material.`;

function buildCorpusBlock(included: KbRow[]): string {
  const intro =
    `Below are complete sermons this preacher has written and delivered. Study them for how this preacher thinks, builds an argument, moves between exposition and declaration, paces sentences, handles scripture, and closes. Everything about how the new sermon should sound is in these documents. Write as this preacher writes.`;
  const body = included
    .map((e, i) => `━━━ SERMON ${i + 1}: ${e.title} ━━━\n${(e.content ?? "").trim()}`)
    .join("\n\n");
  return `THE PREACHER'S SERMONS\n${intro}\n\n${body}`;
}

// ─── THE BRIEF (variable — placed last, uncached) ─────────────────────────────

const STYLE_SENTENCES: Record<string, string> = {
  revelatory:
    "Write this as a revelatory message: open inside the text, name one governing law or framework, and unveil a single revelation in escalating depth before moving on.",
  topical:
    "Write this as a topical message built on a few clear points, each opening a different facet of the one subject.",
  teaching:
    "Write this as a teaching message that walks the passage in its own order — define the terms, explain each movement, and apply it before moving to the next.",
  narrative:
    "Write this as a narrative message that moves scene by scene through the story and lets the meaning break open at the turn.",
  prophetic:
    "Write this as a prophetic message: name who is being addressed, expose the condition, and escalate to a present-tense summons to turn.",
  evangelistic:
    "Write this as an evangelistic message that exposes the lost condition, lifts up what God has done, presses the urgency, and drives to a decision at the altar.",
};

function styleSentence(style: string | null | undefined): string {
  const key = (style ?? "").toLowerCase();
  return (
    STYLE_SENTENCES[key] ??
    "Write this as a complete sermon that establishes the burden, develops it in depth, and drives to a clear altar response."
  );
}

function renderStudyContext(sc: Record<string, unknown> | null | undefined): string {
  if (!sc || typeof sc !== "object") return "";
  const gt = sc.governing_truth ?? "";
  const dt = sc.deepest_tension ?? "";
  const gr = sc.what_god_reveals ?? sc.god_revealing ?? "";
  const fp = sc.formation_purpose ?? "";
  if (!gt && !dt && !gr && !fp) return "";
  return (
    `\nThis message comes from a deep study — use it as the theological foundation, not a generic topic:\n` +
    (gt ? `- Governing truth: ${gt}\n` : "") +
    (dt ? `- Deepest tension: ${dt}\n` : "") +
    (gr ? `- What God is revealing: ${gr}\n` : "") +
    (fp ? `- Formation purpose: ${fp}\n` : "")
  );
}

interface Brief {
  scripture?: string | null;
  topic?: string | null;
  study_context?: Record<string, unknown> | null;
  preaching_style?: string | null;
  // Included gracefully if present; not wired into the UI payload yet.
  title?: string | null;
  length?: string | null;
  audience?: string | null;
  free_text?: string | null;
}

function buildBriefText(b: Brief): string {
  const lines: string[] = ["THE BRIEF — write the new sermon to this:"];
  if (b.title) lines.push(`Title: ${b.title}`);
  if (b.scripture) lines.push(`Scripture: ${b.scripture}`);
  if (b.topic) lines.push(`Topic / subject: ${b.topic}`);
  lines.push(`Style: ${styleSentence(b.preaching_style)}`);
  if (b.length) lines.push(`Length: ${b.length}`);
  if (b.audience) lines.push(`Audience: ${b.audience}`);
  if (b.free_text) lines.push(`Additional direction from the preacher: ${b.free_text}`);
  const study = renderStudyContext(b.study_context ?? null);
  return lines.join("\n") + (study ? `\n${study}` : "") +
    `\n\nWrite the full manuscript now, in this preacher's voice.`;
}

// ─── CALL B — VERIFY-ONLY DOCTRINE (Change 1 Call B + Amendment A) ────────────
// Never rewrites the whole manuscript. Clean → {ok:true}. Violations → a list of
// targeted single-sentence interventions applied by exact string replacement.
// Carries every doctrine rule, including the dyothelitism allowance and the PR 4
// subject-noun rule.

const VERIFY_SYSTEM =
  `You are a Oneness/Apostolic Pentecostal doctrinal integrity VERIFIER. You do NOT rewrite, tighten, reformat, or "improve" the sermon. You scan it for doctrinal violations only. When you find one, you repair ONLY the single offending sentence and leave everything else exactly as written.

PROHIBITED LANGUAGE — a violation is any of:
- "Trinity" / "triune" / "triunity"
- "three persons" / "three divine persons"
- "God the Son" as a being distinct from Jesus
- "second person of the Trinity" / "third person of the Trinity"
- "within the Trinity" / "communion within the Trinity"
- Father, Son, Holy Ghost framed as three separate beings or persons
- Baptism in the titles Father/Son/Holy Spirit presented as valid or equivalent to Jesus Name baptism
- John 1:1 interpreted as two Gods or two persons face-to-face
- "hypostatic union" / "two natures in one person" — Chalcedonian two-natures terminology
- "the divine nature" and "the human nature" as separate subjects with separate experience, knowledge, or speech (Christ divided into two selves; two distinct WILLS — "not my will, but thine" — is legitimate dyothelitism and is NOT a violation)
- "the Son" as the grammatical SUBJECT of an act of submission — submitting, yielding, praying in Gethsemane, or otherwise subordinating a human will (e.g. "the Son yielded His human will" / "the Son submitted to the Father"). The two-wills idea is permitted; only the grammatical subject is wrong, because "the Son" as the one submitting implies two distinct persons acting on each other. The subject must be "the flesh," "His humanity," "the human will," or equivalent — never "the Son."

INSTRUCTIONS:
- If the manuscript contains NO prohibited language, return exactly: {"ok": true}
- If it contains one or more violations, return:
  {"ok": false, "interventions": [ { "original_sentence": "<the exact offending sentence copied VERBATIM from the manuscript, character for character>", "replacement": "<the corrected sentence, in the same voice>", "violation_type": "<short label>", "reason": "<one sentence on why it violated>" } ]}
- "original_sentence" MUST be copied verbatim from the manuscript so it can be found and replaced exactly. Do not paraphrase it, do not trim it, do not merge sentences. Include only the one offending sentence.
- Change ONLY what doctrine requires. Do not touch, rephrase, or "improve" anything that is not a violation. Preserve the preacher's wording and rhythm in your replacement — fix the theology, keep the voice.
- Return ONLY valid JSON. No markdown fences, no commentary.`;

interface Intervention {
  original_sentence?: string;
  replacement?: string;
  violation_type?: string;
  reason?: string;
}

function applyInterventions(
  manuscript: string,
  interventions: Intervention[],
): { text: string; applied: Intervention[]; failed: Array<Intervention & { match: string }> } {
  let text = manuscript;
  const applied: Intervention[] = [];
  const failed: Array<Intervention & { match: string }> = [];
  for (const iv of interventions) {
    const orig = typeof iv?.original_sentence === "string" ? iv.original_sentence : "";
    const repl = typeof iv?.replacement === "string" ? iv.replacement : "";
    if (!orig || typeof iv?.replacement !== "string") {
      failed.push({ ...iv, match: "malformed" });
      console.warn(
        `[generate-direct] Call B intervention MALFORMED (skipped) [${iv?.violation_type ?? "?"}]: ${iv?.reason ?? ""}`,
      );
      continue;
    }
    if (text.includes(orig)) {
      // First occurrence only; never a whole-manuscript rewrite. Function form so
      // any "$" in the replacement is treated literally, not as a $-pattern.
      text = text.replace(orig, () => repl);
      applied.push(iv);
      console.log(
        `[generate-direct] Call B applied [${iv.violation_type ?? "?"}]: ${iv.reason ?? ""}`,
      );
    } else {
      failed.push({ ...iv, match: "not_found" });
      console.warn(
        `[generate-direct] Call B intervention FAILED to match — original sentence not found verbatim; SKIPPED (no rewrite) [${iv.violation_type ?? "?"}]: ${iv.reason ?? ""}`,
      );
    }
  }
  return { text, applied, failed };
}

// ─── HANDLER ──────────────────────────────────────────────────────────────────

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  const startedAt = Date.now();
  try {
    const ANTHROPIC_API_KEY = Deno.env.get("ANTHROPIC_API_KEY");
    const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!ANTHROPIC_API_KEY) throw new Error("ANTHROPIC_API_KEY not configured");
    if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
      throw new Error("Supabase service credentials not configured");
    }

    const admin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
      auth: { persistSession: false },
    });

    const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;

    // ── AUTH ── service-role + explicit user_id (how job-worker calls), or a user
    // JWT (a manual invoke). verify_jwt is off at the gateway, so authenticate here.
    const authHeader = req.headers.get("authorization") || "";
    const token = authHeader.startsWith("Bearer ")
      ? authHeader.replace("Bearer ", "").trim()
      : "";
    let userId = "";
    if (token && token === SUPABASE_SERVICE_ROLE_KEY) {
      userId = typeof body.user_id === "string" ? body.user_id.trim() : "";
      if (!userId) {
        return new Response(
          JSON.stringify({ success: false, error: "user_id is required for service-role calls" }),
          { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } },
        );
      }
    } else if (token) {
      const { data: u, error } = await admin.auth.getUser(token);
      if (error || !u?.user) {
        return new Response(
          JSON.stringify({ success: false, error: "Unauthorized" }),
          { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } },
        );
      }
      userId = u.user.id;
    } else {
      return new Response(
        JSON.stringify({ success: false, error: "Missing authorization" }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const brief: Brief = {
      scripture: (body.scripture as string) ?? null,
      topic: (body.topic as string) ?? null,
      study_context: (body.study_context as Record<string, unknown>) ?? null,
      preaching_style: (body.preaching_style as string) ?? null,
      title: (body.title as string) ?? null,
      length: (body.length as string) ?? null,
      audience: (body.audience as string) ?? null,
      free_text: (body.free_text as string) ?? null,
    };

    // ── LOAD corpus + phrasebook + directions concurrently ──
    const [entriesRes, phrasesRes, directionsRes] = await Promise.all([
      admin
        .from("knowledge_base_entries")
        .select("id, title, content, register, created_at")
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
    if (rows.length === 0) {
      console.warn(`[generate-direct] user ${userId}: no knowledge base entries — cannot build corpus`);
      return new Response(
        JSON.stringify({ success: false, error: "No knowledge base entries for this user" }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    // ── CORPUS SELECTION + BUDGET (logged BEFORE the Claude call — Amendment C) ──
    const sel = selectCorpus(rows);
    console.log(
      `[generate-direct] user ${userId}: corpus candidates=${rows.length}, usable_chars=${sel.totalCharsAll}, ` +
        `usable_tokens=~${sel.totalTokensAll}, budget=${CORPUS_TOKEN_BUDGET}, included=${sel.included.length} (~${sel.includedTokens} tokens), ` +
        `excluded=${sel.excluded.length}, selection_applied=${sel.selectionApplied}`,
    );
    console.log(
      `[generate-direct] included entries: ${sel.included.map((e) => `"${e.title}"(~${estimateTokens(e.content ?? "")}t)`).join(", ") || "(none)"}`,
    );
    if (sel.excluded.length) {
      console.log(
        `[generate-direct] excluded entries: ${sel.excluded.map((e) => `"${e.title}"(${e.reason})`).join(", ")}`,
      );
    }
    if (sel.selectionApplied) {
      const dropped = sel.excluded.filter((e) => e.reason === "budget").length;
      console.warn(
        `[generate-direct] ⚠ corpus exceeds the ${CORPUS_TOKEN_BUDGET}-token budget — budget selection applied, DROPPED ${dropped} whole entr${dropped === 1 ? "y" : "ies"} to fit`,
      );
    }
    if (sel.included.length === 0) {
      return new Response(
        JSON.stringify({ success: false, error: "No usable manuscript entries after selection" }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const phraseRows = (phrasesRes.data ?? []) as PhraseRow[];
    const directions = ((directionsRes.data ?? []) as Array<{ direction_text: string | null }>)
      .map((d) => (d.direction_text ?? "").trim())
      .filter(Boolean);

    // ── ASSEMBLE the writing prompt. Stable content first (cached), brief last. ──
    const corpusBlock = buildCorpusBlock(sel.included);
    const phrasebookBlock = buildPhrasebookBlock(phraseRows);
    const directionsBlock = buildDirectionsBlock(directions);
    const briefText = buildBriefText(brief);

    // system = array of content blocks; the cache_control breakpoint sits on the
    // LAST stable block (doctrine), so the whole prefix (corpus → phrasebook →
    // directions → anti-plagiarism → output-format → no-invented-testimony →
    // doctrine) is the cacheable prefix and only the brief (in the user message)
    // varies between generations.
    //
    // TTL is 1h (not the default 5m): a generation runs ~110s and the user then
    // reads a ~20k-char manuscript before regenerating, so the same-corpus repeat
    // almost always lands past 5 minutes but within an hour — the one window where
    // the 2× write premium is repaid by a single ~0.1× cache read on the ~85k-token
    // corpus. A 5m TTL would pay the write every time and never get the read.
    const systemBlocks: Array<Record<string, unknown>> = [
      { type: "text", text: ROLE_TASK },
      { type: "text", text: corpusBlock },
    ];
    if (phrasebookBlock) systemBlocks.push({ type: "text", text: phrasebookBlock });
    if (directionsBlock) systemBlocks.push({ type: "text", text: directionsBlock });
    systemBlocks.push({ type: "text", text: ANTI_PLAGIARISM_GUARD });
    systemBlocks.push({ type: "text", text: OUTPUT_FORMAT });
    systemBlocks.push({ type: "text", text: NO_INVENTED_TESTIMONY });
    systemBlocks.push({
      type: "text",
      text: DOCTRINAL_ENGINE,
      cache_control: { type: "ephemeral", ttl: "1h" },
    });

    const stablePromptTokens = estimateTokens(
      systemBlocks.map((b) => (b.text as string) ?? "").join("\n"),
    );
    console.log(
      `[generate-direct] writing prompt: ~${stablePromptTokens} stable(cached) tokens + ~${estimateTokens(briefText)} brief tokens; ` +
        `phrasebook=${phraseRows.length} phrases, directions=${directions.length}`,
    );

    // ── CALL A — the writing call ──
    const write = await callAnthropic({
      apiKey: ANTHROPIC_API_KEY,
      model: MODEL_WRITE,
      maxTokens: 8000,
      system: systemBlocks,
      userText: briefText,
      label: "Call A (write)",
    });
    let manuscript = (write.text ?? "").trim();
    if (!manuscript) {
      return new Response(
        JSON.stringify({ success: false, error: "Writing call returned empty manuscript" }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }
    console.log(`[generate-direct] Call A produced ${manuscript.length} chars (~${estimateTokens(manuscript)} tokens)`);

    // ── CALL B — verify-only doctrine ──
    let interventionsApplied = 0;
    let interventionsFailed = 0;
    try {
      const verify = await callAnthropic({
        apiKey: ANTHROPIC_API_KEY,
        model: MODEL_VERIFY,
        maxTokens: 4000,
        system: VERIFY_SYSTEM,
        userText: `Scan this sermon manuscript for doctrinal violations:\n\n${manuscript}`,
        label: "Call B (verify)",
        timeoutMs: 45_000,
      });
      const parsed = JSON.parse(extractJSON(verify.text)) as {
        ok?: boolean;
        interventions?: Intervention[];
      };
      if (parsed.ok === true || !parsed.interventions?.length) {
        console.log(`[generate-direct] Call B: clean verdict — 0 interventions, manuscript returned verbatim`);
      } else {
        const res = applyInterventions(manuscript, parsed.interventions);
        manuscript = res.text;
        interventionsApplied = res.applied.length;
        interventionsFailed = res.failed.length;
        console.log(
          `[generate-direct] Call B: ${interventionsApplied} intervention(s) applied, ${interventionsFailed} failed to match (skipped, no rewrite)`,
        );
      }
    } catch (verifyErr) {
      // A verify failure must not discard a written manuscript. Log and return the
      // unverified manuscript; the caller still persists it, and the writing call
      // already had DOCTRINAL_ENGINE as a writing-time guardrail.
      console.error(
        `[generate-direct] Call B (verify) failed — returning unverified manuscript: ${getErrorMessage(verifyErr)}`,
      );
    }

    const durationMs = Date.now() - startedAt;
    const meta = {
      duration_ms: durationMs,
      model_write: MODEL_WRITE,
      model_verify: MODEL_VERIFY,
      corpus: {
        candidate_entries: rows.length,
        included_entries: sel.included.length,
        excluded_entries: sel.excluded.length,
        included_tokens: sel.includedTokens,
        usable_tokens: sel.totalTokensAll,
        budget: CORPUS_TOKEN_BUDGET,
        selection_applied: sel.selectionApplied,
      },
      phrasebook_phrases: phraseRows.length,
      voice_directions: directions.length,
      usage_write: write.usage,
      interventions_applied: interventionsApplied,
      interventions_failed: interventionsFailed,
    };
    console.log(`[generate-direct] complete in ${durationMs}ms — ${JSON.stringify(meta)}`);

    return new Response(
      JSON.stringify({ success: true, manuscript, meta }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (e) {
    const message = getErrorMessage(e);
    console.error(`[generate-direct] FAILED after ${Date.now() - startedAt}ms: ${message}`);
    // 200 with success:false so the caller (job-worker) reads it cleanly and falls
    // back to the existing pipeline rather than surfacing a hard error.
    return new Response(
      JSON.stringify({ success: false, error: message }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});
