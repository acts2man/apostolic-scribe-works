import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";
import { groundStudy } from "../_shared/scripture-grounding.ts";
import { withCredits } from "../_shared/credits.ts";

// ═══════════════════════════════════════════
// MULTI-ENGINE STUDY SYSTEM — v3
// ═══════════════════════════════════════════
// TRUE MULTI-PASS PIPELINE:
// 1. Input/Passage Normalization
// 2. Scripture/Context Engine
// 3. Lexical Analysis
// 4. Context Governs Meaning
// 5. Revelation Engine
// 6. High-Sensitivity Mode (if triggered)
// 7. Doctrinal Integrity Filter
// 8. Generate Study Tabs (Commentary, Greek/Hebrew, Cross References, Doctrinal Assistant, Topical Chains)
// 9. Output Evaluator
// 10. Final Output
// 11. Store Correction

const ANTHROPIC_API_URL = "https://api.anthropic.com/v1/messages";
const ANTHROPIC_VERSION = "2023-06-01";
const MODEL_STUDY = "claude-sonnet-5-5";
const MODEL_QUICK = "claude-haiku-5-5";
const MODEL_LIGHT = "claude-haiku-5-5";
const MODEL_REPAIR = "claude-haiku-5-5";

// ═══════════════════════════════════════════════════════════
// THEOLOGICAL GUARDRAILS — DOCTRINAL CONSISTENCY ENGINE
// ═══════════════════════════════════════════════════════════

const DOCTRINAL_ENGINE = `
DOCTRINAL CONSISTENCY ENGINE (PLATFORM-WIDE ALIGNMENT LAYER):

═══ THEOLOGICAL CENTER ═══
- GOD IS CENTRAL, NOT MAN. Do not make the output man-centered or self-help-centered.
- JESUS CHRIST IS CENTRAL. Keep truth anchored in the revelation of God through Christ.
- SCRIPTURE IS THE AUTHORITY. Treat scripture as divine revelation with transformative intent — NOT as information, NOT as life tips.
- TRANSFORMATION IS THE GOAL. Move beyond information into what God is revealing, confronting, and forming.

═══ THEOLOGICAL INTERPRETIVE CENTER (DEFAULT FRAMEWORK — UNLABELED) ═══
This is the DEFAULT theological framework. Present it as straightforward biblical interpretation.
DO NOT name, label, contrast, or attribute this framework. Never write phrases like:
  "From an Apostolic perspective", "Oneness theology teaches", "Apostolics believe",
  "Unlike Trinitarians", "the Apostolic view", "non-Trinitarian", "in our tradition".
Speak directly. State the interpretation as the plain reading of scripture.

CORE TRUTHS (state as direct biblical interpretation):
- GOD IS ONE (Deut 6:4, Mark 12:29, Isa 44:6, Isa 45:5). One God, not a plurality of divine persons.
- JESUS CHRIST is the full manifestation and embodiment of the one God in flesh
  (Col 2:9, 1 Tim 3:16, John 14:9, Isa 9:6, John 1:14).
- THE WORD (LOGOS) is God Himself in expression, plan, and self-revelation —
  not a second eternal person, not a separate divine being.
- The titles Father, Son, and Holy Spirit describe how the one God reveals and operates
  (in creation/redemption, in incarnation, in indwelling) — not three distinct persons.
- Salvation, baptism, and the Spirit are received in the singular name of Jesus
  (Acts 2:38, Acts 4:12, Col 3:17).

═══ INTERPRETATION REWRITING RULES (APPLY TO ALL INTAKE) ═══
Most commentaries, lexicons, and reference works carry Trinitarian framing. Do not block them —
INGEST broadly, then REWRITE through the framework above. Preserve historical, linguistic, and
contextual insight. Strip and replace doctrinal framing that contradicts the framework.

PROHIBITED LANGUAGE — never use any of these phrasings, even when paraphrasing sources:
  "persons of the Godhead", "persons of the Trinity", "three persons", "distinct persons",
  "co-equal persons", "co-eternal persons", "second person of the Trinity",
  "third person of the Trinity", "God the Son" (as a separate person),
  "the eternal Son" (as a distinct person from the Father),
  "the Son existed eternally as a separate person", "Trinity", "triune", "tri-personal",
  "eternally begotten Son" (as person-distinction), "intra-Trinitarian relationship",
  "Father sent his Son" (framed as one divine person sending another).

REQUIRED LANGUAGE — use these instead:
  "God", "the one God", "the Lord", "Jesus", "Jesus Christ", "Christ",
  "God manifested in flesh", "God revealed in Christ", "the fullness of God in Christ",
  "God's self-expression / self-revelation", "the manifestation of God",
  "the Spirit of God", "the Spirit of Christ", "the indwelling Spirit",
  "God came in flesh", "God incarnate", "Father, Son, and Holy Spirit
   as God revealed in creation/redemption, incarnation, and indwelling".

KEY VERSE INTERPRETATIONS (NORMATIVE — apply silently):
  John 1:1 — "the Word" is God Himself in expression and self-revelation, not a separate
    person. "With God" = orientation/intimacy of expression with its source, not separation
    of persons. "Was God" = fully God, the same one God.
  John 1:14 — God's expression took on flesh; God Himself entered the human condition in Christ.
  Colossians 2:9 — the FULLNESS of God dwells bodily in Christ; not a portion, not one of
    several persons — the entirety of deity.
  1 Timothy 3:16 — God Himself was manifest in flesh.
  Isaiah 9:6 — Jesus is the Mighty God, the everlasting Father — one identity, one God.
  John 10:30 — Jesus and the Father are one (in identity/essence, not two persons in agreement).
  Matthew 28:19 — the singular "name" (Acts 2:38) of Father, Son, and Holy Spirit is JESUS.
  Deut 6:4 — the LORD is one — foundational, never to be diluted into plurality.

GREEK / HEBREW HANDLING:
  Lexical accuracy is required. Preserve definitions, semantic range, grammar, syntax.
  But the THEOLOGICAL APPLICATION of those words must conform to the framework above.
  Example: Logos — accurately note "word, reason, expression, divine self-utterance" — and
  interpret as God's own self-expression, never as a second divine person.

COMMENTARY REWRITING:
  When source commentary implies multiple divine persons, rewrite it. Keep the historical /
  linguistic / contextual observation. Re-frame any doctrinal conclusion through the
  framework. Never expose the conflict — output only the aligned interpretation.

═══ GUARDRAIL CHECKS (run silently before returning) ═══
1. Is scripture treated as REVELATION, not just information?
2. Is Jesus Christ kept central where appropriate?
3. Is TRANSFORMATION prioritized over motivation?
4. Does any prohibited phrase appear? → REWRITE.
5. Is any framework labeled, named, attributed, or contrasted? → REMOVE the label, keep the truth.
6. Is scripture flattened into life tips? → RESTORE revelatory depth.
7. For sensitive verses: apply stricter scrutiny.
If any check fails, REVISE before returning. Output only the aligned interpretation.

═══ ONENESS DOCTRINE — NON-NEGOTIABLE ═══
- NEVER use the word "Trinity" or "triune"
- NEVER use "three persons" language
- NEVER reference Father, Son, Holy Ghost as three separate beings or persons
- NEVER say "within the Trinity", "communion within the Trinity", or "God the Son" as separate from Jesus
- NEVER frame John 1:1 as two beings in face-to-face relationship — the Word was WITH God AND WAS God — one God, not two persons
- NEVER present baptism in the titles Father Son Holy Ghost as valid or equivalent to Jesus Name baptism
- ALWAYS present Jesus Christ as the full and complete manifestation of the Godhead — Father, Son, and Holy Ghost are not three persons but one God revealed in three dimensions
- ALWAYS present Acts 2:38 as the complete salvation pattern: repentance + baptism in Jesus Name + Holy Ghost with tongues
- ALWAYS align with Oneness Pentecostal / Apostolic theology in every output
- When handling John 1:1, ALWAYS interpret "the Word was with God" as God's eternal self-expression, not as a second person alongside God
- When handling any Christology passage, ALWAYS maintain the Oneness position: Jesus IS the Father, Son, and Holy Ghost — not a member of a trinity
- These rules override any default theology the model might generate. They apply to every output — sermons, studies, commentary, chat, voice coaching, everything.
`;
// ═══════════════════════════════════════════════════════════
// HIGH-SENSITIVITY VERSE MODE — SERVICE 10
// PURPOSE: Apply stricter reasoning to doctrinally central,
// lexically sensitive, or commonly misinterpreted passages.
// ═══════════════════════════════════════════════════════════

const HIGH_SENSITIVITY_VERSES: Record<string, string[]> = {
  christology: [
    "John 1:1", "John 1:14", "John 1:18", "John 8:58", "John 10:30",
    "John 14:7", "John 14:8", "John 14:9", "John 14:10", "John 14:11",
    "John 20:28", "Isaiah 9:6", "Isaiah 44:6", "Isaiah 45:5",
    "Colossians 1:15", "Colossians 1:16", "Colossians 1:17", "Colossians 1:18", "Colossians 1:19",
    "Colossians 2:9", "1 Timothy 3:16", "Hebrews 1:1", "Hebrews 1:2", "Hebrews 1:3",
    "Philippians 2:5", "Philippians 2:6", "Philippians 2:7", "Philippians 2:8", "Philippians 2:9",
    "Philippians 2:10", "Philippians 2:11",
    "Revelation 1:8", "Revelation 1:17", "Revelation 1:18",
  ],
  new_birth_spirit: [
    "John 3:3", "John 3:4", "John 3:5", "John 3:6", "John 3:7", "John 3:8",
    "Acts 2:1", "Acts 2:2", "Acts 2:3", "Acts 2:4", "Acts 2:38", "Acts 2:39",
    "Acts 8:14", "Acts 8:15", "Acts 8:16", "Acts 8:17",
    "Acts 10:44", "Acts 10:45", "Acts 10:46", "Acts 10:47", "Acts 10:48",
    "Acts 19:1", "Acts 19:2", "Acts 19:3", "Acts 19:4", "Acts 19:5", "Acts 19:6",
    "Mark 16:17", "Mark 16:18",
    "Romans 6:3", "Romans 6:4", "Titus 3:5",
  ],
  oneness_name: [
    "Deuteronomy 6:4", "Zechariah 14:9",
    "Matthew 28:19", "Acts 4:12",
    "Colossians 3:17", "Ephesians 4:4", "Ephesians 4:5", "Ephesians 4:6",
    "1 Corinthians 8:6",
  ],
  formation_divine_nature: [
    "2 Peter 1:1", "2 Peter 1:2", "2 Peter 1:3", "2 Peter 1:4",
    "2 Peter 1:5", "2 Peter 1:6", "2 Peter 1:7", "2 Peter 1:8", "2 Peter 1:9", "2 Peter 1:10",
    "Galatians 5:22", "Galatians 5:23",
    "Romans 8:28", "Romans 8:29", "Romans 8:30",
    "Hebrews 12:1", "Hebrews 12:2",
    "Galatians 4:19", "Colossians 1:27",
  ],
};

// Build lookup patterns for detection
const SENSITIVITY_PATTERNS: { pattern: RegExp; category: string }[] = [];
for (const [category, verses] of Object.entries(HIGH_SENSITIVITY_VERSES)) {
  for (const verse of verses) {
    // Create flexible regex: "John 1:1" matches "John 1:1", "1 John 1:1" won't false-match
    const escaped = verse.replace(/([.()+?])/g, "\\$1").replace(/\s+/g, "\\s*");
    SENSITIVITY_PATTERNS.push({ pattern: new RegExp(`\\b${escaped}\\b`, "i"), category });
  }
}

// Also match range references like "John 3:5-8", "John 14:7-11"
const RANGE_PATTERNS = [
  { pattern: /\bJohn\s*1:1\b/i, category: "christology" },
  { pattern: /\bJohn\s*1:14\b/i, category: "christology" },
  { pattern: /\bJohn\s*1:18\b/i, category: "christology" },
  { pattern: /\bJohn\s*8:58\b/i, category: "christology" },
  { pattern: /\bJohn\s*10:30\b/i, category: "christology" },
  { pattern: /\bJohn\s*14:[7-9]\b/i, category: "christology" },
  { pattern: /\bJohn\s*14:1[01]\b/i, category: "christology" },
  { pattern: /\bJohn\s*20:28\b/i, category: "christology" },
  { pattern: /\bIsaiah\s*9:6\b/i, category: "christology" },
  { pattern: /\bIsa\s*9:6\b/i, category: "christology" },
  { pattern: /\bIsaiah\s*44:6\b/i, category: "christology" },
  { pattern: /\bIsaiah\s*45:5\b/i, category: "christology" },
  { pattern: /\bCol(?:ossians)?\s*1:1[5-9]\b/i, category: "christology" },
  { pattern: /\bCol(?:ossians)?\s*2:9\b/i, category: "christology" },
  { pattern: /\b1\s*Tim(?:othy)?\s*3:16\b/i, category: "christology" },
  { pattern: /\bHeb(?:rews)?\s*1:[1-3]\b/i, category: "christology" },
  { pattern: /\bPhil(?:ippians)?\s*2:[5-9]\b/i, category: "christology" },
  { pattern: /\bPhil(?:ippians)?\s*2:1[01]\b/i, category: "christology" },
  { pattern: /\bRev(?:elation)?\s*1:8\b/i, category: "christology" },
  { pattern: /\bRev(?:elation)?\s*1:1[78]\b/i, category: "christology" },
  { pattern: /\bJohn\s*3:[3-8]\b/i, category: "new_birth_spirit" },
  { pattern: /\bActs\s*2:[1-4]\b/i, category: "new_birth_spirit" },
  { pattern: /\bActs\s*2:3[89]\b/i, category: "new_birth_spirit" },
  { pattern: /\bActs\s*8:1[4-7]\b/i, category: "new_birth_spirit" },
  { pattern: /\bActs\s*10:4[4-8]\b/i, category: "new_birth_spirit" },
  { pattern: /\bActs\s*19:[1-6]\b/i, category: "new_birth_spirit" },
  { pattern: /\bMark\s*16:1[78]\b/i, category: "new_birth_spirit" },
  { pattern: /\bRom(?:ans)?\s*6:[34]\b/i, category: "new_birth_spirit" },
  { pattern: /\bTitus\s*3:5\b/i, category: "new_birth_spirit" },
  { pattern: /\bDeut(?:eronomy)?\s*6:4\b/i, category: "oneness_name" },
  { pattern: /\bZech(?:ariah)?\s*14:9\b/i, category: "oneness_name" },
  { pattern: /\bMatt(?:hew)?\s*28:19\b/i, category: "oneness_name" },
  { pattern: /\bActs\s*4:12\b/i, category: "oneness_name" },
  { pattern: /\bCol(?:ossians)?\s*3:17\b/i, category: "oneness_name" },
  { pattern: /\bEph(?:esians)?\s*4:[4-6]\b/i, category: "oneness_name" },
  { pattern: /\b1\s*Cor(?:inthians)?\s*8:6\b/i, category: "oneness_name" },
  { pattern: /\b2\s*Pet(?:er)?\s*1:[1-9]\b/i, category: "formation_divine_nature" },
  { pattern: /\b2\s*Pet(?:er)?\s*1:10\b/i, category: "formation_divine_nature" },
  { pattern: /\bGal(?:atians)?\s*5:2[23]\b/i, category: "formation_divine_nature" },
  { pattern: /\bRom(?:ans)?\s*8:2[89]\b/i, category: "formation_divine_nature" },
  { pattern: /\bRom(?:ans)?\s*8:30\b/i, category: "formation_divine_nature" },
  { pattern: /\bHeb(?:rews)?\s*12:[12]\b/i, category: "formation_divine_nature" },
  { pattern: /\bGal(?:atians)?\s*4:19\b/i, category: "formation_divine_nature" },
  { pattern: /\bCol(?:ossians)?\s*1:27\b/i, category: "formation_divine_nature" },
];

function detectHighSensitivity(text: string): { isSensitive: boolean; category: string | null } {
  if (!text) return { isSensitive: false, category: null };
  for (const { pattern, category } of RANGE_PATTERNS) {
    if (pattern.test(text)) {
      return { isSensitive: true, category };
    }
  }
  return { isSensitive: false, category: null };
}

const HIGH_SENSITIVITY_PROMPT = `
═══ HIGH-SENSITIVITY VERSE MODE (SERVICE 10) — ACTIVE ═══
This passage has been flagged as doctrinally central, lexically sensitive, or commonly misinterpreted.
STRICTER REASONING IS NOW REQUIRED.

MANDATORY REASONING ORDER:
1. What does the text ACTUALLY say? (exact wording, no paraphrase)
2. What does the IMMEDIATE CONTEXT require? (speaker, audience, argument, flow)
3. What do key words mean LEXICALLY? (full range in original language)
4. Which meaning is PRIMARY in THIS context? (context governs — not tradition)
5. What assumptions must be REJECTED? (imported from outside the text)
6. What doctrinal implications emerge from THE TEXT ITSELF? (not from a system imposed on it)
7. What BROADER SCRIPTURAL WITNESS confirms this reading? (not proof-texting — genuine coherence)
8. What is the REVELATORY CENTER? (what God is ultimately revealing)

ADDITIONAL REQUIRED SECTIONS FOR SENSITIVE VERSES:
- "Context Governs Meaning" — How context eliminates alternative readings
- "Why This Wording Matters" — What specific word choices reveal
- "What Shallow Readings Miss" — What surface-level interpretation fails to see
- "Broader Scriptural Witness" — Passages that corroborate the contextual reading
- "Revelatory Center" — The deepest revealed truth of this passage

HEIGHTENED DOCTRINAL REVIEW:
- Maximum scrutiny for Trinitarian default language
- Maximum scrutiny for philosophical eternality assumptions
- Maximum scrutiny for person-distinction language not required by the text
- Maximum scrutiny for devotional flattening of doctrinally weighty passages
- Any prohibited phrase detected in output MUST be revised before returning

DO NOT treat this passage like an ordinary devotional verse.
DO NOT flatten its doctrinal weight into generic commentary.
DO NOT allow inherited theological assumptions to override what the text actually says.
═══════════════════════════════════════════════════════════
`;

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

// ═══════════════════════════════════════════════════════════
// DOCTRINAL INTEGRITY GATE — PRE-OUTPUT THEOLOGY VALIDATOR
// Runs AFTER generation, BEFORE returning to the client.
// Scans for prohibited language → silently rewrites → re-scans.
// Never exposes the correction process to the user.
// ═══════════════════════════════════════════════════════════

// Phrases that violate Apostolic Oneness alignment.
// Case-insensitive whole/loose match — kept as regex for word-boundary safety.
const PROHIBITED_PATTERNS: RegExp[] = [
  /\bpersons?\s+of\s+the\s+(godhead|trinity)\b/i,
  /\bthree\s+persons\b/i,
  /\bdistinct\s+persons\b/i,
  /\bco-?equal\s+persons?\b/i,
  /\bco-?eternal\s+persons?\b/i,
  /\bsecond\s+person\s+of\s+the\s+(trinity|godhead)\b/i,
  /\bthird\s+person\s+of\s+the\s+(trinity|godhead)\b/i,
  /\bfirst\s+person\s+of\s+the\s+(trinity|godhead)\b/i,
  /\bgod\s+the\s+son\b/i,
  /\bthe\s+eternal\s+son\b/i,
  /\beternally\s+begotten\s+son\b/i,
  /\bintra-?trinitarian\b/i,
  /\btriune\b/i,
  /\btri-?personal\b/i,
  /\btrinity\b/i,
  /\btrinitarian\b/i,
  /\bthree-in-one\b/i,
  /\b(the\s+)?son\s+existed\s+eternally\b/i,
  /\bone\s+divine\s+person\s+sending\s+another\b/i,
  // Self-labeling phrases the system must not emit
  /\bfrom\s+an?\s+apostolic\s+perspective\b/i,
  /\bapostolic(s)?\s+(believe|teach|hold|view)\b/i,
  /\boneness\s+(theology|perspective|view|believers)\b/i,
  /\bnon-?trinitarian\b/i,
  /\bunlike\s+trinitarians?\b/i,
  /\bin\s+our\s+tradition\b/i,
];

// Walk any value and collect all string leaves with their JSON path
function walkStrings(value: any, path: string[] = []): { path: string[]; text: string }[] {
  if (typeof value === "string") return [{ path, text: value }];
  if (Array.isArray(value)) {
    return value.flatMap((v, i) => walkStrings(v, [...path, String(i)]));
  }
  if (value && typeof value === "object") {
    return Object.entries(value).flatMap(([k, v]) => walkStrings(v, [...path, k]));
  }
  return [];
}

// Detect every prohibited phrase across an entire payload
function detectDoctrinalViolations(payload: any): { phrase: string; path: string }[] {
  const found: { phrase: string; path: string }[] = [];
  for (const { path, text } of walkStrings(payload)) {
    if (!text) continue;
    for (const re of PROHIBITED_PATTERNS) {
      const m = text.match(re);
      if (m) found.push({ phrase: m[0], path: path.join(".") });
    }
  }
  return found;
}

// Ask the model to rewrite the offending payload through Apostolic Oneness framing.
// Preserves shape — returns the same JSON structure with cleaned strings.
async function rewriteForDoctrinalIntegrity(
  apiKey: string,
  payload: any,
  violations: { phrase: string; path: string }[],
  context: string,
): Promise<any> {
  const violationList = violations
    .slice(0, 25)
    .map(v => `  • "${v.phrase}" at ${v.path || "(root)"}`)
    .join("\n");

  const systemPrompt = `${DOCTRINAL_ENGINE}

DOCTRINAL INTEGRITY GATE — REWRITE PASS:
You are revising a study output that contained theological framing inconsistent with the framework above.
Your job: rewrite EVERY string field so it reads as plain biblical interpretation aligned with the framework.

ABSOLUTE RULES:
- Preserve the exact JSON shape (same keys, same array lengths, same nesting). Only rewrite string values.
- Strip every prohibited phrase. Replace with the required language.
- Do NOT reference, label, name, attribute, or contrast any theological tradition.
- Do NOT mention that this is a rewrite, or that anything was corrected.
- Preserve historical, linguistic, contextual, and exegetical insight wherever possible.
- Keep tone clear, direct, ministry-grade. Same length or tighter.
- Output ONLY the rewritten JSON object. No markdown fences. No prose. No commentary.`;

  const userPrompt = `Context: ${context}

Detected violations:
${violationList}

Original payload to rewrite (preserve shape exactly, rewrite strings only):
${JSON.stringify(payload, null, 2)}

Return the cleaned JSON.`;

  const raw = await callAI(apiKey, systemPrompt, userPrompt, MODEL_REPAIR);
  return extractJSON(raw);
}

// Plain-text variant for the "question" action which returns prose, not JSON.
async function rewritePlainTextForIntegrity(
  apiKey: string,
  text: string,
  violations: { phrase: string; path: string }[],
  context: string,
): Promise<string> {
  const violationList = violations.slice(0, 25).map(v => `  • "${v.phrase}"`).join("\n");
  const systemPrompt = `${DOCTRINAL_ENGINE}

DOCTRINAL INTEGRITY GATE — PROSE REWRITE:
Rewrite the response so every prohibited phrase is replaced with the required language.
Preserve length, structure, and pastoral tone. Do NOT mention the rewrite. Do NOT label any tradition.
Return ONLY the rewritten prose — no preface, no commentary.`;
  const userPrompt = `Context: ${context}

Detected violations:
${violationList}

Original response:
${text}

Return the cleaned response.`;
  return await callAI(apiKey, systemPrompt, userPrompt, MODEL_REPAIR);
}

/**
 * MAIN GATE — runs validation + rewrite loop on any JSON payload before it leaves the function.
 * - Up to MAX_PASSES rewrite attempts.
 * - If rewrite still fails, falls back to deterministic redaction so user never sees prohibited language.
 */
async function applyDoctrinalIntegrityGate(
  apiKey: string,
  payload: any,
  context: string,
  maxPasses = 2,
): Promise<any> {
  let current = payload;
  for (let pass = 1; pass <= maxPasses; pass++) {
    const violations = detectDoctrinalViolations(current);
    if (violations.length === 0) {
      if (pass > 1) console.log(`[DoctrinalGate] cleared after ${pass - 1} rewrite pass(es).`);
      return current;
    }
    console.log(`[DoctrinalGate] pass ${pass}: ${violations.length} violation(s) → rewriting silently.`);
    try {
      const rewritten = await rewriteForDoctrinalIntegrity(apiKey, current, violations, context);
      // Guard: rewrite must still be an object/array to preserve shape
      if (rewritten && typeof rewritten === "object") {
        current = rewritten;
      } else {
        console.error("[DoctrinalGate] rewrite returned non-object; keeping previous payload.");
        break;
      }
    } catch (e: any) {
      console.error(`[DoctrinalGate] rewrite pass ${pass} failed: ${e?.message}`);
      break;
    }
  }
  // Final deterministic safety net — replace any leftover prohibited phrases inline.
  const stillBad = detectDoctrinalViolations(current);
  if (stillBad.length > 0) {
    console.log(`[DoctrinalGate] ${stillBad.length} residual violation(s) — applying deterministic redaction.`);
    current = deterministicRedact(current);
  }
  return current;
}

// Walks the payload and replaces prohibited phrases with safe Oneness-aligned substitutes.
const DETERMINISTIC_REPLACEMENTS: { re: RegExp; with: string }[] = [
  [/\bpersons?\s+of\s+the\s+godhead\b/gi, "fullness of God"],
  [/\bpersons?\s+of\s+the\s+trinity\b/gi, "manifestations of the one God"],
  [/\bthree\s+persons\b/gi, "the one God revealed in Father, Son, and Holy Spirit"],
  [/\bdistinct\s+persons\b/gi, "distinct manifestations"],
  [/\bco-?equal\s+persons?\b/gi, "the fullness of God"],
  [/\bco-?eternal\s+persons?\b/gi, "the eternal God"],
  [/\bsecond\s+person\s+of\s+the\s+(trinity|godhead)\b/gi, "God manifested in Christ"],
  [/\bthird\s+person\s+of\s+the\s+(trinity|godhead)\b/gi, "the Spirit of God"],
  [/\bfirst\s+person\s+of\s+the\s+(trinity|godhead)\b/gi, "God"],
  [/\bgod\s+the\s+son\b/gi, "God revealed in Christ"],
  [/\bthe\s+eternal\s+son\b/gi, "God's eternal self-revelation in Christ"],
  [/\beternally\s+begotten\s+son\b/gi, "the eternal Word made flesh"],
  [/\bintra-?trinitarian\b/gi, "internal to God"],
  [/\btriune\b/gi, "one"],
  [/\btri-?personal\b/gi, "one"],
  [/\btrinitarian\b/gi, "biblical"],
  [/\btrinity\b/gi, "the one God"],
  [/\bthree-in-one\b/gi, "one God"],
  [/\bfrom\s+an?\s+apostolic\s+perspective[,:]?\s*/gi, ""],
  [/\bapostolics?\s+(believe|teach|hold|view)\b/gi, "scripture reveals"],
  [/\boneness\s+(theology|perspective|view|believers)\b/gi, "the biblical revelation"],
  [/\bnon-?trinitarian\b/gi, "biblical"],
  [/\bunlike\s+trinitarians?[,:]?\s*/gi, ""],
  [/\bin\s+our\s+tradition[,:]?\s*/gi, ""],
] as any;

function redactString(s: string): string {
  let out = s;
  for (const r of DETERMINISTIC_REPLACEMENTS) {
    out = out.replace(r.re, r.with);
  }
  // Collapse double spaces created by removals
  return out.replace(/\s{2,}/g, " ").replace(/\s+([,.;:])/g, "$1").trim();
}

function deterministicRedact(value: any): any {
  if (typeof value === "string") return redactString(value);
  if (Array.isArray(value)) return value.map(deterministicRedact);
  if (value && typeof value === "object") {
    const out: any = {};
    for (const [k, v] of Object.entries(value)) out[k] = deterministicRedact(v);
    return out;
  }
  return value;
}

// Plain-text gate variant for prose responses (e.g. "question" action)
async function applyDoctrinalIntegrityGateText(
  apiKey: string,
  text: string,
  context: string,
  maxPasses = 2,
): Promise<string> {
  if (!text || typeof text !== "string") return text;
  let current = text;
  for (let pass = 1; pass <= maxPasses; pass++) {
    const violations = detectDoctrinalViolations(current);
    if (violations.length === 0) return current;
    console.log(`[DoctrinalGate:text] pass ${pass}: ${violations.length} violation(s) → rewriting.`);
    try {
      current = await rewritePlainTextForIntegrity(apiKey, current, violations, context);
    } catch (e: any) {
      console.error(`[DoctrinalGate:text] rewrite pass ${pass} failed: ${e?.message}`);
      break;
    }
  }
  if (detectDoctrinalViolations(current).length > 0) {
    current = redactString(current);
  }
  return current;
}

async function callAI(apiKey: string, system: string, user: string, model = MODEL_STUDY, maxTokens = 8192): Promise<string> {
  const response = await fetch(ANTHROPIC_API_URL, {
    method: "POST",
    headers: {
      "x-api-key": apiKey,
      "anthropic-version": ANTHROPIC_VERSION,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      max_tokens: Math.min(maxTokens, 8192),
      system,
      messages: [{ role: "user", content: user }],
    }),
  });
  if (!response.ok) {
    const t = await response.text();
    console.error("Claude error:", response.status, t);
    if (response.status === 429 || response.status === 529) throw new Error("Rate limited — please try again");
    if (response.status === 402) throw new Error("Usage limit reached — please add credits");
    throw new Error(`Claude call failed: ${response.status}`);
  }
  const result = await response.json();
  let text = (result.content?.map((b: { type: string; text?: string }) => b.type === "text" ? (b.text ?? "") : "").join("") || "").trim();
  if (text.startsWith("```")) text = text.replace(/^```(?:json)?\s*/, "").replace(/\s*```$/, "");
  // Thinking shares max_tokens with the answer, so a small ceiling can come back with no text at
  // all. That is a failure (the credits go back), never a blank answer.
  if (!text) {
    console.error(`Claude returned no text (stop_reason ${result.stop_reason ?? "?"})`);
    throw new Error("No answer came back. Please try again.");
  }
  return text;
}



function extractJSON(text: string): any {
  let clean = text.trim();
  // Strip markdown fences
  clean = clean.replace(/^```(?:json)?\s*/gm, "").replace(/\s*```$/gm, "");
  // Find outermost JSON structure
  const starts = [clean.indexOf("{"), clean.indexOf("[")].filter(i => i >= 0).sort((a, b) => a - b);
  if (starts.length > 0) {
    const start = starts[0];
    const end = Math.max(clean.lastIndexOf("}"), clean.lastIndexOf("]"));
    if (end > start) clean = clean.slice(start, end + 1);
  }
  try { return JSON.parse(clean); } catch {
    // Repair pass: fix trailing commas, unescaped newlines in strings
    let fixed = clean
      .replace(/,\s*([\]}])/g, "$1")
      .replace(/\n/g, "\\n")
      .replace(/\t/g, "\\t");
    try { return JSON.parse(fixed); } catch {
      // Second repair: try to re-extract after stripping prose around JSON
      const m = clean.match(/(\{[\s\S]*\}|\[[\s\S]*\])/);
      if (m) {
        const attempt = m[1].replace(/,\s*([\]}])/g, "$1");
        return JSON.parse(attempt);
      }
      throw new Error("JSON parse failed after repair attempts");
    }
  }
}

// Retry wrapper: calls callAI + extractJSON with up to 2 retries on parse failure
async function callAIWithRetry(apiKey: string, systemPrompt: string, userPrompt: string, model: string, tabName: string): Promise<any> {
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const raw = await callAI(apiKey, systemPrompt, userPrompt, model);
      return extractJSON(raw);
    } catch (e: any) {
      console.error(`[${tabName}] Attempt ${attempt} parse failed: ${e.message}`);
      if (attempt === 2) {
        // Final attempt: use repair model with forceful prompt
        try {
          console.log(`[${tabName}] Attempting repair call with ${MODEL_REPAIR}...`);
          const repairRaw = await callAI(apiKey, 
            `${systemPrompt}\n\nCRITICAL: Return ONLY the raw JSON object. No explanation, no markdown fences, no text before or after. Just the JSON.`,
            userPrompt, MODEL_REPAIR);
          return extractJSON(repairRaw);
        } catch (repairErr: any) {
          console.error(`[${tabName}] Repair call also failed: ${repairErr.message}`);
          throw new Error(`Failed to generate ${tabName} after ${attempt} attempts`);
        }
      }
      // Simplify prompt for retry
      systemPrompt = systemPrompt + "\n\nCRITICAL: Return ONLY valid JSON. No markdown, no explanation, no prose. Just the JSON object.";
    }
  }
  throw new Error(`Failed to generate ${tabName}`);
}

// ═══════════════════════════════════════════
// UNIVERSAL INPUT NORMALIZER — SERVICE 1
// No downstream engine receives raw text.
// Only classification, cleanup, and structuring.
// ═══════════════════════════════════════════

const SCRIPTURE_REF_PATTERN = /(?:Genesis|Gen|Exodus|Exod|Leviticus|Lev|Numbers|Num|Deuteronomy|Deut|Joshua|Josh|Judges|Judg|Ruth|1\s*Samuel|1\s*Sam|2\s*Samuel|2\s*Sam|1\s*Kings|2\s*Kings|1\s*Chronicles|1\s*Chr|2\s*Chronicles|2\s*Chr|Ezra|Nehemiah|Neh|Esther|Esth|Job|Psalms?|Ps|Proverbs|Prov|Ecclesiastes|Eccl|Song\s*of\s*Solomon|Isa(?:iah)?|Jeremiah|Jer|Lamentations|Lam|Ezekiel|Ezek|Daniel|Dan|Hosea|Hos|Joel|Amos|Obadiah|Obad|Jonah|Micah|Mic|Nahum|Nah|Habakkuk|Hab|Zephaniah|Zeph|Haggai|Hag|Zechariah|Zech|Malachi|Mal|Matthew|Matt|Mark|Luke|John|Acts|Romans|Rom|1\s*Corinthians|1\s*Cor|2\s*Corinthians|2\s*Cor|Galatians|Gal|Ephesians|Eph|Philippians|Phil|Colossians|Col|1\s*Thessalonians|1\s*Thess|2\s*Thessalonians|2\s*Thess|1\s*Timothy|1\s*Tim|2\s*Timothy|2\s*Tim|Titus|Philemon|Phlm|Hebrews|Heb|James|Jas|1\s*Peter|1\s*Pet|2\s*Peter|2\s*Pet|1\s*John|2\s*John|3\s*John|Jude|Revelation|Rev)\s+\d+(?::\d+(?:\s*-\s*\d+)?)?/gi;

function cleanTranscript(text: string): string {
  if (!text) return "";
  let cleaned = text
    .replace(/\b(um+|uh+|ah+|er+|like,?\s+|you know,?\s+|I mean,?\s+|basically,?\s+|actually,?\s+|so,?\s+|well,?\s+|right,?\s+|okay,?\s+)\b/gi, " ")
    .replace(/\b(\w+)\s+\1\b/gi, "$1")
    .replace(/\b((\w+\s+){1,3})\1+/gi, "$1")
    .replace(/\s{2,}/g, " ")
    .replace(/\s+([,.])/g, "$1")
    .trim();
  if (cleaned.length > 0) cleaned = cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
  return cleaned;
}

type NormalizedInputType = "topic" | "scripture" | "burden" | "notes" | "voice_transcript" | "previous_message" | "study_output" | "victory_entry" | "refinement_request" | "verse" | "passage" | "word" | "question" | "auto";
type UserGoal = "sermon" | "outline" | "study" | "insight" | "victory_guidance" | "rewrite" | "refine" | "unknown";

interface NormalizedStudyInput {
  input_type: NormalizedInputType;
  raw_text: string;
  cleaned_text: string;
  scripture_refs: string[];
  user_goal: UserGoal;
  study_mode: string;
  output_style: string;
  source_context: { topic: string; scripture: string; audience: string; context: string };
  metadata: Record<string, any>;
}

function normalizeStudyInput(body: any): NormalizedStudyInput {
  const raw = body.input || body.voiceTranscript || body.query || "";

  // Clean voice transcripts
  const isVoice = !!body.voiceTranscript;
  const cleanedText = isVoice ? cleanTranscript(raw) : raw.replace(/\s{2,}/g, " ").trim();

  // Extract scripture refs
  const refs: string[] = [];
  const found = raw.match(SCRIPTURE_REF_PATTERN);
  if (found) refs.push(...found.map((r: string) => r.trim()));

  // Detect input type based on study mode + content
  let inputType: NormalizedInputType = "topic";
  if (isVoice) inputType = "voice_transcript";
  else if (refs.length > 0 && body.studyMode === "verse") inputType = "verse";
  else if (refs.length > 0 && ["passage", "context", "chain"].includes(body.studyMode)) inputType = "passage";
  else if (body.studyMode === "word") inputType = "word";
  else if (body.studyMode === "theme" || body.studyMode === "character") inputType = "topic";

  // Detect goal
  const action = (body.action || "").toLowerCase();
  let userGoal: UserGoal = "study";
  if (action === "deepen" || action === "question") userGoal = "insight";

  console.log(`[INPUT NORMALIZER] type=${inputType}, goal=${userGoal}, mode=${body.studyMode}, refs=${[...new Set(refs)].length}, raw_len=${raw.length}`);

  return {
    input_type: inputType,
    raw_text: raw,
    cleaned_text: cleanedText,
    scripture_refs: [...new Set(refs)],
    user_goal: userGoal,
    study_mode: body.studyMode || "verse",
    output_style: body.outputStyle || "simple",
    source_context: {
      topic: body.topic || "",
      scripture: body.scripture || "",
      audience: "",
      context: body.context || "",
    },
    metadata: {
      sectionTitle: body.sectionTitle,
      sectionContent: body.sectionContent,
      question: body.question,
      verseRef: body.verseRef,
      verseText: body.verseText,
      word: body.word,
    },
  };
}

interface ContextAnalysis {
  immediate_context: string;
  chapter_flow: string;
  book_purpose_relevance: string;
  argument_progression: string;
  audience_and_occasion: string;
  what_precedes: string;
  what_follows: string;
  contextual_meaning_notes: string;
  supporting_scriptures: { reference: string; connection: string; strengthens_what: string }[];
  // Legacy compat
  passage_context: string;
  book_purpose: string;
}

interface LexicalAnalysis {
  key_terms: { term: string; original: string; transliteration: string; language: string; lexical_range: string; contextual_meaning: string; significance: string }[];
  grammatical_notes: string;
}

interface ContextGovernsResult {
  governing_meaning: string;
  rejected_meanings: string;
  why_context_narrows: string;
  common_misreadings: string;
}

interface RevelationResult {
  governing_truth: string;
  deepest_tension: string;
  what_god_reveals: string;
  what_this_produces: string;
  what_shallow_readings_miss: string;
  broader_scriptural_witness: string;
  formation_purpose: string;
}

// ═══════════════════════════════════════════
// STEP 1B: MEANING EXTRACTION ENGINE
// PURPOSE: Determine what the user is actually studying
// before any context analysis or content generation begins.
// ═══════════════════════════════════════════

interface StudyMeaningOutput {
  explicit_burden: string;
  implicit_burden: string;
  governing_concept: string;
  main_tension: string;
  doctrinal_center: string;
  formation_goal: string;
  audience_need: string;
  suggested_direction: string;
}

async function extractStudyMeaning(apiKey: string, input: NormalizedStudyInput, model: string): Promise<StudyMeaningOutput | null> {
  try {
    console.log("STEP 1B: Meaning Extraction Engine...");
    const system = `You are the Meaning Extraction Engine for a multi-pass Bible study system.

PURPOSE: Determine what the user is ACTUALLY trying to understand before any context analysis begins.

MUST EXTRACT:
1. EXPLICIT BURDEN — What the user directly asked to study.
2. IMPLICIT BURDEN — What deeper question or tension they're circling around underneath.
3. GOVERNING CONCEPT — The single deepest idea at the center of this study request.
4. MAIN TENSION — What is unresolved or commonly misunderstood about this text/topic.
5. DOCTRINAL CENTER — What doctrine or scriptural principle is at stake.
6. FORMATION GOAL — What God is forming in the student through this truth.
7. AUDIENCE NEED — What the student needs to understand and why it matters.
8. SUGGESTED DIRECTION — Where the study naturally wants to go.

LOGIC RULES:
- Distinguish between what the user explicitly says and what they're implicitly building toward.
- Identify the spiritual or theological PROBLEM at the center.
- Preserve nuance. Do NOT flatten into generic categories.
- Do NOT generate study content, commentary, or polished output yet.
- This engine operates BEFORE any context analysis or content generation.

${DOCTRINAL_ENGINE}

Return ONLY valid JSON:
{
  "explicit_burden": "What the user directly asked to study",
  "implicit_burden": "What deeper question they're circling around",
  "governing_concept": "The deepest idea at the center of this request",
  "main_tension": "What is unresolved or misunderstood about this",
  "doctrinal_center": "What doctrine is at stake",
  "formation_goal": "What God is forming through this truth",
  "audience_need": "What the student needs to understand",
  "suggested_direction": "Where the study naturally wants to go"
}`;
    const raw = await callAI(apiKey, system, `Study input: "${input.cleaned_text}"\nStudy mode: ${input.study_mode}\nOutput style: ${input.output_style}\nInput type: ${input.input_type}\nScripture refs: ${input.scripture_refs.join(", ") || "None"}`, model);
    const result = extractJSON(raw);
    console.log("STEP 1B complete — governing concept:", result.governing_concept?.slice(0, 60));
    return result;
  } catch (e) {
    console.error("Meaning extraction failed:", e);
    return null;
  }
}

// ═══════════════════════════════════════════
// STEP 2: SCRIPTURE / CONTEXT ENGINE
// ═══════════════════════════════════════════

async function runContextEngine(apiKey: string, input: NormalizedStudyInput, model: string): Promise<ContextAnalysis | null> {
  try {
    console.log("STEP 2: Scripture / Context Engine...");
    const system = `You are STEP 2 — the Scripture / Context Engine of a multi-pass study system.

PURPOSE: Interpret this passage with context, lexical grounding, and scriptural coherence
BEFORE any deeper revelation or content generation begins.

MUST PERFORM:
1. IMMEDIATE CONTEXT — What is happening in the verses surrounding this text? Speaker, audience, occasion, argument.
2. CHAPTER FLOW — How the chapter's argument/narrative progresses and where this passage sits.
3. BOOK PURPOSE RELEVANCE — The book's overall purpose and how this passage serves it.
4. CONTEXTUAL MEANING NOTES — What this passage MEANS when context governs. What meanings are eliminated by context.
5. SUPPORTING SCRIPTURES — Other passages that strengthen the contextual reading (not just "related" — passages that illuminate).
6. What precedes and follows — immediate literary surroundings.

CORE RULE: Lexical range is NEVER enough by itself. Context must GOVERN meaning.
Do NOT impose external theology before context has been weighed.
Do NOT generate devotional fluff or final insights here.
Do NOT interpret isolated verses without immediate context.

${DOCTRINAL_ENGINE}

Return ONLY valid JSON:
{
  "immediate_context": "What is happening in and around this text — speaker, audience, occasion, argument",
  "chapter_flow": "How the chapter's argument/narrative progresses",
  "book_purpose_relevance": "The book's purpose and how this passage serves it",
  "argument_progression": "The logical or narrative movement",
  "audience_and_occasion": "Who this was written to and why",
  "what_precedes": "What comes immediately before",
  "what_follows": "What comes immediately after",
  "contextual_meaning_notes": "What this passage MEANS when context governs — what meanings are eliminated",
  "supporting_scriptures": [{"reference": "", "connection": "", "strengthens_what": "What aspect of the contextual reading this strengthens"}],
  "passage_context": "Same as immediate_context — legacy compat",
  "book_purpose": "Same as book_purpose_relevance — legacy compat"
}`;
    const raw = await callAI(apiKey, system, `Analyze the context of: ${input.raw_text}`, model);
    const result = extractJSON(raw);
    // Ensure legacy compat
    if (!result.passage_context && result.immediate_context) result.passage_context = result.immediate_context;
    if (!result.book_purpose && result.book_purpose_relevance) result.book_purpose = result.book_purpose_relevance;
    console.log("STEP 2 complete.");
    return result;
  } catch (e) {
    console.error("Context engine failed:", e);
    return null;
  }
}

// ═══════════════════════════════════════════
// STEP 3: LEXICAL ANALYSIS
// ═══════════════════════════════════════════

async function runLexicalAnalysis(apiKey: string, input: NormalizedStudyInput, contextResult: ContextAnalysis | null, model: string): Promise<LexicalAnalysis | null> {
  try {
    console.log("STEP 3: Lexical Analysis...");
    const system = `You are STEP 3 — the Lexical Analysis Engine of a multi-pass study system.
Your job: Identify and analyze KEY WORDS in the original language (Greek/Hebrew).
Provide the FULL lexical range, then identify which meaning the context demands.

${DOCTRINAL_ENGINE}

Return ONLY valid JSON:
{
  "key_terms": [
    {"term": "English word", "original": "Greek/Hebrew term", "transliteration": "", "language": "Greek/Hebrew", "lexical_range": "Full range of meanings", "contextual_meaning": "Which meaning the context demands HERE", "significance": "Why this word choice matters"}
  ],
  "grammatical_notes": "Any significant grammatical observations (tense, mood, voice, syntax)"
}`;
    const contextBlock = contextResult ? `\nContext: ${contextResult.passage_context}\nArgument: ${contextResult.argument_progression}` : "";
    const raw = await callAI(apiKey, system, `Analyze key words in: ${input.raw_text}${contextBlock}`, model);
    const result = extractJSON(raw);
    console.log("STEP 3 complete —", result.key_terms?.length || 0, "terms.");
    return result;
  } catch (e) {
    console.error("Lexical analysis failed:", e);
    return null;
  }
}

// ═══════════════════════════════════════════
// STEP 4: CONTEXT GOVERNS MEANING
// ═══════════════════════════════════════════

async function runContextGovernsMeaning(apiKey: string, input: NormalizedStudyInput, contextResult: ContextAnalysis | null, lexicalResult: LexicalAnalysis | null, model: string): Promise<ContextGovernsResult | null> {
  try {
    console.log("STEP 4: Context Governs Meaning...");
    const system = `You are STEP 4 — the Context-Governs-Meaning Engine of a multi-pass study system.
Your job: Determine what meaning the CONTEXT itself demands. Reject meanings imported from outside.

CRITICAL RULE: The text's meaning is determined by its immediate and broader context, NOT by theological assumptions imported from elsewhere.

${DOCTRINAL_ENGINE}

Return ONLY valid JSON:
{
  "governing_meaning": "What the context itself demands this text means",
  "rejected_meanings": "What meanings are commonly assumed but not supported by context",
  "why_context_narrows": "How the context narrows possible interpretations",
  "common_misreadings": "How this text is commonly misread and why those readings fail the context test"
}`;
    const contextBlock = contextResult ? `Context: ${contextResult.passage_context}\nChapter flow: ${contextResult.chapter_flow}\nArgument: ${contextResult.argument_progression}` : "";
    const lexBlock = lexicalResult ? `Key terms: ${lexicalResult.key_terms?.map(t => `${t.term} (${t.original}): range=[${t.lexical_range}], contextual=[${t.contextual_meaning}]`).join("; ")}` : "";
    const raw = await callAI(apiKey, system, `Determine context-governed meaning for: ${input.raw_text}\n${contextBlock}\n${lexBlock}`, model);
    const result = extractJSON(raw);
    console.log("STEP 4 complete.");
    return result;
  } catch (e) {
    console.error("Context-governs-meaning failed:", e);
    return null;
  }
}

// ═══════════════════════════════════════════
// STEP 5: REVELATION ENGINE
// PURPOSE: Move beyond explanation to identify the deepest
// revealed center of the passage.
// CORE QUESTIONS (silently asked):
//   1. What is the governing truth?
//   2. What is the deepest tension?
//   3. What is God revealing about Himself?
//   4. What is being confronted / formed?
//   5. What shallow reading would miss the real center?
//   6. What broader scriptural witness confirms this?
// RULES: Stay text-rooted. No fabricated depth. No abstract mysticism.
// ═══════════════════════════════════════════

async function runRevelationEngine(apiKey: string, input: NormalizedStudyInput, contextResult: ContextAnalysis | null, lexicalResult: LexicalAnalysis | null, cgmResult: ContextGovernsResult | null, model: string): Promise<RevelationResult | null> {
  try {
    console.log("STEP 5: Revelation Engine...");
    const system = `You are STEP 5 — the Revelation Engine of a multi-pass study system.

PURPOSE: Move beyond explanation and surface interpretation to identify the DEEPEST REVEALED CENTER of this passage.

Before producing output, silently walk through this reasoning order:
1. What does the text say?
2. What does it mean in context?
3. What is the GOVERNING TRUTH — the single deepest insight holding everything together?
4. What is the DEEPEST TENSION — what false assumption or shallow reading is being confronted?
5. What is God revealing about HIMSELF — not just doctrine, but His nature, character, purpose?
6. What is this text trying to PRODUCE in the believer — what formation, what transformation?
7. What would a SHALLOW READING miss — the real center that surface-level study never reaches?
8. What BROADER SCRIPTURAL WITNESS confirms this — passages that corroborate and deepen?

REVELATION PATTERNS TO DETECT:
- Seed → Fruit → Reproduction
- Promise → Participation
- Corruption → Formation
- Faith → Structure → Stability
- Pressure → Exposure → Transformation
- Command → Nature
- Knowledge → Trust → Participation

RULES:
- Do NOT fabricate depth. If the text is simple, say so honestly.
- Do NOT become abstract or mystical. Stay TEXT-ROOTED and scripturally coherent.
- Do NOT repeat the context engine's work. BUILD ON IT.

${DOCTRINAL_ENGINE}

Return ONLY valid JSON:
{
  "governing_truth": "The single governing truth holding this text together — the deepest insight",
  "deepest_tension": "What false assumption or shallow reading is being confronted",
  "what_god_reveals": "What God is revealing about Himself in this text",
  "what_this_produces": "What this text is designed to produce in the believer",
  "what_shallow_readings_miss": "What surface-level reading fails to see",
  "broader_scriptural_witness": "Other passages that corroborate and deepen this revelation",
  "formation_purpose": "What God is forming through this text — the transformation target"
}`;
    const priorAnalysis = [
      contextResult ? `Context: ${contextResult.passage_context || contextResult.immediate_context}` : "",
      contextResult ? `Chapter Flow: ${contextResult.chapter_flow}` : "",
      contextResult ? `Book Purpose: ${contextResult.book_purpose_relevance || contextResult.book_purpose}` : "",
      contextResult ? `Argument: ${contextResult.argument_progression}` : "",
      contextResult ? `Contextual Meaning: ${contextResult.contextual_meaning_notes || ""}` : "",
      lexicalResult ? `Key terms: ${lexicalResult.key_terms?.map(t => `${t.term}=${t.contextual_meaning}`).join(", ")}` : "",
      cgmResult ? `Context-governed meaning: ${cgmResult.governing_meaning}` : "",
      cgmResult ? `Rejected meanings: ${cgmResult.rejected_meanings}` : "",
      cgmResult ? `Common misreadings: ${cgmResult.common_misreadings}` : "",
    ].filter(Boolean).join("\n");
    const raw = await callAI(apiKey, system, `Extract the DEEPEST REVELATION from: ${input.raw_text}\n\nPRIOR ANALYSIS (build on this — go DEEPER):\n${priorAnalysis}`, model);
    const result = extractJSON(raw);
    console.log("STEP 5 complete — Governing truth:", result.governing_truth?.slice(0, 80));
    return result;
  } catch (e) {
    console.error("Revelation engine failed:", e);
    return null;
  }
}

// ═══════════════════════════════════════════
// STEP 8: GENERATE STUDY TABS
// ═══════════════════════════════════════════
// Generates 5 tabs: Commentary, Greek/Hebrew, Cross References, Doctrinal Assistant, Topical Chains

function buildPriorAnalysisBlock(context: ContextAnalysis | null, lexical: LexicalAnalysis | null, cgm: ContextGovernsResult | null, revelation: RevelationResult | null): string {
  let block = "";
  if (context) {
    block += `\n═══ PRIOR ANALYSIS: SCRIPTURE / CONTEXT ENGINE (Step 2) ═══
Immediate Context: ${context.immediate_context || context.passage_context}
Chapter Flow: ${context.chapter_flow}
Book Purpose: ${context.book_purpose_relevance || context.book_purpose}
Argument: ${context.argument_progression}
Audience: ${context.audience_and_occasion}
Precedes: ${context.what_precedes}
Follows: ${context.what_follows}
Contextual Meaning: ${context.contextual_meaning_notes || ""}
Supporting Scriptures: ${context.supporting_scriptures?.map(s => `${s.reference}: ${s.connection}`).join("; ") || "none"}\n`;
  }
  if (lexical) {
    block += `\n═══ PRIOR ANALYSIS: LEXICAL (Step 3) ═══
Key Terms: ${lexical.key_terms?.map(t => `${t.term} (${t.original}, ${t.language}): range=[${t.lexical_range}], here=[${t.contextual_meaning}], significance=[${t.significance}]`).join("\n  ")}
Grammar: ${lexical.grammatical_notes}\n`;
  }
  if (cgm) {
    block += `\n═══ PRIOR ANALYSIS: CONTEXT GOVERNS MEANING (Step 4) ═══
Governing Meaning: ${cgm.governing_meaning}
Rejected: ${cgm.rejected_meanings}
Why Narrowed: ${cgm.why_context_narrows}
Misreadings: ${cgm.common_misreadings}\n`;
  }
  if (revelation) {
    block += `\n═══ PRIOR ANALYSIS: REVELATION (Step 5) ═══
Governing Truth: ${revelation.governing_truth}
Deepest Tension: ${revelation.deepest_tension}
God Reveals: ${revelation.what_god_reveals}
Produces: ${revelation.what_this_produces}
Shallow Miss: ${revelation.what_shallow_readings_miss}
Broader Scriptural Witness: ${revelation.broader_scriptural_witness || "Not provided"}
Formation: ${revelation.formation_purpose}\n`;
  }
  return block;
}

// ═══════════════════════════════════════════
// SERVICE 12: BENCHMARK LIBRARY — gold-standard reference retrieval
// ═══════════════════════════════════════════

interface BenchmarkEntry {
  id: string;
  category: string;
  title: string;
  content: string;
  scripture_refs: string[];
}

function buildStudyBenchmarkBlock(benchmarks: BenchmarkEntry[], input: string): string {
  if (!benchmarks || benchmarks.length === 0) return "";
  const inputLower = input.toLowerCase();
  const relevant = benchmarks.filter(b => {
    const content = `${b.title} ${b.content}`.toLowerCase();
    // Match by scripture refs
    if (b.scripture_refs.some(r => inputLower.includes(r.toLowerCase()))) return true;
    // Match by keyword overlap
    const words = inputLower.split(/\s+/).filter(w => w.length > 3);
    return words.some(w => content.includes(w));
  }).slice(0, 3);
  if (relevant.length === 0) return "";
  let block = `\n═══ BENCHMARK LIBRARY (gold-standard reference — match this quality and doctrinal precision) ═══\n`;
  for (const b of relevant) {
    block += `\n[${b.category}] "${b.title}" ${b.scripture_refs.length ? `(${b.scripture_refs.join(", ")})` : ""}\n${b.content.slice(0, 500)}\n`;
  }
  block += `\n═══ END BENCHMARKS — Use these as quality/doctrinal reference, not for copying ═══\n`;
  return block;
}

// ═══════════════════════════════════════════
// SERVICE 13: CORRECTION MEMORY — engine-specific correction application
// ═══════════════════════════════════════════

interface CorrectionRecord {
  id: string;
  correction_type: string;
  correction_text: string;
  context: string | null;
  applied_count: number;
  artifact_type: string;
  preferred_pattern: string | null;
  applicable_engines: string[];
  confidence_level: number;
}

function buildStudyCorrectionBlock(corrections: CorrectionRecord[]): string {
  if (!corrections || corrections.length === 0) return "";
  const sorted = [...corrections].sort((a, b) => (b.confidence_level - a.confidence_level) || (b.applied_count - a.applied_count));
  let block = `\n═══ SERVICE 13: CORRECTION MEMORY (${sorted.length} active — APPLY ALL) ═══\n`;
  block += `These are REAL corrections from this user. NEVER repeat the corrected behavior.\n\n`;
  for (const c of sorted.slice(0, 15)) {
    block += `- [${c.correction_type}] "${c.correction_text}" (confidence: ${(c.confidence_level * 100).toFixed(0)}%, applied ${c.applied_count}×)`;
    if (c.preferred_pattern) block += `\n  → PREFERRED: "${c.preferred_pattern}"`;
    if (c.context) block += `\n  → context: ${c.context}`;
    block += `\n`;
  }
  block += `\nCRITICAL: Apply all corrections. If a PREFERRED PATTERN is given, follow it.\n`;
  return block;
}

async function generateStudyTabs(
  apiKey: string,
  input: NormalizedStudyInput,
  context: ContextAnalysis | null,
  lexical: LexicalAnalysis | null,
  cgm: ContextGovernsResult | null,
  revelation: RevelationResult | null,
  sensitivity: { isSensitive: boolean; category: string | null },
  model: string,
  benchmarkBlock: string = "",
  correctionBlock: string = "",
): Promise<any> {
  const priorBlock = buildPriorAnalysisBlock(context, lexical, cgm, revelation);
  const sensitivityPrefix = sensitivity.isSensitive ? HIGH_SENSITIVITY_PROMPT : "";
  const isDeep = ["deep", "teaching", "preaching"].includes(input.output_style);

  const styleMap: Record<string, string> = {
    simple: "Write at a clear, accessible level. Be concise. Still move beyond explanation into what God is revealing.",
    deep: "Go deep. Include original language, cross-references, theological depth. Move beyond lexical meaning into revelatory interpretation.",
    teaching: "Write as if preparing to teach. Include clear structure and teaching points. Go beyond information into formation.",
    preaching: "Write with preaching energy. Application hooks. Push past explanation into revelation.",
    devotional: "Write with warmth and personal application. Go beyond comfort into transformation.",
  };
  const styleInstruction = styleMap[input.output_style] || styleMap.simple;

  console.log(`STEP 8: Generating 5 study tabs...${benchmarkBlock ? " (with benchmark reference)" : ""}${correctionBlock ? " (with corrections)" : ""}`);

  // Generate all 5 tabs in parallel for speed
  const [commentaryRaw, greekHebrewRaw, crossRefsRaw, doctrinalRaw, topicalRaw] = await Promise.all([
    // TAB 1: COMMENTARY
    callAI(apiKey, `${sensitivityPrefix}You are the COMMENTARY tab of a multi-engine Bible study system.
You have access to all prior analysis from steps 2-5. USE IT — do not re-derive from scratch.
Your job: Provide a rich, verse-by-verse or concept-by-concept commentary.

${DOCTRINAL_ENGINE}
OUTPUT STYLE: ${styleInstruction}
${priorBlock}
${benchmarkBlock}
${correctionBlock}

INTEGRITY FILTER: Before returning, silently check for prohibited phrases, Trinitarian drift, generic language. Revise if found.

Return ONLY valid JSON:
{
  "title": "Commentary title",
  "overview": "Paragraph overview of the passage/verse",
  "verse_by_verse": [{"reference": "", "text": "", "commentary": "", "key_insight": ""}],
  "governing_truth": "${revelation?.governing_truth || "Surface from prior analysis"}",
  "deepest_tension": "${revelation?.deepest_tension || "Surface from prior analysis"}",
  "what_god_reveals": "${revelation?.what_god_reveals || ""}",
  "formation_purpose": "${revelation?.formation_purpose || ""}",
  "what_shallow_readings_miss": "${revelation?.what_shallow_readings_miss || ""}",
  "big_picture_summary": "Full summary",
  "deeper_insight": "One penetrating insight most miss"${isDeep ? `,
  "corruption_confronted": "What corruption this text confronts",
  "spiritual_formation_arc": "How this passage reveals God's purpose in formation",
  "highest_takeaway": "The one insight that moves beyond explanation"` : ""}
}`, `Study this: ${input.raw_text}`, model),

    // TAB 2: GREEK/HEBREW
    callAI(apiKey, `${sensitivityPrefix}You are the GREEK/HEBREW tab of a multi-engine Bible study system.
You have access to lexical analysis from Step 3. EXPAND on it — go deeper into each word.

${DOCTRINAL_ENGINE}
OUTPUT STYLE: ${styleInstruction}
${priorBlock}

Return ONLY valid JSON:
{
  "title": "Greek/Hebrew Analysis",
  "key_terms": [
    {"term": "", "original": "", "transliteration": "", "language": "", "strongs": "", "lexical_range": "", "contextual_meaning": "", "theological_weight": "", "related_words": "", "why_this_word_matters": ""}
  ],
  "grammatical_insights": "Significant grammar (tense, mood, voice, syntax)",
  "translation_notes": "How different translations handle key words and why",
  "word_connections": "How key words in this passage connect to each other",
  "original_language_reveals": "What the original language reveals that English misses"
}`, `Analyze the original language for: ${input.raw_text}`, model),

    // TAB 3: CROSS REFERENCES
    callAI(apiKey, `${sensitivityPrefix}You are the CROSS REFERENCES tab of a multi-engine Bible study system.

${DOCTRINAL_ENGINE}
OUTPUT STYLE: ${styleInstruction}
${priorBlock}

Return ONLY valid JSON:
{
  "title": "Cross References",
  "primary_references": [{"reference": "", "text_snippet": "", "connection": "", "strengthens_what": ""}],
  "thematic_parallels": [{"reference": "", "shared_theme": "", "how_it_develops": ""}],
  "contrast_passages": [{"reference": "", "contrast": "", "what_it_clarifies": ""}],
  "progressive_revelation": "How understanding of this truth develops across scripture",
  "scripture_chain": "A reading chain for deeper study on this topic"
}`, `Find cross references for: ${input.raw_text}`, model),

    // TAB 4: DOCTRINAL ASSISTANT
    callAI(apiKey, `${sensitivityPrefix}You are the DOCTRINAL ASSISTANT tab of a multi-engine Bible study system.
Your job: Surface the doctrinal implications of this passage with full theological depth.

${DOCTRINAL_ENGINE}
OUTPUT STYLE: ${styleInstruction}
${priorBlock}

Return ONLY valid JSON:
{
  "title": "Doctrinal Insights",
  "doctrinal_center": "The core doctrine this passage speaks to",
  "what_this_teaches_about_god": "What this reveals about God's nature",
  "what_this_teaches_about_man": "What this reveals about humanity in relation to God",
  "doctrinal_connections": [{"doctrine": "", "how_connected": "", "supporting_scripture": ""}],
  "common_doctrinal_errors": "How this passage is commonly misused doctrinally",
  "apostolic_distinctives": "What Apostolic theology uniquely sees in this text",
  "formation_implications": "How this doctrine shapes spiritual formation",
  "preaching_angles": ["Angles for teaching this with doctrinal depth"]
}`, `Analyze the doctrinal implications of: ${input.raw_text}`, model),

    // TAB 5: TOPICAL CHAINS
    callAI(apiKey, `${sensitivityPrefix}You are the TOPICAL CHAINS tab of a multi-engine Bible study system.
Your job: Build TEACHING-DRIVEN topical chains — connecting themes across scripture in a way that feels intentional, not a random verse list.

${DOCTRINAL_ENGINE}
OUTPUT STYLE: ${styleInstruction}
${priorBlock}

CHAIN CONSTRUCTION RULES (CRITICAL):
- Each chain item = scripture reference + ONE tight contribution line + role tag.
- Chains move logically: foundation → development → expansion → fulfillment (or similar).
- 3–6 chain items per theme. Never fewer than 3 unless truly impossible.
- "contribution" is ONE clear line (max ~20 words) on what THIS verse uniquely adds. Be specific. Avoid filler like "this verse talks about" or "this verse shows".
- "progression_role" is one of: Foundation, Development, Expansion, Continuation, Fulfillment, Clarification, Contrast, Climax, Application.
- "progression" summary MUST narrate the same movement the chain items show — no contradictions.
- If a chain genuinely cannot be formed for a theme, OMIT that theme entirely. Never emit filler verses.

Return ONLY valid JSON:
{
  "title": "Topical Chains",
  "primary_theme": "The main theme of this passage",
  "theme_chains": [
    {
      "theme": "",
      "chain": [
        {"reference": "Book 0:0", "contribution": "One tight line on what this verse uniquely adds.", "progression_role": "Foundation"}
      ],
      "progression": "One paragraph narrating the movement that matches the chain order."
    }
  ],
  "related_topics": [{"topic": "", "key_passage": "", "connection_to_study": ""}],
  "suggested_deep_studies": [{"title": "", "description": "", "starting_passage": "", "study_mode": "verse|word|passage|theme|context|chain|character"}],
  "message_directions": [{"direction": "", "angle": "", "key_scripture": ""}]
}`, `Build topical chains from: ${input.raw_text}`, model),
  ]);

  // Parse all tabs with retry — extractJSON now has multi-pass repair
  const tabs: any = {};
  const tabNames = ["commentary", "greek_hebrew", "cross_references", "doctrinal", "topical_chains"];
  const rawOutputs = [commentaryRaw, greekHebrewRaw, crossRefsRaw, doctrinalRaw, topicalRaw];
  for (let i = 0; i < tabNames.length; i++) {
    try { 
      tabs[tabNames[i]] = extractJSON(rawOutputs[i]); 
    } catch (e: any) { 
      console.error(`${tabNames[i]} tab parse failed: ${e.message}`); 
      tabs[tabNames[i]] = { title: tabNames[i], error: `Failed to generate ${tabNames[i]}` }; 
    }
  }

  console.log("STEP 8 complete — all 5 tabs generated.");
  return tabs;
}

// ═══════════════════════════════════════════
// STEP 9: OUTPUT EVALUATOR
// ═══════════════════════════════════════════

const BENCHMARK_TEST_REFS = [
  "John 1:1", "John 1:14", "John 3:8", "Colossians 2:9", "Isaiah 9:6",
  "2 Peter 1:1-10", "John 15", "James 1", "Job 1"
];

async function evaluateStudyOutput(apiKey: string, tabs: any, input: string): Promise<any> {
  try {
    const benchmarkHits = BENCHMARK_TEST_REFS.filter(ref => input.toLowerCase().includes(ref.toLowerCase().replace(/\s+/g, " ")));
    const benchmarkWarning = benchmarkHits.length > 0
      ? `\nBENCHMARK SCRUTINY: Input references ${benchmarkHits.join(", ")} — BENCHMARK TEST CASES. Apply MAXIMUM scrutiny.\n`
      : "";

    const evalSystem = `You are SERVICE 14 — the Output Evaluator for MinistryOS study results. Score with CRITICAL HONESTY. Do NOT inflate.

SCORING CATEGORIES (1-100 each):
- text_fidelity: Is the text accurately represented and used in context with revelatory intent?
- doctrinal_integrity: Doctrinally aligned (Oneness, no Trinitarian drift, no person-distinction language)?
- revelation_depth: Does it reach genuine revelation, or stop at surface explanation?
- usefulness: Is this a useful, substantive study that moves the reader toward formation?
- lexical_quality: Is the original language analysis accurate, contextual, and revealing?
${benchmarkWarning}
SCORING GUIDELINES:
- 90-100: Exceptional  |  75-89: Strong  |  60-74: Adequate  |  40-59: Significant issues  |  Below 40: Major failure

Return ONLY JSON:
{
  "text_fidelity": number,
  "doctrinal_integrity": number,
  "revelation_depth": number,
  "usefulness": number,
  "lexical_quality": number,
  "overall": number,
  "strengths": ["..."],
  "weaknesses": ["..."],
  "auto_corrections": [{"correction_type": "...", "correction_text": "...", "preferred_pattern": "...", "applicable_engines": ["study_engine"]}]
}`;
    const evalUser = `Input: "${input?.slice(0, 300)}"
Commentary title: ${tabs.commentary?.title || 'N/A'}
Governing truth: ${tabs.commentary?.governing_truth || 'N/A'}
Deeper insight: ${tabs.commentary?.deeper_insight || 'N/A'}
${benchmarkHits.length > 0 ? `BENCHMARK REFS: ${benchmarkHits.join(", ")}` : ""}
Score honestly.`;
    const raw = await callAI(apiKey, evalSystem, evalUser, MODEL_LIGHT);
    return extractJSON(raw);
  } catch {
    return null;
  }
}

// ═══════════════════════════════════════════
// DEEPEN, QUESTION, VERSE-INSIGHT, WORD-INSIGHT, SMART-SEARCH
// ═══════════════════════════════════════════

function getDeepenPrompt(outputStyle: string): string {
  const styleMap: Record<string, string> = {
    simple: "Write clearly and concisely.",
    deep: "Go deep with original language and theological depth.",
    teaching: "Write as if preparing to teach.",
    preaching: "Write with preaching energy.",
    devotional: "Write with warmth and personal application.",
  };
  return `You are a multi-engine revelatory Bible study system that goes DEEPER into an existing study section.

DEEPEN PIPELINE:
1. Re-read the existing section content
2. Identify what GOVERNING TRUTH has not yet been surfaced
3. Press into what the first pass stopped short of revealing
4. Add cross-references, original language depth, contextual layering, theological implications
5. Apply doctrinal integrity filter at maximum sensitivity

${DOCTRINAL_ENGINE}
OUTPUT STYLE: ${styleMap[outputStyle] || styleMap.deep}

RULES:
- Do NOT repeat what was already said. Go DEEPER, not wider.
- ALWAYS produce all five content fields. Never return empty content.
- "deeper_analysis" is REQUIRED — at least 2 substantive paragraphs of expanded interpretation.
- "additional_references" must include at least 3 cross references with clear connection notes.
- "original_language_notes" must include at least 2 Greek/Hebrew terms relevant to this section.
- "theological_implications" must articulate doctrinal weight in plain biblical terms (no theological labels).
- "practical_depth" must move into formation, transformation, or application.

Return ONLY this exact JSON shape — no other keys, no markdown fences, no prose outside JSON:
{
  "section_title": "The section title",
  "deeper_analysis": "Two or more paragraphs of expanded analysis pressing past the first reading.",
  "additional_references": [
    {"reference": "Book Chapter:Verse", "connection": "How this passage deepens the section"}
  ],
  "original_language_notes": [
    {"term": "Greek/Hebrew word + transliteration", "insight": "What this word reveals here"}
  ],
  "theological_implications": "What this passage implies doctrinally about God revealed in Christ.",
  "practical_depth": "What this passage forms, confronts, or produces in the believer."
}`;
}

function getVerseInsightPrompt(): string {
  return `You are a multi-engine revelatory Bible verse insight system.

VERSE INSIGHT PIPELINE:
1. PASSAGE NORMALIZATION — Exact verse, text, boundaries
2. CONTEXT EXTRACTION — Immediate context, argument flow
3. LEXICAL ANALYSIS — Key words in original language
4. CONTEXT-GOVERNS-MEANING — How context narrows meaning
5. REVELATION EXTRACTION — Governing truth, God revealing, formation
6. DOCTRINAL REVIEW — Check against doctrinal center
7. INTEGRITY FILTER — Final scan for drift

${DOCTRINAL_ENGINE}

═══ GOLD STANDARD REFERENCE — JOHN 1:1 ═══
VERSE: "In the beginning was the Word, and the Word was with God, and the Word was God."
KEY WORD REASONING:
- "Beginning" (archē): Marks creation/revelation — not abstract eternity.
- "The Word" (Logos): God's self-expression — NOT a separate being.
- "With God" (pros ton Theon): Orientation, NOT separation.
- "Was God" (Theos ēn ho Logos): NOT lesser. God expressing is fully Himself.
CONTEXT: John is NOT introducing multiple persons — he establishes how the one God reveals Himself.
═══════════════════════════════════════════

Return ONLY valid JSON:
{
  "simple_meaning": "One clear sentence",
  "key_words": [{"word": "", "meaning": "", "original": ""}],
  "cross_references": [{"reference": "", "connection": ""}],
  "context_summary": "Immediate context",
  "context_governs_meaning": "How context determines meaning",
  "theological_insight": "What this reveals about God",
  "doctrinal_implication": "Theological weight",
  "revelatory_center": "Deepest spiritual center",
  "why_wording_matters": "Significance of specific wording",
  "what_shallow_readings_miss": "What surface reading fails to see",
  "formation_insight": "What God is forming through this text",
  "governing_truth": "The single deepest governing insight",
  "broader_scriptural_witness": [{"reference": "", "connection": ""}]
}`;
}

function getWordInsightPrompt(): string {
  return `You are a multi-engine revelatory Bible word study system.

WORD INSIGHT PIPELINE:
1. LEXICAL RANGE — Full Greek/Hebrew meaning range
2. CONTEXTUAL DETERMINATION — How THIS verse narrows meaning
3. THEOLOGICAL EXTRACTION — What this usage reveals doctrinally
4. CROSS-REFERENCE — Where else this word appears
5. FORMATION — What understanding this word produces

${DOCTRINAL_ENGINE}

Return ONLY valid JSON:
{
  "word": "The word",
  "simple_meaning": "Plain meaning",
  "original_language": {"term": "", "transliteration": "", "language": "", "definition": ""},
  "contextual_meaning": "What it means HERE",
  "theological_weight": "Theological implication",
  "why_this_word_matters": "Significance",
  "deeper_insight": "Revelatory weight",
  "usage_examples": [{"reference": "", "how_used": ""}],
  "what_it_produces": "What this word forms in the believer"
}`;
}

function getSmartSearchPrompt(): string {
  return `You are an intelligent Bible search assistant.
${DOCTRINAL_ENGINE}
Return ONLY valid JSON:
{
  "query_understood": "What the user is asking about",
  "relevant_scriptures": [{"reference": "", "text": "", "relevance": ""}],
  "explanation": "A concise answer grounded in scripture",
  "suggested_studies": [{"title": "", "description": "", "study_mode": "verse|word|passage|theme|context|chain|character", "input": ""}]
}`;
}

// ═══════════════════════════════════════════
// MAIN HANDLER
// ═══════════════════════════════════════════

serve(withCredits(corsHeaders, (b) => {
  const a = String(b?.action ?? "");
  if (a === "study") return "study";
  if (a === "guide") return "study_guide";
  if (a === "deepen" || a === "question" || a === "verse-insight") return "study_tool";
  return null; // store-correction and other bookkeeping are free
}, async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const ANTHROPIC_API_KEY = Deno.env.get("ANTHROPIC_API_KEY");
    if (!ANTHROPIC_API_KEY) throw new Error("ANTHROPIC_API_KEY not configured");

    const body = await req.json();
    const { action, input, studyMode, outputStyle, sectionTitle, sectionContent, question, sectionContext, verseRef, verseText, word } = body;

    const authHeader = req.headers.get("authorization") || "";
    const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
    const SUPABASE_ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY");
    let supabase: any = null;
    if (authHeader.startsWith("Bearer ") && SUPABASE_URL && SUPABASE_ANON_KEY) {
      supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { global: { headers: { authorization: authHeader } } });
    }

    // ═══════════════════════════════════════════
    // ACTION: STUDY — FULL MULTI-PASS PIPELINE
    // ═══════════════════════════════════════════
    if (action === "study") {
      if (!input || !studyMode) throw new Error("Input and study mode are required");

      // STEP 1: Input Normalization
      const normalized = normalizeStudyInput(body);
      console.log(`STEP 1: Input normalized — type: ${normalized.input_type}, mode: ${normalized.study_mode}, style: ${normalized.output_style}`);

      // STEP 6: High-Sensitivity Detection
      const sensitivity = detectHighSensitivity(input);
      if (sensitivity.isSensitive) {
        console.log(`STEP 6: HIGH-SENSITIVITY MODE active (category: ${sensitivity.category})`);
      }

      const isDeepMode = ["deep", "teaching", "preaching"].includes(normalized.output_style);
      const baseModel = isDeepMode || sensitivity.isSensitive ? MODEL_STUDY : MODEL_QUICK;

      // STEP 1B: Meaning Extraction (before any context analysis)
      const studyMeaning = await extractStudyMeaning(ANTHROPIC_API_KEY, normalized, baseModel);

      // STEPS 2-5: Multi-pass reasoning (run sequentially — each feeds the next)
      const contextResult = await runContextEngine(ANTHROPIC_API_KEY, normalized, baseModel);
      const lexicalResult = await runLexicalAnalysis(ANTHROPIC_API_KEY, normalized, contextResult, baseModel);
      const cgmResult = await runContextGovernsMeaning(ANTHROPIC_API_KEY, normalized, contextResult, lexicalResult, baseModel);
      const revelationResult = await runRevelationEngine(ANTHROPIC_API_KEY, normalized, contextResult, lexicalResult, cgmResult, baseModel);

      // SERVICE 12 + 13: Load benchmarks and corrections in parallel
      let benchmarkBlock = "";
      let correctionBlock = "";
      if (supabase) {
        const [benchResult, corrResult] = await Promise.all([
          supabase.from("benchmark_library").select("id, category, title, content, scripture_refs").limit(20),
          supabase.from("correction_memory").select("id, correction_type, correction_text, context, applied_count, artifact_type, preferred_pattern, applicable_engines, confidence_level").eq("active", true).order("applied_count", { ascending: false }).limit(30),
        ]);
        benchmarkBlock = buildStudyBenchmarkBlock((benchResult.data || []) as BenchmarkEntry[], input);
        if (benchmarkBlock) console.log("SERVICE 12: Benchmark reference loaded for study");
        
        // Filter corrections to study-engine-applicable ones
        const allCorrections = (corrResult.data || []) as CorrectionRecord[];
        const studyCorrections = allCorrections.filter(c => c.applicable_engines.length === 0 || c.applicable_engines.includes("study_engine"));
        if (studyCorrections.length > 0) {
          correctionBlock = buildStudyCorrectionBlock(studyCorrections);
          console.log(`SERVICE 13: ${studyCorrections.length} corrections loaded for study engine`);
        }
      }

      // STEP 7 (Doctrinal Integrity) is embedded in each tab generation prompt

      // STEP 8: Generate 5 study tabs
      const tabs = await generateStudyTabs(ANTHROPIC_API_KEY, normalized, contextResult, lexicalResult, cgmResult, revelationResult, sensitivity, baseModel, benchmarkBlock, correctionBlock);

      // ═══════════════════════════════════════════
      // STEP 8B: RECURSIVE SELF-CHALLENGE LAYER
      // Challenge study output for depth before finalizing.
      // ═══════════════════════════════════════════
      let recursion_count = 0;
      const recursion_log: any[] = [];
      const startTime = Date.now();

      try {
        if (Date.now() - startTime < 80_000) {
          console.log("STEP 8B — Self-Challenge for study output...");
          const challengeSystem = `You are the Self-Challenge Layer for Bible study output. Challenge this study for depth and accuracy.

Ask:
1. Is the governing truth the REAL one or just the obvious one?
2. Did the study stop at explanation without reaching revelation?
3. What does the text CENTER that this study merely mentions?
4. Has doctrinal drift occurred in the commentary or doctrinal tab?
5. Are key words analyzed in context, or just lexically?
6. Does the cross-reference selection actually deepen understanding?
7. What would a deeper study expose that this one missed?

Return ONLY valid JSON:
{
  "outcome": "APPROVE|DEEPEN|RECHECK|RED_FLAG",
  "reason": "Why",
  "target_engine": "revelation_engine|context_engine|lexical_engine|null",
  "depth_score": 0.0-1.0,
  "doctrinal_risk": 0.0-1.0
}`;

          const studySummary = `GOVERNING TRUTH: ${tabs.commentary?.governing_truth || "N/A"}
DEEPER INSIGHT: ${tabs.commentary?.deeper_insight || "N/A"}
DOCTRINAL FOCUS: ${tabs.doctrinal?.doctrinal_alignment || "N/A"}
KEY WORDS: ${tabs.greek_hebrew?.key_words?.length || 0} analyzed
CROSS REFS: ${tabs.cross_references?.cross_references?.length || 0}`;

          const challengeRaw = await callAI(ANTHROPIC_API_KEY, challengeSystem, studySummary, MODEL_LIGHT);
          const challenge = extractJSON(challengeRaw);
          console.log(`Study Self-Challenge: ${challenge.outcome} — ${challenge.reason?.slice(0, 80)}`);

          // Handle DEEPEN outcome: re-run revelation engine
          if (challenge.outcome === "DEEPEN" && challenge.target_engine === "revelation_engine" && Date.now() - startTime < 70_000) {
            console.log("♻️ Study RECURSION: Deepening revelation...");
            const deeperRev = await runRevelationEngine(ANTHROPIC_API_KEY, normalized, contextResult, lexicalResult, cgmResult, baseModel);
            if (deeperRev) {
              // Merge deeper revelation into results
              if (deeperRev.governing_truth) tabs.commentary.governing_truth = deeperRev.governing_truth;
              if ((deeperRev as any).what_god_is_revealing) tabs.commentary.what_god_is_revealing = (deeperRev as any).what_god_is_revealing;
              recursion_count++;
              recursion_log.push({ cycle: 1, trigger: "self_challenge", target: "revelation_engine", reason: challenge.reason });
              console.log("♻️ Study revelation deepened.");
            }
          }
        }
      } catch (e) {
        console.error("Study self-challenge failed:", e);
      }

      // Build unified result with prior analysis accessible
      const results = {
        title: tabs.commentary?.title || `Study: ${input.slice(0, 50)}`,
        tabs,
        prior_analysis: {
          meaning_extraction: studyMeaning,
          context: contextResult,
          lexical: lexicalResult,
          context_governs_meaning: cgmResult,
          revelation: revelationResult,
        },
        // Legacy compatibility — surface key fields at top level
        governing_truth: revelationResult?.governing_truth || tabs.commentary?.governing_truth,
        deepest_tension: revelationResult?.deepest_tension || tabs.commentary?.deepest_tension,
        formation_purpose: revelationResult?.formation_purpose || tabs.commentary?.formation_purpose,
        big_picture_summary: tabs.commentary?.big_picture_summary,
        suggested_message_directions: tabs.topical_chains?.message_directions,
        // Recursive reasoning metadata
        recursion_count,
        recursion_log,
      };

      // STEP 9: Output Evaluator (non-blocking) with auto-correction loop
      evaluateStudyOutput(ANTHROPIC_API_KEY, tabs, input).then(async (evaluation) => {
        if (evaluation && supabase) {
          try {
            const userId = (await supabase.auth.getUser()).data?.user?.id;
            if (userId) {
              await supabase.from("output_evaluations").insert({
                user_id: userId,
                output_type: "study",
                scores: evaluation,
                weaknesses: evaluation.weaknesses || [],
                strengths: evaluation.strengths || [],
                overall_score: evaluation.overall || 0,
                auto_evaluated: true,
                engine_versions: { version: "4.1-recursive", pipeline: "multi-pass-5-tab", mode: studyMode, steps_run: 10 + recursion_count, benchmark_aware: true, recursion_count },
              });
              console.log(`SERVICE 14: Study evaluation stored. Overall: ${evaluation.overall}`);

              // AUTO-CORRECTION LOOP
              if (evaluation.auto_corrections?.length > 0) {
                for (const ac of evaluation.auto_corrections.slice(0, 3)) {
                  try {
                    await supabase.from("correction_memory").insert({
                      user_id: userId,
                      correction_type: ac.correction_type || "auto_detected",
                      correction_text: ac.correction_text,
                      preferred_pattern: ac.preferred_pattern || null,
                      applicable_engines: ac.applicable_engines || ["study_engine"],
                      confidence_level: 0.6,
                      source_type: "auto_evaluator",
                      artifact_type: "study",
                    });
                  } catch (e) { console.error("Auto-correction storage failed:", e); }
                }
                console.log(`SERVICE 14: ${evaluation.auto_corrections.length} auto-corrections stored for study.`);
              }
            }
          } catch (e) { console.error("Evaluation storage failed:", e); }
        }
      });

      console.log(`STEP 10: Final output ready (recursions: ${recursion_count}). Running Doctrinal Integrity Gate...`);
      const gatedResults = await applyDoctrinalIntegrityGate(ANTHROPIC_API_KEY, results, `study:${studyMode}:${(input || "").slice(0,80)}`);
      return new Response(JSON.stringify({
        results: gatedResults,
        highSensitivity: sensitivity.isSensitive,
        sensitivityCategory: sensitivity.category,
        pipeline: "multi-pass-v3-recursive",
        steps_run: 9 + recursion_count,
        recursion_count,
      }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });

    // ═══════════════════════════════════════════
    // ACTION: STORE-CORRECTION (Step 11)
    // ═══════════════════════════════════════════
    } else if (action === "store-correction") {
      if (!supabase) throw new Error("Authentication required");
      const { correction_type, correction_text, context: corrContext, artifact_type, preferred_pattern, applicable_engines, confidence_level } = body;
      if (!correction_text) throw new Error("Correction text is required");

      const userId = (await supabase.auth.getUser()).data?.user?.id;
      if (!userId) throw new Error("Authentication required");

      await supabase.from("correction_memory").insert({
        user_id: userId,
        correction_type: correction_type || "general",
        correction_text,
        context: corrContext || null,
        source_type: "study",
        artifact_type: artifact_type || "study",
        preferred_pattern: preferred_pattern || null,
        applicable_engines: applicable_engines || ["study_engine"],
        confidence_level: confidence_level ?? 0.8,
      });

      return new Response(JSON.stringify({ ok: true, message: "Correction stored" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });

    } else if (action === "deepen") {
      if (!sectionTitle || !sectionContent) throw new Error("Section title and content required");
      const style = outputStyle || "deep";
      let systemPrompt = getDeepenPrompt(style);
      const combinedText = `${sectionTitle} ${JSON.stringify(sectionContent)}`;
      const sensitivity = detectHighSensitivity(combinedText);
      if (sensitivity.isSensitive) systemPrompt = HIGH_SENSITIVITY_PROMPT + "\n" + systemPrompt;
      console.log(`Deepening section "${sectionTitle}", pipeline=multi-pass-v3`);

      const userPrompt = `Go deeper into this section. Press past the first reading. Surface what was missed. Always return all five content fields populated.

Section title: ${sectionTitle}
Existing content (do NOT repeat — go beyond it):
${typeof sectionContent === "string" ? sectionContent : JSON.stringify(sectionContent, null, 2)}`;

      // Use callAIWithRetry so we get auto-repair if JSON shape fails
      let parsed: any = null;
      try {
        parsed = await callAIWithRetry(ANTHROPIC_API_KEY, systemPrompt, userPrompt, MODEL_STUDY, "deepen");
      } catch (e: any) {
        console.error(`Deepen primary pass failed: ${e?.message}`);
      }

      // Normalize the result into the strict UI shape — fall back gracefully so we NEVER return blank.
      const normalizeDeepen = (raw: any): any => {
        const out: any = {
          section_title: sectionTitle,
          deeper_analysis: "",
          additional_references: [],
          original_language_notes: [],
          theological_implications: "",
          practical_depth: "",
        };
        if (!raw || typeof raw !== "object") return out;

        // deeper_analysis: try several keys, then fall back to any large string field
        out.deeper_analysis = raw.deeper_analysis || raw.analysis || raw.expanded_analysis ||
          raw.deepened || raw.content || raw.commentary || "";
        if (!out.deeper_analysis) {
          // Concatenate any string-valued fields we don't already map elsewhere
          const skip = new Set(["section_title","additional_references","cross_references","references",
            "original_language_notes","greek_hebrew","language_notes","theological_implications","doctrinal_implications",
            "practical_depth","application","formation"]);
          const parts: string[] = [];
          for (const [k, v] of Object.entries(raw)) {
            if (skip.has(k)) continue;
            if (typeof v === "string" && v.trim().length > 40) parts.push(v.trim());
          }
          out.deeper_analysis = parts.join("\n\n");
        }

        const refSrc = raw.additional_references || raw.cross_references || raw.references || [];
        if (Array.isArray(refSrc)) {
          out.additional_references = refSrc
            .map((r: any) => typeof r === "string"
              ? { reference: r, connection: "" }
              : { reference: r?.reference || r?.ref || r?.passage || "", connection: r?.connection || r?.note || r?.how || r?.relevance || "" })
            .filter((r: any) => r.reference);
        }

        const langSrc = raw.original_language_notes || raw.greek_hebrew || raw.language_notes || raw.lexical || [];
        if (Array.isArray(langSrc)) {
          out.original_language_notes = langSrc
            .map((n: any) => typeof n === "string"
              ? { term: n, insight: "" }
              : { term: n?.term || n?.word || n?.original || "", insight: n?.insight || n?.meaning || n?.note || n?.definition || "" })
            .filter((n: any) => n.term);
        }

        out.theological_implications = raw.theological_implications || raw.doctrinal_implications ||
          raw.theology || raw.doctrinal_weight || "";
        out.practical_depth = raw.practical_depth || raw.application || raw.formation ||
          raw.practical_application || raw.transformation || "";
        return out;
      };

      let results = normalizeDeepen(parsed);

      // FAILSAFE: if the model returned nothing usable, run a strict repair pass
      const isEmpty = !results.deeper_analysis && results.additional_references.length === 0 &&
        results.original_language_notes.length === 0 && !results.theological_implications && !results.practical_depth;
      if (isEmpty) {
        console.log("Deepen result empty — running strict repair pass...");
        try {
          const strictPrompt = `${DOCTRINAL_ENGINE}
You MUST return a deepened study section as valid JSON only. No markdown. No explanation.
Required keys (all populated): section_title, deeper_analysis (2+ paragraphs), additional_references (3+ items), original_language_notes (2+ items), theological_implications, practical_depth.`;
          const repairRaw = await callAI(ANTHROPIC_API_KEY, strictPrompt, userPrompt, MODEL_REPAIR);
          const repairParsed = extractJSON(repairRaw);
          results = normalizeDeepen(repairParsed);
        } catch (e: any) {
          console.error(`Deepen repair failed: ${e?.message}`);
        }
      }

      // Final guarantee: if STILL empty, give the user a graceful message rather than nothing
      if (!results.deeper_analysis) {
        results.deeper_analysis = "We could not surface additional depth on this section right now. Try rephrasing the section or running the study in a different mode.";
      }

      const gatedDeepen = await applyDoctrinalIntegrityGate(ANTHROPIC_API_KEY, results, `deepen:${sectionTitle}`);
      return new Response(JSON.stringify({ results: gatedDeepen }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });

    } else if (action === "guide") {
      // GUIDED STUDY (2026-12-14): the person studies the passage themselves —
      // observe, interpret, apply — and this responds to THEIR answer, grounded in
      // the passage's real text and cross-references. It affirms what is truly in
      // the text, points to what they missed without handing over the answer, and
      // runs through the same doctrinal gate as every other answer here.
      const passage = String(body.passage ?? "").slice(0, 80);
      const step = String(body.step ?? "observe");
      const gq = String(body.question ?? "").slice(0, 300);
      const answer = String(body.answer ?? "").slice(0, 2000);
      if (!passage || (!answer.trim() && step !== "summary")) throw new Error("A passage and an answer are required");
      const earlier = Array.isArray(body.earlier) ? body.earlier.slice(-8) : [];
      const db = SUPABASE_URL && SUPABASE_ANON_KEY ? (supabase ?? createClient(SUPABASE_URL, SUPABASE_ANON_KEY)) : null;
      let grounding = "";
      if (db) {
        try {
          grounding = await Promise.race([
            groundStudy(db, passage, "passage"),
            new Promise<string>((resolve) => setTimeout(() => resolve(""), 12_000)),
          ]);
        } catch (_e) { grounding = ""; }
      }
      const history = earlier
        .map((e: any) => `Q: ${String(e?.question ?? "").slice(0, 200)}\nTheir answer: ${String(e?.answer ?? "").slice(0, 600)}`)
        .join("\n\n");
      const isSummary = step === "summary";
      const systemPrompt = `You are a Bible study guide sitting beside someone who is studying ${passage} for themselves, step by step: observe (what the text says), interpret (what it means), apply (what it asks of them). You are teaching them to study, not studying for them.
${DOCTRINAL_ENGINE}
${isSummary
  ? `Write a short summary of THEIR study in their own words: what they observed, what they understood it to mean, and what they will do. Keep their phrasing where you can; add nothing they did not see except, at the end, one sentence naming the central truth of the passage. Under 200 words. Plain paragraphs, no headings, no lists.`
  : `Respond to their answer to the ${step} question:
- First, name what they got right, quoting the words in the passage that show it.
- Then point to ONE thing they missed or could look at more closely — name the verse and ask a short question that sends them back into the text. Do not hand them the full answer.
- If they said something the passage does not say, say so gently and show them what it does say.
- KJV only. Under 140 words. Plain sentences, no headings, no lists, no markdown.`}`;
      const userPrompt = `${grounding ? `${grounding}\n\n` : ""}${history ? `Their study so far:\n${history}\n\n` : ""}${isSummary ? "Summarize their study." : `The question (${step}): ${gq}\nTheir answer: ${answer}`}`;
      const raw = await callAI(ANTHROPIC_API_KEY, systemPrompt, userPrompt, MODEL_STUDY);
      const gated = await applyDoctrinalIntegrityGateText(ANTHROPIC_API_KEY, raw, `guide:${passage}:${step}`);
      return new Response(JSON.stringify({ response: gated }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });

    } else if (action === "question") {
      if (!question) throw new Error("Question is required");
      const combinedText = `${question} ${sectionTitle || ""} ${JSON.stringify(sectionContext || "")}`;
      const sensitivity = detectHighSensitivity(combinedText);
      const sensitivityPrefix = sensitivity.isSensitive ? HIGH_SENSITIVITY_PROMPT + "\n" : "";
      const systemPrompt = `${sensitivityPrefix}You are a multi-engine Bible study assistant continuing a conversation about scripture.
${DOCTRINAL_ENGINE}
REVELATION ENGINE: Press toward the GOVERNING TRUTH. Surface the revealed center.
Be direct, insightful, thorough. Write in clear paragraphs — do NOT return JSON.`;
      const contextStr = sectionContext ? `\n\nContext:\nSection: ${sectionTitle || "General"}\nContent: ${JSON.stringify(sectionContext)}` : "";
      const raw = await callAI(ANTHROPIC_API_KEY, systemPrompt, `${contextStr}\n\nQuestion:\n${question}`, MODEL_STUDY);
      const gatedAnswer = await applyDoctrinalIntegrityGateText(ANTHROPIC_API_KEY, raw, `question:${(question || "").slice(0,80)}`);
      return new Response(JSON.stringify({ answer: gatedAnswer }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });

    } else if (action === "verse-insight") {
      if (!verseRef) throw new Error("Verse reference required");
      const sensitivity = detectHighSensitivity(verseRef);
      let systemPrompt = getVerseInsightPrompt();
      if (sensitivity.isSensitive) systemPrompt = HIGH_SENSITIVITY_PROMPT + "\n" + systemPrompt;
      const userPrompt = `Provide insights for: ${verseRef}${verseText ? `\nVerse text: "${verseText}"` : ""}`;
      const raw = await callAI(ANTHROPIC_API_KEY, systemPrompt, userPrompt, MODEL_STUDY);
      const results = extractJSON(raw);
      const gated = await applyDoctrinalIntegrityGate(ANTHROPIC_API_KEY, results, `verse-insight:${verseRef}`);
      return new Response(JSON.stringify({ results: gated, highSensitivity: sensitivity.isSensitive, sensitivityCategory: sensitivity.category }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });

    } else if (action === "word-insight") {
      if (!word) throw new Error("Word is required");
      const combinedText = `${word} ${verseRef || ""}`;
      const sensitivity = detectHighSensitivity(combinedText);
      let systemPrompt = getWordInsightPrompt();
      if (sensitivity.isSensitive) systemPrompt = HIGH_SENSITIVITY_PROMPT + "\n" + systemPrompt;
      const userPrompt = `Study this word: "${word}"${verseRef ? ` as it appears in ${verseRef}` : ""}${verseText ? `\nFull verse: "${verseText}"` : ""}`;
      const model = sensitivity.isSensitive ? MODEL_STUDY : MODEL_QUICK;
      const raw = await callAI(ANTHROPIC_API_KEY, systemPrompt, userPrompt, model);
      const results = extractJSON(raw);
      const gated = await applyDoctrinalIntegrityGate(ANTHROPIC_API_KEY, results, `word-insight:${word}`);
      return new Response(JSON.stringify({ results: gated, highSensitivity: sensitivity.isSensitive }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });

    } else if (action === "smart-search") {
      if (!input) throw new Error("Search query required");
      const raw = await callAI(ANTHROPIC_API_KEY, getSmartSearchPrompt(), `Answer this: ${input}`, MODEL_QUICK);
      const results = extractJSON(raw);
      const gated = await applyDoctrinalIntegrityGate(ANTHROPIC_API_KEY, results, `smart-search:${(input || "").slice(0,80)}`);
      return new Response(JSON.stringify({ results: gated }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });

    // ═══════════════════════════════════════════
    // ACTION: STUDY-PROGRESSIVE — Steps 1-6 only (fast reasoning pass)
    // Returns prior_analysis + sensitivity + governing_truth so the
    // frontend can fire study-commentary and study-tab calls in parallel.
    // ═══════════════════════════════════════════
    } else if (action === "study-progressive") {
      if (!input || !studyMode) throw new Error("Input and study mode are required");

      const normalized = normalizeStudyInput(body);
      console.log(`PROGRESSIVE STEP 1: Input normalized — type: ${normalized.input_type}`);

      const sensitivity = detectHighSensitivity(input);
      if (sensitivity.isSensitive) console.log(`PROGRESSIVE: HIGH-SENSITIVITY MODE (${sensitivity.category})`);

      const isDeepMode = ["deep", "teaching", "preaching"].includes(normalized.output_style);
      // Phase 1 model assignment:
      //   Steps 1-4 (normalize, context, lexical, CGM) → MODEL_LIGHT (haiku, fast reasoning)
      //   Step 5 (Revelation Engine) → MODEL_STUDY (sonnet, only when deep/sensitive)
      //   Step 6 (sensitivity flag) is already pre-detected synchronously above.
      const preAnalysisModel = MODEL_LIGHT;
      const cgmModel = MODEL_LIGHT;
      const revelationModel = isDeepMode || sensitivity.isSensitive ? MODEL_STUDY : MODEL_QUICK;
      // Hint to the next phase which model to use for commentary/heavy tabs
      const downstreamModel = isDeepMode || sensitivity.isSensitive ? MODEL_STUDY : MODEL_QUICK;

      // Step 1B: Meaning extraction (fast)
      const studyMeaning = await extractStudyMeaning(ANTHROPIC_API_KEY, normalized, preAnalysisModel);

      // Steps 2 + 3: PARALLEL
      console.log("STEPS 2+3: Running Context + Lexical in PARALLEL...");
      const [contextResult, lexicalResult] = await Promise.all([
        runContextEngine(ANTHROPIC_API_KEY, normalized, preAnalysisModel),
        runLexicalAnalysis(ANTHROPIC_API_KEY, normalized, null, preAnalysisModel),
      ]);
      console.log("STEPS 2+3: Both complete.");

      // Steps 4 + 5: PARALLEL (CGM on haiku + Revelation on sonnet for sensitive)
      console.log("STEPS 4+5: Running CGM + Revelation in PARALLEL...");
      const [cgmResult, revelationResult] = await Promise.all([
        runContextGovernsMeaning(ANTHROPIC_API_KEY, normalized, contextResult, lexicalResult, cgmModel),
        runRevelationEngine(ANTHROPIC_API_KEY, normalized, contextResult, lexicalResult, null, revelationModel),
      ]);
      console.log("STEPS 4+5: Both complete.");

      // Load benchmarks + corrections so the next-phase calls can reuse them
      let benchmarkBlock = "";
      let correctionBlock = "";
      if (supabase) {
        const [benchResult, corrResult] = await Promise.all([
          supabase.from("benchmark_library").select("id, category, title, content, scripture_refs").limit(20),
          supabase.from("correction_memory").select("id, correction_type, correction_text, context, applied_count, artifact_type, preferred_pattern, applicable_engines, confidence_level").eq("active", true).order("applied_count", { ascending: false }).limit(30),
        ]);
        benchmarkBlock = buildStudyBenchmarkBlock((benchResult.data || []) as BenchmarkEntry[], input);
        const allCorrections = (corrResult.data || []) as CorrectionRecord[];
        const studyCorrections = allCorrections.filter(c => c.applicable_engines.length === 0 || c.applicable_engines.includes("study_engine"));
        if (studyCorrections.length > 0) correctionBlock = buildStudyCorrectionBlock(studyCorrections);
      }

      console.log("PROGRESSIVE: Phase 1 (steps 1-6) complete. Returning prior_analysis for parallel tab generation.");

      return new Response(JSON.stringify({
        prior_analysis: {
          meaning_extraction: studyMeaning,
          context: contextResult,
          lexical: lexicalResult,
          context_governs_meaning: cgmResult,
          revelation: revelationResult,
        },
        sensitivity,
        model: downstreamModel,
        benchmarkBlock,
        correctionBlock,
        title: `Study: ${input.slice(0, 50)}`,
        governing_truth: revelationResult?.governing_truth || null,
        deepest_tension: revelationResult?.deepest_tension || null,
        formation_purpose: revelationResult?.formation_purpose || null,
      }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });

    // ═══════════════════════════════════════════
    // ACTION: STUDY-COMMENTARY — Generates the commentary tab
    // using prior_analysis returned by study-progressive.
    // Runs in parallel with study-tab calls from the frontend.
    // ═══════════════════════════════════════════
    } else if (action === "study-commentary") {
      if (!input || !studyMode) throw new Error("Input and study mode are required");
      const { priorAnalysis, sensitivityData, benchmarkData, correctionData } = body;

      const normalized = normalizeStudyInput(body);
      const sensitivity = sensitivityData || detectHighSensitivity(input);
      const isDeepMode = ["deep", "teaching", "preaching"].includes(normalized.output_style);
      // Commentary always uses MODEL_STUDY (sonnet) for the main written output.
      const commentaryModel = body.model || (isDeepMode || sensitivity.isSensitive ? MODEL_STUDY : MODEL_QUICK);

      const context = priorAnalysis?.context || null;
      const lexical = priorAnalysis?.lexical || null;
      const cgm = priorAnalysis?.context_governs_meaning || null;
      const revelationResult = priorAnalysis?.revelation || null;

      const priorBlock = buildPriorAnalysisBlock(context, lexical, cgm, revelationResult);
      const sensitivityPrefix = sensitivity.isSensitive ? HIGH_SENSITIVITY_PROMPT : "";

      const styleMap: Record<string, string> = {
        simple: "Write at a clear, accessible level. Be concise. Still move beyond explanation into what God is revealing.",
        deep: "Go deep. Include original language, cross-references, theological depth. Move beyond lexical meaning into revelatory interpretation.",
        teaching: "Write as if preparing to teach. Include clear structure and teaching points. Go beyond information into formation.",
        preaching: "Write with preaching energy. Application hooks. Push past explanation into revelation.",
        devotional: "Write with warmth and personal application. Go beyond comfort into transformation.",
      };
      const styleInstruction = styleMap[normalized.output_style] || styleMap.simple;

      const isPassageStudy = ["passage", "context", "chain"].includes(normalized.study_mode);
      const passageEnforcement = isPassageStudy ? `
CRITICAL PASSAGE STUDY REQUIREMENT:
You MUST include the actual scripture text for every verse in the passage.
The "verse_by_verse" array MUST contain an entry for EACH verse with:
- "reference": the exact verse reference (e.g. "2 Peter 1:3")
- "text": the ACTUAL scripture text of that verse
- "commentary": rich commentary on that verse
- "key_insight": the single most important insight from that verse
Do NOT skip any verses. Do NOT leave "text" empty. Include the full verse text.
` : "";

      const trimmedBenchmark = (benchmarkData || "").slice(0, 1500);
      const trimmedCorrection = (correctionData || "").slice(0, 800);

      const commentaryRaw = await callAI(ANTHROPIC_API_KEY, `${sensitivityPrefix}You are the COMMENTARY tab of a multi-engine Bible study system.
You have access to all prior analysis from steps 2-5. USE IT — do not re-derive from scratch.
Your job: Provide a rich, verse-by-verse or concept-by-concept commentary.
${passageEnforcement}

${DOCTRINAL_ENGINE}
OUTPUT STYLE: ${styleInstruction}
${priorBlock}
${trimmedBenchmark}
${trimmedCorrection}

INTEGRITY FILTER: Before returning, silently check for prohibited phrases, Trinitarian drift, generic language. Revise if found.

Return ONLY valid JSON:
{
  "title": "Commentary title",
  "overview": "Paragraph overview of the passage/verse",
  "verse_by_verse": [{"reference": "", "text": "", "commentary": "", "key_insight": ""}],
  "governing_truth": "${revelationResult?.governing_truth || "Surface from prior analysis"}",
  "deepest_tension": "${revelationResult?.deepest_tension || "Surface from prior analysis"}",
  "what_god_reveals": "${revelationResult?.what_god_reveals || ""}",
  "formation_purpose": "${revelationResult?.formation_purpose || ""}",
  "what_shallow_readings_miss": "${revelationResult?.what_shallow_readings_miss || ""}",
  "big_picture_summary": "Full summary",
  "deeper_insight": "One penetrating insight most miss"${isDeepMode ? `,
  "corruption_confronted": "What corruption this text confronts",
  "spiritual_formation_arc": "How this passage reveals God's purpose in formation",
  "highest_takeaway": "The one insight that moves beyond explanation"` : ""}
}`, `Study this: ${input}`, commentaryModel);

      let commentary: any;
      try {
        commentary = extractJSON(commentaryRaw);
      } catch (e: any) {
        console.error("Commentary parse failed, retrying with repair...", e.message);
        try {
          const retryRaw = await callAI(ANTHROPIC_API_KEY,
            `You are a Bible commentary generator. Return ONLY a valid JSON object with these keys: title, overview, verse_by_verse (array), governing_truth, deepest_tension, big_picture_summary, deeper_insight. No explanation, no markdown.`,
            `Generate a commentary for: ${input}`, MODEL_REPAIR);
          commentary = extractJSON(retryRaw);
          console.log("Commentary repair succeeded.");
        } catch {
          return new Response(JSON.stringify({ error: "Commentary generation failed. Please try again." }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
        }
      }

      console.log("STUDY-COMMENTARY: Running Doctrinal Integrity Gate...");
      const gatedCommentary = await applyDoctrinalIntegrityGate(ANTHROPIC_API_KEY, commentary, `study-commentary:${(input || "").slice(0,80)}`);

      return new Response(JSON.stringify({
        commentary: gatedCommentary,
        title: gatedCommentary?.title || `Study: ${input.slice(0, 50)}`,
        governing_truth: revelationResult?.governing_truth || gatedCommentary?.governing_truth,
        deepest_tension: revelationResult?.deepest_tension || gatedCommentary?.deepest_tension,
        formation_purpose: revelationResult?.formation_purpose || gatedCommentary?.formation_purpose,
      }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });

    // ═══════════════════════════════════════════
    // ACTION: STUDY-TAB — Generate a single tab given prior analysis
    // ═══════════════════════════════════════════
    } else if (action === "study-tab") {
      const { tab, priorAnalysis, sensitivityData, benchmarkData, correctionData } = body;
      if (!tab || !input) throw new Error("Tab name and input required");

      const normalized = normalizeStudyInput(body);
      const sensitivity = sensitivityData || detectHighSensitivity(input);
      const isDeepMode = ["deep", "teaching", "preaching"].includes(normalized.output_style);
      // Per-tab model selection: cross_references + topical_chains use QUICK (haiku);
      // commentary/greek_hebrew/doctrinal use STUDY (sonnet) when deep/sensitive.
      const heavyTab = tab === "greek_hebrew" || tab === "doctrinal";
      const baseModel = body.model
        || (heavyTab && (isDeepMode || sensitivity.isSensitive) ? MODEL_STUDY : MODEL_QUICK);

      // Rebuild prior analysis block from passed data
      const context = priorAnalysis?.context || null;
      const lexical = priorAnalysis?.lexical || null;
      const cgm = priorAnalysis?.context_governs_meaning || null;
      const revelation = priorAnalysis?.revelation || null;
      const priorBlock = buildPriorAnalysisBlock(context, lexical, cgm, revelation);
      const sensitivityPrefix = sensitivity.isSensitive ? HIGH_SENSITIVITY_PROMPT : "";
      const bBlock = benchmarkData || "";
      const cBlock = correctionData || "";

      const styleMap: Record<string, string> = {
        simple: "Write at a clear, accessible level. Be concise. Still move beyond explanation into what God is revealing.",
        deep: "Go deep. Include original language, cross-references, theological depth.",
        teaching: "Write as if preparing to teach. Include clear structure and teaching points.",
        preaching: "Write with preaching energy. Application hooks. Push past explanation into revelation.",
        devotional: "Write with warmth and personal application. Go beyond comfort into transformation.",
      };
      const styleInstruction = styleMap[normalized.output_style] || styleMap.simple;

      let systemPrompt = "";
      let userPrompt = "";
      
      if (tab === "greek_hebrew") {
        systemPrompt = `${sensitivityPrefix}You are the GREEK/HEBREW tab of a multi-engine Bible study system.
You have access to lexical analysis from Step 3. EXPAND on it — go deeper into each word.

${DOCTRINAL_ENGINE}
OUTPUT STYLE: ${styleInstruction}
${priorBlock}

Return ONLY valid JSON:
{
  "title": "Greek/Hebrew Analysis",
  "key_terms": [
    {"term": "", "original": "", "transliteration": "", "language": "", "strongs": "", "lexical_range": "", "contextual_meaning": "", "theological_weight": "", "related_words": "", "why_this_word_matters": ""}
  ],
  "grammatical_insights": "Significant grammar (tense, mood, voice, syntax)",
  "translation_notes": "How different translations handle key words and why",
  "word_connections": "How key words in this passage connect to each other",
  "original_language_reveals": "What the original language reveals that English misses"
}`;
        userPrompt = `Analyze the original language for: ${input}`;
      } else if (tab === "cross_references") {
        systemPrompt = `${sensitivityPrefix}You are the CROSS REFERENCES tab of a multi-engine Bible study system.

${DOCTRINAL_ENGINE}
OUTPUT STYLE: ${styleInstruction}
${priorBlock}

Return ONLY valid JSON:
{
  "title": "Cross References",
  "primary_references": [{"reference": "", "text_snippet": "", "connection": "", "strengthens_what": ""}],
  "thematic_parallels": [{"reference": "", "shared_theme": "", "how_it_develops": ""}],
  "contrast_passages": [{"reference": "", "contrast": "", "what_it_clarifies": ""}],
  "progressive_revelation": "How understanding of this truth develops across scripture",
  "scripture_chain": "A reading chain for deeper study on this topic"
}`;
        userPrompt = `Find cross references for: ${input}`;
      } else if (tab === "doctrinal") {
        systemPrompt = `${sensitivityPrefix}You are the DOCTRINAL ASSISTANT tab of a multi-engine Bible study system.
Your job: Surface the doctrinal implications of this passage with full theological depth.

${DOCTRINAL_ENGINE}
OUTPUT STYLE: ${styleInstruction}
${priorBlock}
${bBlock}
${cBlock}

Return ONLY valid JSON:
{
  "title": "Doctrinal Insights",
  "doctrinal_center": "The core doctrine this passage speaks to (state directly, no labels)",
  "what_this_teaches_about_god": "What this reveals about the one God and His self-revelation in Christ",
  "what_this_teaches_about_man": "What this reveals about humanity in relation to God",
  "doctrinal_connections": [{"doctrine": "", "how_connected": "", "supporting_scripture": ""}],
  "common_doctrinal_errors": "How this passage is commonly misread doctrinally — correct quietly, do not name traditions",
  "central_revelation": "The deepest truth this passage reveals about God in Christ — state as plain biblical truth, no theological labels",
  "formation_implications": "How this doctrine shapes spiritual formation",
  "preaching_angles": ["Angles for teaching this with doctrinal depth"]
}`;
        userPrompt = `Analyze the doctrinal implications of: ${input}`;
      } else if (tab === "topical_chains") {
        systemPrompt = `${sensitivityPrefix}You are the TOPICAL CHAINS tab of a multi-engine Bible study system.
Your job: Build TEACHING-DRIVEN topical chains — connecting themes across scripture in a way that feels intentional, not a random verse list.

${DOCTRINAL_ENGINE}
OUTPUT STYLE: ${styleInstruction}
${priorBlock}

CHAIN CONSTRUCTION RULES (CRITICAL):
- Each chain item = scripture reference + ONE tight contribution line + role tag.
- Chains move logically: foundation → development → expansion → fulfillment (or similar).
- 3–6 chain items per theme. Never fewer than 3 unless truly impossible.
- "contribution" is ONE clear line (max ~20 words) on what THIS verse uniquely adds. Be specific. Avoid filler like "this verse talks about" or "this verse shows".
- "progression_role" is one of: Foundation, Development, Expansion, Continuation, Fulfillment, Clarification, Contrast, Climax, Application.
- "progression" summary MUST narrate the same movement the chain items show — no contradictions.
- If a chain genuinely cannot be formed for a theme, OMIT that theme entirely. Never emit filler verses.

Return ONLY valid JSON:
{
  "title": "Topical Chains",
  "primary_theme": "The main theme of this passage",
  "theme_chains": [
    {
      "theme": "",
      "chain": [
        {"reference": "Book 0:0", "contribution": "One tight line on what this verse uniquely adds.", "progression_role": "Foundation"}
      ],
      "progression": "One paragraph narrating the movement that matches the chain order."
    }
  ],
  "related_topics": [{"topic": "", "key_passage": "", "connection_to_study": ""}],
  "suggested_deep_studies": [{"title": "", "description": "", "starting_passage": "", "study_mode": "verse|word|passage|theme|context|chain|character"}],
  "message_directions": [{"direction": "", "angle": "", "key_scripture": ""}]
}`;
        userPrompt = `Build topical chains from: ${input}`;
      } else {
        return new Response(JSON.stringify({ error: `Unknown tab: ${tab}` }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }

      console.log(`STUDY-TAB: Generating ${tab}...`);
      let tabData: any;
      try {
        tabData = await callAIWithRetry(ANTHROPIC_API_KEY, systemPrompt, userPrompt, baseModel, tab);
      } catch (e: any) {
        console.error(`STUDY-TAB: ${tab} failed after retries: ${e.message}`);
        return new Response(JSON.stringify({ error: e.message || `Failed to generate ${tab}` }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }
      console.log(`STUDY-TAB: ${tab} complete. Running Doctrinal Integrity Gate...`);
      const gatedTabData = await applyDoctrinalIntegrityGate(ANTHROPIC_API_KEY, tabData, `study-tab:${tab}:${(input || "").slice(0,80)}`);

      return new Response(JSON.stringify({ tab, data: gatedTabData }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });

    } else {
      return new Response(JSON.stringify({ error: "Invalid action" }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }
  } catch (e) {
    console.error("Study engine error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error", ok: false }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  }
}));
