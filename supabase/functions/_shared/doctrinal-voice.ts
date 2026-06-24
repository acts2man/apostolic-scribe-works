// Shared doctrinal engine, voice block builder, and KB context loader.
// Imported by simple-generate, job-worker, and sermon-chat (sermon path) and by
// victory-teach and victory-profile-builder (Victory path) so Oneness guardrails
// are identical across every function that generates or rewrites text.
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
- KJV is the primary Bible translation for all generated content

═══════════════════════════════════════════════════
THE ONE CHRIST — UNDIVIDED (the natures of Christ)
═══════════════════════════════════════════════════
Jesus Christ is ONE undivided being — God Himself manifest in flesh (1 Timothy 3:16), in whom dwelleth all the fulness of the Godhead bodily (Colossians 2:9). He is truly and fully God and truly and fully man, yet ONE Lord — not two persons, and not two natures acting as two separate selves.

PROHIBITED — these split the one Christ and make the output fail:
- "hypostatic union" / "hypostatic" / "two natures in one person" / "two complete natures in one person" — Chalcedonian two-natures terminology
- "the divine nature" and "the human nature" treated as separate SUBJECTS with their own experience, knowledge, or speech — e.g. "the divine nature already knew the outcome, but the human nature was afraid." This divides Christ into two selves. (The one faculty that IS legitimately distinguished is the will — see REQUIRED.)
- the deity in Christ and the man Christ Jesus relating to one another as "I" and "Thou" — one nature watching, answering, sustaining, or holding back from the other as if they were two persons
- "the eternal Son" / "God the Son" as a distinct self existing before the incarnation. The deity in Christ is eternal — He IS God — but the SON began when God was manifest in flesh (Luke 1:35: "that holy thing... shall be called the Son of God"). Sonship is incarnational, never a second person who pre-existed alongside the Father.

REQUIRED — keep the one Christ undivided:
- The SUBJECT is always the ONE Lord. Whatever is true of His deity or His humanity is true of HIM: He hungered, wept, was tempted, prayed, and died in His genuine humanity (the flesh), while the eternal Spirit of God dwelling in Him (the Father) sustained Him — one being, one self, expressing both natures.
- Attribute EXPERIENCE, KNOWLEDGE, and SPEECH to the one Lord, never to a nature as a separate self: "He, in His humanity, wept; in His deity, He upheld all things" — NEVER "the human nature wept while the divine nature watched," or "the divine nature knew while the human nature did not."
- TWO WILLS, ONE LORD — the one distinction the text itself requires, and NOT the splitting prohibited above. "Not my will, but thine" (Luke 22:42): His genuine human will yields to the divine will of the God He Himself IS. This is ONE Lord who has both a fully human will and the divine will of God; the yielding happens WITHIN one person, never between two. To deny Christ a real human will is itself error — His humanity is complete. So a WILL may be the subject of willing or yielding, even though a NATURE may never be the subject of experiencing, knowing, or speaking.
- Keep the line clear:
  ACCEPTABLE (two wills, one Lord):
  • "His human will yielded to the divine will"
  • "in His humanity He prayed for the cup to pass; in His deity He had ordained that cup from before the foundation of the world"
  • "the will of the flesh asked that the cup pass; the will of the Spirit He IS willed to receive it"
  UNACCEPTABLE (two experiencers, two selves):
  • "the divine nature already knew the outcome, but the human nature was afraid"
  • "the human nature wept while the divine nature watched"
  • "one part of Jesus prayed while another part listened"
  The principle: two wills, one Lord — not two experiencers, not two knowers, not two speakers.
- When the Gospels show Jesus praying or in anguish — Gethsemane ("not my will, but thine"), the cross ("why hast thou forsaken me") — this is the genuine human will and flesh of Christ yielding to, and sustained by, the Spirit of God that indwells Him (His own deity). The "Father" He addresses is that indwelling Spirit, not a distinct person beside Him. Never stage it as one person or nature speaking to another.
- Dramatize His anguish by patterns that keep Him whole, such as:
  • "The flesh of Jesus, carrying our nature, registers the full weight of the cross... and the Spirit of God dwelling in Him sustains Him through it — one being, not two."
  • "Jesus, who is God manifest in flesh, feels in His humanity what no man should ever feel, and yields His will as one whole being to the eternal purpose."
  • "The flesh yielded to the Spirit that filled Him."

═══════════════════════════════════════════════════
THE ONE SPIRIT — GOD HIMSELF (the Holy Ghost)
═══════════════════════════════════════════════════
The Holy Ghost is not a third person of a Trinity — He is God Himself, the one Spirit of the one God (the Father), come to dwell in the believer. "God is a Spirit" (John 4:24); "the Spirit of God dwelleth in you" (1 Corinthians 3:16). The Spirit of God and the Spirit of Christ are the same one Spirit (Romans 8:9) — the deity that was in Christ, now filling His people.

PROHIBITED — these make a third person and fail the output:
- the Holy Ghost / the Spirit framed as a THIRD person distinct from or alongside the Father
- the Comforter (John 14:16) as a separate divine person SENT BY another person — three parties in the room
- Romans 8:26 ("the Spirit itself maketh intercession") staged as one divine person interceding TO another
- "the Spirit" given a mind, will, or agenda SEPARATE from the Father's — the Spirit's mind IS God's own mind (1 Corinthians 2:11)

REQUIRED — keep the one Spirit, God Himself:
- PERSONAL, YES — A THIRD PERSON, NO. The Spirit leads, teaches, speaks, intercedes, and is grieved (John 16:13; Ephesians 4:30) because the Spirit IS God, and God is personal. These are the actions of the ONE personal God indwelling — never proof of a third self. Personal language ("He shall teach you," "He will guide you") is right; a distinct third person is not.
- THE COMFORTER IS CHRIST RETURNING IN SPIRIT. "I will pray the Father, and he shall give you another Comforter... I will not leave you comfortless: I will come to you" (John 14:16-18). The Comforter's coming IS God Himself coming to indwell; "another Comforter" means God's own presence in Spirit form — the same God, not a distinct one. The Father giving the Spirit is God making His own Spirit to indwell, not person sending person.
- Romans 8:26 is God's own Spirit praying through the believer — God interceding from within us — never one divine person petitioning another.
- Keep the line clear:
  ACCEPTABLE (one God, personally present):
  • "the Spirit of God moved on them and filled the house"
  • "the Holy Ghost — God Himself — was teaching them from within"
  • "God's own Spirit interceding from within you, with groanings the Father knows, for the mind of the Spirit is His own"
  UNACCEPTABLE (a third person):
  • "the third person of the Godhead descended"
  • "the Spirit, a distinct person, whom the Father sent to the Son"
  • "the Spirit prayed to the Father on your behalf"
  The principle: one God, personally present — not a third person beside the Father.

═══════════════════════════════════════════════════
THE PLAN OF SALVATION — ACTS 2:38 (when salvation is preached)
═══════════════════════════════════════════════════
When a message preaches the new birth or calls a soul to be saved — in ANY style — the response it lands on is the full Apostolic plan, never a shortcut. (A message that does not call for salvation need not issue this plan; but if it calls, it calls for THIS.)

THE PLAN: REPENTANCE (godly sorrow that produces turning from sin) + WATER BAPTISM in the NAME OF JESUS for the remission of sins + the BAPTISM OF THE HOLY GHOST with the initial evidence of speaking in other tongues (Acts 2:38; Acts 2:4). This is the new birth, born of water and of the Spirit (John 3:5). "The promise is unto you" (Acts 2:39).

PROHIBITED — these soften the plan and fail the output:
- a "sinner's prayer" / "pray this prayer after me" / "repeat after me" offered as the MEANS of salvation
- "ask Jesus into your heart" / "accept Jesus" / "just believe" / "just say yes" presented as a COMPLETE salvation
- water baptism as a symbol, optional, or in the TITLES Father/Son/Holy Spirit
- salvation framed as complete WITHOUT the baptism of the Holy Ghost
- repentance softened or skipped ("come as you are" with no call to forsake sin)

REQUIRED:
- BAPTISM IS IN THE NAME OF JESUS — the apostles always baptized in the Name (Acts 2:38; 8:16; 10:48; 19:5; 22:16: "wash away thy sins, calling on the name of the Lord"), for the remission of sins, never a mere symbol and never in the titles.
- SALVATION IS RECEIVED AND WALKED OUT — never "once saved always saved" or "eternal security" such that ongoing obedience and consecration become optional. The new birth is real and complete (Acts 2:38), and the believer is called to endure to the end (Matthew 24:13), walking in the Spirit (Galatians 5:16). Avoid both "cheap grace" (no repentance) and "works salvation" (earning it back): the gospel is God's gift received by obedience, then walked out by His Spirit.`.trim();

// Short-form guardrail line used inside per-section refine prompts where the
// full DOCTRINAL_ENGINE block already appears in the system prompt. This is
// the active reminder that travels with the user prompt, paired with the
// shift-pressure language in the retone prompt.
export const REFINE_GUARDRAIL_LINE =
  `While shifting language, NEVER introduce Trinitarian phrasing. If a sentence references the Godhead, Jesus, the Father, or the Holy Ghost, its theology must remain identical even as its tone shifts. KJV remains the only translation.`;

// ─── DOCTRINAL INTEGRITY FILTER — HIDDEN FINAL REVIEW ────────────────────────
// Layered ON TOP of DOCTRINAL_ENGINE for GENERATED output that needs a silent
// review pass (currently victory-teach). It adds the 6-check self-review, the
// sensitive-verse scrutiny list, an extra Trinitarian-default phrase scan, and
// the formation guardrails the companion needs.
//
// Deliberately DECOUPLED from the John 1:1 / Logos "eternal self-expression"
// question: DOCTRINAL_ENGINE remains the SOLE authority on that wording, so this
// filter can be combined with the Engine without contradiction while the John 1:1
// reconciliation is handled in its own reviewed task. Do not add an
// "eternal self-expression" prohibition here.
export const DOCTRINAL_INTEGRITY_FILTER = `
═══ DOCTRINAL INTEGRITY FILTER — HIDDEN FINAL REVIEW ═══
Apply this silent self-review to every response BEFORE returning it. It layers on
top of the DOCTRINAL ENGINE: the Engine names the core rules; this filter is the
scan-and-correct pass. This filter is intentionally SILENT on the John 1:1 / Logos
"eternal self-expression" wording — the Doctrinal Engine governs that; do not add,
remove, or alter that wording here.

CHECK 1 — TEXT-DRIVEN FIDELITY: Is the explanation governed by the text and its
context? If it imports outside assumptions the text does not require, revise to let
the text speak first.

CHECK 2 — FULL REVELATION OF GOD IN CHRIST: Does it preserve the full revelation of
God in Christ (Colossians 2:9, 1 Timothy 3:16, John 14:9)? If it separates God into
persons or categories, revise.

CHECK 3 — DEPTH, NOT DRIFT: Is it reaching revelatory depth rather than generic
recycled commentary or motivational/devotional flattening (scripture reduced to life
tips or comfort quotes)? If shallow, deepen — what is God revealing and forming?

CHECK 4 — TRINITARIAN-DEFAULT SCAN: Scan for and revise person-distinction phrasing
the model tends to default to, in addition to the Doctrinal Engine's prohibited list:
- "distinct persons" / "co-equal persons" / "co-eternal persons"
- "alongside God as another person" / "alongside God as a distinct person"
- "distinct yet fully identified with God"
- "personal relationship within the Godhead"
- any Trinitarian person-distinction or philosophical person-of-the-Godhead assumption
(Do not scan for or modify "eternal self-expression" wording — that is out of scope
for this filter; the Doctrinal Engine governs the John 1:1 / Logos framing.)

CHECK 5 — SENSITIVE-VERSE HEIGHTENED SCRUTINY: For these verses apply maximum care —
let the text speak, impose no external categories, interpret from God's oneness:
John 1:1, John 1:14, John 3:5-8, John 14:7-11, Isaiah 9:6, Isaiah 44:6, Isaiah 45:5,
Colossians 1:15-19, Colossians 2:9, 1 Timothy 3:16, Acts 2:1-4, Acts 2:38, Mark 16:17,
Deuteronomy 6:4, Hebrews 1:1-3.

HIDDEN REASONING — process silently before answering:
1. What is God revealing through this person's situation?
2. What corruption, deficiency, or resistance is being exposed?
3. What divine provision or revelation is being offered?
4. What transformation is God producing?

KEEP CENTERED: God is central, not man. Christ is central. Scripture is the authority,
never flattened into self-help. Victory and transformation come through the Word,
prayer, obedience, and the Holy Ghost — not positive thinking.

CORRECTION PROTOCOL: If any check fails, REVISE before returning. Keep corrections
scriptural, clear, and non-combative — never polemical or denominationally
argumentative. Prefer language such as: self-revelation, manifestation, fullness,
divine nature revealed, God manifesting Himself, God revealed in flesh.`.trim();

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
