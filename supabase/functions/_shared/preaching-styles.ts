// Preaching-style scaffolds for sermon generation (Phase 2).
//
// A "scaffold" is the COGNITIVE STRUCTURE layer of a generated message: the
// Pass 1 (burden + thinking-pattern detection) and Pass 2 (draft) prompts that
// govern HOW a message is reasoned and built. The voice profile (built from
// voice_profiles.preaching_mind) sits on top of this as the surface layer, and
// the doctrinal engine (imported from ./doctrinal-voice.ts) composes into every
// scaffold -- it stays the single source of truth for Oneness/Apostolic guardrails.
//
// Phase 2 is structural only. The "revelatory" scaffold below is a VERBATIM
// extraction of the prompts that previously lived inline in simple-generate --
// same text, same structure, same voice DNA, same fallback. Every other style
// key resolves to the revelatory scaffold via REVELATORY_FALLBACK_FOR_NOW, so
// output is byte-identical no matter which style the user selects. Alternative
// scaffolds (topical first) land in Phase 3.
//
// Pass 3 (the doctrinal integrity check) is invariant across all styles and
// stays in simple-generate; it is intentionally NOT part of a scaffold.

import { DOCTRINAL_ENGINE, formatProfileValue } from "./doctrinal-voice.ts";

export type StyleKey =
  | "revelatory"
  | "topical"
  | "narrative"
  | "teaching"
  | "prophetic"
  | "evangelistic";

export interface Pass1Analysis {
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

export interface SectionSpec {
  header: string;
  purpose: string;
}

export interface StyleScaffold {
  key: StyleKey;
  label: string;
  description: string;
  pass1System: string;
  buildPass1Prompt(
    scripture: string,
    topic: string,
    preachingMind: unknown,
    coreIdentity: unknown,
  ): string;
  pass1Fallback: Pass1Analysis;
  buildPass2System(
    pass1: Pass1Analysis,
    voiceBlock: string,
    correctionBlock: string,
    examples: string,
    study: string,
  ): string;
  buildPass2Prompt(scripture: string, topic: string, pass1: Pass1Analysis): string;
  sections: SectionSpec[];
}

// The seven manuscript sections the revelatory Pass 2 prompt emits, in order.
// Descriptive metadata only: buildPass2Prompt carries the literal headers, so
// this array is never read during generation and cannot alter output.
const REVELATORY_SECTIONS: SectionSpec[] = [
  { header: "## Opening", purpose: "Enter inside the text or a declaration; read the primary scripture in full (KJV); direct address to the congregation." },
  { header: "## Context", purpose: "Establish what is actually happening in the passage before moving anywhere else." },
  { header: "## Tension", purpose: "The weight, problem, or confrontation the passage creates in the listener." },
  { header: "## Revelation", purpose: "Build in layers around the governing framework; stay deep inside the concept before transitioning." },
  { header: "## Application", purpose: "Bring the revelation into the listener's life; diagnostic first, then encouraging; declarative authority." },
  { header: "## Prophetic Build", purpose: "Press toward the altar; increase the pressure before the call." },
  { header: "## Altar Call", purpose: "The invitation; congregation engagement; a call to response that ends with weight." },
];

const REVELATORY_SCAFFOLD: StyleScaffold = {
  key: "revelatory",
  label: "Revelatory",
  description:
    "Native cognitive structure: open inside the text, name a governing law/framework, develop one revelation in depth, then move context -> doctrine -> identity. Verbatim Phase-1 prompt set.",
  pass1System: PASS1_SYSTEM,
  buildPass1Prompt,
  pass1Fallback: PASS1_FALLBACK,
  buildPass2System,
  buildPass2Prompt,
  sections: REVELATORY_SECTIONS,
};

// Phase 2: every non-revelatory style intentionally points at the revelatory
// scaffold. The registry shape is real; only one entry is populated. This is the
// safety fallback that keeps output identical until Phase 3 ships real scaffolds.
const REVELATORY_FALLBACK_FOR_NOW: StyleScaffold = REVELATORY_SCAFFOLD;

export const STYLE_SCAFFOLDS: Record<StyleKey, StyleScaffold> = {
  revelatory: REVELATORY_SCAFFOLD,
  topical: REVELATORY_FALLBACK_FOR_NOW,
  narrative: REVELATORY_FALLBACK_FOR_NOW,
  teaching: REVELATORY_FALLBACK_FOR_NOW,
  prophetic: REVELATORY_FALLBACK_FOR_NOW,
  evangelistic: REVELATORY_FALLBACK_FOR_NOW,
};

// Unknown / null / undefined style keys fall back to revelatory. This is what
// guarantees Phase 2 stays byte-identical for every caller, including callers
// that send no style at all or a profile tone value that is not a StyleKey.
export function resolveScaffold(styleKey: string | null | undefined): StyleScaffold {
  return STYLE_SCAFFOLDS[styleKey as StyleKey] ?? STYLE_SCAFFOLDS.revelatory;
}

// ─── Pass parsing + doctrinal check (shared) ─────────────────────────────────
// parsePass1, PASS3_SYSTEM, and parsePass3 are moved here verbatim from
// simple-generate so simple-generate AND job-worker share the SAME Pass 1 parser
// and the SAME Pass 3 doctrinal-integrity filter -- one safety-critical doctrinal
// source, no second copy to drift out of sync.

export function parsePass1(raw: string): Pass1Analysis | null {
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
    return null;
  }
}

// ─── Pass 3: Doctrinal Integrity Check ───────────────────────────────────────

export const PASS3_SYSTEM = `You are a Oneness Pentecostal doctrinal integrity filter. Your sole job is to scan a sermon manuscript for any language that contradicts Oneness/Apostolic theology and correct it.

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

export function parsePass3(raw: string, fallbackDraft: string): string {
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
