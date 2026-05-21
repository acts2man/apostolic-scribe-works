// Shared doctrinal engine, voice block builder, and KB context loader.
// Imported by simple-generate, job-worker, and sermon-chat so guardrails
// are identical across every function that rewrites or generates sermon text.
//
// Source of truth for Oneness/Apostolic doctrinal guardrails. Any change
// here propagates to every consumer — that is the point.

import type { SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2";

// ─── DOCTRINAL ENGINE — ONENESS/APOSTOLIC ────────────────────────────────────
// This is the canonical guardrail block. Every prompt that generates OR
// rewrites sermon text must include it. The block names prohibited language
// explicitly so the model cannot silently introduce Trinitarian phrasing
// while shifting tone, audience, or rhythm.

export const DOCTRINAL_ENGINE = `
═══════════════════════════════════════════════════
DOCTRINAL ENGINE — ONENESS/APOSTOLIC — NON-NEGOTIABLE
═══════════════════════════════════════════════════
PROHIBITED — these make the output fail:
- "Trinity" / "triune" / "triunity"
- "three persons" / "three divine persons"
- "God the Son" as a being distinct from Jesus
- "second person of the Trinity" / "third person of the Trinity"
- "within the Trinity" / "communion within the Trinity"
- Father, Son, Holy Ghost framed as three separate beings or persons
- Baptism in the titles Father/Son/Holy Spirit as valid or equivalent to Jesus Name baptism
- John 1:1 interpreted as two Gods or two persons face-to-face

REQUIRED:
- Jesus Christ IS the full manifestation of the Godhead — Father, Son, and Holy Ghost are one God revealed in three dimensions, not three persons
- Acts 2:38 is the complete salvation pattern: repentance + baptism in Jesus Name + Holy Ghost with tongues
- John 1:1 — "the Word was with God" = God's eternal self-expression, not a second person alongside God
- When handling any Christology passage, maintain: Jesus IS the Father manifested in flesh
- These rules override any default theology the model might generate
- KJV is the primary Bible translation for all generated content`.trim();

// Short-form guardrail line used inside per-section refine prompts where the
// full DOCTRINAL_ENGINE block already appears in the system prompt. This is
// the active reminder that travels with the user prompt, paired with the
// shift-pressure language in the retone prompt.
export const REFINE_GUARDRAIL_LINE =
  `While shifting language, NEVER introduce Trinitarian phrasing. If a sentence references the Godhead, Jesus, the Father, or the Holy Ghost, its theology must remain identical even as its tone shifts. KJV remains the only translation.`;

// ─── VOICE BLOCK BUILDER ─────────────────────────────────────────────────────

export function formatProfileValue(value: unknown): string {
  if (value === null || value === undefined) return "";
  return typeof value === "string" ? value : JSON.stringify(value, null, 2);
}

export interface VoiceProfile {
  core_identity?: unknown;
  tone_profile?: unknown;
  structural_profile?: unknown;
  cadence_profile?: unknown;
  application_style?: unknown;
  altar_call_profile?: unknown;
  phrasebook?: unknown;
  preaching_mind?: unknown;
}

export function buildVoiceBlock(profile: VoiceProfile | null): string {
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

// Short voice summary used by sermon-chat — token-cheap, just enough so the
// conversational layer knows whose voice it's protecting.
export function buildVoiceSummary(profile: VoiceProfile | null): string {
  if (!profile) return "No voice profile on file.";
  const identity = formatProfileValue(profile.core_identity).slice(0, 400);
  const tone = formatProfileValue(profile.tone_profile).slice(0, 300);
  return `IDENTITY: ${identity}\nTONE: ${tone}`;
}

// ─── CORRECTIONS BLOCK ───────────────────────────────────────────────────────

export interface CorrectionRow {
  correction_text?: string | null;
  preferred_pattern?: string | null;
}

export function buildCorrectionBlock(rows: CorrectionRow[] | null): string {
  if (!rows?.length) return "";
  return rows
    .map(
      (c) =>
        `- AVOID: ${c.correction_text ?? ""}${
          c.preferred_pattern ? ` | PREFER: ${c.preferred_pattern}` : ""
        }`,
    )
    .join("\n");
}

// ─── KB LOADER ───────────────────────────────────────────────────────────────

export interface KbEntry {
  title: string;
  content: string | null;
  scripture_refs?: unknown;
  tone?: unknown;
  format?: unknown;
}

async function generateEmbedding(
  openaiKey: string,
  text: string,
): Promise<number[] | null> {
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

export async function loadKbSermons(
  supabase: SupabaseClient,
  openaiKey: string,
  userId: string,
  query: string,
  limit = 5,
): Promise<KbEntry[]> {
  if (openaiKey) {
    const embedding = await generateEmbedding(openaiKey, query);
    if (embedding) {
      try {
        const { data, error } = await supabase.rpc("match_knowledge_base", {
          query_embedding: JSON.stringify(embedding),
          match_threshold: 0.25,
          match_count: limit,
          p_user_id: userId,
        });
        if (!error && data && (data as KbEntry[]).length > 0) {
          return data as KbEntry[];
        }
      } catch (e) {
        console.warn("KB semantic search failed, falling back:", e);
      }
    }
  }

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
    .slice(0, limit);
}

export function buildSermonExamples(sermons: KbEntry[]): string {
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

// ─── CLAUDE CALL HELPER ──────────────────────────────────────────────────────

const ANTHROPIC_API_URL = "https://api.anthropic.com/v1/messages";
const ANTHROPIC_VERSION = "2023-06-01";
export const MODEL_DEEP = "claude-sonnet-4-6";
export const MODEL_FAST = "claude-haiku-4-5-20251001";

export interface ClaudeCallOptions {
  timeoutMs?: number;
  label?: string;
  model?: string;
  tools?: unknown[];
  toolChoice?: unknown;
  messages?: { role: string; content: unknown }[];
}

export async function callClaude(
  apiKey: string,
  system: string,
  userOrMessages: string | { role: string; content: unknown }[],
  maxTokens: number,
  options: ClaudeCallOptions = {},
): Promise<{ content: Array<{ type: string; text?: string; name?: string; input?: unknown; id?: string }>; stop_reason?: string; usage?: unknown }> {
  const { timeoutMs, label, model, tools, toolChoice } = options;
  const controller = new AbortController();
  const timer = timeoutMs ? setTimeout(() => controller.abort(), timeoutMs) : null;

  const messages = typeof userOrMessages === "string"
    ? [{ role: "user", content: userOrMessages }]
    : userOrMessages;

  try {
    const body: Record<string, unknown> = {
      model: model ?? MODEL_DEEP,
      max_tokens: maxTokens,
      system,
      messages,
    };
    if (tools) body.tools = tools;
    if (toolChoice) body.tool_choice = toolChoice;

    const resp = await fetch(ANTHROPIC_API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": ANTHROPIC_VERSION,
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    if (!resp.ok) {
      const err = await resp.json().catch(() => ({}));
      throw new Error(
        `Claude API error ${resp.status}: ${JSON.stringify(err?.error ?? err)}`,
      );
    }
    const data = await resp.json();
    if (label && data.usage) {
      console.log(
        `[${label}] output_tokens: ${data.usage.output_tokens} / ${maxTokens} max (input: ${data.usage.input_tokens})`,
      );
    }
    return data;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

// Convenience wrapper that returns just the joined text content.
export async function callClaudeText(
  apiKey: string,
  system: string,
  user: string,
  maxTokens: number,
  options: ClaudeCallOptions = {},
): Promise<string> {
  const data = await callClaude(apiKey, system, user, maxTokens, options);
  return (data.content ?? [])
    .map((b) => (b.type === "text" ? (b.text ?? "") : ""))
    .join("");
}
