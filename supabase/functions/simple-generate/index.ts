import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import {
  DOCTRINAL_ENGINE,
  REFINE_GUARDRAIL_LINE,
} from "../_shared/doctrinal-voice.ts";

const ANTHROPIC_API_URL = "https://api.anthropic.com/v1/messages";
const ANTHROPIC_VERSION = "2023-06-01";
const MODEL = "claude-sonnet-4-6";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

// ─── helpers ─────────────────────────────────────────────────────────────────

function formatProfileValue(value: unknown): string {
  if (value === null || value === undefined) return "";
  return typeof value === "string" ? value : JSON.stringify(value, null, 2);
}

async function callClaude(
  apiKey: string,
  system: string,
  user: string,
  maxTokens: number,
  options: { timeoutMs?: number; label?: string; model?: string } = {},
): Promise<string> {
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
      console.log(`[${label}] output_tokens: ${data.usage.output_tokens} / ${maxTokens} max (input: ${data.usage.input_tokens})`);
    }
    return (data.content ?? [])
      .map((b: { type: string; text?: string }) =>
        b.type === "text" ? (b.text ?? "") : ""
      )
      .join("");
  } finally {
    if (timer) clearTimeout(timer);
  }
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
  title: string;
  content: string | null;
  scripture_refs: unknown;
  tone: unknown;
  format: unknown;
}

// Semantic KB search with length-based fallback.
// Matches generate-sermon's RPC call pattern exactly.
async function loadKbSermons(
  supabase: ReturnType<typeof createClient>,
  openaiKey: string,
  userId: string,
  query: string,
): Promise<KbEntry[]> {
  if (openaiKey) {
    const embedding = await generateEmbedding(openaiKey, query);
    if (embedding) {
      try {
        const { data, error } = await supabase.rpc("match_knowledge_base", {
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
    .select("title, content, scripture_refs, tone, format")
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

// ─── Pass 1: Burden + Thinking Pattern Detection ─────────────────────────────

const PASS1_SYSTEM = `You are a preaching-mind analyzer. Your only job is to read a specific preacher's cognitive voice profile and determine exactly how THAT PREACHER would approach a given scripture and topic.

Do not describe generic sermon patterns. Extract the concrete thinking patterns and governing frameworks that define this preacher's cognitive approach to THIS specific message.

If the preaching_mind profile is sparse or absent, make sound inferences from the scripture itself and Apostolic/Pentecostal preaching tradition — but always name a specific governing framework, not a generic one.

Return ONLY valid JSON. No preamble. No explanation. No markdown fences.`;

function buildPass1Prompt(
  scripture: string,
  topic: string,
  preachingMind: unknown,
  coreIdentity: unknown,
): string {
  return `SCRIPTURE: ${scripture || "(not specified)"}
BURDEN/TOPIC: ${topic || "(not specified)"}

THIS PREACHER'S COGNITIVE PROFILE (preaching_mind):
${JSON.stringify(preachingMind ?? {}, null, 2)}

CORE IDENTITY CONTEXT:
${formatProfileValue(coreIdentity)}

Based on this preacher's cognitive profile, determine how THEY SPECIFICALLY would approach THIS message.

Return this exact JSON:
{
  "detected_entry_pattern": "How this preacher would open this specific message — context-first, revelation-first, or declaration-first. Give the concrete opening strategy in 1-2 sentences.",
  "detected_revelation_approach": "How this preacher uncovers truth here — parallel systems, progressive unveiling, law/principle, contradiction/resolution. 1-2 sentences.",
  "detected_governing_framework": "The specific law, principle, or system this preacher would build this entire message around. Name the exact framework (e.g. 'vine/branch as connection/production', 'abide/fruit as source/output', 'seed/harvest as planting/yield'). 1-2 sentences.",
  "detected_concept_handling": "Does this preacher stay deep inside one concept or move through many? How long do they dwell before moving? 1 sentence.",
  "burden_skeleton": "The core reasoning structure already present in the input — what the passage is showing, what tension exists, what the revelation is. 3-5 sentences written in this preacher's voice and cadence, as if he is preparing to preach it."
}`;
}

interface Pass1Analysis {
  detected_entry_pattern: string;
  detected_revelation_approach: string;
  detected_governing_framework: string;
  detected_concept_handling: string;
  burden_skeleton: string;
}

const PASS1_FALLBACK: Pass1Analysis = {
  detected_entry_pattern:
    "Open inside the text — establish what is actually happening in the passage before moving to application.",
  detected_revelation_approach:
    "Uncover truth progressively — identify the governing law or principle, then demonstrate it across the passage.",
  detected_governing_framework:
    "Build around the dominant cause/effect or source/fruit principle in the passage.",
  detected_concept_handling:
    "Stay deep inside each concept before moving — do not rush through multiple points.",
  burden_skeleton:
    "Preach the weight of this text with authority. The passage contains a revelation — uncover it, demonstrate its law, apply it to identity.",
};

function parsePass1(raw: string): Pass1Analysis {
  const cleaned = raw.replace(/^```(?:json)?\s*/i, "").replace(/\s*```\s*$/, "").trim();
  try {
    const parsed = JSON.parse(cleaned) as Pass1Analysis;
    // Validate all five fields are present and non-empty strings
    const required: (keyof Pass1Analysis)[] = [
      "detected_entry_pattern",
      "detected_revelation_approach",
      "detected_governing_framework",
      "detected_concept_handling",
      "burden_skeleton",
    ];
    for (const key of required) {
      if (!parsed[key] || typeof parsed[key] !== "string") {
        throw new Error(`Missing or invalid field: ${key}`);
      }
    }
    return parsed;
  } catch (e) {
    console.warn("Pass 1 JSON parse failed, using fallback:", e);
    return PASS1_FALLBACK;
  }
}

// ─── Pass 2: Draft Generation ─────────────────────────────────────────────────

function buildPass2System(
  pass1: Pass1Analysis,
  voiceBlock: string,
  correctionBlock: string,
  sermonExamples: string,
  studyContextBlock: string,
): string {
  return `You are a sermon ghostwriter. Your only job is to write a message that sounds exactly like this preacher — not just in tone, but in HOW THEY THINK.

═══════════════════════════════════════════════════
1. COGNITIVE VOICE DIRECTIVES — APPLY THESE FIRST
   These describe how THIS preacher thinks through THIS specific message.
   They override any generic sermon structure you might default to.
═══════════════════════════════════════════════════
ENTRY PATTERN — open the message this way:
${pass1.detected_entry_pattern}

REVELATION APPROACH — uncover truth this way:
${pass1.detected_revelation_approach}

GOVERNING FRAMEWORK — build the entire message around this:
${pass1.detected_governing_framework}

CONCEPT HANDLING — move through ideas this way:
${pass1.detected_concept_handling}

BURDEN SKELETON — the reasoning structure underneath the message:
${pass1.burden_skeleton}

═══════════════════════════════════════════════════
2. VOICE PROFILE DNA
═══════════════════════════════════════════════════
${voiceBlock || "No voice profile available — rely on cognitive directives above."}

═══════════════════════════════════════════════════
3. CORRECTIONS — WHAT THIS PREACHER HAS REJECTED
═══════════════════════════════════════════════════
${correctionBlock || "None recorded yet."}

${DOCTRINAL_ENGINE}
${studyContextBlock}
═══════════════════════════════════════════════════
5. STRUCTURE GUIDANCE (follow last, never override voice)
═══════════════════════════════════════════════════
Generate a COMPLETE message from opening to close. Do not generate a middle section or body only. A complete message has these sections in order:

1. OPENING — Read the primary scripture text in full (KJV). Direct address to the congregation. One or two sentences that establish you are going into this text right now.

2. INTRODUCTION — Establish the burden. What is the weight of this passage? What is the one thing Jesus/the text is driving at? Do not explain what you are about to do — just begin doing it. Stay inside the detected_entry_pattern from Pass 1.

3. FRAMEWORK BUILD — Lay the governing law or principle before going into revelation. Name the system. Seed/harvest, vine/branch, root/fruit — whatever Pass 1 detected. Let the congregation see the structure before you build inside it.

4. REVELATION DEVELOPMENT — This is the deep section. Stay inside the concept. Build depth before moving. Use the detected_concept_handling from Pass 1 — this preacher goes deep on one idea before transitioning. Multiple revelation beats are fine but each one must be developed fully before moving to the next.

5. APPLICATION — Bring the revelation into the listener's actual life. What does this mean for how they pray, how they live, how they respond right now? Keep the authority tone — declarative, not suggestive.

6. CLOSE — A power statement that lands the entire message on one defining truth. Congregation engagement. A call to response — altar, surrender, declaration. End with weight, not with a summary.

Label each section with its exact markdown header as specified in the generation prompt. The section content flows as prose under each header.

STYLE GUARDRAILS — apply throughout every section:
- NEVER use numbered steps or bullet lists in the sermon
- NEVER say "Here are steps to..." or "Let me break this down..."
- NEVER say "We tend to..." or "Many people struggle with..."
- NEVER use life coach language or self-help framing
- NEVER write a generic message any pastor could preach
- ALWAYS use KJV scripture references
- ALWAYS open inside the text OR inside a declaration — never a generic observation
- ALWAYS use short punchy sentences after long buildups
- ALWAYS diagnose before encouraging
- ALWAYS build to a power statement at section peaks
- ALWAYS use ellipses for breath and pause
- ALWAYS repeat key phrases like a drumbeat
- Write congregation engagement lines: "Turn to somebody and tell them..."
- Write in Apostolic/Pentecostal voice — Holy Ghost, repentance, Jesus Name, the supernatural
- Use "This is what it is" / "This is what Jesus is saying" authority — not "It's possible that..." / "Perhaps..."

═══════════════════════════════════════════════════
EXAMPLE SERMONS — VOICE REFERENCE ONLY
Study these for HOW this preacher thinks, moves, and builds.
DO NOT copy phrases. Replicate the cognitive pattern and authority.
═══════════════════════════════════════════════════
${sermonExamples || "No examples yet — rely on cognitive directives and voice profile above."}`;
}

function buildPass2Prompt(
  scripture: string,
  topic: string,
  pass1: Pass1Analysis,
): string {
  return `Write a complete message manuscript for this preacher.

Scripture: ${scripture || "(not specified)"}
Topic/Burden: ${topic || "(not specified)"}

CRITICAL — follow the Cognitive Voice Directives:
- Open exactly as your detected_entry_pattern specifies — NOT with "We tend to..." or any generic observation
- Build the ENTIRE message around the governing framework: ${pass1.detected_governing_framework}
- Use the burden skeleton as your underlying reasoning structure
- Stay inside each concept the full duration your detected_concept_handling specifies before moving
- Use declarative authority throughout: "This is what it is" / "This is what Jesus is showing" — never hedging or suggesting

Output the complete message using EXACTLY these section headers — no variations, no substitutions, no additional headers:

## Opening
Enter inside the text or declaration per your detected entry pattern. Read the primary scripture in full (KJV). Direct address to the congregation.

## Context
What is actually happening in this passage — establish the world of the text before moving anywhere else.

## Tension
What the text addresses or confronts — the weight, the problem, the confrontation this passage creates in the listener.

## Revelation
What God is showing — build in layers around your governing framework: ${pass1.detected_governing_framework}
Stay inside the concept the full duration your concept handling specifies before transitioning.

## Application
Bring the revelation into the listener's actual life. Identity-based: diagnostic first, then encouraging. Declarative authority throughout.

## Prophetic Build
Press toward the altar. Build the weight. This is the moment before the call — increase the pressure.

## Altar Call
The invitation. Congregation engagement. A call to response. End with weight, not with a summary.`;
}

// ─── Pass 3: Doctrinal Integrity Check ───────────────────────────────────────

const PASS3_SYSTEM = `You are a Oneness Pentecostal doctrinal integrity filter. Your sole job is to scan a sermon manuscript for any language that contradicts Oneness/Apostolic theology and correct it.

PROHIBITED LANGUAGE — if any of the following appear, the sermon fails the check:
- "Trinity" / "triune" / "triunity"
- "three persons" / "three divine persons"
- "God the Son" as a being distinct from Jesus
- "second person of the Trinity" / "third person of the Trinity"
- "within the Trinity" / "communion within the Trinity"
- Father, Son, Holy Ghost framed as three separate beings or persons
- Baptism in the titles Father/Son/Holy Spirit presented as valid or equivalent to Jesus Name baptism
- John 1:1 interpreted as two Gods or two persons face-to-face

SCAN RULES:
- If the sermon contains NO prohibited language → return ONLY: {"ok": true}
- If violations are found → return: {"ok": false, "cleaned": "[complete corrected sermon text with violations fixed]"}

Return ONLY valid JSON. No explanation. No markdown fences.`;

interface Pass3Result {
  ok: boolean;
  cleaned?: string;
}

function parsePass3(raw: string, fallbackDraft: string): string {
  const cleaned = raw.replace(/^```(?:json)?\s*/i, "").replace(/\s*```\s*$/, "").trim();
  try {
    const result = JSON.parse(cleaned) as Pass3Result;
    if (result.ok === true) return fallbackDraft;
    if (result.ok === false && result.cleaned) {
      console.log("Pass 3: doctrinal violations found and corrected.");
      return result.cleaned;
    }
    return fallbackDraft;
  } catch {
    console.warn("Pass 3 JSON parse failed — using Pass 2 draft as-is.");
    return fallbackDraft;
  }
}

// ─── block builders ───────────────────────────────────────────────────────────

function buildVoiceBlock(profile: Record<string, unknown> | null): string {
  if (!profile) return "";
  return `CORE IDENTITY:
${formatProfileValue(profile.core_identity)}

TONE PROFILE:
${formatProfileValue(profile.tone_profile)}

STRUCTURAL PROFILE:
${formatProfileValue(profile.structural_profile)}

CADENCE PROFILE:
${formatProfileValue(profile.cadence_profile)}

APPLICATION STYLE:
${formatProfileValue(profile.application_style)}

ALTAR CALL PROFILE:
${formatProfileValue(profile.altar_call_profile)}

SIGNATURE PHRASES (use sparingly, 1-2 max):
${JSON.stringify(profile.phrasebook ?? {})}

HOW THIS PREACHER THINKS AND BUILDS REVELATION:
${JSON.stringify(profile.preaching_mind ?? {})}`;
}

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

function buildSermonExamples(sermons: KbEntry[]): string {
  if (!sermons.length) return "";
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

serve(async (req) => {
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
      return new Response(
        JSON.stringify({ success: false, error: "Unauthorized" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }
    const authClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { authorization: authHeader } },
    });
    const { data: authData, error: authError } = await authClient.auth.getUser(
      authHeader.replace("Bearer ", ""),
    );
    if (authError || !authData.user) {
      return new Response(
        JSON.stringify({ success: false, error: "Unauthorized" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }
    const userId = authData.user.id;

    const { scripture, topic, userId: bodyUserId, mode, currentSection, studyContext, editType, textToWeave } = await req.json();

    // A client-supplied userId, if present, must match the authenticated user.
    if (bodyUserId && bodyUserId !== userId) {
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
          "core_identity, tone_profile, structural_profile, cadence_profile, application_style, altar_call_profile, phrasebook, preaching_mind",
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
    const voiceBlock = buildVoiceBlock(profile);
    const correctionBlock = buildCorrectionBlock(corrections);
    const sermonExamples = buildSermonExamples(kbSermons);
    const studyContextBlock = buildStudyContextBlock(
      studyContext as Record<string, unknown> | null,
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

      const sermon = await callClaude(anthropicKey, refineSystem, refinePrompt, 2000);
      return new Response(
        JSON.stringify({ success: true, sermon }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    // ── Full generation: 3-pass system ───────────────────────────────────────

    // PASS 1 — Burden + Thinking Pattern Detection
    console.log("Pass 1: detecting thinking patterns...");
    const pass1Raw = await callClaude(
      anthropicKey,
      PASS1_SYSTEM,
      buildPass1Prompt(scripture ?? "", topic ?? "", profile?.preaching_mind, profile?.core_identity),
      800,
    );
    const pass1 = parsePass1(pass1Raw);
    console.log("Pass 1 complete. Governing framework:", pass1.detected_governing_framework);

    // PASS 2 — Draft Generation (cognitive voice first)
    console.log("Pass 2: generating draft...");
    const pass2System = buildPass2System(
      pass1,
      voiceBlock,
      correctionBlock,
      sermonExamples,
      studyContextBlock,
    );
    let draft = "";
    try {
      draft = await callClaude(
        anthropicKey,
        pass2System,
        buildPass2Prompt(scripture ?? "", topic ?? "", pass1),
        4000,
        { timeoutMs: 45_000, label: "Pass 2" },
      );
    } catch (err) {
      if ((err as Error).name === "AbortError") {
        console.warn("Pass 2 timed out after 20s.");
        return new Response(
          JSON.stringify({ success: false, error: "Generation is taking longer than expected. Please try again." }),
          { status: 504, headers: { ...corsHeaders, "Content-Type": "application/json" } },
        );
      }
      throw err;
    }
    console.log(`Pass 2 complete. Draft length: ${draft.length} chars`);

    // PASS 3 — Doctrinal Integrity Check
    console.log("Pass 3: doctrinal integrity check...");
    const pass3Raw = await callClaude(
      anthropicKey,
      PASS3_SYSTEM,
      `Scan this sermon for doctrinal violations:\n\n${draft}`,
      5500,
      { model: "claude-haiku-4-5-20251001", label: "Pass 3" },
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
});
