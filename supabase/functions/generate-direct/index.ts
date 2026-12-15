import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";
import { DOCTRINAL_ENGINE } from "../_shared/doctrinal-voice.ts";
import { missingSectionLabels, incompleteManuscriptMessage } from "../_shared/manuscript-sections.ts";
// A user calling this directly pays like a sermon job; job-worker calls with the
// service key (the job was charged when it was created) and is not charged here.
import { withCredits } from "../_shared/credits.ts";
import { resolveComplexity, sermonCredits, WRITING_MODEL } from "../_shared/writing-complexity.ts";
// Corpus loading, token-budget selection, prompt-block builders, and the
// cache-aware Anthropic caller now live in _shared/corpus.ts so sermon-chat can
// reuse the exact same corpus + cache structure. callAnthropicCached is aliased
// to callAnthropic to keep this file's call sites unchanged.
import {
  callAnthropicCached as callAnthropic,
  estimateTokens,
  CORPUS_TOKEN_BUDGET,
  MAX_CORPUS_ENTRIES,
  budgetForTier,
  resolveTier,
  RULES_TOKEN_BUDGET,
  selectCorpus,
  buildCorpusBlock,
  buildPhrasebookBlock,
  buildDirectionsBlock,
  buildRulesBlock,
  loadCorpusBundle,
} from "../_shared/corpus.ts";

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

// Large-context model for the writing call (whole corpus in context); fast model
// for the verify-only scan (input is just the finished manuscript). Matches the
// models the existing path already uses.
// The manuscript writer is chosen per request by the preacher's "complexity"
// setting (_shared/writing-complexity.ts): standard → Sonnet 5.5, high → Opus 5.5.
// Opus cannot disable thinking, so watch wall-clock against the ~150s ceiling on
// high; the Sonnet 5.5 baseline ran the whole sermon job in ~66s.
const MODEL_VERIFY = "claude-haiku-5-5";
// 5.x models think by default and those tokens share max_tokens. The manuscript
// call keeps medium effort (quality matters most here); the doctrinal verify
// scan is a light pass, so it runs shallow.
const WRITE_EFFORT = "medium";
const VERIFY_EFFORT = "low";

// CHARS_PER_TOKEN, CORPUS_TOKEN_BUDGET, FRAGMENT_REGISTERS, estimateTokens now
// come from _shared/corpus.ts (imported above).

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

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

// The cache-aware Anthropic caller (callAnthropicCached, aliased to callAnthropic
// above), corpus selection, and prompt-block builders now live in
// _shared/corpus.ts. The two call sites below pass logPrefix:"generate-direct" so
// the usage log lines are unchanged.

// selectCorpus, buildCorpusBlock, buildPhrasebookBlock, buildDirectionsBlock, and
// the KbRow/PhraseRow types now live in _shared/corpus.ts (imported above).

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

// Output length, stated explicitly so it does not drift with the tier.
//
// WHY: length was never supposed to depend on how much corpus went in, but it
// did in practice. The model calibrates how long to write partly from the
// examples in front of it, so the Quick tier (one 24,663-char reference) produced
// a 19,021-char manuscript where full-corpus runs produced ~27,000. That is the
// model inferring a target from context size, not an instruction anyone gave it.
//
// This block is in the cached prefix and identical on every tier, so a cheaper
// tier now means less voice material to study — never a shorter message.
//
// Expressed in words rather than characters or tokens because that is the unit
// the model handles most reliably, and in delivery minutes so it is checkable
// against a real service.
const LENGTH_TARGET =
  `LENGTH — FULL-LENGTH MANUSCRIPT
Write a complete, full-length preaching manuscript: approximately 4,300-4,800 words, which is roughly 35-45 minutes of delivery.

- Develop every section fully. Stay inside a thought and expand it before moving on, the way the reference sermons do.
- Do NOT compress, summarise, abbreviate, or fall back to outline form to save space.
- This target does NOT change with how many reference sermons appear above. A shorter reference section means there is less material to study — it NEVER means the new message should be shorter.
- The seven sections are not meant to be equal in length: Revelation and Prophetic Build usually carry the most weight, as they do in the reference sermons.`;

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

serve(withCredits(corsHeaders, (b) => ({ feature: "sermon", units: sermonCredits(b?.writing_complexity, b?.context_tier) }), async (req) => {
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

    // ── CONTEXT TIER ── how many of the preacher's own messages go in as voice
    // reference, and therefore what a COLD run costs. quick ~$0.37 (3 messages),
    // standard ~$0.51 (6), full ~$0.78 (all 10). An unrecognised or absent value
    // resolves to the default rather than failing or silently sending everything:
    // budgetForTier is the only thing that decides the number, and it is clamped
    // to the hard ceiling inside selectCorpus.
    //
    // The request wins (that is the per-message override from the builder), but
    // when it says nothing this function reads the preacher's SAVED default itself
    // rather than assuming its caller forwarded it. Depending on the caller to
    // know the user's preference is how a setting ends up silently ignored on one
    // of several code paths.
    let tierSource = "request";
    let rawTier = typeof body.context_tier === "string" && body.context_tier.trim()
      ? body.context_tier.trim()
      : "";
    if (!rawTier) {
      const { data: tierProfile, error: tierErr } = await admin
        .from("profiles")
        .select("context_tier")
        .eq("user_id", userId)
        .maybeSingle();
      if (tierErr) {
        console.warn(`[generate-direct] could not read profiles.context_tier (${tierErr.message}) — using the default tier`);
        tierSource = "default";
      } else if (typeof tierProfile?.context_tier === "string" && tierProfile.context_tier.trim()) {
        rawTier = tierProfile.context_tier.trim();
        tierSource = "profile";
      } else {
        tierSource = "default";
      }
    }
    const tierLabel = resolveTier(rawTier || null);
    const tierBudget = budgetForTier(tierLabel);

    // ── WRITING COMPLEXITY — which model writes. Same resolution as the tier:
    // the request wins, else the preacher's saved default, else standard.
    let complexitySource = "request";
    let rawComplexity = typeof body.writing_complexity === "string" && body.writing_complexity.trim()
      ? body.writing_complexity.trim()
      : "";
    if (!rawComplexity) {
      const { data: cxProfile, error: cxErr } = await admin
        .from("profiles")
        .select("writing_complexity")
        .eq("user_id", userId)
        .maybeSingle();
      if (cxErr) {
        console.warn(`[generate-direct] could not read profiles.writing_complexity (${cxErr.message}) — using the default`);
        complexitySource = "default";
      } else if (typeof cxProfile?.writing_complexity === "string" && cxProfile.writing_complexity.trim()) {
        rawComplexity = cxProfile.writing_complexity.trim();
        complexitySource = "profile";
      } else {
        complexitySource = "default";
      }
    }
    const complexity = resolveComplexity(rawComplexity || null);
    const MODEL_WRITE = WRITING_MODEL[complexity];
    const creditCost = sermonCredits(complexity, tierLabel);
    console.log(
      `[generate-direct] user ${userId}: complexity=${complexity} (from ${complexitySource}) → ${MODEL_WRITE}; ` +
        `credits=${creditCost} at tier=${tierLabel}`,
    );

    // ── LOAD corpus + phrasebook + directions concurrently (shared loader) ──
    const { rows, phraseRows, directions, prefs, corrections } = await loadCorpusBundle(admin, userId);
    if (rows.length === 0) {
      console.warn(`[generate-direct] user ${userId}: no knowledge base entries — cannot build corpus`);
      return new Response(
        JSON.stringify({ success: false, error: "No knowledge base entries for this user" }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    // ── CORPUS SELECTION + BUDGET (logged BEFORE the Claude call — Amendment C) ──
    const sel = selectCorpus(rows, tierBudget);
    console.log(
      `[generate-direct] user ${userId}: tier=${tierLabel} (from ${tierSource}, budget=${tierBudget}, cap=${MAX_CORPUS_ENTRIES} entries, ` +
        `hard ceiling=${CORPUS_TOKEN_BUDGET}), corpus candidates=${rows.length}, usable_chars=${sel.totalCharsAll}, ` +
        `usable_tokens=~${sel.totalTokensAll}, included=${sel.included.length} (~${sel.includedTokens} tokens), ` +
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
        `[generate-direct] ⚠ corpus trimmed to the ${tierLabel} tier (${tierBudget} tokens, ${MAX_CORPUS_ENTRIES} entries max) — DROPPED ${dropped} whole entr${dropped === 1 ? "y" : "ies"} on budget to fit`,
      );
    }
    if (sel.included.length === 0) {
      return new Response(
        JSON.stringify({ success: false, error: "No usable manuscript entries after selection" }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    // ── ASSEMBLE the writing prompt. Stable content first (cached), brief last. ──
    const corpusBlock = buildCorpusBlock(sel.included);
    const phrasebookBlock = buildPhrasebookBlock(phraseRows);
    const directionsBlock = buildDirectionsBlock(directions);
    // Standing rules the preacher saved deliberately. Before 2026-12-12 this path
    // read none of them, so the voice coach's "I'll carry this forward" was not
    // true of the engine that writes the messages.
    const rules = buildRulesBlock(prefs, corrections);
    console.log(
      `[generate-direct] standing rules: ${prefs.length} preference(s) + ${corrections.length} deliberate correction(s) ` +
        `→ ${rules.included} line(s) in prompt${rules.dropped ? `, ${rules.dropped} dropped over the ${RULES_TOKEN_BUDGET}-token cap` : ""}`,
    );
    const briefText = buildBriefText(brief);

    // system = array of content blocks; the cache_control breakpoint sits on the
    // LAST stable block (doctrine), so the whole prefix (corpus → phrasebook →
    // directions → rules → anti-plagiarism → length → output-format → no-invented-testimony
    // → doctrine) is the cacheable prefix and only the brief (in the user message)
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
    if (rules.block) systemBlocks.push({ type: "text", text: rules.block });
    systemBlocks.push({ type: "text", text: ANTI_PLAGIARISM_GUARD });
    systemBlocks.push({ type: "text", text: LENGTH_TARGET });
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
      // 16000, not 8000: a long preaching-style manuscript can exceed 8000 output
      // tokens, and hitting the ceiling silently truncated real sermons. sonnet-4-6
      // supports far more; 16000 is the non-streaming-safe headroom. The completeness
      // gate below still catches the rare run that reaches even this ceiling.
      // Raised to 20000 for the 5.x move: thinking tokens share this budget, and
      // the completeness gate below treats any truncation as a hard failure.
      // 24000 for the Opus trial: removes truncation as a confound so the test
      // measures quality and latency, not a token ceiling. A higher ceiling does
      // not cause more thinking (effort governs that) or cost more unless used.
      maxTokens: 24000,
      effort: WRITE_EFFORT,
      userId,
      system: systemBlocks,
      userText: briefText,
      // 16000 output tokens can run past the 180s default abort (a recent 8000-token
      // run took ~110s), so give the writing call a larger budget while staying under
      // this function's 300s execution ceiling (verify below uses only ~45s more).
      timeoutMs: 220_000,
      label: "Call A (write)",
      logPrefix: "generate-direct",
    });
    let manuscript = (write.text ?? "").trim();
    if (!manuscript) {
      return new Response(
        JSON.stringify({ success: false, error: "Writing call returned empty manuscript" }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }
    console.log(`[generate-direct] Call A produced ${manuscript.length} chars (~${estimateTokens(manuscript)} tokens)`);

    // ── COMPLETENESS GATE (H1) — never persist a truncated/incomplete manuscript ──
    // The writing call can hit the token ceiling (stop_reason "max_tokens") or omit one
    // of the seven required section headers. Either way the manuscript is incomplete;
    // refuse it here (before the doctrine pass) with a specific, user-facing reason
    // rather than returning it as success. `incomplete: true` tells job-worker to fail
    // the job with this message instead of silently falling back to the Pass 1/2/3
    // pipeline — the user is told to try again, per the fail-clear design.
    const missingSections = missingSectionLabels(manuscript);
    const wasTruncated = write.stop_reason === "max_tokens";
    console.log(
      `[generate-direct] Call A completeness — stop_reason=${write.stop_reason ?? "null"} ` +
        `output_tokens=${write.usage?.output_tokens ?? "?"} ` +
        `missing_headers=${missingSections.length ? missingSections.join(", ") : "none"}`,
    );
    if (wasTruncated || missingSections.length > 0) {
      const userMessage = incompleteManuscriptMessage(missingSections, wasTruncated);
      console.warn(`[generate-direct] incomplete manuscript refused — ${userMessage}`);
      return new Response(
        JSON.stringify({ success: false, incomplete: true, error: userMessage }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    // ── CALL B — verify-only doctrine ──
    let interventionsApplied = 0;
    let interventionsFailed = 0;
    try {
      const verify = await callAnthropic({
        apiKey: ANTHROPIC_API_KEY,
        model: MODEL_VERIFY,
        maxTokens: 4000,
        effort: VERIFY_EFFORT,
        userId,
        system: VERIFY_SYSTEM,
        userText: `Scan this sermon manuscript for doctrinal violations:\n\n${manuscript}`,
        label: "Call B (verify)",
        timeoutMs: 45_000,
        logPrefix: "generate-direct",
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
      writing_complexity: complexity,
      writing_complexity_source: complexitySource,
      credit_cost: creditCost,
      model_verify: MODEL_VERIFY,
      corpus: {
        candidate_entries: rows.length,
        included_entries: sel.included.length,
        excluded_entries: sel.excluded.length,
        included_tokens: sel.includedTokens,
        usable_tokens: sel.totalTokensAll,
        context_tier: tierLabel,
        context_tier_source: tierSource,
        budget: tierBudget,
        selection_applied: sel.selectionApplied,
      },
      phrasebook_phrases: phraseRows.length,
      voice_directions: directions.length,
      standing_rules: { preferences: prefs.length, corrections: corrections.length, in_prompt: rules.included, dropped: rules.dropped },
      usage_write: write.usage,
      interventions_applied: interventionsApplied,
      interventions_failed: interventionsFailed,
    };
    console.log(`[generate-direct] complete in ${durationMs}ms — ${JSON.stringify(meta)}`);

    return new Response(
      // stop_reason is surfaced so the caller (job-worker) can record it in its own
      // completeness log/gate — a truncated manuscript is already refused above, so on
      // this path it is always a natural stop ("end_turn"), but sending it keeps the
      // caller's stop_reason check meaningful instead of always null on the direct path.
      JSON.stringify({ success: true, manuscript, meta, stop_reason: write.stop_reason ?? null }),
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
}));
