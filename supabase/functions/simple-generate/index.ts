import { withCredits } from "../_shared/credits.ts";
import { sermonCredits } from "../_shared/writing-complexity.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import {
  buildVoiceBlockV2,
  DOCTRINAL_ENGINE,
  estimateTokens,
  REFINE_GUARDRAIL_LINE,
} from "../_shared/doctrinal-voice.ts";
import { resolveScaffold, parsePass1, PASS3_SYSTEM, parsePass3, type Pass1Analysis } from "../_shared/preaching-styles.ts";

const ANTHROPIC_API_URL = "https://api.anthropic.com/v1/messages";
const ANTHROPIC_VERSION = "2023-06-01";
const MODEL = "claude-sonnet-5-5";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

// ─── helpers ─────────────────────────────────────────────────────────────────

// Returns the joined text AND stop_reason. stop_reason === "max_tokens" means the
// response was cut off at the ceiling — callers must treat that as an incomplete
// generation, never as success (H1).
async function callClaudeFull(
  apiKey: string,
  system: string,
  user: string,
  maxTokens: number,
  options: { timeoutMs?: number; label?: string; model?: string } = {},
): Promise<{ text: string; stop_reason: string | null }> {
  const { timeoutMs, label, model } = options;
  const controller = new AbortController();
  const timer = timeoutMs ? setTimeout(() => controller.abort(), timeoutMs) : null;

  try {
    const resp = await fetch(ANTHROPIC_API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": ANTHROPIC_VERSION,
      },
      body: JSON.stringify({
        model: model ?? MODEL,
        max_tokens: maxTokens,
        system,
        messages: [{ role: "user", content: user }],
      }),
      signal: controller.signal,
    });
    if (!resp.ok) {
      const err = await resp.json().catch(() => ({}));
      throw new Error(`Claude API error ${resp.status}: ${JSON.stringify(err?.error ?? err)}`);
    }
    const data = await resp.json();
    if (label && data.usage) {
      console.log(`[${label}] output_tokens: ${data.usage.output_tokens} / ${maxTokens} max (input: ${data.usage.input_tokens}) stop_reason: ${data.stop_reason ?? "null"}`);
    }
    const text = (data.content ?? [])
      .map((b: { type: string; text?: string }) =>
        b.type === "text" ? (b.text ?? "") : ""
      )
      .join("");
    return { text, stop_reason: data.stop_reason ?? null };
  } finally {
    if (timer) clearTimeout(timer);
  }
}

// Text-only convenience wrapper for the call sites that don't need stop_reason
// (Pass 1 structural detection, Pass 3 doctrine scan).
async function callClaude(
  apiKey: string,
  system: string,
  user: string,
  maxTokens: number,
  options: { timeoutMs?: number; label?: string; model?: string } = {},
): Promise<string> {
  return (await callClaudeFull(apiKey, system, user, maxTokens, options)).text;
}

// Generate a 768-dim embedding using text-embedding-3-small (same model used
// throughout this codebase). Returns null on any failure so callers can fall back.
async function generateEmbedding(openaiKey: string, text: string): Promise<number[] | null> {
  try {
    const resp = await fetch("https://api.openai.com/v1/embeddings", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${openaiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "text-embedding-3-small",
        input: text.slice(0, 8000),
        dimensions: 768,
      }),
    });
    if (!resp.ok) return null;
    const data = await resp.json();
    return data.data?.[0]?.embedding ?? null;
  } catch {
    return null;
  }
}

interface KbEntry {
  id: string;
  title: string;
  content: string | null;
  scripture_refs: unknown;
  tone: unknown;
  format: unknown;
}

// Semantic KB search with length-based fallback.
// Matches generate-sermon's RPC call pattern exactly.
async function loadKbSermons(
  // deno-lint-ignore no-explicit-any
  supabase: any,
  openaiKey: string,
  userId: string,
  query: string,
): Promise<KbEntry[]> {
  if (openaiKey) {
    const embedding = await generateEmbedding(openaiKey, query);
    if (embedding) {
      try {
        const { data, error } = await supabase.rpc("match_knowledge_base" as never, {
          query_embedding: JSON.stringify(embedding),
          match_threshold: 0.25,
          match_count: 5,
          p_user_id: userId,
        });
        if (!error && data && (data as KbEntry[]).length > 0) {
          console.log(`KB: ${(data as KbEntry[]).length} semantic matches`);
          return data as KbEntry[];
        }
      } catch (e) {
        console.warn("KB semantic search failed, falling back:", e);
      }
    }
  }

  // Fallback: top 5 by content length from recent 20
  const { data } = await supabase
    .from("knowledge_base_entries")
    .select("id, title, content, scripture_refs, tone, format")
    .eq("user_id", userId)
    .not("content", "is", null)
    .order("created_at", { ascending: false })
    .limit(20);

  return ((data ?? []) as KbEntry[])
    .filter((s) => (s.content?.length ?? 0) > 500)
    .sort((a, b) => (b.content?.length ?? 0) - (a.content?.length ?? 0))
    .slice(0, 5);
}

function formatDirections(dirs: unknown): string {
  if (!dirs) return "";
  if (typeof dirs === "string") return dirs;
  if (Array.isArray(dirs)) {
    return dirs
      .map((d: unknown) => {
        if (typeof d === "string") return `- ${d}`;
        const obj = d as Record<string, unknown>;
        const direction = (obj.direction ?? obj.title ?? "") as string;
        const angle = (obj.angle ?? obj.description ?? "") as string;
        const ks = (obj.key_scripture ?? obj.scripture ?? "") as string;
        return `- ${direction}${angle ? ` — ${angle}` : ""}${ks ? ` (${ks})` : ""}`;
      })
      .join("\n");
  }
  return JSON.stringify(dirs, null, 2);
}

// Doctrinal engine + refine guardrail line are imported from
// _shared/doctrinal-voice.ts — single source of truth across simple-generate,
// job-worker, and sermon-chat.

// ─── block builders ───────────────────────────────────────────────────────────

// Voice block composition now lives in _shared/doctrinal-voice.ts as the async
// buildVoiceBlockV2 (PR 3) — the single home, imported by both this function and
// job-worker. The legacy JSON-dump builder remains there as the graceful fallback.

function buildCorrectionBlock(
  corrections: Array<{ correction_text?: string | null; preferred_pattern?: string | null }> | null,
): string {
  if (!corrections?.length) return "";
  return corrections
    .map(
      (c) =>
        `- AVOID: ${c.correction_text ?? ""}${
          c.preferred_pattern ? ` | PREFER: ${c.preferred_pattern}` : ""
        }`,
    )
    .join("\n");
}

function buildSermonExamples(sermons: KbEntry[], nativeStyle = true): string {
  if (!sermons.length) return "";
  if (!nativeStyle) {
    const top = sermons[0];
    return `
--- VOICE SNIPPET: ${top.title} ---
${(top.content ?? "").slice(0, 800)}
--- END VOICE SNIPPET ---`;
  }
  return sermons
    .map(
      (s, i) => `
--- SERMON EXAMPLE ${i + 1}: ${s.title} ---
${(s.content ?? "").slice(0, 4000)}
--- END EXAMPLE ${i + 1} ---`,
    )
    .join("\n");
}

function buildStudyContextBlock(studyContext: Record<string, unknown> | null): string {
  if (!studyContext) return "";
  return `
═══════════════════════════════════════
THIS MESSAGE COMES FROM A DEEP STUDY
Use this study intelligence as the theological foundation.
This is not a generic topic — this is revelation already uncovered.
═══════════════════════════════════════
GOVERNING TRUTH: ${studyContext.governing_truth ?? ""}

DEEPEST TENSION: ${studyContext.deepest_tension ?? ""}

WHAT GOD IS REVEALING: ${studyContext.what_god_reveals ?? studyContext.god_revealing ?? ""}

WHAT SHALLOW READINGS MISS: ${studyContext.what_shallow_readings_miss ?? ""}

FORMATION PURPOSE: ${studyContext.formation_purpose ?? ""}

SUGGESTED DIRECTIONS:
${formatDirections(studyContext.suggested_message_directions ?? studyContext.suggested_directions)}
═══════════════════════════════════════
The sermon is built ON TOP OF the actual study — not just from a topic description.`;
}

// ─── main handler ─────────────────────────────────────────────────────────────

// Charged like the Message Builder: a refine is an edit (sermon_edit); anything else is
// a Standard draft. Before 2026-12-17 this ran uncharged for any signed-in account, Free included.
serve(withCredits(corsHeaders, (b) => (b?.mode === "refine" ? "sermon_edit" : { feature: "sermon", units: sermonCredits(null, null) }), async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const anthropicKey = Deno.env.get("ANTHROPIC_API_KEY") ?? "";
    const openaiKey = Deno.env.get("OPENAI_API_KEY") ?? "";
    const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY") ?? "";
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";

    if (!anthropicKey) throw new Error("ANTHROPIC_API_KEY is not configured");
    if (!supabaseUrl || !supabaseServiceKey || !supabaseAnonKey) throw new Error("Backend configuration is missing");

    // ── Authenticate: require a valid JWT and derive the user from it. The
    // userId is taken from the verified token, NEVER from the request body, so a
    // caller cannot generate against another preacher's voice profile / KB. ────
    const authHeader = req.headers.get("Authorization") ?? "";
    if (!authHeader.startsWith("Bearer ")) {
      // Log the reason (never the token) so a caller/gateway auth problem is
      // diagnosable from function logs instead of a silent 401.
      console.error("[simple-generate] 401: missing or malformed Authorization header (no Bearer token)");
      return new Response(
        JSON.stringify({ success: false, error: "Unauthorized" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }
    // Verify the user JWT with a service-role client, exactly as generate-direct
    // and sermon-chat do (proven working against this backend). The previous
    // construction — an anon-key client with a global `authorization` header AND
    // the token passed to getUser() — was a hybrid used by no working function;
    // it failed in production with "Unexpected token '<'" (an HTML body where
    // JSON was expected). Match the known-good pattern: a service-role client with
    // persistSession:false, token passed to getUser(), no global header.
    const authClient = createClient(supabaseUrl, supabaseServiceKey, {
      auth: { persistSession: false },
    });
    const { data: authData, error: authError } = await authClient.auth.getUser(
      authHeader.replace("Bearer ", ""),
    );
    if (authError || !authData.user) {
      // Log the getUser failure reason (message only, never the token).
      console.error("[simple-generate] 401: auth.getUser rejected the token:", authError?.message ?? "no user returned");
      return new Response(
        JSON.stringify({ success: false, error: "Unauthorized" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }
    const userId = authData.user.id;

    const { scripture, topic, userId: bodyUserId, mode, currentSection, studyContext, editType, textToWeave, preachingStyle } = await req.json();

    // A client-supplied userId, if present, must match the authenticated user.
    if (bodyUserId && bodyUserId !== userId) {
      // Log the mismatch (ids only — not sensitive; no token, no message content).
      console.error(`[simple-generate] 403: body userId (${bodyUserId}) does not match authenticated user (${userId})`);
      return new Response(
        JSON.stringify({ success: false, error: "Forbidden: userId does not match authenticated user" }),
        { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    if (!scripture && !topic) {
      throw new Error("scripture or topic is required");
    }

    const isRefineMode = mode === "refine";
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // ── Load all DB data concurrently ────────────────────────────────────────
    const query = `${scripture ?? ""} ${topic ?? ""}`.trim();
    const [profileResult, correctionsResult, preferencesResult, kbSermons] = await Promise.all([
      supabase
        .from("voice_profiles")
        .select(
          "core_identity, tone_profile, structural_profile, cadence_profile, application_style, altar_call_profile, phrasebook, preaching_mind, phrasebook_v2_confidence",
        )
        .eq("user_id", userId)
        .single(),
      supabase
        .from("correction_memory")
        .select("correction_type, correction_text, preferred_pattern")
        .eq("user_id", userId)
        .eq("active", true)
        .limit(10),
      supabase
        .from("voice_preferences")
        .select("preference_type, content, is_preferred")
        .eq("user_id", userId)
        .limit(10),
      loadKbSermons(supabase, openaiKey, userId, query),
    ]);

    const profile = profileResult.data as Record<string, unknown> | null;
    const corrections = correctionsResult.data ?? [];
    const preferences = preferencesResult.data ?? [];

    // ── Build context blocks ─────────────────────────────────────────────────
    // Style selects the cognitive scaffold; non-native styles (which fall back to
    // revelatory) gate the KB examples down to a short voice snippet so the
    // revelatory exemplars don't override the requested structure.
    const scaffold = resolveScaffold(preachingStyle);
    const nativeStyle = scaffold.key === "revelatory";
    const correctionBlock = buildCorrectionBlock(corrections);
    const sermonExamples = buildSermonExamples(kbSermons, nativeStyle);
    const studyContextBlock = buildStudyContextBlock(
      studyContext as Record<string, unknown> | null,
    );

    // Voice block v2 (PR 3). Cadence excerpts exclude entries buildSermonExamples
    // already injected — matched by entry ID (titles are not unique in this
    // corpus), so we never pay to inject the same text twice.
    const voiceBlockResult = await buildVoiceBlockV2(supabase, userId, profile, {
      excludeEntryIds: kbSermons.map((s) => s.id).filter(Boolean),
    });
    const voiceBlock = voiceBlockResult.block;
    // The truncation threshold is evaluated against the voice block alone (inside
    // buildVoiceBlockV2); this line logs the COMBINED footprint of everything the
    // voice-shaping context costs per generation, so real per-sermon cost is visible.
    console.log(
      `[simple-generate] voice context tokens ~ voiceBlock:${voiceBlockResult.tokenEstimate}` +
        ` + sermonExamples:${estimateTokens(sermonExamples)}` +
        ` + corrections:${estimateTokens(correctionBlock)}` +
        ` = combined ~${
          voiceBlockResult.tokenEstimate +
          estimateTokens(sermonExamples) +
          estimateTokens(correctionBlock)
        } tokens` +
        `${voiceBlockResult.usedFallback ? " [legacy fallback]" : ""}`,
    );

    const preferenceBlock = preferences.length
      ? preferences
          .map((p: { is_preferred: boolean; content: string }) =>
            `- ${p.is_preferred ? "DO" : "DO NOT"}: ${p.content}`
          )
          .join("\n")
      : "";

    // ── Refine mode: unchanged single-call behavior ──────────────────────────
    if (isRefineMode) {
      const refineSystem = `You are a sermon ghostwriter. Your only job is to
write exactly like this preacher. Study every example sermon carefully —
that is the voice, the rhythm, the structure, the DNA you must replicate.

═══════════════════════════════════════
THIS PREACHER'S VOICE PROFILE
═══════════════════════════════════════
${voiceBlock}

═══════════════════════════════════════
CORRECTIONS — THINGS TO AVOID
═══════════════════════════════════════
${correctionBlock || "None yet."}

═══════════════════════════════════════
PREFERENCES
═══════════════════════════════════════
${preferenceBlock || "None yet."}
${studyContextBlock}
═══════════════════════════════════════
EXAMPLE SERMONS — STUDY THESE DEEPLY
═══════════════════════════════════════
${sermonExamples || "No examples yet — rely on voice profile."}

${DOCTRINAL_ENGINE}`;

      const resolvedEditType =
        editType === "add" ? "add" : editType === "weave" ? "weave" : "retone";

      let refinePrompt: string;

      if (resolvedEditType === "weave") {
        refinePrompt = `Weave provided text into this section for this preacher.

Scripture: ${scripture ?? ""}

EXISTING SECTION CONTENT — PRESERVE EVERY WORD:
${currentSection ?? ""}

TEXT TO INTEGRATE:
${textToWeave ?? topic ?? ""}

CRITICAL:
- The existing section content above is your foundation. Do not remove or restructure any of it.
- Integrate the "Text to Integrate" naturally at the most fitting point in the section.
- Return the COMPLETE section: all original content plus the integrated text.
- Match the preacher's voice and rhythm throughout.

DOCTRINAL GUARDRAIL:
${REFINE_GUARDRAIL_LINE}

Return only the section text. No title, no explanation, no bullets.`;

      } else if (resolvedEditType === "add") {
        refinePrompt = `Add to this section for this preacher.

Scripture: ${scripture ?? ""}
What to add: ${topic ?? ""}

EXISTING SECTION CONTENT — PRESERVE EVERY WORD:
${currentSection ?? ""}

CRITICAL:
- The existing content above must be preserved in full. Do not remove, compress, or restructure any of it.
- ADD the requested material naturally into the existing section.
- Return the COMPLETE section with the new addition woven in.
- Match the preacher's voice and rhythm.

DOCTRINAL GUARDRAIL:
${REFINE_GUARDRAIL_LINE}

Return only the section text. No title, no explanation, no bullets.`;

      } else {
        // "retone" — default for all unrecognized editType values
        refinePrompt = `Re-tone this section for this preacher.

Scripture: ${scripture ?? ""}
Instruction: ${topic ?? ""}

EXISTING SECTION CONTENT — THIS IS YOUR FOUNDATION:
${currentSection ?? ""}

CRITICAL:
- The instruction above is an ACTIVE SHIFT DIRECTIVE. The output must be NOTICEABLY different from the input in the dimension the instruction targets. If the instruction says "for youth," the language must change — shorter sentences, direct you-address, contemporary references, rhetorical questions to the room. If it says "add more fire," the declarative intensity must increase. If it says "make it hit harder," the authority and confrontation must be stronger. Do NOT return the input unchanged.
- What stays fixed: the structure, all scripture references, the governing revelation, the doctrinal framework, and the section's core argument.
- What shifts: audience-facing language, tone, illustrations, applications, sentence rhythm, rhetorical devices — whatever the instruction targets.
- If you preserve a sentence word-for-word, it must be because that sentence is already exactly right for the directive — not because preservation is the path of least resistance.
- Return the COMPLETE section. Match the preacher's voice and rhythm throughout.

DOCTRINAL GUARDRAIL — applies WHILE you shift language:
${REFINE_GUARDRAIL_LINE}

Return only the section text. No title, no explanation, no bullets.`;
      }

      // 4000, not 2000: a long section refine can exceed 2000 output tokens. Detect a
      // ceiling hit and refuse rather than returning a cut-off section as success.
      const refineResult = await callClaudeFull(anthropicKey, refineSystem, refinePrompt, 4000, { label: "Refine" });
      if (refineResult.stop_reason === "max_tokens") {
        console.warn("Refine: section cut off at token ceiling (max_tokens).");
        return new Response(
          JSON.stringify({ success: false, error: "This section was cut off before it finished. Please try again." }),
          { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } },
        );
      }
      const sermon = refineResult.text;
      return new Response(
        JSON.stringify({ success: true, sermon }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    // ── Full generation: 3-pass system ───────────────────────────────────────
    // Style selects the cognitive scaffold (Pass 1 + Pass 2 prompts), resolved
    // above where the KB examples are gated for non-native styles.

    // PASS 1 — Burden + Thinking Pattern Detection
    console.log("Pass 1: detecting thinking patterns...");
    const pass1Raw = await callClaude(
      anthropicKey,
      scaffold.pass1System,
      scaffold.buildPass1Prompt(scripture ?? "", topic ?? "", profile?.preaching_mind, profile?.core_identity),
      800,
    );
    const pass1 = parsePass1(pass1Raw) ?? scaffold.pass1Fallback;
    console.log("Pass 1 complete. Governing framework:", pass1.detected_governing_framework);

    // PASS 2 — Draft Generation (cognitive voice first)
    console.log("Pass 2: generating draft...");
    const pass2System = scaffold.buildPass2System(
      pass1,
      voiceBlock,
      correctionBlock,
      sermonExamples,
      studyContextBlock,
    );
    let draft = "";
    let draftStopReason: string | null = null;
    try {
      const pass2 = await callClaudeFull(
        anthropicKey,
        pass2System,
        scaffold.buildPass2Prompt(scripture ?? "", topic ?? "", pass1),
        // 8000, not 4000: a full draft can exceed 4000 output tokens and was silently
        // truncated. The timeout rises with it — 8000 tokens needs well over the old
        // 45s abort (which would now fire before completion). 150s stays under this
        // function's 300s execution ceiling.
        8000,
        { timeoutMs: 150_000, label: "Pass 2" },
      );
      draft = pass2.text;
      draftStopReason = pass2.stop_reason;
    } catch (err) {
      if ((err as Error).name === "AbortError") {
        console.warn("Pass 2 aborted at the timeout ceiling.");
        return new Response(
          JSON.stringify({ success: false, error: "Generation is taking longer than expected. Please try again." }),
          { status: 504, headers: { ...corsHeaders, "Content-Type": "application/json" } },
        );
      }
      throw err;
    }
    console.log(`Pass 2 complete. Draft length: ${draft.length} chars (stop_reason: ${draftStopReason ?? "null"})`);
    // Completeness gate (H1): a draft cut off at the token ceiling is incomplete.
    // simple-generate does not impose the seven-header contract (its scaffolds carry
    // their own structure), so stop_reason is the signal here. Refuse before running
    // Pass 3 on a truncated draft and saving it as done.
    if (draftStopReason === "max_tokens") {
      console.warn("Pass 2: draft cut off at token ceiling (max_tokens) — refusing incomplete manuscript.");
      return new Response(
        JSON.stringify({ success: false, error: "The message was cut off before it finished. Please try generating again." }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    // PASS 3 — Doctrinal Integrity Check
    console.log("Pass 3: doctrinal integrity check...");
    const pass3Raw = await callClaude(
      anthropicKey,
      PASS3_SYSTEM,
      `Scan this sermon for doctrinal violations:\n\n${draft}`,
      5500,
      { model: "claude-haiku-5-5", label: "Pass 3" },
    );
    const sermon = parsePass3(pass3Raw, draft);
    console.log("Pass 3 complete.");

    return new Response(
      JSON.stringify({ success: true, sermon }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (err: unknown) {
    const error = err as Error;
    console.error("simple-generate error:", error.message);
    console.error("error stack:", error.stack);
    return new Response(
      JSON.stringify({ success: false, error: error.message, detail: error.stack }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
}));
