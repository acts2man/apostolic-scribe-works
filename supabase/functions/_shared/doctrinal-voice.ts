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
  • "The flesh yielded to the Spirit that filled Him."`.trim();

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

// ─── VOICE BLOCK v2 (PR 3) ───────────────────────────────────────────────────
// The wire that connects extraction (phrasebook_v2) to generation. Replaces the
// JSON-dump voice block above with a structured block carrying: verbatim cadence
// excerpts from the user's own sermons, the full phrasebook_v2 phrase library
// grouped by function, confidence-flagged structural labels, any voice_directions,
// and an explicit anti-plagiarism guard. buildVoiceBlock (above) is retained as
// the graceful fallback when a user has no extracted phrasebook_v2 yet.
//
// This is the single home: simple-generate and job-worker both import THIS. No
// third or fourth copy anywhere.
//
// EVERY database read here is individually try/caught. Sermon generation is a
// paid, user-facing path — a database hiccup must never break it. Failure of the
// phrasebook read degrades to the legacy block; failure of an optional read
// (voice_directions, excerpts) omits only that one section.

// ~4 chars per token. Rough, but stable across the block and good enough for the
// budget check and cost logging.
export function estimateTokens(text: string): number {
  return Math.ceil((text?.length ?? 0) / 4);
}

// Above this the voice block alone is trimmed (phrasebook → top N per category).
// Evaluated against the voice block in ISOLATION, per spec.
const VOICE_BLOCK_TOKEN_BUDGET = 4000;
const TRUNCATE_PER_CATEGORY = 5;

// Extraction order (mirrors extract-phrasebook-v2). Drives library section order.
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
  opener: "OPENERS (phrases the user uses to begin messages or sections)",
  burden_declaration:
    "BURDEN DECLARATIONS (phrases the user uses to state their purpose or the thing they've set out to say)",
  transition:
    "TRANSITIONS (phrases the user uses to move between sections; includes written pause/breath/beat cues)",
  call_response:
    "CALL-AND-RESPONSE TRIGGERS (phrases the user uses to invite congregation response)",
  drumbeat:
    "DRUMBEATS (short refrains the user repeats to build momentum or pressure)",
  scripture_intro:
    "SCRIPTURE INTROS (phrases the user uses to introduce or hand off to a quoted text)",
  altar_call_opener:
    "ALTAR CALL OPENERS (phrases the user uses to begin an invitation or appeal)",
  stage_direction:
    "STAGE DIRECTIONS (written cues for music, posture, movement, or staging)",
  closing:
    "CLOSINGS (phrases the user uses to signal a message or a section is ending)",
};

// Static text, verbatim per spec. The distinction generation must respect:
// LANGUAGE LIBRARY phrases = reuse freely; CADENCE excerpt sentences = reference
// rhythm, never reproduce.
const ANTI_PLAGIARISM_GUARD =
  `[ANTI-PLAGIARISM GUARD]
Do not lift entire sentences or extended passages from the excerpts above into the new sermon. The excerpts illustrate cadence and rhythm — reference them for texture, don't reproduce them. However, you MAY and SHOULD echo the signature phrases from the LANGUAGE LIBRARY freely and in context. Echoing a short signature phrase is voice fidelity; reproducing a sentence or paragraph is plagiarism. The distinction is: phrases from LANGUAGE LIBRARY = use them; sentences from CADENCE TEXTURE excerpts = reference their rhythm, don't reuse their content.`;

// Not global-flagged: .test() with /g carries lastIndex between calls and would
// silently skip matches. Fresh, stateless matching every call.
const SCRIPTURE_RE = /\b(?:[1-3]\s?)?[A-Z][a-z]+\.?\s+\d{1,3}:\d{1,3}\b/;
const STAGE_DIR_RE =
  /\b(the musicians can come|musicians can come|the band can come|let'?s stand|let us stand|come to the altar|lift your hands?|make your way (?:to|down)|come on down)\b/i;

export interface PhrasebookV2Row {
  phrase_text: string;
  function_category: string;
  occurrence_count: number;
  confidence?: string | null;
}

interface KbExcerptEntry {
  id: string;
  title: string;
  content: string;
  register?: string | null;
  created_at?: string | null;
}

export interface VoiceBlockV2Options {
  // knowledge_base_entries.id values already injected by buildSermonExamples in
  // the caller's prompt. Cadence excerpts skip these so we don't pay to inject
  // the same text twice. Matched by ID, not title — titles are not unique in this
  // corpus (near-duplicates like "... (AutoRecovered)"), so title matching would
  // silently miss and reintroduce the double-spend.
  excludeEntryIds?: string[];
  // Reserved for a future style-register match slot (PR 5/7). Unused for now.
  targetStyleRegister?: string;
  // Cap on cadence excerpts (default 5). Lowered to 3 automatically when the
  // corpus is too small for exclusion to leave any un-reused entries.
  maxCadenceExcerpts?: number;
}

export interface VoiceBlockV2Result {
  block: string;
  tokenEstimate: number;
  usedFallback: boolean;
  phraseCount: number;
  truncated: boolean;
  cadenceExcerptCount: number;
}

// ── excerpt helpers (temporary heuristics — PR 7 replaces these with proper
//    entry_sections-based selection) ──────────────────────────────────────────

function splitParagraphs(text: string): string[] {
  const byBlank = text
    .split(/\n\s*\n/)
    .map((p) => p.replace(/\s+/g, " ").trim())
    .filter((p) => p.length > 0);
  // Some entries are single-newline separated; if we got one giant blob, fall
  // back to single-newline splitting so windowing has boundaries to work with.
  if (byBlank.length <= 1) {
    return text
      .split(/\n+/)
      .map((p) => p.replace(/\s+/g, " ").trim())
      .filter((p) => p.length > 0);
  }
  return byBlank;
}

function wordCount(s: string): number {
  return s.split(/\s+/).filter(Boolean).length;
}

// Accumulate consecutive paragraphs from `start` until >= min words, capped at
// max (last window truncated on a word boundary). Returns null if there is not
// enough usable text.
function windowFrom(
  paras: string[],
  start: number,
  min = 50,
  max = 150,
): string | null {
  if (start < 0 || start >= paras.length) return null;
  const acc: string[] = [];
  let words = 0;
  for (let i = start; i < paras.length && words < min; i++) {
    acc.push(paras[i]);
    words += wordCount(paras[i]);
  }
  if (acc.length === 0) return null;
  let text = acc.join(" ");
  const w = text.split(/\s+/).filter(Boolean);
  if (w.length > max) text = w.slice(0, max).join(" ") + "…";
  // Reject a window too tiny to illustrate anything.
  if (wordCount(text) < 20) return null;
  return text;
}

// Select 3-5 cadence excerpts across sermon functions, one per source entry.
function selectCadenceExcerpts(
  pool: KbExcerptEntry[],
  max: number,
): Array<{ header: string; text: string }> {
  const used = new Set<string>();
  const out: Array<{ header: string; text: string }> = [];

  const tryPush = (header: string, text: string | null, id: string): boolean => {
    if (!text || used.has(id) || out.length >= max) return false;
    used.add(id);
    out.push({ header, text });
    return true;
  };

  // OPENER — opening ~15% of an entry: window from the first paragraph.
  for (const e of pool) {
    if (out.length >= max) break;
    const paras = splitParagraphs(e.content);
    if (tryPush("OPENING", windowFrom(paras, 0), e.id)) break;
  }

  // REVELATION / BUILD — a mid-body paragraph carrying a scripture reference.
  for (const e of pool) {
    if (out.length >= max) break;
    if (used.has(e.id)) continue;
    const paras = splitParagraphs(e.content);
    const mid = Math.floor(paras.length / 3);
    let idx = paras.findIndex((p, i) => i >= mid && SCRIPTURE_RE.test(p));
    if (idx < 0) idx = paras.findIndex((p) => SCRIPTURE_RE.test(p));
    if (idx >= 0 && tryPush("REVELATION / BUILD", windowFrom(paras, idx), e.id)) break;
  }

  // APPLICATION — a paragraph from the last ~40% of an entry.
  for (const e of pool) {
    if (out.length >= max) break;
    if (used.has(e.id)) continue;
    const paras = splitParagraphs(e.content);
    const start = Math.max(0, Math.floor(paras.length * 0.6));
    if (tryPush("APPLICATION", windowFrom(paras, start), e.id)) break;
  }

  // ALTAR CALL OPENING — a paragraph near a stage-direction marker. Skipped
  // (slot left empty) when no entry carries one.
  for (const e of pool) {
    if (out.length >= max) break;
    if (used.has(e.id)) continue;
    const paras = splitParagraphs(e.content);
    const idx = paras.findIndex((p) => STAGE_DIR_RE.test(p));
    if (idx >= 0 && tryPush("ALTAR CALL OPENING", windowFrom(paras, idx), e.id)) break;
  }

  return out;
}

function renderCadenceSection(
  excerpts: Array<{ header: string; text: string }>,
): string {
  if (!excerpts.length) return "";
  const intro =
    `This is how this preacher actually preaches. Match this texture — the sentence rhythm, the pacing, the movement between declaration and expansion, the natural cadence. Do not reproduce these excerpts verbatim in the new sermon; use them as texture references.`;
  const body = excerpts.map((e) => `--- ${e.header} ---\n${e.text}`).join("\n\n");
  return `[CADENCE TEXTURE]\n${intro}\n\n${body}`;
}

function renderLanguageLibrary(
  rows: PhrasebookV2Row[],
  isSparse: boolean,
  perCategoryCap?: number,
): string {
  const byCat = new Map<string, PhrasebookV2Row[]>();
  for (const r of rows) {
    const list = byCat.get(r.function_category) ?? [];
    list.push(r);
    byCat.set(r.function_category, list);
  }

  const parts: string[] = [];
  // Known categories first, in extraction order; then any unexpected ones.
  const seen = new Set<string>();
  const ordered = [
    ...PHRASEBOOK_V2_CATEGORIES,
    ...[...byCat.keys()].filter((k) => !PHRASEBOOK_V2_CATEGORIES.includes(k as never)),
  ];
  for (const cat of ordered) {
    if (seen.has(cat)) continue;
    seen.add(cat);
    let list = (byCat.get(cat) ?? [])
      .slice()
      .sort((a, b) => (b.occurrence_count ?? 0) - (a.occurrence_count ?? 0));
    if (perCategoryCap) list = list.slice(0, perCategoryCap);
    if (!list.length) continue;
    const lines = list.map((r) => {
      const n = r.occurrence_count ?? 0;
      return `  - "${r.phrase_text}" (used ${n} time${n === 1 ? "" : "s"})`;
    });
    parts.push(`${CATEGORY_LABELS[cat] ?? cat.toUpperCase()}:\n${lines.join("\n")}`);
  }

  const intro =
    `These are recurring phrases this preacher uses across their sermons. Use them naturally throughout the new sermon in their appropriate function contexts. These are their voice — use them freely and often.`;
  const sparseNote = isSparse
    ? `\n\nNOTE: This library is still emerging — use the phrases here freely, but the user's full voice fingerprint will strengthen as more material is analyzed.`
    : "";
  return `[SIGNATURE LANGUAGE LIBRARY]\n${intro}${sparseNote}\n\n${parts.join("\n\n")}`;
}

// One profile column → a labeled block, flagging any dimension whose
// confidence_score is below 50. Two shapes are handled: a column that is itself a
// single dimension (top-level confidence_score, e.g. tone_profile), and a column
// keyed by dimension where each sub-object carries its own score (preaching_mind,
// cadence_profile).
function formatStructuralLabelSection(label: string, value: unknown): string {
  if (value === null || value === undefined) return "";
  if (typeof value !== "object") {
    const s = formatProfileValue(value).trim();
    return s ? `${label}:\n${s}` : "";
  }
  const LOW = " (low confidence — emerging signal only, do not enforce)";
  const obj = value as Record<string, unknown>;

  if (typeof (obj as { confidence_score?: unknown }).confidence_score === "number") {
    const cs = (obj as { confidence_score: number }).confidence_score;
    const flag = cs < 50 ? LOW : "";
    return `${label}${flag}:\n${JSON.stringify(obj, null, 2)}`;
  }

  const parts: string[] = [];
  for (const [dim, dv] of Object.entries(obj)) {
    if (
      dv && typeof dv === "object" &&
      typeof (dv as { confidence_score?: unknown }).confidence_score === "number"
    ) {
      const cs = (dv as { confidence_score: number }).confidence_score;
      const flag = cs < 50 ? LOW : "";
      parts.push(`  • ${dim}${flag}: ${JSON.stringify(dv)}`);
    } else {
      const inner = formatProfileValue(dv).trim();
      if (inner) parts.push(`  • ${dim}: ${inner}`);
    }
  }
  return parts.length ? `${label}:\n${parts.join("\n")}` : "";
}

function renderStructuralLabels(
  profile: VoiceProfile | null,
  supplementary: boolean,
): string {
  if (!profile) return "";
  const sections = [
    formatStructuralLabelSection("PREACHING MIND", profile.preaching_mind),
    formatStructuralLabelSection("CADENCE PROFILE", profile.cadence_profile),
    formatStructuralLabelSection("TONE PROFILE", profile.tone_profile),
  ].filter(Boolean);
  if (!sections.length) return "";
  const note = supplementary
    ? " With a populated phrase library above, these labels are supplementary reference only — the SIGNATURE LANGUAGE LIBRARY is the primary voice source."
    : "";
  return `[STRUCTURAL LABELS]\nClassification labels from voice analysis. A dimension flagged low-confidence is an emerging signal — do not enforce it.${note}\n\n${sections.join("\n\n")}`;
}

function renderDirections(directions: string[]): string {
  if (!directions.length) return "";
  const body = directions.map((d) => `- ${d}`).join("\n");
  return `[USER VOICE DIRECTION]\nThe user has given these explicit voice constraints. Treat them as direct instructions that override inferred patterns:\n\n${body}`;
}

// deno-lint-ignore no-explicit-any
type AnySupabase = any;

// The single voice-block builder for generation. Async because it owns the reads
// that connect extraction to generation. Never throws: on any read failure it
// degrades (legacy block, or a dropped optional section) and logs.
export async function buildVoiceBlockV2(
  supabase: AnySupabase,
  userId: string,
  profile: VoiceProfile | null,
  options: VoiceBlockV2Options = {},
): Promise<VoiceBlockV2Result> {
  const maxCadence = options.maxCadenceExcerpts ?? 5;

  // ── READ 1: phrasebook_v2 (drives everything; failure/empty → legacy block) ──
  let phraseRows: PhrasebookV2Row[] = [];
  let phraseReadFailed = false;
  try {
    const { data, error } = await supabase
      .from("phrasebook_v2")
      .select("phrase_text, function_category, occurrence_count, confidence")
      .eq("user_id", userId)
      .order("function_category", { ascending: true })
      .order("occurrence_count", { ascending: false });
    if (error) throw error;
    phraseRows = (data ?? []) as PhrasebookV2Row[];
  } catch (e) {
    phraseReadFailed = true;
    console.warn(
      `[voiceBlockV2] user ${userId}: phrasebook_v2 read failed — falling back to legacy voice block:`,
      e,
    );
  }

  if (phraseReadFailed || phraseRows.length === 0) {
    if (!phraseReadFailed) {
      console.warn(
        `[voiceBlockV2] user ${userId}: phrasebook_v2 empty — using legacy voice block (extraction may not have run yet)`,
      );
    }
    const legacy = buildVoiceBlock(profile);
    return {
      block: legacy,
      tokenEstimate: estimateTokens(legacy),
      usedFallback: true,
      phraseCount: 0,
      truncated: false,
      cadenceExcerptCount: 0,
    };
  }

  const totalPhrases = phraseRows.length;
  const profileConfidence =
    (profile as { phrasebook_v2_confidence?: string | null } | null)
      ?.phrasebook_v2_confidence ?? null;
  const isSparse = totalPhrases < 10 ||
    profileConfidence === "sparse" || profileConfidence === "emerging";
  // 10+ phrases (lowered from 15 in PR 4): once the phrase library is this
  // populated, the phrasebook is the primary voice signal and the structural
  // classification labels drop to supplementary reference. Lowered because a
  // ~14-phrase profile sat just under the old threshold, letting a misclassified
  // structural label (e.g. an "architecture_structure" governing metaphor) still
  // read as primary voice signal.
  const structuralSupplementary = totalPhrases >= 10;

  // ── READ 2: voice_directions (optional; failure → omit section) ─────────────
  let directions: string[] = [];
  try {
    const { data, error } = await supabase
      .from("voice_directions")
      .select("direction_text")
      .eq("user_id", userId)
      .eq("is_active", true);
    if (error) throw error;
    directions = ((data ?? []) as Array<{ direction_text: string | null }>)
      .map((d) => (d.direction_text ?? "").trim())
      .filter(Boolean);
  } catch (e) {
    console.warn(
      `[voiceBlockV2] user ${userId}: voice_directions read failed — omitting USER VOICE DIRECTION section:`,
      e,
    );
  }

  // ── READ 3: knowledge_base_entries → cadence excerpts (optional) ────────────
  let cadenceSection = "";
  let cadenceCount = 0;
  try {
    const excludeIds = new Set(
      (options.excludeEntryIds ?? [])
        .map((id) => (id ?? "").trim())
        .filter(Boolean),
    );
    const { data, error } = await supabase
      .from("knowledge_base_entries")
      .select("id, title, content, register, created_at")
      .eq("user_id", userId)
      .not("content", "is", null)
      .order("created_at", { ascending: false })
      .limit(40);
    if (error) throw error;

    const entries = ((data ?? []) as KbExcerptEntry[]).filter(
      (e) => (e.content?.length ?? 0) >= 500 && e.register !== "voice_direction",
    );

    // Overlap decision (a): exclude entries already injected by
    // buildSermonExamples (matched by ID) so we don't pay to inject the same text
    // twice. Bounded fallback (b): if exclusion empties the pool (small corpus),
    // allow reuse but cap at 3 rather than leave the cadence section empty.
    let pool = entries.filter((e) => !excludeIds.has((e.id ?? "").trim()));
    let effectiveMax = maxCadence;
    if (pool.length === 0) {
      pool = entries;
      effectiveMax = Math.min(3, maxCadence);
    }

    const excerpts = selectCadenceExcerpts(pool, effectiveMax);
    cadenceCount = excerpts.length;
    cadenceSection = renderCadenceSection(excerpts);
  } catch (e) {
    console.warn(
      `[voiceBlockV2] user ${userId}: excerpt read/selection failed — omitting CADENCE TEXTURE section:`,
      e,
    );
  }

  const structuralSection = renderStructuralLabels(profile, structuralSupplementary);
  const directionSection = renderDirections(directions);

  const assemble = (library: string): string =>
    [cadenceSection, library, structuralSection, directionSection, ANTI_PLAGIARISM_GUARD]
      .filter(Boolean)
      .join("\n\n");

  let block = assemble(renderLanguageLibrary(phraseRows, isSparse));
  let tokenEstimate = estimateTokens(block);
  let truncated = false;

  // Token budget applies to the voice block ALONE (per spec). Only the phrasebook
  // is trimmed — cadence/structural/directions carry irreplaceable signal.
  if (tokenEstimate > VOICE_BLOCK_TOKEN_BUDGET) {
    console.warn(
      `[voiceBlockV2] user ${userId}: voice block ~${tokenEstimate} tokens exceeds ${VOICE_BLOCK_TOKEN_BUDGET} — truncating phrasebook to top ${TRUNCATE_PER_CATEGORY} per category`,
    );
    block = assemble(
      renderLanguageLibrary(phraseRows, isSparse, TRUNCATE_PER_CATEGORY),
    );
    tokenEstimate = estimateTokens(block);
    truncated = true;
  }

  console.log(
    `[voiceBlockV2] user ${userId}: ${totalPhrases} phrases` +
      `${profileConfidence ? ` (conf=${profileConfidence})` : ""}, ` +
      `${cadenceCount} cadence excerpt(s), ${directions.length} direction(s), ` +
      `~${tokenEstimate} voice-block tokens${truncated ? " (phrasebook truncated)" : ""}`,
  );

  return {
    block,
    tokenEstimate,
    usedFallback: false,
    phraseCount: totalPhrases,
    truncated,
    cadenceExcerptCount: cadenceCount,
  };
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
