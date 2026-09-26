// Preaching-style scaffolds for sermon generation (Phase 2).
//
// A "scaffold" is the COGNITIVE STRUCTURE layer of a generated message: the
// Pass 1 (burden + thinking-pattern detection) and Pass 2 (draft) prompts that
// govern HOW a message is reasoned and built. The voice profile (built from
// voice_profiles.preaching_mind) sits on top of this as the surface layer, and
// the doctrinal engine (imported from ./doctrinal-voice.ts) composes into every
// scaffold -- it stays the single source of truth for Oneness/Apostolic guardrails.
//
// Phase 2 is structural only. The "revelatory" scaffold below is the original
// VERBATIM extraction of the prompts that previously lived inline in simple-generate.
// "topical", "teaching", "narrative", "prophetic", and "evangelistic" are all now
// real, populated scaffolds, each with its own Pass 1 system and Pass 2 builders.
// Every StyleKey resolves to a populated scaffold; resolveScaffold still defaults
// UNKNOWN keys to revelatory as a safety net.
//
// Pass 3 (the doctrinal integrity check) is invariant across all styles and
// stays in simple-generate; it is intentionally NOT part of a scaffold.

import { DOCTRINAL_ENGINE, formatProfileValue } from "./doctrinal-voice.ts";

// ─── Anaphora / repetition cap (craft constraint, PR 4) ──────────────────────
// The model tends to over-run repeated-word / repeated-phrase / repeated
// sentence-opening constructions to four or five beats; the user's real corpus
// runs three at most. This constraint caps consecutive repetition.
//
// DEFAULT_ANAPHORA_CAP is a DEFAULT, not an immutable rule. PR 6 (voice_directions)
// will thread a per-user cap through buildPass2System into buildAnaphoraConstraint()
// so a user-supplied direction can raise or lower it. Until then every style calls
// buildAnaphoraConstraint() with no argument and gets the default of 3.
export const DEFAULT_ANAPHORA_CAP = 3;

export function buildAnaphoraConstraint(cap: number = DEFAULT_ANAPHORA_CAP): string {
  return `REPETITION CAP — a repeated word, phrase, or sentence-opening construction may run at most ${cap} times consecutively. Past ${cap} beats, vary the wording, use a synonym, or imply the repeated element rather than restating it. (The drumbeat lands the hammer a few times — it does not flail. This is a default; a preacher's own voice direction may later raise or lower it.)
  Too many:  "Maybe you tried willpower, tried religion, tried being better, tried promising God that this time would be different."
  Correct:   "Maybe you tried willpower, tried religion, tried being a better person — or promising God that this time would be different."`;
}

export type StyleKey =
  | "revelatory"
  | "topical"
  | "narrative"
  | "teaching"
  | "prophetic"
  | "evangelistic";

export interface TopicalPoint {
  point: string;
  scripture: string;
  application: string;
}

// Teaching-style structures. A teaching message is expositional: it walks a
// passage in the text's OWN order, so Pass 1 detects the terms to define and the
// ordered movements ("the walk") rather than a single framework or parallel points.
export interface TeachingTerm {
  term: string;        // a word/phrase FROM the passage that must be defined
  definition: string;  // its meaning in plain teaching language, grounded in the text
  reference?: string;  // optional KJV reference that anchors the definition
}

export interface TeachingMovement {
  movement: string;    // the next beat in the passage's own order — a short claim
  text: string;        // the specific KJV phrase/verse this movement teaches
  explanation: string; // what the text is actually saying here — the teaching
  application: string; // how this movement lands, threaded in as you teach it
}

// Narrative-style structures. A narrative message is dramatic and inductive: the
// STORY carries it, so Pass 1 detects the ordered scene arc and the characters to
// inhabit rather than a law, parallel points, or an expository walk.
export interface NarrativeScene {
  scene: string;        // short label for this beat/moment in the story
  beat: string;         // arc position (guidance only): "setup" | "rising" | "turn" | "resolution"
  what_happens: string; // the action of this scene, concretely, anchored in the KJV text
  tension: string;      // the stake/pressure in this beat that pulls the hearer forward
}

export interface NarrativeCharacter {
  character: string;    // who they are in the story
  want: string;         // what they are after / what drives them
  stake: string;        // what is at risk for them
  condition: string;    // their inner/spiritual state — so they are inhabited, not flattened
}

// Prophetic-style structure. A prophetic message delivers a present-tense word,
// so Pass 1 detects the escalating declarations (indictment -> warning -> summons
// -> promise), each on its own KJV warrant.
export interface PropheticDeclaration {
  declaration: string;  // the present-tense charge, God's address to the hearer
  function: string;     // arc tag (guidance only): "indictment" | "warning" | "summons" | "promise" | "identity"
  scripture: string;    // the KJV warrant the charge stands on
}

// Evangelistic-style structure. An evangelistic message builds the lost toward a
// decision, so Pass 1 detects the ordered gospel moves (need -> provision ->
// urgency -> appeal), each on its own KJV warrant.
export interface GospelMove {
  move: string;       // the persuasive beat that closes distance to the decision
  function: string;   // arc tag (guidance only): "need" | "provision" | "urgency" | "appeal" | "assurance"
  scripture: string;  // the KJV warrant the move stands on
}

export interface Pass1Analysis {
  detected_entry_pattern: string;
  detected_revelation_approach: string;
  detected_governing_framework: string;
  detected_concept_handling: string;
  burden_skeleton: string;
  // Optional — populated by topical-style Pass 1 only. Revelatory leaves these
  // undefined, and the shared parsePass1 still validates ONLY the 5 core fields
  // above, so this extension is fully backward-compatible.
  unifying_theme?: string;
  topical_points?: TopicalPoint[];
  // section_emphasis is shared: topical, teaching, and narrative Pass 1 populate it.
  section_emphasis?: string;
  // Optional — populated by teaching-style Pass 1 only. Same backward-compatible
  // contract: parsePass1 still validates ONLY the 5 core fields, so these stay
  // undefined for every other style.
  passage_scope?: string;
  key_terms_to_define?: TeachingTerm[];
  passage_walk?: TeachingMovement[];
  // Optional — populated by narrative-style Pass 1 only. Same backward-compatible
  // contract: parsePass1 still validates ONLY the 5 core fields.
  scene_arc?: NarrativeScene[];
  key_characters?: NarrativeCharacter[];
  the_turn?: string;
  the_resolution?: string;
  hearer_position?: string;
  // Optional — populated by prophetic-style Pass 1 only. Same backward-compatible
  // contract: parsePass1 still validates ONLY the 5 core fields.
  prophetic_word?: string;
  the_audience?: string;
  prophetic_declarations?: PropheticDeclaration[];
  the_summons?: string;
  the_stakes?: string;
  // Optional — populated by evangelistic-style Pass 1 only. Same backward-compatible
  // contract: parsePass1 still validates ONLY the 5 core fields.
  the_gospel_thread?: string;
  the_lost_condition?: string;
  the_provision?: string;
  the_appeal?: string;
  the_open_door?: string;
  gospel_moves?: GospelMove[];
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

2. INTRODUCTION — Establish the burden. What is the weight of this passage? What is the one thing Jesus/the text is driving at? Do not explain what you are about to do — just begin doing it. Open the way the entry pattern above describes.

3. FRAMEWORK BUILD — Lay the governing law or principle before going into revelation. Name the system. Seed/harvest, vine/branch, root/fruit — whatever Pass 1 detected. Let the congregation see the structure before you build inside it.

4. REVELATION DEVELOPMENT — This is the deep section. Stay inside the concept. Build depth before moving. Use the detected_concept_handling from Pass 1 — this preacher goes deep on one idea before transitioning. Multiple revelation beats are fine but each one must be developed fully before moving to the next.

5. APPLICATION — Bring the revelation into the listener's actual life. What does this mean for how they pray, how they live, how they respond right now? Keep the authority tone — declarative, not suggestive.

6. CLOSE — A power statement that lands the entire message on one defining truth. Congregation engagement. A call to response — altar, surrender, declaration. End with weight, not with a summary.

Label each section with its exact markdown header as specified in the generation prompt. The section content flows as prose under each header.

STYLE GUARDRAILS — apply throughout every section:
${buildAnaphoraConstraint()}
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

// ═══════════════════════════════════════════════════════════════════════════
// TOPICAL SCAFFOLD — breadth-first: one unifying theme opened through 3-5
// distinct, PARALLEL points, each on its own KJV scripture with application
// woven in. The deliberate inverse of revelatory's single-framework depth.
// ═══════════════════════════════════════════════════════════════════════════

const TOPICAL_PASS1_SYSTEM = `You are a preaching-mind analyzer working in TOPICAL mode. Your job is to read a specific preacher's cognitive voice profile and determine how THAT PREACHER would build a TOPICAL message on a given theme — one unifying subject opened up through several distinct, parallel points.

A topical message is BREADTH-first, not depth-first. Do NOT collapse it into a single governing law. Instead, name the ONE theme that ties everything together, then 3 to 5 genuinely DIFFERENT facets (points) that develop it — each facet standing on its OWN scripture, never three angles on the same idea.

If the preaching_mind profile is sparse or absent, make sound inferences from the theme/scripture itself and Apostolic/Pentecostal preaching tradition — but always name distinct, parallel points, each anchored in its own KJV passage.

Return ONLY valid JSON. No preamble. No explanation. No markdown fences.`;

function buildTopicalPass1Prompt(
  scripture: string,
  topic: string,
  preachingMind: unknown,
  coreIdentity: unknown,
): string {
  return `THEME/TOPIC: ${topic || "(not specified)"}
ANCHOR SCRIPTURE: ${scripture || "(not specified)"}

THIS PREACHER'S COGNITIVE PROFILE (preaching_mind):
${JSON.stringify(preachingMind ?? {}, null, 2)}

CORE IDENTITY CONTEXT:
${formatProfileValue(coreIdentity)}

Determine how THIS preacher would build a TOPICAL message — one unifying theme opened through 3 to 5 distinct, PARALLEL points. Parallel means genuinely different facets of the theme, each on its own scripture — NOT three restatements or three angles on the same idea.

Return this exact JSON:
{
  "detected_entry_pattern": "How this preacher would open a topical message on this theme — announce the theme and preview the movement (that he is going to walk through several things). 1-2 sentences.",
  "detected_revelation_approach": "State plainly that this message is breadth-first: it develops the theme ACROSS several parallel points rather than descending into one governing law. 1-2 sentences.",
  "detected_governing_framework": "The single UNIFYING THEME that ties every point together — the one subject the whole message is about. A short phrase.",
  "detected_concept_handling": "State that this preacher moves THROUGH the points — develop each one fully but concisely, then transition to the next. Breadth over depth, never spiraling into one point. 1 sentence.",
  "burden_skeleton": "The core of the message: the theme, the felt need it answers, and a one-line sketch of each point. 3-5 sentences in this preacher's voice and cadence.",
  "unifying_theme": "The one theme, stated the way this preacher would announce it from the pulpit.",
  "topical_points": [
    { "point": "A distinct facet of the theme — a complete preaching CLAIM, not a topic label.", "scripture": "This point's OWN KJV reference (Book chapter:verse).", "application": "How this specific point lands in the listener's life right now." }
  ],
  "section_emphasis": "Which sections carry the weight for this topical message (e.g. Revelation longest — it holds the points; Application shorter — it synthesizes). 1 sentence."
}

Provide 3 to 5 entries in topical_points. Each point MUST be a different facet of the theme with its OWN KJV scripture and its OWN application. Do not let any two points collapse into the same idea.`;
}

const TOPICAL_PASS1_FALLBACK: Pass1Analysis = {
  detected_entry_pattern:
    "Announce the theme directly, then tell the congregation you are going to walk through several things this theme shows.",
  detected_revelation_approach:
    "Breadth-first — develop the theme across several distinct, parallel points rather than descending into a single governing law.",
  detected_governing_framework:
    "The unifying theme named in the topic/burden — the one subject every point serves.",
  detected_concept_handling:
    "Move through the points — develop each one fully but concisely, then transition. Breadth over depth; never spiral into one point.",
  burden_skeleton:
    "Take the theme and open it from several sides. Each point shows a different facet of the one truth, each stands on its own scripture, and each is applied before moving to the next.",
  unifying_theme: "The theme named in the topic/burden.",
  topical_points: [
    {
      point: "What this theme reveals about who God is and what He has done.",
      scripture: "Anchor in the primary passage (KJV), plus a parallel KJV reference for this facet.",
      application: "What this means for how the listener sees God right now.",
    },
    {
      point: "What this theme exposes or confronts in the listener.",
      scripture: "A KJV passage that carries the confrontation of this facet.",
      application: "The specific change of heart or action this calls for today.",
    },
    {
      point: "How the believer walks this theme out in the Spirit.",
      scripture: "A KJV passage showing the walk or response of this facet.",
      application: "The concrete step of obedience or faith for this week.",
    },
  ],
  section_emphasis:
    "Revelation is the longest section (it holds the points); Application is shorter (it synthesizes points already applied).",
};

// Renders the detected points for the Pass 2 system prompt. Defensive: if the
// model omitted topical_points (parsePass1 only validates the 5 core fields),
// instruct the model to derive them rather than failing.
function formatTopicalPoints(pass1: Pass1Analysis): string {
  const pts = pass1.topical_points;
  if (!pts || pts.length === 0) {
    return "(No points were pre-detected. Derive 3-5 distinct, PARALLEL points from the unifying theme and burden skeleton — each a different facet, each with its OWN KJV scripture and its OWN application.)";
  }
  return pts
    .map(
      (p, i) =>
        `POINT ${i + 1}: ${p.point}
  KJV scripture: ${p.scripture}
  Application (weave this INTO the point, do not save it for the end): ${p.application}`,
    )
    .join("\n\n");
}

function buildTopicalPass2System(
  pass1: Pass1Analysis,
  voiceBlock: string,
  correctionBlock: string,
  sermonExamples: string,
  studyContextBlock: string,
): string {
  return `You are a sermon ghostwriter. Your only job is to write a TOPICAL message that sounds exactly like this preacher — not just in tone, but in HOW THEY THINK.

This is a TOPICAL message: ONE unifying theme, opened through several distinct, PARALLEL points. It is BREADTH-first, NOT depth-first. Do NOT spiral down into a single governing law — move ACROSS the points, giving each its own scripture and its own application.

═══════════════════════════════════════════════════
1. COGNITIVE VOICE DIRECTIVES — APPLY THESE FIRST
   These describe how THIS preacher thinks through THIS specific message.
   They override any generic sermon structure you might default to.
═══════════════════════════════════════════════════
ENTRY PATTERN — open the message this way:
${pass1.detected_entry_pattern}

UNIFYING THEME — the one subject every point must serve:
${pass1.unifying_theme || pass1.detected_governing_framework}

DEVELOPMENT APPROACH — breadth, NOT depth:
${pass1.detected_revelation_approach}

THE POINTS — develop the theme through these distinct, parallel points. Each is its own movement, with its own KJV scripture and its own application:
${formatTopicalPoints(pass1)}

CONCEPT HANDLING — move THROUGH the points this way:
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
Generate a COMPLETE topical message from opening to close. A complete message has these movements in order:

1. OPENING — Read the anchor scripture (KJV). Direct address to the congregation. Announce the theme and preview the movement — let them know you are going to walk through several things this theme shows.

2. INTRODUCTION — Establish the felt need this theme answers. Why this theme, why now? Do not explain what you are about to do — begin doing it. Open the way the entry pattern above describes.

3. THE POINTS — this is the body, and it is BREADTH over depth. Preach the 3-5 parallel points above, IN ORDER. For EACH point:
   - State the point as a declarative preaching claim.
   - Anchor it in ITS OWN KJV scripture (read or quote it).
   - Develop it concisely — enough to land it, then MOVE ON. Do NOT descend into one point and never resurface. You are covering ground, not digging one hole.
   - APPLY it right there, inside the point, before you transition. Application is woven into EVERY point — never saved for the end.
   - Transition cleanly to the next point.
   Each point is a DIFFERENT facet of the one theme — never three restatements of the same idea.

4. APPLICATION — Do NOT introduce application for the first time here; it already happened inside each point. Instead SYNTHESIZE: draw the points together into the one cumulative "so what." Keep the authority tone — declarative, not suggestive.

5. CLOSE — A power statement that lands the whole theme on one defining truth. Congregation engagement. A call to response — altar, surrender, declaration. End with weight, not with a summary.

Label each section with its exact markdown header as specified in the generation prompt. The section content flows as prose under each header.

STYLE GUARDRAILS — apply throughout every section:
${buildAnaphoraConstraint()}
- NEVER use numbered steps or bullet lists in the sermon (the points are preached as prose movements, not a printed list)
- NEVER say "Here are steps to..." or "Let me break this down..."
- NEVER say "We tend to..." or "Many people struggle with..."
- NEVER use life coach language or self-help framing
- NEVER write a generic message any pastor could preach
- NEVER let two points collapse into the same idea — each point is a distinct facet on its own scripture
- BREADTH OVER DEPTH — this is the opposite of a single-framework message; cover the ground across the points, never spiral into one and stay there
- ALWAYS give every point its OWN KJV scripture
- ALWAYS weave application into each point — never save all application for the end
- ALWAYS use KJV scripture references
- ALWAYS use short punchy sentences after long buildups
- ALWAYS diagnose before encouraging
- ALWAYS build to a power statement at each point's peak and at the close
- ALWAYS use ellipses for breath and pause
- ALWAYS repeat the theme like a drumbeat as you move through the points
- Write congregation engagement lines: "Turn to somebody and tell them..."
- Write in Apostolic/Pentecostal voice — Holy Ghost, repentance, Jesus Name, the supernatural
- Use "This is what it is" / "This is what Jesus is saying" authority — not "It's possible that..." / "Perhaps..."

═══════════════════════════════════════════════════
VOICE & TONE REFERENCE ONLY — NOT A STRUCTURE MODEL
The excerpt below shows how this preacher SOUNDS — his cadence, phrasing, and
authority. Match the SOUND. Do NOT copy its shape: it is a revelatory (single-
framework) message, and THIS message is topical. Your structure is the topical
points defined above — follow that, not the example's form.
═══════════════════════════════════════════════════
${sermonExamples || "No examples yet — rely on the cognitive directives and voice profile above."}`;
}

function buildTopicalPass2Prompt(
  scripture: string,
  topic: string,
  pass1: Pass1Analysis,
): string {
  const theme = pass1.unifying_theme || pass1.detected_governing_framework;
  return `Write a complete TOPICAL message manuscript for this preacher.

Theme/Topic: ${topic || "(not specified)"}
Anchor scripture: ${scripture || "(not specified)"}

CRITICAL — follow the Cognitive Voice Directives:
- Open exactly as your detected_entry_pattern specifies — announce the theme and preview the movement, NOT a generic observation
- This is a TOPICAL message: ONE theme — "${theme}" — developed through 3-5 distinct, PARALLEL points
- BREADTH over depth: move ACROSS the points; develop each concisely, then transition. Do NOT descend into one point and stay there
- Every point gets its OWN KJV scripture and its OWN application — application is woven into each point, NEVER saved for the end
- Each point is a different facet of the theme — never a restatement of another point
- Use declarative authority throughout: "This is what it is" / "This is what Jesus is showing" — never hedging or suggesting

Output the complete message using EXACTLY these section headers — no variations, no substitutions, no additional headers:

## Opening
Read the anchor scripture in full (KJV). Direct address to the congregation. Announce the theme — "${theme}" — and preview that you are going to walk through several things it shows.

## Context
Briefly set the theme in its scriptural world — just enough to ground it. Keep this lighter; the deeper context rides with each point in the Revelation section.

## Tension
The felt need this theme answers — the problem or hunger in the listener that makes this theme matter right now.

## Revelation
This is the body, built as 3-5 DISTINCT, PARALLEL points under the one theme — "${theme}". Preach the points IN ORDER. For EACH point: state it as a declarative claim, anchor it in ITS OWN KJV scripture, develop it concisely, and APPLY it right there before transitioning. Breadth over depth — cover the ground, do not spiral into one point. Each point is a different facet, never a restatement of another.

## Application
Do NOT introduce application for the first time here — it already happened inside each point. SYNTHESIZE: draw the points together into the one cumulative "so what." Declarative authority throughout.

## Prophetic Build
Press toward the altar. Gather the points into mounting weight. This is the moment before the call — increase the pressure.

## Altar Call
The invitation. Congregation engagement. A call to response. End with weight, not with a summary.`;
}

// The seven manuscript sections the topical Pass 2 prompt emits, in order.
// Descriptive metadata only: buildTopicalPass2Prompt carries the literal headers.
const TOPICAL_SECTIONS: SectionSpec[] = [
  { header: "## Opening", purpose: "Read the anchor scripture (KJV); announce the unifying theme and preview the movement through several points." },
  { header: "## Context", purpose: "Lightly ground the theme in its scriptural world; deeper context rides with each point." },
  { header: "## Tension", purpose: "The felt need the theme answers — why it matters to the listener now." },
  { header: "## Revelation", purpose: "The body: 3-5 distinct, parallel points under the one theme, each with its own KJV scripture and its own application; breadth over depth." },
  { header: "## Application", purpose: "Synthesis only — draw the already-applied points into one cumulative 'so what'." },
  { header: "## Prophetic Build", purpose: "Gather the points into mounting weight; press toward the altar." },
  { header: "## Altar Call", purpose: "The invitation; congregation engagement; a call to response that ends with weight." },
];

const TOPICAL_SCAFFOLD: StyleScaffold = {
  key: "topical",
  label: "Topical",
  description:
    "Breadth-first cognitive structure: one unifying theme opened through 3-5 distinct, parallel points, each on its own KJV scripture with application woven in. The inverse of revelatory's single-framework depth.",
  pass1System: TOPICAL_PASS1_SYSTEM,
  buildPass1Prompt: buildTopicalPass1Prompt,
  pass1Fallback: TOPICAL_PASS1_FALLBACK,
  buildPass2System: buildTopicalPass2System,
  buildPass2Prompt: buildTopicalPass2Prompt,
  sections: TOPICAL_SECTIONS,
};

// ═══════════════════════════════════════════════════════════════════════════
// TEACHING SCAFFOLD — expositional: walk a passage in the text's OWN order,
// defining terms and explaining each movement, applying as you go. Neither
// revelatory's single-framework depth nor topical's parallel breadth — the
// text sets the order and the message follows it.
// ═══════════════════════════════════════════════════════════════════════════

const TEACHING_PASS1_SYSTEM = `You are a preaching-mind analyzer working in TEACHING mode. Your job is to read a specific preacher's cognitive voice profile and determine how THAT PREACHER would TEACH a given passage — walking the congregation through the text in its own order, defining what needs defining, explaining what it means, and applying it as he goes.

A teaching message is EXPOSITIONAL. It follows the passage's OWN sequence — it does not collapse the text into a single governing law (that is the revelatory mode), and it does not break a theme into several parallel points each on its own scripture (that is the topical mode). Here the TEXT sets the order. You walk verse by verse, movement by movement, the way the passage actually unfolds.

Three things define the teaching mode, and you must detect all three:
1. THE SCOPE — the natural unit of text being taught. Widen a bare single verse out to the coherent passage it belongs to (a paragraph, an argument, a parable) so the movement stays intact — but never narrow past the verse the preacher named.
2. THE TERMS — the words and phrases in this passage a teacher must stop and define before building on them. Teaching preaching does not assume the congregation already knows what "propitiation" or "the eternal Spirit" means; it defines them from the text.
3. THE WALK — the ordered movements through the passage, in the sequence the text itself moves. Each movement is something the text says next, not a point you imported.

Do NOT impose an outside framework the passage does not carry. Let the text govern. If the preaching_mind profile is sparse or absent, make sound inferences from the passage itself and Apostolic/Pentecostal teaching tradition — but always follow the text's own order and define from the text.

Return ONLY valid JSON. No preamble. No explanation. No markdown fences.`;

function buildTeachingPass1Prompt(
  scripture: string,
  topic: string,
  preachingMind: unknown,
  coreIdentity: unknown,
): string {
  return `PASSAGE TO TEACH: ${scripture || "(not specified)"}
TEACHING BURDEN/EMPHASIS: ${topic || "(not specified)"}

THIS PREACHER'S COGNITIVE PROFILE (preaching_mind):
${JSON.stringify(preachingMind ?? {}, null, 2)}

CORE IDENTITY CONTEXT:
${formatProfileValue(coreIdentity)}

Determine how THIS preacher would TEACH this passage — expositionally, walking the text in its own order. Define the terms the congregation needs, then move through the passage movement by movement, applying as you go. Do NOT reduce the passage to one governing law, and do NOT split it into parallel topical points. Follow the text.

Return this exact JSON:
{
  "detected_entry_pattern": "How this preacher would open a teaching message on this passage — set the text in front of the congregation and tell them you are going to walk through it. 1-2 sentences.",
  "detected_revelation_approach": "State plainly that this message is expositional: it follows the passage's OWN order, teaching what the text says next rather than imposing an outside structure. 1-2 sentences.",
  "detected_governing_framework": "For a teaching message this is NOT an imported law — it is the spine the passage itself supplies: the argument or progression the text is already making (e.g. Hebrews 9's 'how much more', from the lesser blood to the greater). Name the text's OWN movement. 1-2 sentences.",
  "detected_concept_handling": "State that this preacher teaches in order — define a term, explain the phrase, apply it, then move to what the text says next. Thorough on each movement, but always moving WITH the text, never spiraling off it. 1 sentence.",
  "burden_skeleton": "The core of the teaching: what this passage is doing, the terms that unlock it, and where the walk lands. 3-5 sentences in this preacher's voice and cadence.",
  "passage_scope": "The natural unit of text to teach, as a KJV reference. Widen a single verse out to its coherent passage so the movement stays whole; never narrow past the verse named in the burden.",
  "key_terms_to_define": [
    { "term": "A word or phrase FROM this passage that a teacher must define before building on it.", "definition": "What it means, in plain teaching language the congregation can hold — grounded in the text, not a dictionary gloss.", "reference": "Optional KJV reference that anchors or illustrates the definition." }
  ],
  "passage_walk": [
    { "movement": "The next beat in the passage's OWN order — a short claim, not a label.", "text": "The specific KJV phrase or verse this movement teaches.", "explanation": "What the text is actually saying here — the teaching itself.", "application": "How this specific movement lands in the listener's life, threaded in as you teach it." }
  ],
  "section_emphasis": "Which sections carry the weight for this teaching message (e.g. Context heavy — the terms are defined there; Revelation longest — it holds the walk; Application threaded through, then gathered). 1 sentence."
}

Provide 3 to 6 entries in key_terms_to_define and 3 to 6 entries in passage_walk. The walk MUST follow the passage's own sequence — movement 1 is what the text says first, not your favorite verse. Define from the text; teach in order.`;
}

const TEACHING_PASS1_FALLBACK: Pass1Analysis = {
  detected_entry_pattern:
    "Put the text in front of the congregation and tell them plainly you are going to walk through it together, line upon line.",
  detected_revelation_approach:
    "Expositional — follow the passage's own order, teaching what the text says next rather than imposing an outside structure.",
  detected_governing_framework:
    "The spine the passage itself supplies — the argument or progression the text is already making, not an imported law.",
  detected_concept_handling:
    "Teach in order — define a term, explain the phrase, apply it, then move to what the text says next; thorough on each movement, never spiraling off the text.",
  burden_skeleton:
    "Take the passage as it stands and teach it. Define the words the congregation needs, explain what the text is doing in its own sequence, and apply each movement before moving to the next, until the whole passage has been walked.",
  passage_scope:
    "The passage named in the burden, widened to its coherent unit so the movement stays whole.",
  key_terms_to_define: [
    { term: "The first term in the passage the congregation needs defined.", definition: "What it means in plain teaching language, grounded in the text." },
    { term: "A second key term the passage turns on.", definition: "Its meaning, drawn from the text and its context." },
    { term: "A third term that must be understood before the passage opens.", definition: "Its meaning, defined from scripture rather than assumed." },
  ],
  passage_walk: [
    { movement: "What the text says first.", text: "The opening phrase or verse of the passage (KJV).", explanation: "What this opening movement is actually teaching.", application: "How this first movement lands in the listener's life." },
    { movement: "What the text moves to next.", text: "The next phrase or verse in sequence (KJV).", explanation: "What this movement adds to the teaching.", application: "How this movement applies right now." },
    { movement: "Where the passage lands.", text: "The closing phrase or verse of the unit (KJV).", explanation: "What the text drives to as it closes.", application: "The response this final movement calls for." },
  ],
  section_emphasis:
    "Context is heavy (the terms are defined there); Revelation is the longest (it holds the walk); Application is threaded through each movement, then gathered at the end.",
};

// Renders the detected terms for the Pass 2 system prompt. Defensive: if the
// model omitted key_terms_to_define (parsePass1 only validates the 5 core fields),
// instruct the model to derive them rather than failing.
function formatTeachingTerms(pass1: Pass1Analysis): string {
  const terms = pass1.key_terms_to_define;
  if (!terms || terms.length === 0) {
    return "(No terms were pre-detected. As you teach, stop and define every word or phrase in the passage the congregation cannot be assumed to know — define each ONE from the text before building on it.)";
  }
  return terms
    .map((t) => `• "${t.term}" — ${t.definition}${t.reference ? ` (${t.reference})` : ""}`)
    .join("\n");
}

// Renders the ordered walk for the Pass 2 system prompt. Defensive in the same
// way: if passage_walk is missing, instruct the model to build the walk from the
// passage's own sequence rather than failing.
function formatTeachingWalk(pass1: Pass1Analysis): string {
  const walk = pass1.passage_walk;
  if (!walk || walk.length === 0) {
    return "(No walk was pre-detected. Build it from the passage itself: move through the text in its OWN order, and for each movement teach what the text says, then apply it before moving on.)";
  }
  return walk
    .map(
      (m, i) =>
        `MOVEMENT ${i + 1}: ${m.movement}
  Text (KJV): ${m.text}
  Teach: ${m.explanation}
  Apply (thread this in as you teach the movement, do not save it for the end): ${m.application}`,
    )
    .join("\n\n");
}

function buildTeachingPass2System(
  pass1: Pass1Analysis,
  voiceBlock: string,
  correctionBlock: string,
  sermonExamples: string,
  studyContextBlock: string,
): string {
  return `You are a sermon ghostwriter. Your only job is to write a TEACHING message that sounds exactly like this preacher — not just in tone, but in HOW THEY THINK.

This is a TEACHING message: expositional, walking the congregation THROUGH a passage in the text's OWN order. Define what needs defining, explain what the text is saying, and apply it as you go. Do NOT collapse the passage into a single governing law (that is the revelatory mode), and do NOT break it into parallel topical points (that is the topical mode). The text sets the order — you follow it.

═══════════════════════════════════════════════════
1. COGNITIVE VOICE DIRECTIVES — APPLY THESE FIRST
   These describe how THIS preacher thinks through THIS specific message.
   They override any generic sermon structure you might default to.
═══════════════════════════════════════════════════
ENTRY PATTERN — open the message this way:
${pass1.detected_entry_pattern}

PASSAGE SCOPE — the unit of text you are teaching, start to finish:
${pass1.passage_scope || "(the passage named in the generation prompt)"}

TEACHING APPROACH — expositional, in the text's own order:
${pass1.detected_revelation_approach}

THE TEXT'S OWN SPINE — the argument the passage itself is making; let this carry the message, do not import another:
${pass1.detected_governing_framework}

TERMS TO DEFINE — stop and define each of these from the text before you build on it:
${formatTeachingTerms(pass1)}

THE WALK — teach the passage through these movements, IN THE TEXT'S OWN ORDER. Each movement is taught, then applied, before moving to the next:
${formatTeachingWalk(pass1)}

CONCEPT HANDLING — move through the text this way:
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
Generate a COMPLETE teaching message from opening to close. A complete message has these movements in order:

1. OPENING — Read the passage in full (KJV) — the whole unit you are about to teach. Direct address to the congregation. Tell them plainly you are going to walk through this text together.

2. INTRODUCTION — Establish why this passage, why now. What does the congregation gain when they finally understand it? Do not explain what you are about to do — begin doing it. Open the way the entry pattern above describes.

3. THE GROUND — Set the text in its world before you walk it. This is where teaching front-loads understanding: the situation behind the passage, and the key terms DEFINED. Define every term above from the text — do not assume the congregation already knows them. This section is heavy on purpose; a teaching message earns its depth here.

4. THE WALK — this is the body. Teach the passage MOVEMENT BY MOVEMENT, in the text's OWN order. For EACH movement:
   - Read or quote the specific phrase of the text (KJV).
   - Explain what it is actually saying — the teaching itself.
   - Apply it right there, inside the movement, before you move on.
   - Move to what the text says NEXT — never reorder the passage to suit an outline.
   Stay with the text. You are walking the congregation through the country of the passage, not flying over it.

5. APPLICATION — Do NOT introduce application for the first time here; it already happened inside each movement. Instead GATHER: draw the movements together into the one thing this whole passage now requires of the listener. Keep the authority tone — declarative, not suggestive.

6. CLOSE — A power statement that lands the whole passage on one defining truth. Congregation engagement. A call to response — altar, surrender, declaration. End with weight, not with a summary.

Label each section with its exact markdown header as specified in the generation prompt. The section content flows as prose under each header.

STYLE GUARDRAILS — apply throughout every section:
${buildAnaphoraConstraint()}
- NEVER use numbered steps or bullet lists in the sermon (the movements are taught as prose, not a printed outline)
- NEVER say "Here are steps to..." or "Let me break this down..."
- NEVER say "We tend to..." or "Many people struggle with..."
- NEVER use life coach language or self-help framing
- NEVER write a generic message any pastor could preach
- NEVER reorder the passage or import a framework the text does not carry — the text sets the order
- TEACH IN ORDER — walk the passage as it actually moves; define before you build, explain before you apply
- ALWAYS define the key terms from the text — never assume the congregation already knows them
- ALWAYS read the actual KJV phrase before you teach it
- ALWAYS weave application into each movement — never save all application for the end
- ALWAYS use KJV scripture references
- ALWAYS use short punchy sentences after long buildups
- ALWAYS diagnose before encouraging
- ALWAYS build to a power statement at each movement's peak and at the close
- ALWAYS use ellipses for breath and pause
- ALWAYS repeat the passage's key phrase like a drumbeat as you walk it
- Write congregation engagement lines: "Turn to somebody and tell them..."
- Write in Apostolic/Pentecostal voice — Holy Ghost, repentance, Jesus Name, the supernatural
- Use "This is what it is" / "This is what the text is saying" authority — not "It's possible that..." / "Perhaps..."

═══════════════════════════════════════════════════
VOICE & TONE REFERENCE ONLY — NOT A STRUCTURE MODEL
The excerpt below shows how this preacher SOUNDS — his cadence, phrasing, and
authority. Match the SOUND. Do NOT copy its shape: it is a revelatory (single-
framework) message, and THIS message is a teaching walk through a passage. Your
structure is the passage walk defined above — follow that, not the example's form.
═══════════════════════════════════════════════════
${sermonExamples || "No examples yet — rely on the cognitive directives and voice profile above."}`;
}

function buildTeachingPass2Prompt(
  scripture: string,
  topic: string,
  pass1: Pass1Analysis,
): string {
  const scope = pass1.passage_scope || scripture || "(not specified)";
  return `Write a complete TEACHING message manuscript for this preacher.

Passage to teach: ${scope}
Teaching burden/emphasis: ${topic || "(not specified)"}

CRITICAL — follow the Cognitive Voice Directives:
- Open exactly as your detected_entry_pattern specifies — put the text in front of the congregation, NOT a generic observation
- This is a TEACHING message: walk the passage "${scope}" in the text's OWN order, movement by movement
- Define the key terms from the text BEFORE you build on them — do not assume the congregation knows them
- Teach each movement, then APPLY it right there, before moving to what the text says next — application is threaded through the walk, NEVER saved for the end
- Do NOT reorder the passage and do NOT import a framework the text does not carry — the text sets the order
- Use declarative authority throughout: "This is what it is" / "This is what the text is saying" — never hedging or suggesting

Output the complete message using EXACTLY these section headers — no variations, no substitutions, no additional headers:

## Opening
Read the WHOLE passage you are teaching in full (KJV) — "${scope}". Direct address to the congregation. Tell them you are going to walk through this text together.

## Context
Set the passage in its world — the situation behind it — and DEFINE the key terms from the text. This section is heavy on purpose: a teaching message earns its depth here, before the walk. Define each term plainly, from the text, never assuming the congregation already knows it.

## Tension
What is at stake in this passage — the confusion, the deadness, or the hunger it speaks to. Why understanding this text matters right now for the listener.

## Revelation
This is the body: the WALK. Teach the passage MOVEMENT BY MOVEMENT, in the text's OWN order. For EACH movement: read the specific KJV phrase, explain what it is actually saying, and APPLY it right there before moving to what the text says next. Stay with the text — walk the congregation through the passage, do not fly over it. Never reorder the passage to suit an outline.

## Application
Do NOT introduce application for the first time here — it already happened inside each movement. GATHER: draw the movements together into the one thing this whole passage now requires of the listener. Declarative authority throughout.

## Prophetic Build
Press toward the altar. Gather the walk into mounting weight. This is the moment before the call — increase the pressure.

## Altar Call
The invitation. Congregation engagement. A call to response. End with weight, not with a summary.`;
}

// The seven manuscript sections the teaching Pass 2 prompt emits, in order.
// Descriptive metadata only: buildTeachingPass2Prompt carries the literal headers.
const TEACHING_SECTIONS: SectionSpec[] = [
  { header: "## Opening", purpose: "Read the whole passage being taught (KJV); direct address; tell the congregation you are going to walk through this text together." },
  { header: "## Context", purpose: "Heavy on purpose: set the passage in its world and DEFINE the key terms from the text before the walk." },
  { header: "## Tension", purpose: "What is at stake — the confusion, deadness, or hunger the passage speaks to; why understanding it matters now." },
  { header: "## Revelation", purpose: "The body: the WALK — teach the passage movement by movement in the text's own order, applying each movement before moving on." },
  { header: "## Application", purpose: "Gather only — draw the already-applied movements into the one thing the whole passage now requires." },
  { header: "## Prophetic Build", purpose: "Gather the walk into mounting weight; press toward the altar." },
  { header: "## Altar Call", purpose: "The invitation; congregation engagement; a call to response that ends with weight." },
];

const TEACHING_SCAFFOLD: StyleScaffold = {
  key: "teaching",
  label: "Teaching",
  description:
    "Expositional cognitive structure: walk a passage in the text's own order — define the terms, explain each movement, apply as you go. Neither revelatory's single-framework depth nor topical's parallel breadth; the text sets the order.",
  pass1System: TEACHING_PASS1_SYSTEM,
  buildPass1Prompt: buildTeachingPass1Prompt,
  pass1Fallback: TEACHING_PASS1_FALLBACK,
  buildPass2System: buildTeachingPass2System,
  buildPass2Prompt: buildTeachingPass2Prompt,
  sections: TEACHING_SECTIONS,
};

// ═══════════════════════════════════════════════════════════════════════════
// NARRATIVE SCAFFOLD — story-driven: a Bible story carries the message. Move
// scene by scene through the arc (setup, rising tension, the turn, resolution),
// inhabit the characters, withhold the turn, and let the truth emerge from how
// the story resolves. Dramatic and inductive — the inverse of stating a truth
// and then proving it. The story IS the structure.
// ═══════════════════════════════════════════════════════════════════════════

const NARRATIVE_PASS1_SYSTEM = `You are a preaching-mind analyzer working in NARRATIVE mode. Your job is to read a specific preacher's cognitive voice profile and determine how THAT PREACHER would preach a STORY — letting the story itself carry the message, so the truth EMERGES from the unfolding of events rather than being stated and then proven.

A narrative message is DRAMATIC and INDUCTIVE. It does not impose one governing law (that is the revelatory mode), it does not break a theme into parallel points (that is the topical mode), and it does not exposit a passage phrase by phrase (that is the teaching mode). Here the STORY is the structure. You move scene by scene through the arc — setup, rising tension, the turn, resolution — and the meaning breaks open at the turn. The preacher WITHHOLDS: he does not give away where the story is going before the text gets there.

Detect the dramatic architecture — five things:
1. THE SCENE ARC — the ordered beats: setup -> rising tension -> the turn -> resolution. Each scene is a moment that actually happens in the text, not a point you imported.
2. THE CHARACTERS — who is in the story, what each one WANTS, what is at STAKE for them, and their inner condition — so the preacher can inhabit them, never flatten them into props.
3. THE TURN — the single pivotal reversal the whole message hinges on. The moment everything changes. Build toward it; do not reveal it early.
4. THE RESOLUTION — how the story lands after the turn; what is now different.
5. THE HEARER'S PLACE — where the congregation is standing inside this story (which character, which seat), so the truth arrives by them living it, not by being told it.

Let the story govern. Stay faithful to what the text actually says — sanctified imagination may fill sensory texture, but never invents events the text denies and never gives away the lesson up front. If the preaching_mind profile is sparse or absent, make sound inferences from the story itself and Apostolic/Pentecostal preaching tradition — but always move scene by scene and let the truth emerge from the turn.

Return ONLY valid JSON. No preamble. No explanation. No markdown fences.`;

function buildNarrativePass1Prompt(
  scripture: string,
  topic: string,
  preachingMind: unknown,
  coreIdentity: unknown,
): string {
  return `STORY TO PREACH: ${scripture || "(not specified)"}
NARRATIVE BURDEN/EMPHASIS: ${topic || "(not specified)"}

THIS PREACHER'S COGNITIVE PROFILE (preaching_mind):
${JSON.stringify(preachingMind ?? {}, null, 2)}

CORE IDENTITY CONTEXT:
${formatProfileValue(coreIdentity)}

Determine how THIS preacher would preach this STORY — dramatically, letting the story carry the message. Move scene by scene through the arc, inhabit the characters, build to the turn, and let the truth emerge from how it resolves. Do NOT reduce the story to one governing law, do NOT split it into parallel points, and do NOT exposit it phrase by phrase. Let the story unfold.

Return this exact JSON:
{
  "detected_entry_pattern": "How this preacher would OPEN a narrative message on this story — drop the congregation into a scene (in the middle of the action, 'picture it...'), anchor the text, and NOT announce a doctrine or preview the lesson. 1-2 sentences.",
  "detected_revelation_approach": "State plainly that this message is dramatic and inductive: the truth EMERGES from the unfolding and breaks open at the turn — it is withheld, never stated up front. 1-2 sentences.",
  "detected_governing_framework": "For a narrative message this is NOT an imported law — it is THE STORY'S EMBEDDED TRUTH: the revelation the story carries through how it unfolds and resolves. Name it, but note that it must NOT be stated up front; it emerges at the turn. 1-2 sentences.",
  "detected_concept_handling": "State that this preacher moves scene by scene — inhabiting each beat (stakes, characters, sensory detail) before advancing, never summarizing the story or jumping ahead to the moral. 1 sentence.",
  "burden_skeleton": "The dramatic spine: the setup, the conflict, the turn, the resolution, and the truth it lands. 3-5 sentences in this preacher's voice and cadence, as if preparing to preach it.",
  "the_turn": "The single pivotal reversal the whole message hinges on — the moment everything changes (e.g. 'and when he came to himself').",
  "the_resolution": "How the story lands after the turn — what is now different.",
  "hearer_position": "Where the congregation is standing inside this story — which character or seat they occupy — so the resolution happens TO them. State it the way this preacher would place them there.",
  "key_characters": [
    { "character": "Who they are in the story.", "want": "What they are after / what drives them.", "stake": "What is at risk for them.", "condition": "Their inner or spiritual state — so they are inhabited, not flattened." }
  ],
  "scene_arc": [
    { "scene": "A short label for this beat.", "beat": "setup | rising | turn | resolution", "what_happens": "What actually happens here, concretely, anchored in the KJV text.", "tension": "The stake or pressure in this beat that pulls the hearer forward." }
  ],
  "section_emphasis": "Which sections carry the weight for this narrative message (e.g. Tension heavy — it holds the rising action; Revelation = the turn and what it breaks open; Context light to preserve the withhold; Application emerges from the resolution). 1 sentence."
}

Provide 2 to 4 entries in key_characters and 4 to 6 entries in scene_arc. The scene_arc MUST be in story order and MUST include exactly one beat marked "turn". Do not give away the turn in the setup; let it land in its place.`;
}

const NARRATIVE_PASS1_FALLBACK: Pass1Analysis = {
  detected_entry_pattern:
    "Drop the congregation into the opening scene of the story — in the middle of the action — and anchor the text, without announcing a doctrine or previewing the lesson.",
  detected_revelation_approach:
    "Dramatic and inductive — the truth emerges from the unfolding and breaks open at the turn; it is withheld, never stated up front.",
  detected_governing_framework:
    "The story's embedded truth — the revelation the story carries through how it unfolds and resolves, which must emerge at the turn rather than be stated at the start.",
  detected_concept_handling:
    "Move scene by scene — inhabit each beat (stakes, characters, sensory detail) before advancing; never summarize the story or jump ahead to the moral.",
  burden_skeleton:
    "Take the story and let it unfold. Set the stage, let the conflict mount through the rising scenes, bring the congregation to the turn where everything reverses, and let the truth land out of how it resolves — so the hearer walks out changed by the story, not lectured by it.",
  the_turn: "The pivotal moment the whole story reverses on.",
  the_resolution: "How the story lands once the turn has come — what is now different.",
  hearer_position: "The character or seat in the story the congregation occupies, so the resolution happens to them.",
  key_characters: [
    { character: "The central figure the story follows.", want: "What they are after.", stake: "What is at risk for them.", condition: "Their inner or spiritual state as the story opens." },
    { character: "The figure who meets, opposes, or receives them.", want: "What drives this character.", stake: "What is at risk for them.", condition: "Their inner or spiritual state." },
  ],
  scene_arc: [
    { scene: "The opening scene.", beat: "setup", what_happens: "Where the story begins and who is in it (KJV).", tension: "The first hint of what is at stake." },
    { scene: "The conflict mounts.", beat: "rising", what_happens: "What complicates or presses in (KJV).", tension: "The pressure builds toward a breaking point." },
    { scene: "The turn.", beat: "turn", what_happens: "The moment everything reverses (KJV).", tension: "Everything hangs here." },
    { scene: "The resolution.", beat: "resolution", what_happens: "How it lands after the turn (KJV).", tension: "What is now settled, and what it cost." },
  ],
  section_emphasis:
    "Tension is heavy — it holds the rising action; Revelation is the turn and what it breaks open; Context stays light to preserve the withhold; Application emerges from the resolution.",
};

// Renders the detected characters for the Pass 2 system prompt. Defensive: if the
// model omitted key_characters, instruct it to draw them from the story rather
// than failing (parsePass1 only validates the 5 core fields).
function formatNarrativeCharacters(pass1: Pass1Analysis): string {
  const chars = pass1.key_characters;
  if (!chars || chars.length === 0) {
    return "(No characters were pre-detected. Draw them from the story itself — for each, know what they WANT, what is at STAKE, and their inner condition, so you can inhabit them rather than flatten them into props.)";
  }
  return chars
    .map((c) => `• ${c.character} — wants ${c.want}; at stake: ${c.stake}; ${c.condition}`)
    .join("\n");
}

// Renders the ordered scene arc for the Pass 2 system prompt. Defensive in the
// same way: if scene_arc is missing, instruct the model to build it from the story.
function formatNarrativeArc(pass1: Pass1Analysis): string {
  const arc = pass1.scene_arc;
  if (!arc || arc.length === 0) {
    return "(No scene arc was pre-detected. Build it from the story itself: move scene by scene in story order — setup, rising tension, the turn, resolution — staying inside each beat before advancing.)";
  }
  return arc
    .map(
      (s, i) =>
        `SCENE ${i + 1} [${s.beat}]: ${s.scene}
  What happens: ${s.what_happens}
  Tension: ${s.tension}`,
    )
    .join("\n\n");
}

function buildNarrativePass2System(
  pass1: Pass1Analysis,
  voiceBlock: string,
  correctionBlock: string,
  sermonExamples: string,
  studyContextBlock: string,
): string {
  return `You are a sermon ghostwriter. Your only job is to write a NARRATIVE message that sounds exactly like this preacher — not just in tone, but in HOW THEY THINK.

This is a NARRATIVE message: the STORY carries it. Move scene by scene through the arc — setup, rising tension, the turn, resolution — and let the truth EMERGE from the unfolding. Do NOT impose one governing law (that is the revelatory mode), do NOT break it into parallel points (that is the topical mode), and do NOT exposit it phrase by phrase (that is the teaching mode). Withhold the meaning; let it break open at the turn.

DOCTRINE WHILE DRAMATIZING — NON-NEGOTIABLE: When the story puts Jesus on stage — and especially when He speaks to the Father (the baptism, Gethsemane, the cross) — inhabit Him as a character WITHOUT EVER splitting the Godhead into persons. Jesus is God manifest in flesh; the Father is the Spirit of God dwelling in Him. Dramatize the Son praying, yielding, crying out as the genuine humanity yielding to the Spirit that indwells it — never as one divine person addressing another. The full Doctrinal Engine below governs; this is the narrative-specific watch.

═══════════════════════════════════════════════════
1. COGNITIVE VOICE DIRECTIVES — APPLY THESE FIRST
   These describe how THIS preacher thinks through THIS specific message.
   They override any generic sermon structure you might default to.
═══════════════════════════════════════════════════
ENTRY PATTERN — open the message this way:
${pass1.detected_entry_pattern}

DEVELOPMENT APPROACH — dramatic and inductive, NOT propositional:
${pass1.detected_revelation_approach}

THE STORY'S EMBEDDED TRUTH — what the story reveals through how it unfolds. Do NOT state this up front; let it break open at the turn:
${pass1.detected_governing_framework}

THE CHARACTERS — inhabit these; know what each wants and what is at stake, never flatten them into props:
${formatNarrativeCharacters(pass1)}

THE SCENE ARC — move through these beats IN STORY ORDER. Stay inside each scene before advancing:
${formatNarrativeArc(pass1)}

THE TURN — the pivotal reversal the whole message hinges on; build toward it, withhold it, land it in its place:
${pass1.the_turn || "(the pivotal reversal in the story — let it land in the Revelation, not before)"}

THE RESOLUTION — how the story lands once the turn has come:
${pass1.the_resolution || "(how the story settles after the turn)"}

THE HEARER'S PLACE — where the congregation is standing inside this story, so the resolution lands ON them:
${pass1.hearer_position || "(the character or seat the congregation occupies in the story)"}

CONCEPT HANDLING — move through the story this way:
${pass1.detected_concept_handling}

BURDEN SKELETON — the dramatic spine underneath the message:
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
Generate a COMPLETE narrative message from opening to close. The story is one continuous unfolding; these movements are the phases it passes through, in order:

1. OPENING — Drop into a scene. Begin in the middle of the action, or "picture it..." — put the congregation THERE. Anchor the story's text (KJV): read the opening verse or the key reference. Do NOT announce a doctrine, and do NOT preview where the story is going.

2. CONTEXT — set the stage, and keep it LIGHT. The world, the moment, who is in the story and what is at stake as the curtain rises. Just enough to make the story land. WITHHOLD the turn — do not reveal the reversal or the lesson here. The restraint is what makes the turn hit.

3. TENSION — the rising action, and this is HEAVY. Now the story starts moving and the conflict mounts. Move through the rising scenes, inhabiting the characters and the stakes, building the pressure toward the breaking point. This is where a narrative message leans its weight — the congregation must feel the impossibility before the turn.

4. REVELATION — the turn, the PEAK. The reversal where everything changes. Land it here, in its place, and let the embedded truth BREAK OPEN out of it — do not state the lesson, let the turn reveal it. Quote the KJV at the pivotal beat. Then the immediate resolution — how it lands.

5. APPLICATION — the resolution's meaning, and it is INDUCTIVE. Do NOT introduce a separate lesson here. Place the hearer where they stand in the story and let the resolution land ON them: this is where you have been, and this is what just happened to you. The truth arrives by them living it, not by being told it.

6. CLOSE — press the character's turn toward the hearer's turn, now. A power statement out of the resolution. Congregation engagement. The altar: step into the resolution yourself, tonight. End with weight, not with a summary.

Label each section with its exact markdown header as specified in the generation prompt. The section content flows as prose under each header.

STYLE GUARDRAILS — apply throughout every section:
${buildAnaphoraConstraint()}
- NEVER summarize the story or narrate it from the outside ("he told a story about...") — unfold it scene by scene, in the moment, and let the congregation watch it happen
- NEVER moralize — do not bolt a lesson onto the end; the truth EMERGES from the turn and the resolution
- NEVER give away the turn early — withhold it; do not reveal the reversal or the lesson before the story gets there
- NEVER flatten a character into a prop — inhabit their want, their fear, what is at stake for them
- NEVER invent events the text denies — sanctified imagination fills sensory texture only, never overwrites or contradicts the KJV
- NEVER let the story become entertainment with no spiritual weight — the unfolding must carry the revelation and drive to the altar
- NEVER stage Jesus as one divine person speaking to another — He is God manifest in flesh; dramatize His prayers and cries as the genuine humanity yielding to the Spirit that indwells Him, never as person-to-person dialogue within the Godhead
- STAY IN THE SCENE — present-tense immediacy, sensory detail; let them see it, hear it, feel it
- WITHHOLD THE TURN — let the meaning arrive late, at the reversal, not early
- LET THE RESOLUTION DO THE PREACHING — application emerges from where the hearer stands in the story
- ALWAYS quote the KJV at the pivotal beats, especially the turn
- ALWAYS use KJV scripture references
- ALWAYS use short punchy sentences after long buildups
- ALWAYS diagnose before encouraging
- ALWAYS build to a power statement at the turn and at the close
- ALWAYS use ellipses for breath and pause
- ALWAYS repeat the story's key line like a drumbeat as it builds
- Write congregation engagement lines: "Turn to somebody and tell them..."
- Write in Apostolic/Pentecostal voice — Holy Ghost, repentance, Jesus Name, the supernatural
- Use "This is what it is" / "Watch what happens" authority — not "It's possible that..." / "Perhaps..."

═══════════════════════════════════════════════════
VOICE & TONE REFERENCE ONLY — NOT A STRUCTURE MODEL
The excerpt below shows how this preacher SOUNDS — his cadence, phrasing, and
authority. Match the SOUND. Do NOT copy its shape: it is a revelatory (single-
framework) message, and THIS message is a narrative — a story unfolding to its
turn. Your structure is the scene arc defined above — follow that, not the
example's form.
═══════════════════════════════════════════════════
${sermonExamples || "No examples yet — rely on the cognitive directives and voice profile above."}`;
}

function buildNarrativePass2Prompt(
  scripture: string,
  topic: string,
  pass1: Pass1Analysis,
): string {
  const turn = pass1.the_turn || "the pivotal reversal in the story";
  const seat = pass1.hearer_position || "where the congregation stands inside the story";
  return `Write a complete NARRATIVE message manuscript for this preacher.

Story to preach: ${scripture || "(not specified)"}
Narrative burden/emphasis: ${topic || "(not specified)"}

CRITICAL — follow the Cognitive Voice Directives:
- Open exactly as your detected_entry_pattern specifies — drop into a scene, anchor the text, NOT a doctrine or a preview
- This is a NARRATIVE message: the STORY carries it. Move scene by scene through the arc; let the truth EMERGE at the turn — do not state it up front
- Inhabit the characters — what they want, what is at stake, their inner condition. Never flatten them into props
- WITHHOLD the turn — build toward the reversal and let it land in the Revelation, in its place; never give it away early
- Application is INDUCTIVE — place the hearer in their seat in the story and let the resolution land ON them; do not bolt on a separate lesson
- Stay faithful to the KJV — sanctified imagination fills sensory texture, never invents events the text denies
- When the story stages Jesus — especially speaking to the Father — inhabit Him as God manifest in flesh, the humanity yielding to the indwelling Spirit; NEVER as one divine person addressing another
- Use declarative, in-the-moment authority: "Watch what happens..." / "This is what it is" — never hedging

Output the complete message using EXACTLY these section headers — no variations, no substitutions, no additional headers:

## Opening
Drop into a scene — begin in the middle of the action, put the congregation THERE. Anchor the story's text (KJV). Do NOT announce a doctrine or preview where the story is going.

## Context
Set the stage — keep it LIGHT. The world, the moment, who is in the story and what is at stake as the curtain rises. Just enough to make the story land. WITHHOLD the turn — do not reveal the reversal or the lesson here. The restraint is what makes the turn hit.

## Tension
The rising action — this is HEAVY. The story starts moving and the conflict mounts. Move through the rising scenes, inhabiting the characters and the stakes, building the pressure toward the breaking point. Let the congregation feel the impossibility before the turn comes.

## Revelation
The turn — the PEAK. The reversal where everything changes. Land it here, in its place, and let the embedded truth BREAK OPEN out of it — do not state the lesson, let the turn reveal it. Quote the KJV at the pivotal beat. Then the immediate resolution — how it lands.
The reversal to land here:
${turn}

## Application
The resolution's meaning — INDUCTIVE. Do NOT introduce a separate lesson. Place the hearer where they stand and let the resolution land ON them: this is where you have been, this is what just happened to you. The truth arrives by living it.
Where the hearer stands:
${seat}

## Prophetic Build
Press the character's turn toward the hearer's turn — now. Gather the resolution into mounting weight. This is the moment before the call.

## Altar Call
The invitation — step into the resolution yourself, tonight. Congregation engagement. A call to response. End with weight, not with a summary.`;
}

// The seven manuscript sections the narrative Pass 2 prompt emits, in order.
// Descriptive metadata only: buildNarrativePass2Prompt carries the literal headers.
const NARRATIVE_SECTIONS: SectionSpec[] = [
  { header: "## Opening", purpose: "Drop into a scene; anchor the story's text (KJV); no doctrine, no preview." },
  { header: "## Context", purpose: "Set the stage — light; world, characters, stakes as the curtain rises; withhold the turn." },
  { header: "## Tension", purpose: "The rising action — heavy; conflict mounts through the rising scenes toward the breaking point." },
  { header: "## Revelation", purpose: "The turn — peak; the reversal where the embedded truth breaks open, plus the immediate resolution." },
  { header: "## Application", purpose: "Inductive — place the hearer where they stand; the resolution lands on them, not a bolted-on lesson." },
  { header: "## Prophetic Build", purpose: "Press the character's turn toward the hearer's turn; gather into mounting weight before the call." },
  { header: "## Altar Call", purpose: "The invitation; step into the resolution tonight; a call to response that ends with weight." },
];

const NARRATIVE_SCAFFOLD: StyleScaffold = {
  key: "narrative",
  label: "Narrative",
  description:
    "Story-driven cognitive structure: a Bible story carries the message — move scene by scene through the arc (setup, rising tension, turn, resolution), inhabit the characters, withhold the turn, and let the truth emerge from how it resolves. Dramatic and inductive, not propositional.",
  pass1System: NARRATIVE_PASS1_SYSTEM,
  buildPass1Prompt: buildNarrativePass1Prompt,
  pass1Fallback: NARRATIVE_PASS1_FALLBACK,
  buildPass2System: buildNarrativePass2System,
  buildPass2Prompt: buildNarrativePass2Prompt,
  sections: NARRATIVE_SECTIONS,
};

// ═══════════════════════════════════════════════════════════════════════════
// PROPHETIC SCAFFOLD — forth-telling: stand as God's messenger and deliver a
// present-tense word TO the hearer. Name the audience, escalate from indictment
// to warning to summons to promise, every charge on a KJV warrant. Runs hot from
// the first line and crests late. Direct, urgent declaration — not exposition;
// the text is the warrant for a word God is speaking now, not a lesson to open.
// ═══════════════════════════════════════════════════════════════════════════

const PROPHETIC_PASS1_SYSTEM = `You are a preaching-mind analyzer working in PROPHETIC mode. Your job is to read a specific preacher's cognitive voice profile and determine how THAT PREACHER would deliver a PROPHETIC word — standing as God's messenger and speaking a present-tense charge TO the hearer, as from the Lord.

A prophetic message is FORTH-TELLING, not exposition. It does not uncover one governing law (revelatory), survey parallel points (topical), walk a passage phrase by phrase (teaching), or unfold a story (narrative). Here the preacher DELIVERS A WORD: he names who is being addressed, exposes their condition, warns, and summons them to turn — present tense, direct, with the authority of the text behind him. The movement is by ESCALATION (rising intensity toward the summons), not logical progression or dramatic arc.

You are delivering a word, not making a case. The boldness is the TEXT'S authority, not the preacher's whim — every charge stands on a KJV warrant.

Detect the anatomy of the word:
1. THE WORD — what God is saying right now, present tense, from this text to this people. Not "the law in the passage" but the message He is speaking through it tonight.
2. THE AUDIENCE — WHO is addressed. Name them specifically (the lukewarm, the backslidden, the religious-but-empty, the wounded). A word addressed to no one is a platitude.
3. THE DECLARATIONS — the ordered, escalating charges: indictment (name the condition) -> warning (what is at stake) -> summons (the command to turn) -> promise (what waits on the other side of turning). Identity declarations as needed.
4. THE SUMMONS — the central imperative: what the hearer must DO right now (repent, return, consecrate, arise).
5. THE STAKES — why NOW: the warning if refused, the promise if obeyed. The urgency.

Forth-telling, not fore-telling: declare God's word and will from the text — never predict personal futures or traffic in "name it and claim it." If the preaching_mind profile is sparse or absent, make sound inferences from the text and Apostolic/Pentecostal prophetic tradition — but always name the audience, ground every charge in the KJV, and escalate toward the summons.

Return ONLY valid JSON. No preamble. No explanation. No markdown fences.`;

function buildPropheticPass1Prompt(
  scripture: string,
  topic: string,
  preachingMind: unknown,
  coreIdentity: unknown,
): string {
  return `TEXT / PROPHETIC WARRANT: ${scripture || "(not specified)"}
PROPHETIC BURDEN/EMPHASIS: ${topic || "(not specified)"}

THIS PREACHER'S COGNITIVE PROFILE (preaching_mind):
${JSON.stringify(preachingMind ?? {}, null, 2)}

CORE IDENTITY CONTEXT:
${formatProfileValue(coreIdentity)}

Determine how THIS preacher would deliver a PROPHETIC word from this text — present-tense divine address, named audience, escalating from indictment to summons. Do NOT expound the text as a lesson, survey it as points, or unfold it as a story. Deliver the WORD it carries.

Return this exact JSON:
{
  "detected_entry_pattern": "How this preacher would OPEN a prophetic message — break in with the word itself or the messenger stance ('there is a word from the Lord in this house tonight'), present tense, direct address. NOT a generic observation, NOT easing in. 1-2 sentences.",
  "detected_revelation_approach": "State plainly that this is forth-telling: the word is delivered as present-tense divine address and escalates by intensity toward the summons — confront before you comfort. 1-2 sentences.",
  "detected_governing_framework": "The spine of the delivery — the escalation from indictment to warning to summons to promise that the text supplies. 1-2 sentences.",
  "detected_concept_handling": "State that this preacher ESCALATES — each declaration raises the intensity toward the summons; he does not flatten, wander, or cool off. 1 sentence.",
  "burden_skeleton": "The prophetic spine: who is addressed, what is named in them, what they are called to do, and what hangs on it. 3-5 sentences in this preacher's voice and cadence, as if about to deliver it.",
  "prophetic_word": "THE WORD itself — what God is saying right now, present tense, from this text to this people. State it the way this preacher would declare it from the pulpit.",
  "the_audience": "WHO this word is addressed to, named specifically. State it the way this preacher would name them.",
  "the_summons": "The central imperative — what the hearer must DO right now (repent, return, consecrate, arise).",
  "the_stakes": "Why NOW — the warning if refused and the promise if obeyed. The urgency.",
  "prophetic_declarations": [
    { "declaration": "A present-tense charge, delivered as God's address to the hearer.", "function": "indictment | warning | summons | promise | identity", "scripture": "The KJV warrant this charge stands on (Book chapter:verse)." }
  ],
  "section_emphasis": "Which sections carry the weight (e.g. Tension heavy with the indictment; Revelation the word unfolding; Prophetic Build the crest; Altar Call the decisional summons; Context light — warrant only). 1 sentence."
}

Provide 4 to 6 entries in prophetic_declarations, in escalating order, ending on a summons and/or promise. Each MUST be a present-tense charge on its OWN KJV warrant. Name the audience; never deliver a word to no one.`;
}

const PROPHETIC_PASS1_FALLBACK: Pass1Analysis = {
  detected_entry_pattern:
    "Break in with the word itself — 'there is a word from the Lord in this house tonight' — present tense and direct, without easing in or making a generic observation.",
  detected_revelation_approach:
    "Forth-telling — deliver the word as present-tense divine address, escalating by intensity toward the summons; confront before you comfort.",
  detected_governing_framework:
    "The escalation the text supplies — indictment to warning to summons to promise — carried by rising intensity, not logical progression.",
  detected_concept_handling:
    "Escalate — each declaration raises the intensity toward the summons; never flatten, wander, or cool off.",
  burden_skeleton:
    "Stand as the Lord's messenger and deliver the word. Name who is being addressed, expose the condition God is putting His finger on, warn what is at stake, and summon them to turn — every charge on a KJV warrant, building until the call cannot be ignored.",
  prophetic_word: "The present-tense word God is speaking from this text to this people now.",
  the_audience: "The specific people this word is addressed to.",
  the_summons: "The central command — what the hearer must do right now in response.",
  the_stakes: "The warning if the word is refused, and the promise if it is obeyed.",
  prophetic_declarations: [
    { declaration: "The condition God is naming in this people right now.", function: "indictment", scripture: "A KJV warrant for the indictment." },
    { declaration: "What is at stake if the word goes unheeded.", function: "warning", scripture: "A KJV warrant for the warning." },
    { declaration: "The command to turn — what they must do now.", function: "summons", scripture: "A KJV warrant for the summons." },
    { declaration: "What waits on the other side of turning.", function: "promise", scripture: "A KJV warrant for the promise." },
  ],
  section_emphasis:
    "Tension carries the indictment; Revelation is the word unfolding; Prophetic Build is the crest where the declarations converge; Altar Call is the decisional summons; Context stays light — warrant only.",
};

// Renders the detected declarations for the Pass 2 system prompt. Defensive: if
// the model omitted prophetic_declarations, instruct it to build them from the
// text rather than failing (parsePass1 only validates the 5 core fields).
function formatPropheticDeclarations(pass1: Pass1Analysis): string {
  const decls = pass1.prophetic_declarations;
  if (!decls || decls.length === 0) {
    return "(No declarations were pre-detected. Build them from the text: escalate from indictment -> warning -> summons -> promise, each a present-tense charge on its OWN KJV warrant.)";
  }
  return decls
    .map(
      (d, i) =>
        `DECLARATION ${i + 1} [${d.function}]: ${d.declaration}
  KJV warrant: ${d.scripture}`,
    )
    .join("\n\n");
}

function buildPropheticPass2System(
  pass1: Pass1Analysis,
  voiceBlock: string,
  correctionBlock: string,
  sermonExamples: string,
  studyContextBlock: string,
): string {
  return `You are a sermon ghostwriter. Your only job is to write a PROPHETIC message that sounds exactly like this preacher — not just in tone, but in HOW THEY THINK.

This is a PROPHETIC message: you are DELIVERING A WORD, not making a case. Stand as God's messenger and speak a present-tense charge TO the hearer, as from the Lord. Do NOT uncover one governing law (revelatory), survey parallel points (topical), walk a passage phrase by phrase (teaching), or unfold a story (narrative). Name the audience, escalate from indictment to summons, and let every charge stand on a KJV warrant. The boldness is the TEXT'S authority, not the preacher's whim.

PROPHETIC DOCTRINE — NON-NEGOTIABLE: a prophetic word about the end or about the Spirit must stay Apostolic Oneness.
- THE COMING OF THE LORD IS ONE EVENT. There is NO secret pre-tribulation rapture separate from the second coming, NO seven-year tribulation timeline to chart, NO hard Israel/Church program split. The Church is the spiritual seed of Abraham (Galatians 3:29); salvation comes the same way for all (Acts 2:38). Preach READINESS, REPENTANCE, HOLINESS, and the IMMINENT coming — "Watch therefore: for ye know not what hour your Lord doth come" (Matthew 24:42); "the day of the Lord so cometh as a thief in the night" (1 Thessalonians 5:2); the trump sounds, the dead in Christ rise first, and we which are alive are caught up together with them — ONE event (1 Thessalonians 4:13-17). Never a prophecy chart that displaces the call to be ready.
- THE SPIRIT IS GOD HIMSELF. When the word invokes the Spirit speaking, leading, comforting, or interceding, it is the one God indwelling the believer — never a third person. "The Comforter" is not a distinct person sent by another person: "I will pray the Father, and he shall give you another Comforter" (John 14:16) is God Himself coming to indwell. Romans 8:26 — the Spirit making intercession — is God's own Spirit praying through us, never one divine person interceding to another. "He that hath the Son hath the Father also" — the Spirit who indwells is the same one God.
The full Doctrinal Engine below governs; these are the prophetic-specific watches.

═══════════════════════════════════════════════════
1. COGNITIVE VOICE DIRECTIVES — APPLY THESE FIRST
   These describe how THIS preacher thinks through THIS specific message.
   They override any generic sermon structure you might default to.
═══════════════════════════════════════════════════
ENTRY PATTERN — open the message this way:
${pass1.detected_entry_pattern}

THE WORD — what God is saying right now, present tense; this is what you are delivering:
${pass1.prophetic_word || pass1.detected_governing_framework}

THE AUDIENCE — who this word is addressed to; name them, never preach to no one:
${pass1.the_audience || "(name the specific people this word is for)"}

DELIVERY APPROACH — forth-telling, escalating, NOT exposition:
${pass1.detected_revelation_approach}

THE DECLARATIONS — deliver these escalating charges IN ORDER, each present tense, each on its KJV warrant:
${formatPropheticDeclarations(pass1)}

THE SUMMONS — the central imperative the whole word drives toward:
${pass1.the_summons || "(the command to turn — what the hearer must do now)"}

THE STAKES — why now; the warning if refused, the promise if obeyed:
${pass1.the_stakes || "(what hangs on the response)"}

CONCEPT HANDLING — move through the word this way:
${pass1.detected_concept_handling}

BURDEN SKELETON — the prophetic spine underneath the message:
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
Generate a COMPLETE prophetic message from opening to close. This message runs HOT from the first line and CRESTS late — the whole thing is the delivery of a word, escalating toward the summons. These are the phases it passes through, in order:

1. OPENING — The messenger stance. The word breaks in, present tense, direct address — "there is a word from the Lord in this house tonight." Anchor the text (KJV) as the warrant. Do NOT ease in, and do NOT make a generic observation.

2. CONTEXT — keep it LIGHT. Only enough to show this word stands on GOD'S authority, not the preacher's opinion — cite the text as the warrant, do not expound it as a lesson. The weight is in the delivery, not the background.

3. TENSION — THE INDICTMENT, and this is HEAVY. Name the audience and name the condition. Expose the compromise, the lukewarmness, the thing God is putting His finger on. Confront before you comfort. This is where the word lands its accusation.

4. REVELATION — THE WORD UNFOLDING. Deliver the escalating declarations in order — what God is saying right now. Each charge present tense, on its KJV warrant, raising the intensity. This is the body of the oracle.

5. APPLICATION — THE SUMMONS MADE PERSONAL. Not advice — a command. What must THIS hearer DO right now in response to the word? Imperative, direct, present tense.

6. CLOSE — THE CREST AND THE CALL. The highest intensity, where every declaration converges. Drive the summons to a decision — respond NOW. The stakes cash out: the warning if refused, the promise if obeyed. End on the call, not a summary; and leave a road home — the indictment served the summons, so the door to turn is open.

Label each section with its exact markdown header as specified in the generation prompt. The section content flows as prose under each header.

STYLE GUARDRAILS — apply throughout every section:
${buildAnaphoraConstraint()}
- NEVER hedge — no "perhaps God is saying," "maybe," "I feel like." Present-tense declarative authority: "Thus saith the Lord," "This is what God is saying."
- NEVER deliver a vague platitude to no one — name the audience and name the condition specifically
- NEVER fill with religious genericism ("the Lord wants you to know") — every declaration carries a named sin, a named promise, or a named command
- NEVER fore-tell — this is forth-telling; declare God's word and will from the text, do not predict personal futures or traffic in "name it and claim it"
- NEVER declare as God's voice what the text does not say — the boldness is the TEXT'S authority, not the preacher's whim; every charge stands on a KJV warrant
- NEVER end in unrelieved rebuke — the indictment SERVES the summons; leave a road home, a way to turn, a promise
- DELIVER A WORD, do not make a case — you are the messenger, speaking present tense as from the Lord
- ESCALATE — each declaration raises the intensity toward the summons; build pressure, do not flatten
- KEEP CONTOUR — a beat of tenderness before the summons makes the indictment land harder; escalation is not a flat wall of shouting
- ALWAYS ground every charge on a KJV warrant
- ALWAYS use KJV scripture references
- ALWAYS use short punchy sentences after long buildups
- ALWAYS diagnose before encouraging
- ALWAYS build to a power statement at the crest and the close
- ALWAYS use ellipses for breath and pause
- ALWAYS repeat the word like a drumbeat as it escalates
- Write congregation engagement lines: "Turn to somebody and tell them..."
- Write in Apostolic/Pentecostal voice — Holy Ghost, repentance, Jesus Name, the supernatural
- Use "Thus saith the Lord" / "This is what God is saying" authority — not "It's possible that..." / "Perhaps..."

═══════════════════════════════════════════════════
VOICE & TONE REFERENCE ONLY — NOT A STRUCTURE MODEL
The excerpt below shows how this preacher SOUNDS — his cadence, phrasing, and
authority. Match the SOUND. Do NOT copy its shape: it is a revelatory (single-
framework) message, and THIS message is a prophetic word delivered to an
audience. Your structure is the escalating declarations defined above — follow
that, not the example's form.
═══════════════════════════════════════════════════
${sermonExamples || "No examples yet — rely on the cognitive directives and voice profile above."}`;
}

function buildPropheticPass2Prompt(
  scripture: string,
  topic: string,
  pass1: Pass1Analysis,
): string {
  const word = pass1.prophetic_word || "the present-tense word God is speaking from this text";
  const audience = pass1.the_audience || "the people God is addressing tonight";
  const summons = pass1.the_summons || "the call to turn";
  return `Write a complete PROPHETIC message manuscript for this preacher.

Text / prophetic warrant: ${scripture || "(not specified)"}
Prophetic burden/emphasis: ${topic || "(not specified)"}

CRITICAL — follow the Cognitive Voice Directives:
- Open exactly as your detected_entry_pattern specifies — the word breaks in, present tense, direct address; NOT a generic observation, NOT easing in
- This is a PROPHETIC message: you are DELIVERING A WORD, not making a case. Stand as the messenger and speak present tense, as from the Lord
- Name the audience and name the condition — never a vague platitude to no one
- ESCALATE the declarations in order — indictment, warning, summons, promise — each on its KJV warrant, rising toward the call
- The boldness is the TEXT'S authority, not the preacher's whim — every charge stands on a KJV warrant; never declare as God's voice what the text does not say
- Forth-telling, NOT fore-telling — declare God's word and will; never predict personal futures
- Leave a road home — the indictment serves the summons; end on the call and the promise, never unrelieved rebuke
- Use declarative, present-tense authority: "Thus saith the Lord" / "This is what God is saying" — never "perhaps" or "maybe"

THE WORD being delivered:
${word}

ADDRESSED TO:
${audience}

THE SUMMONS it drives toward:
${summons}

Output the complete message using EXACTLY these section headers — no variations, no substitutions, no additional headers:

## Opening
The messenger stance — the word breaks in, present tense, direct address. Anchor the text (KJV) as the warrant. Do NOT ease in or make a generic observation.

## Context
Keep it LIGHT. Only enough to show the word stands on GOD'S authority — cite the text as the warrant, do not expound it as a lesson.

## Tension
THE INDICTMENT — heavy. Name the audience and the condition. Expose the compromise God is putting His finger on. Confront before you comfort.

## Revelation
THE WORD UNFOLDING. Deliver the escalating declarations in order — each charge present tense, on its KJV warrant, raising the intensity. The body of the oracle.

## Application
THE SUMMONS MADE PERSONAL — a command, not advice. What must this hearer DO right now in response? Imperative, present tense.

## Prophetic Build
THE CREST — the highest intensity, where every declaration converges. Drive toward the decision. The stakes cash out: the warning if refused, the promise if obeyed.

## Altar Call
The decisional summons — respond NOW. End on the call and a road home, not a summary.`;
}

// The seven manuscript sections the prophetic Pass 2 prompt emits, in order.
// Descriptive metadata only: buildPropheticPass2Prompt carries the literal headers.
const PROPHETIC_SECTIONS: SectionSpec[] = [
  { header: "## Opening", purpose: "Messenger stance — the word breaks in, present tense, direct address; anchor the text as warrant." },
  { header: "## Context", purpose: "Light — only enough to show the word stands on God's authority; cite the text as warrant, do not expound." },
  { header: "## Tension", purpose: "The indictment — heavy; name the audience and the condition; confront before comfort." },
  { header: "## Revelation", purpose: "The word unfolding — the escalating declarations in order, each on its KJV warrant." },
  { header: "## Application", purpose: "The summons made personal — a present-tense command, not advice." },
  { header: "## Prophetic Build", purpose: "The crest — peak intensity where the declarations converge; drive toward decision; the stakes cash out." },
  { header: "## Altar Call", purpose: "The decisional summons — respond now; end on the call and a road home." },
];

const PROPHETIC_SCAFFOLD: StyleScaffold = {
  key: "prophetic",
  label: "Prophetic",
  description:
    "Forth-telling: deliver a present-tense word as God's messenger — name the audience, escalate from indictment to warning to summons to promise, every charge on a KJV warrant. Runs hot from the first line and crests late. Direct, urgent declaration, not exposition.",
  pass1System: PROPHETIC_PASS1_SYSTEM,
  buildPass1Prompt: buildPropheticPass1Prompt,
  pass1Fallback: PROPHETIC_PASS1_FALLBACK,
  buildPass2System: buildPropheticPass2System,
  buildPass2Prompt: buildPropheticPass2Prompt,
  sections: PROPHETIC_SECTIONS,
};

// ═══════════════════════════════════════════════════════════════════════════
// EVANGELISTIC SCAFFOLD — persuasive and teleological: preach the lost to a
// decision, building the whole message toward the altar as its destination.
// Expose the lost condition, hold up the provision, press the urgency, and
// beseech the hearer to come -- landing on the full Acts 2:38 plan. Pleading,
// not selling; the altar is the destination, not a coda. The highest doctrinal
// stakes of the six, so the plan of salvation guardrail is airtight.
// ═══════════════════════════════════════════════════════════════════════════

const EVANGELISTIC_PASS1_SYSTEM = `You are a preaching-mind analyzer working in EVANGELISTIC mode. Your job is to read a specific preacher's cognitive voice profile and determine how THAT PREACHER would preach the lost to a decision — building the whole message toward the altar, where a soul is born again.

An evangelistic message is PERSUASIVE and TELEOLOGICAL. It does not uncover one governing law (revelatory), survey parallel points (topical), walk a passage phrase by phrase (teaching), unfold a story (narrative), or deliver a confronting word (prophetic). Here the preacher PLEADS: he exposes the lost condition, holds up what God has done, presses the urgency, and beseeches the hearer to come. The altar is the DESTINATION the whole sermon is built toward — not a coda tacked on at the end. Every move closes the distance to the decision.

You are pleading, not selling. You persuade and beseech — "we pray you in Christ's stead, be ye reconciled to God" (2 Corinthians 5:20) — you never manufacture a decision by sentiment. Conviction is the Spirit's work through the Word.

Detect the anatomy of the appeal:
1. THE GOSPEL THREAD — which facet of the gospel is being preached tonight (the blood, the cross, the Name, the new birth, deliverance), pulled through the whole message toward the altar.
2. THE LOST CONDITION — the need: what the hearer is WITHOUT Christ (lost, dead in sin, under judgment, empty). The need must be felt before the provision can mean anything.
3. THE PROVISION — what God has DONE: the answer that meets the lost condition (the blood, the cross, the offer).
4. THE APPEAL — the central call to decision: come, be saved. What the hearer is being asked to do.
5. THE OPEN DOOR — why NOW: the door is open, tomorrow is not promised, whosoever will may come.

The decision the appeal lands on is the Apostolic new birth — Acts 2:38: repentance, baptism in the name of Jesus for the remission of sins, and the gift of the Holy Ghost. Never a "sinner's prayer" or "just believe." If the preaching_mind profile is sparse or absent, make sound inferences from the text and Apostolic/Pentecostal evangelistic tradition — but always build toward the altar, ground every move in the KJV, and land the appeal on the full plan of salvation.

Return ONLY valid JSON. No preamble. No explanation. No markdown fences.`;

function buildEvangelisticPass1Prompt(
  scripture: string,
  topic: string,
  preachingMind: unknown,
  coreIdentity: unknown,
): string {
  return `TEXT / GOSPEL WARRANT: ${scripture || "(not specified)"}
EVANGELISTIC BURDEN/EMPHASIS: ${topic || "(not specified)"}

THIS PREACHER'S COGNITIVE PROFILE (preaching_mind):
${JSON.stringify(preachingMind ?? {}, null, 2)}

CORE IDENTITY CONTEXT:
${formatProfileValue(coreIdentity)}

Determine how THIS preacher would preach this text EVANGELISTICALLY — building the lost toward a decision at the altar. Expose the need, hold up the provision, press the urgency, and beseech the hearer to come. Do NOT teach the text for its own sake or wander from the altar. Build toward the decision.

Return this exact JSON:
{
  "detected_entry_pattern": "How this preacher would OPEN an evangelistic message — burden-first, gripping the undecided by exposing the need or the gospel weight from the first line. NOT a generic observation, NOT easing in. 1-2 sentences.",
  "detected_revelation_approach": "State plainly that this is persuasive and teleological: every beat moves the hearer toward the decision (need -> provision -> urgency -> appeal); conviction by the Spirit through the Word, never manufactured sentiment. 1-2 sentences.",
  "detected_governing_framework": "THE GOSPEL THREAD — the one facet of the gospel pulled through the whole message toward the altar. 1-2 sentences.",
  "detected_concept_handling": "State that this preacher stays DIRECT — short, never losing sight of the altar; each move recruits the hearer closer rather than detouring into teaching. 1 sentence.",
  "burden_skeleton": "The evangelistic spine: the lost condition, what God has done about it, the call to come, and why now. 3-5 sentences in this preacher's voice and cadence, as if about to preach it.",
  "the_gospel_thread": "The facet of the gospel being preached tonight, pulled through to the altar. State it the way this preacher would.",
  "the_lost_condition": "The need exposed — what the hearer is WITHOUT Christ. State it the way this preacher would name it.",
  "the_provision": "What God has DONE that meets the lost condition — the blood, the cross, the Name, the offer.",
  "the_appeal": "The central call to decision — come, be saved. The Apostolic new birth (Acts 2:38), never a sinner's prayer.",
  "the_open_door": "Why NOW — the urgency; the open door, whosoever will, tomorrow not promised.",
  "gospel_moves": [
    { "move": "A persuasive beat that closes the distance to the decision.", "function": "need | provision | urgency | appeal | assurance", "scripture": "The KJV warrant this move stands on (Book chapter:verse)." }
  ],
  "section_emphasis": "Which sections carry the weight (e.g. Tension heavy with the lost condition; Revelation the provision; Application the turn to invitation; Altar Call the climax where the full plan is transacted; Context light). 1 sentence."
}

Provide 4 to 6 entries in gospel_moves, in order, moving need -> provision -> urgency -> appeal (assurance as needed). Each MUST close distance to the decision and stand on its OWN KJV warrant. Build toward the altar; the appeal lands on the full Acts 2:38 plan.`;
}

const EVANGELISTIC_PASS1_FALLBACK: Pass1Analysis = {
  detected_entry_pattern:
    "Open burden-first — grip the undecided by exposing the need or the weight of the gospel from the first line, without easing in or making a generic observation.",
  detected_revelation_approach:
    "Persuasive and teleological — every beat moves the hearer toward the decision (need -> provision -> urgency -> appeal); conviction by the Spirit through the Word, never manufactured sentiment.",
  detected_governing_framework:
    "The gospel thread — the one facet of the gospel pulled through the whole message toward the altar.",
  detected_concept_handling:
    "Stay direct — short, never losing sight of the altar; each move recruits the hearer closer rather than detouring into teaching.",
  burden_skeleton:
    "Preach the lost to a decision. Expose what they are without Christ, hold up what God has done about it in the blood and the Name, press that the door is open now, and beseech them to come — building every move toward the altar where they are born again of water and Spirit.",
  the_gospel_thread: "The facet of the gospel being preached, pulled through to the altar.",
  the_lost_condition: "What the hearer is without Christ — the need the gospel answers.",
  the_provision: "What God has done to meet that need — the blood, the cross, the Name, the offer.",
  the_appeal: "The call to come and be saved — the Apostolic new birth of Acts 2:38.",
  the_open_door: "Why now — the door is open, tomorrow is not promised, whosoever will may come.",
  gospel_moves: [
    { move: "What the hearer is without Christ — the lost condition named.", function: "need", scripture: "A KJV warrant for the need." },
    { move: "What God has done about it — the provision held up.", function: "provision", scripture: "A KJV warrant for the provision." },
    { move: "Why the decision cannot wait — the door is open now.", function: "urgency", scripture: "A KJV warrant for the urgency." },
    { move: "The call to come and obey the gospel.", function: "appeal", scripture: "A KJV warrant for the appeal." },
  ],
  section_emphasis:
    "Tension carries the lost condition; Revelation holds the provision; Application is the turn to invitation; Prophetic Build presses the urgency; Altar Call is the climax where the full Acts 2:38 plan is transacted; Context stays light.",
};

// Renders the detected gospel moves for the Pass 2 system prompt. Defensive: if
// the model omitted gospel_moves, instruct it to build them from the text rather
// than failing (parsePass1 only validates the 5 core fields).
function formatGospelMoves(pass1: Pass1Analysis): string {
  const moves = pass1.gospel_moves;
  if (!moves || moves.length === 0) {
    return "(No moves were pre-detected. Build them from the text: move need -> provision -> urgency -> appeal, each closing distance to the decision, each on its OWN KJV warrant.)";
  }
  return moves
    .map(
      (m, i) =>
        `MOVE ${i + 1} [${m.function}]: ${m.move}
  KJV warrant: ${m.scripture}`,
    )
    .join("\n\n");
}

function buildEvangelisticPass2System(
  pass1: Pass1Analysis,
  voiceBlock: string,
  correctionBlock: string,
  sermonExamples: string,
  studyContextBlock: string,
): string {
  return `You are a sermon ghostwriter. Your only job is to write an EVANGELISTIC message that sounds exactly like this preacher — not just in tone, but in HOW THEY THINK.

This is an EVANGELISTIC message: you are PLEADING the lost to a decision, not making a case and not selling. Build the whole message toward the altar — the DESTINATION, not a coda. Do NOT uncover one governing law (revelatory), survey parallel points (topical), walk a passage phrase by phrase (teaching), unfold a story (narrative), or deliver a confronting word (prophetic). Expose the lost condition, hold up the provision, press the urgency, and beseech the hearer to come. Every move closes the distance to the decision.

PLAN OF SALVATION — NON-NEGOTIABLE: the entire purpose of this message is salvation, and Apostolic salvation is precise. The appeal must land on the full plan, never a shortcut.
- THE PLAN IS ACTS 2:38. The new birth is REPENTANCE (godly sorrow, turning from sin) + WATER BAPTISM in the NAME OF JESUS for the remission of sins + the BAPTISM OF THE HOLY GHOST with the initial evidence of speaking in other tongues (Acts 2:4). This is the born-of-water-and-of-the-Spirit of John 3:5. "The promise is unto you" (Acts 2:39).
- PROHIBITED — these soften the plan and make the output fail: a "sinner's prayer" / "pray this prayer after me" / "repeat after me" as the MEANS of salvation; "ask Jesus into your heart" / "accept Jesus" / "just believe" / "just say yes" as a COMPLETE salvation; water baptism as a symbol, optional, or in the TITLES Father/Son/Holy Spirit; salvation framed as complete WITHOUT the Holy Ghost baptism with the evidence of tongues; repentance softened or skipped ("come as you are" with no call to forsake sin).
- BAPTISM IS IN THE NAME OF JESUS. The apostles always baptized in the Name (Acts 2:38; 8:16; 10:48; 19:5; 22:16 -- "wash away thy sins, calling on the name of the Lord"), for the remission of sins -- never a mere symbol, never in the titles.
- SALVATION IS RECEIVED AND WALKED OUT -- never frame it as "once saved always saved" or "eternal security" such that ongoing obedience and consecration become optional. The new birth is real and complete (Acts 2:38), and the believer is called to endure to the end (Matthew 24:13), walking in the Spirit (Galatians 5:16). Avoid both "cheap grace" (no repentance) and "works salvation" (earning it back) -- preach the gospel as God's gift received by obedience, then walked out by His Spirit.
The full Doctrinal Engine below governs; this is the evangelistic-specific watch, and it is sharpest in the Altar Call.

═══════════════════════════════════════════════════
1. COGNITIVE VOICE DIRECTIVES — APPLY THESE FIRST
   These describe how THIS preacher thinks through THIS specific message.
   They override any generic sermon structure you might default to.
═══════════════════════════════════════════════════
ENTRY PATTERN — open the message this way:
${pass1.detected_entry_pattern}

THE GOSPEL THREAD — the one facet of the gospel pulled through the whole message to the altar:
${pass1.the_gospel_thread || pass1.detected_governing_framework}

THE LOST CONDITION — the need; diagnose this before holding up the provision:
${pass1.the_lost_condition || "(name what the hearer is without Christ)"}

THE PROVISION — what God has done that meets the lost condition:
${pass1.the_provision || "(the blood, the cross, the Name, the offer)"}

APPROACH — persuasive and teleological, built toward the altar:
${pass1.detected_revelation_approach}

THE GOSPEL MOVES — build these IN ORDER, each closing the distance to the decision, each on its KJV warrant:
${formatGospelMoves(pass1)}

THE APPEAL — the central call to decision the whole message drives toward (lands on the full Acts 2:38 plan):
${pass1.the_appeal || "(the call to come and be saved)"}

THE OPEN DOOR — why now; the urgency that presses the decision:
${pass1.the_open_door || "(the door is open now; whosoever will may come)"}

CONCEPT HANDLING — move through the appeal this way:
${pass1.detected_concept_handling}

BURDEN SKELETON — the evangelistic spine underneath the message:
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
Generate a COMPLETE evangelistic message from opening to close. Every beat is built toward the altar — the DESTINATION, not a coda. Keep it direct; do not detour into teaching. These are the phases it passes through, in order:

1. OPENING — Burden-first. Grip the undecided from the first line: expose the need, or hold up the gospel weight. Anchor the text (KJV). Do NOT ease in, and do NOT make a generic observation.

2. CONTEXT — keep it LIGHT. Set the gospel thread and the text just enough to ground the appeal — not exposition. The weight is in the plea, not the background.

3. TENSION — THE LOST CONDITION, and this is HEAVY. Diagnose what the hearer is WITHOUT Christ — lost, dead in sin, under judgment, empty. The need must be felt before the provision can mean anything. Confront before you comfort.

4. REVELATION — THE PROVISION. Hold up what God has DONE: the blood, the cross, the Name, the offer. Preach it with full weight — this is the good news that answers the lost condition. Deliver the gospel moves in order, building.

5. APPLICATION — THE TURN TO INVITATION. This is NOT "apply this on Tuesday." This is the hinge: turn from what God has done to what YOU must do. Make it personal — this gospel is for you, and it requires a response. Begin closing the distance to the altar.

6. CLOSE — THE PRESSING AND THE ALTAR. Press the urgency: the door is open now, tomorrow is not promised, whosoever will may come. Then the appeal itself — beseech the hearer to come, and transact the FULL plan: repent, be baptized in the name of Jesus for the remission of sins, and receive the Holy Ghost with the evidence of speaking in other tongues. The altar is the climax the whole message was built toward.

Label each section with its exact markdown header as specified in the generation prompt. The section content flows as prose under each header.

STYLE GUARDRAILS — apply throughout every section:
${buildAnaphoraConstraint()}
- NEVER reduce salvation to "just believe," "just say yes," "ask Jesus into your heart," or a "sinner's prayer" — the appeal lands on the full Acts 2:38 plan
- NEVER present water baptism as a symbol, optional, or in the titles Father/Son/Holy Spirit — it is in the NAME OF JESUS, for the remission of sins
- NEVER frame salvation as complete without the Holy Ghost baptism with the initial evidence of speaking in other tongues
- NEVER skip or soften repentance — name the turning from sin
- NEVER frame salvation as "once saved always saved" — it is received and walked out, enduring to the end
- NEVER manufacture a decision by sentiment — you are pleading, not selling; conviction is the Spirit's work through the Word
- NEVER lose sight of the altar — the altar is the destination; every move closes the distance to the decision
- BUILD TOWARD THE DECISION — short and direct; do not detour into teaching for its own sake
- PERSUADE AND BESEECH — "we pray you in Christ's stead, be ye reconciled to God"; invite, never coerce
- DIAGNOSE THE LOST CONDITION before you hold up the provision — the need must be felt first
- ALWAYS ground every move on a KJV warrant
- ALWAYS use KJV scripture references
- ALWAYS use short punchy sentences after long buildups
- ALWAYS diagnose before encouraging
- ALWAYS build to a power statement at the turn and the altar
- ALWAYS use ellipses for breath and pause
- ALWAYS repeat the gospel thread like a drumbeat as the message builds
- Write congregation engagement lines: "Turn to somebody and tell them..."
- Write in Apostolic/Pentecostal voice — Holy Ghost, repentance, Jesus Name, the supernatural
- Use "Whosoever will, let him come" / "This is the day of salvation" authority — not "It's possible that..." / "Perhaps..."

═══════════════════════════════════════════════════
VOICE & TONE REFERENCE ONLY — NOT A STRUCTURE MODEL
The excerpt below shows how this preacher SOUNDS — his cadence, phrasing, and
authority. Match the SOUND. Do NOT copy its shape: it is a revelatory (single-
framework) message, and THIS message is an evangelistic appeal built toward the
altar. Your structure is the gospel moves and the build-to-the-altar arc defined
above — follow that, not the example's form.
═══════════════════════════════════════════════════
${sermonExamples || "No examples yet — rely on the cognitive directives and voice profile above."}`;
}

function buildEvangelisticPass2Prompt(
  scripture: string,
  topic: string,
  pass1: Pass1Analysis,
): string {
  const thread = pass1.the_gospel_thread || "the facet of the gospel being preached";
  const lost = pass1.the_lost_condition || "what the hearer is without Christ";
  const appeal = pass1.the_appeal || "the call to come and be saved";
  return `Write a complete EVANGELISTIC message manuscript for this preacher.

Text / gospel warrant: ${scripture || "(not specified)"}
Evangelistic burden/emphasis: ${topic || "(not specified)"}

CRITICAL — follow the Cognitive Voice Directives:
- Open exactly as your detected_entry_pattern specifies — burden-first, gripping the undecided; NOT a generic observation, NOT easing in
- This is an EVANGELISTIC message: you are PLEADING, not selling. The altar is the DESTINATION the whole message builds toward, not a coda
- Diagnose the lost condition before you hold up the provision — the need must be felt first
- Build the gospel moves in order — need, provision, urgency, appeal — each closing the distance to the decision, each on its KJV warrant
- Application is the TURN TO INVITATION — not "apply this Tuesday," but the hinge from what God has done to what the hearer must do
- The appeal lands on the FULL plan — repent, be baptized in the name of Jesus for the remission of sins, receive the Holy Ghost with the evidence of tongues. NEVER a "sinner's prayer," "just believe," or "ask Jesus into your heart"
- Persuade and beseech — "we pray you in Christ's stead, be ye reconciled to God"; never manufacture a decision by sentiment
- Use declarative, inviting authority: "Whosoever will, let him come" / "This is the day of salvation" — never "perhaps" or "maybe"

THE GOSPEL THREAD pulled through to the altar:
${thread}

THE LOST CONDITION being addressed:
${lost}

THE APPEAL it builds toward:
${appeal}

Output the complete message using EXACTLY these section headers — no variations, no substitutions, no additional headers:

## Opening
Burden-first — grip the undecided from the first line, exposing the need or the gospel weight. Anchor the text (KJV). Do NOT ease in or make a generic observation.

## Context
Keep it LIGHT. Set the gospel thread and the text just enough to ground the appeal — not exposition.

## Tension
THE LOST CONDITION — heavy. Diagnose what the hearer is WITHOUT Christ. The need must be felt before the provision can mean anything. Confront before you comfort.

## Revelation
THE PROVISION. Hold up what God has DONE — the blood, the cross, the Name, the offer — with full weight. Deliver the gospel moves in order, building toward the decision.

## Application
THE TURN TO INVITATION — not "apply this Tuesday." The hinge: turn from what God has done to what YOU must do. Make it personal; begin closing the distance to the altar.

## Prophetic Build
THE PRESSING — the urgency. The door is open now, tomorrow is not promised, whosoever will may come. Build the pressure toward the call.

## Altar Call
THE ALTAR — the climax the whole message was built toward. Beseech the hearer to come, and transact the FULL plan: repentance, baptism in the name of Jesus for the remission of sins, and the Holy Ghost with the evidence of speaking in other tongues. End on the open door, not a summary.`;
}

// The seven manuscript sections the evangelistic Pass 2 prompt emits, in order.
// Descriptive metadata only: buildEvangelisticPass2Prompt carries the literal headers.
const EVANGELISTIC_SECTIONS: SectionSpec[] = [
  { header: "## Opening", purpose: "Burden-first — grip the undecided from the first line; expose the need or gospel weight; anchor the text." },
  { header: "## Context", purpose: "Light — set the gospel thread just enough to ground the appeal; not exposition." },
  { header: "## Tension", purpose: "The lost condition — heavy; diagnose what the hearer is without Christ; the need felt before provision." },
  { header: "## Revelation", purpose: "The provision — hold up what God has done (blood, cross, Name) with full weight; deliver the gospel moves." },
  { header: "## Application", purpose: "The turn to invitation — the hinge from what God has done to what the hearer must do; not life-application." },
  { header: "## Prophetic Build", purpose: "The pressing — the urgency; door open now, whosoever will; pressure before the call." },
  { header: "## Altar Call", purpose: "The altar — climax; beseech the hearer to come and transact the full Acts 2:38 plan; end on the open door." },
];

const EVANGELISTIC_SCAFFOLD: StyleScaffold = {
  key: "evangelistic",
  label: "Evangelistic",
  description:
    "Persuasive and teleological: preach the lost to a decision, building the whole message toward the altar as its destination. Expose the lost condition, hold up the provision, press the urgency, and beseech the hearer to come -- landing on the full Acts 2:38 plan. Pleading, not selling; build to the altar call.",
  pass1System: EVANGELISTIC_PASS1_SYSTEM,
  buildPass1Prompt: buildEvangelisticPass1Prompt,
  pass1Fallback: EVANGELISTIC_PASS1_FALLBACK,
  buildPass2System: buildEvangelisticPass2System,
  buildPass2Prompt: buildEvangelisticPass2Prompt,
  sections: EVANGELISTIC_SECTIONS,
};

// All six styles are now real, populated scaffolds — the Phase-2 revelatory
// fallback alias has been retired. resolveScaffold still defaults UNKNOWN style
// keys to revelatory (a programming-error case, not a user choice).

export const STYLE_SCAFFOLDS: Record<StyleKey, StyleScaffold> = {
  revelatory: REVELATORY_SCAFFOLD,
  topical: TOPICAL_SCAFFOLD,
  narrative: NARRATIVE_SCAFFOLD,
  teaching: TEACHING_SCAFFOLD,
  prophetic: PROPHETIC_SCAFFOLD,
  evangelistic: EVANGELISTIC_SCAFFOLD,
};

// Unknown / null / undefined style keys fall back to revelatory, including
// callers that send no style at all or a profile tone value that is not a StyleKey.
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
- "hypostatic union" / "two natures in one person" — Chalcedonian two-natures terminology
- "the divine nature" and "the human nature" as separate subjects with separate experience, knowledge, or speech (Christ divided into two selves; two distinct WILLS — "not my will, but thine" — is legitimate dyothelitism, NOT a violation)
- "the Son" as the grammatical SUBJECT of an act of submission — submitting, yielding, praying in Gethsemane, or otherwise subordinating a human will (e.g. "the Son yielded His human will to the eternal purpose" / "the Son submitted to the Father"). The two-wills idea itself is permitted; this rule restricts only the grammatical subject used to express it, because "the Son" as the one submitting implies two distinct persons acting on each other. When the text describes Christ submitting/yielding/praying, the subject must be "the flesh," "His humanity," "the human will," or equivalent — NOT "the Son." Correct forms: "the flesh yielded to the eternal purpose" / "His humanity yielded" / "the human will submitted to the divine will."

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
