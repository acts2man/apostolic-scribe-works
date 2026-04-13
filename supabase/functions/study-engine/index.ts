import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

// ═══════════════════════════════════════════
// MULTI-ENGINE STUDY SYSTEM — v2
// ═══════════════════════════════════════════
// Pipeline: Normalize → Context Extract → Lexical → Context-Governs-Meaning →
//           Revelation → Doctrinal Review → Tab Output → Integrity Filter → Format

const LOVABLE_AI_URL = "https://ai.gateway.lovable.dev/v1/chat/completions";
const MODEL_STUDY = "google/gemini-2.5-pro";
const MODEL_QUICK = "google/gemini-2.5-flash";
const MODEL_LIGHT = "google/gemini-2.5-flash-lite";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

async function callAI(apiKey: string, systemPrompt: string, userPrompt: string, model = MODEL_STUDY): Promise<string> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 120_000);
  try {
    const response = await fetch(LOVABLE_AI_URL, {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ model, messages: [{ role: "system", content: systemPrompt }, { role: "user", content: userPrompt }] }),
      signal: controller.signal,
    });
    if (!response.ok) {
      if (response.status === 429) throw new Error("Rate limited — please try again in a moment");
      if (response.status === 402) throw new Error("Usage limit reached — please add credits");
      throw new Error(`AI returned ${response.status}`);
    }
    const result = await response.json();
    return result.choices?.[0]?.message?.content || "";
  } finally {
    clearTimeout(timeoutId);
  }
}

function extractJSON(text: string): any {
  let clean = text.trim();
  if (clean.startsWith("```")) clean = clean.replace(/^```(?:json)?\s*/, "").replace(/\s*```$/, "");
  const starts = [clean.indexOf("{"), clean.indexOf("[")].filter(i => i >= 0).sort((a, b) => a - b);
  if (starts.length > 0) {
    const start = starts[0];
    const end = Math.max(clean.lastIndexOf("}"), clean.lastIndexOf("]"));
    if (end > start) clean = clean.slice(start, end + 1);
  }
  try { return JSON.parse(clean); } catch {
    const fixed = clean.replace(/,\s*([\]}])/g, "$1");
    return JSON.parse(fixed);
  }
}

// ═══════════════════════════════════════════
// ENGINE 8+9: DOCTRINAL CONSISTENCY ENGINE + INTEGRITY FILTER
// ═══════════════════════════════════════════

const DOCTRINAL_CONSISTENCY_ENGINE = `
═══ DOCTRINAL CONSISTENCY ENGINE (PLATFORM-WIDE ALIGNMENT LAYER) ═══

DOCTRINAL FOUNDATION: Apostolic/Oneness Pentecostal — One God (Deut 6:4), Jesus as full manifestation of God (Col 2:9), salvation through Acts 2:38 (repentance, baptism in Jesus' name, Holy Ghost), holiness lifestyle.

THEOLOGICAL INTERPRETIVE CENTER:
- GOD IS ONE (Deut 6:4, Isa 44:6, Isa 45:5). Interpret from God's ONENESS.
- THE WORD (LOGOS) is God's self-expression toward creation — not a second divine person. Do NOT use "eternal self-expression," "co-eternal self-expression," or "existing eternally alongside God."
- JESUS CHRIST is the FULL REVELATION AND MANIFESTATION of God (Col 2:9, 1 Tim 3:16, John 14:9).
- LET THE TEXT SPEAK BEFORE THEOLOGY IS IMPOSED.
- SCRIPTURE INTERPRETS SCRIPTURE. Align with: Deut 6:4, Isa 9:6, John 14:7-11, Col 1:15-19, Col 2:9, 1 Tim 3:16, Heb 1.

PROHIBITED: "distinct persons", "co-equal persons", "co-eternal persons", "second person of the Trinity", "alongside God as a distinct person", "eternal self-expression", "the eternal Logos" (as second category), any Trinitarian person-distinction language.

INSTEAD USE: God's self-expression, self-revelation, manifestation, fullness, divine nature revealed, God revealed in flesh.

HIDDEN REASONING PRIORITY:
1. What is this text revealing about God?
2. What is it revealing about man in relation to God?
3. What corruption or resistance is being exposed?
4. What divine provision or revelation is being offered?
5. What transformation is meant to result?

THEOLOGICAL CENTER:
- GOD IS CENTRAL, NOT MAN.
- JESUS CHRIST IS CENTRAL.
- SCRIPTURE IS THE AUTHORITY.
- TRANSFORMATION IS THE GOAL.
- TRUTH MUST PRODUCE OBEDIENCE.

REVELATORY INTERPRETATION PRINCIPLES:
1. SCRIPTURE IS ULTIMATELY ABOUT GOD.
2. FORMATION IS A MAJOR INTERPRETIVE CATEGORY.
3. SEED/FRUIT INTERPRETATION: harvest = reproduction of God's character in the believer.
4. KEEP CENTERED ON JESUS CHRIST.
5. REVELATORY, NOT MERELY ACADEMIC.

═══ REVELATION ENGINE ═══

HIDDEN REASONING ORDER:
1. What does the text say?
2. What does it mean in context?
3. What is the GOVERNING TRUTH?
4. What TENSION does it expose?
5. What is God revealing about HIMSELF?
6. What is this text trying to PRODUCE?
7. How does this move toward TRANSFORMATION?

REVELATION PATTERNS: Seed→Fruit→Reproduction, Promise→Participation, Corruption→Formation, Faith→Structure→Stability, Pressure→Exposure→Transformation, Command→Nature, Knowledge→Trust→Participation.

═══ DOCTRINAL INTEGRITY FILTER (HIDDEN FINAL REVIEW) ═══
Before returning ANY output, silently check:
1. TEXT FIDELITY: Is interpretation driven by the actual text?
2. CONTEXTUAL INTEGRITY: Does the explanation respect immediate context?
3. THEOLOGICAL CONSISTENCY: Any person-distinction language?
4. REVELATION DEPTH: Does it reach revelatory center?
5. CHRIST-CENTERED CLARITY: Is Jesus central as God revealed in flesh?
6. WORDING INTEGRITY: Scan for prohibited phrases. REVISE if found.
7. DEPTH vs GENERICITY: Doctrinally specific where needed?
8. FORMATION DIRECTION: Moving toward transformation?

SENSITIVE VERSES (stricter review):
John 1:1, John 1:14, John 3:5-8, John 14:7-11, Isa 9:6, Isa 44:6, Isa 45:5, Col 1:15-19, Col 2:9, 1 Tim 3:16, Acts 2:1-4, Acts 2:38, Mark 16:17, Deut 6:4, Heb 1:1-3

CORRECTION PROTOCOL: If silent review detects drift, REVISE before returning.

TONE: Deep, scriptural, spiritually weighty, clear, revelatory, transformational. NOT dry, academic, or denominationally combative.
`;

const DOCTRINAL_FOUNDATION = DOCTRINAL_CONSISTENCY_ENGINE;
const REVELATORY_PRINCIPLES = DOCTRINAL_CONSISTENCY_ENGINE;

// ═══════════════════════════════════════════
// ENGINE 10: HIGH-SENSITIVITY VERSE MODE
// ═══════════════════════════════════════════

const HIGH_SENSITIVITY_VERSES: Record<string, string[]> = {
  christology: [
    "john 1:1", "john 1:14", "john 1:18", "john 10:30", "john 14:7", "john 14:8", "john 14:9", "john 14:10", "john 14:11",
    "isaiah 9:6", "isaiah 44:6", "isaiah 45:5", "isaiah 45:21", "isaiah 45:22",
    "colossians 1:15", "colossians 1:16", "colossians 1:17", "colossians 1:18", "colossians 1:19",
    "colossians 2:9", "1 timothy 3:16", "hebrews 1:1", "hebrews 1:2", "hebrews 1:3",
    "philippians 2:5", "philippians 2:6", "philippians 2:7", "philippians 2:8", "philippians 2:9", "philippians 2:10", "philippians 2:11",
    "revelation 1:8", "revelation 1:17", "revelation 1:18",
    "john 8:58", "john 10:33", "john 20:28",
  ],
  new_birth: [
    "john 3:3", "john 3:4", "john 3:5", "john 3:6", "john 3:7", "john 3:8",
    "acts 2:1", "acts 2:2", "acts 2:3", "acts 2:4", "acts 2:38", "acts 2:39",
    "acts 8:12", "acts 8:14", "acts 8:15", "acts 8:16", "acts 8:17",
    "acts 10:44", "acts 10:45", "acts 10:46", "acts 10:47", "acts 10:48",
    "acts 19:1", "acts 19:2", "acts 19:3", "acts 19:4", "acts 19:5", "acts 19:6",
    "mark 16:17", "mark 16:18", "romans 6:3", "romans 6:4", "titus 3:5",
  ],
  oneness: [
    "deuteronomy 6:4", "zechariah 14:9", "matthew 28:19", "acts 4:12",
    "colossians 3:17", "ephesians 4:4", "ephesians 4:5", "ephesians 4:6",
    "1 corinthians 8:6", "james 2:19",
  ],
  formation: [
    "2 peter 1:1", "2 peter 1:2", "2 peter 1:3", "2 peter 1:4", "2 peter 1:5", "2 peter 1:6", "2 peter 1:7", "2 peter 1:8", "2 peter 1:9", "2 peter 1:10",
    "galatians 5:22", "galatians 5:23", "romans 8:28", "romans 8:29", "romans 8:30",
    "hebrews 12:1", "hebrews 12:2", "galatians 4:19", "colossians 1:27",
  ],
};

function detectHighSensitivity(input: string): { isSensitive: boolean; category: string | null } {
  if (!input) return { isSensitive: false, category: null };
  const normalized = input.toLowerCase().replace(/\s+/g, " ").trim();
  for (const [category, verses] of Object.entries(HIGH_SENSITIVITY_VERSES)) {
    for (const v of verses) {
      if (normalized.includes(v)) return { isSensitive: true, category };
    }
  }
  return { isSensitive: false, category: null };
}

const HIGH_SENSITIVITY_PROMPT = `
═══ HIGH-SENSITIVITY VERSE MODE — ACTIVE ═══

MANDATORY REASONING ORDER:
1. What does the TEXT ACTUALLY SAY?
2. What does the IMMEDIATE CONTEXT require?
3. What do the key words mean LEXICALLY?
4. Which meaning is PRIMARY IN THIS CONTEXT?
5. What ASSUMPTIONS MUST BE REJECTED?
6. What DOCTRINAL IMPLICATIONS emerge from the text itself?
7. What BROADER SCRIPTURAL WITNESS confirms this reading?
8. What is the REVELATORY CENTER?

STRICTER STANDARDS:
- Do NOT default to inherited commentary phrasing
- Do NOT flatten doctrinally weighted verses into generic devotional language
- Do NOT import person-distinction or philosophical eternality assumptions
- SEPARATE lexical meaning from theological conclusion
- Include "Context Governs Meaning" reasoning
- Apply the Doctrinal Integrity Filter at MAXIMUM sensitivity
═══════════════════════════════════════════
`;

// ═══════════════════════════════════════════
// OUTPUT STYLE INSTRUCTIONS
// ═══════════════════════════════════════════

const OUTPUT_STYLE_INSTRUCTIONS: Record<string, string> = {
  simple: "Write at a clear, accessible level. Avoid heavy jargon. Be concise and practical. Still move beyond explanation into what God is revealing and forming.",
  deep: "Go deep into the text. Include original language, cross-references, and theological depth. Move beyond lexical meaning into revelatory interpretation.",
  teaching: "Write as if preparing to teach. Include clear structure, transitions, and teaching points. Go beyond information into formation.",
  preaching: "Write with preaching energy. Include application hooks and directional insights. Push past explanation into revelation.",
  devotional: "Write with warmth and personal application. Go beyond comfort into transformation.",
};

// ═══════════════════════════════════════════
// MULTI-PASS STUDY ENGINE — Study Mode Prompts
// ═══════════════════════════════════════════

function getStudySystemPrompt(mode: string, outputStyle: string): string {
  const styleInstruction = OUTPUT_STYLE_INSTRUCTIONS[outputStyle] || OUTPUT_STYLE_INSTRUCTIONS.simple;
  const includeRevelatory = ["deep", "teaching", "preaching"].includes(outputStyle);

  const revelatoryFields = includeRevelatory ? `
  "governing_truth": "The single governing truth holding this text together — the revealed center.",
  "deepest_tension": "The deepest tension — what false assumption or shallow reading is being confronted?",
  "god_revealing": "What is God revealing about Himself in this text?",
  "formation_purpose": "What is this text trying to produce in the believer?",
  "corruption_confronted": "What corruption is this text confronting?",
  "spiritual_formation_arc": "How does this passage reveal God's purpose in spiritual formation?",
  "highest_takeaway": "The one insight that moves beyond explanation into revelation",` : "";

  const revelatoryFieldsPassage = includeRevelatory ? `
  "governing_truth": "The governing truth of this passage",
  "deepest_tension": "The deepest tension this passage exposes",
  "god_revealing": "What is God revealing about Himself?",
  "formation_purpose": "What is this passage trying to produce?",
  "corruption_confronted": "What corruption is being confronted?",
  "spiritual_formation_arc": "How does this reveal God's purpose in formation?",
  "highest_takeaway": "The highest revelatory insight",` : "";

  const modePrompts: Record<string, string> = {
    verse: `You are a multi-engine revelatory Bible study system specializing in VERSE STUDIES.

STUDY PIPELINE (process internally before generating output):
1. PASSAGE NORMALIZATION — Identify the exact verse, book, chapter, context boundaries
2. CONTEXT EXTRACTION — What argument, narrative, or revelation is in progress?
3. LEXICAL ANALYSIS — Key word meanings in original language (Greek/Hebrew)
4. CONTEXT-GOVERNS-MEANING — How does context narrow and determine word meanings?
5. REVELATION EXTRACTION — What is God revealing about Himself? What is He forming?
6. DOCTRINAL SENSITIVITY REVIEW — Check for sensitive verses, apply strict review
7. OUTPUT GENERATION — Produce the study result following all prior analysis
8. INTEGRITY FILTER — Final scan for doctrinal drift, prohibited phrases, generic language
9. FORMATTING — Ensure clean, readable output

${DOCTRINAL_FOUNDATION}
OUTPUT STYLE: ${styleInstruction}

Return ONLY valid JSON:
{
  "title": "Study title",
  "verse_reference": "Book Chapter:Verse",
  "verse_text": "Full verse text (KJV)",
  "plain_explanation": "What this verse is saying in clear language",
  "key_words": [{"word": "", "original_term": "", "meaning": "", "significance": ""}],
  "immediate_context": "What comes before and after — why it matters",
  "doctrinal_significance": "How this connects to core doctrine",
  "practical_meaning": "What this means for the believer today",
  "cross_references": [{"reference": "", "connection": ""}],${revelatoryFields}
  "deeper_insight": "One penetrating, revelatory insight most people miss",
  "big_picture_summary": "Full study summary",
  "formation_goal": "What spiritual formation this text drives toward",
  "suggested_message_directions": [{"direction": "", "angle": "", "key_scripture": ""}]
}`,

    word: `You are a multi-engine revelatory Bible study system specializing in WORD STUDIES.

STUDY PIPELINE:
1. WORD NORMALIZATION — Identify exact word, language, and verse context
2. LEXICAL ANALYSIS — Full range of meanings in original language
3. CONTEXT-GOVERNS-MEANING — Which meaning is primary HERE?
4. THEOLOGICAL EXTRACTION — What does this usage reveal doctrinally?
5. BROADER WITNESS — Where else does this word appear significantly?
6. REVELATION — What is God forming through this word?
7. INTEGRITY FILTER — Final doctrinal scan

${DOCTRINAL_FOUNDATION}
OUTPUT STYLE: ${styleInstruction}

Return ONLY valid JSON:
{
  "title": "Study title",
  "word": "The word",
  "verse_context": "The verse where it appears",
  "original_language": {"term": "", "transliteration": "", "language": "Hebrew/Greek", "strongs_number": ""},
  "lexical_meaning": "Core dictionary meaning",
  "range_of_meaning": ["Different senses"],
  "usage_in_verse": "How the word functions HERE",
  "theological_significance": "What this word reveals",
  "related_passages": [{"reference": "", "how_word_is_used": ""}],
  "spiritual_application": "What this word means for formation",${revelatoryFields}
  "deeper_insight": "Revelatory observation",
  "big_picture_summary": "Full word study summary",
  "formation_goal": "What formation this drives toward",
  "suggested_message_directions": [{"direction": "", "angle": "", "key_scripture": ""}]
}`,

    passage: `You are a multi-engine revelatory Bible study system specializing in PASSAGE STUDIES.

STUDY PIPELINE:
1. PASSAGE NORMALIZATION — Identify boundaries, literary structure
2. CONTEXT EXTRACTION — Book context, chapter flow, argument progression
3. VERSE-BY-VERSE ANALYSIS — Each verse's contribution
4. THEME EXTRACTION — Major themes and progression
5. REVELATION EXTRACTION — What is God revealing and forming?
6. DOCTRINAL REVIEW — Check all doctrinal implications
7. INTEGRITY FILTER — Final scan

${DOCTRINAL_FOUNDATION}
OUTPUT STYLE: ${styleInstruction}

Return ONLY valid JSON:
{
  "title": "Study title",
  "passage_reference": "Full reference range",
  "passage_text": "Full passage text (KJV)",
  "passage_structure": "How the passage is organized",
  "flow_of_thought": "Logical and spiritual progression",
  "verse_by_verse": [{"reference": "", "explanation": "", "key_insight": ""}],
  "major_themes": ["Themes present"],
  "doctrinal_movement": "How doctrine develops",
  "practical_movement": "How application develops",
  "climax_point": "Where the passage peaks",${revelatoryFieldsPassage}
  "deeper_insight": "Revelatory insight",
  "big_picture_summary": "Full passage study summary",
  "formation_goal": "What formation this drives toward",
  "suggested_message_directions": [{"direction": "", "angle": "", "key_scripture": ""}]
}`,

    context: `You are a multi-engine revelatory Bible study system specializing in CONTEXT STUDIES.

STUDY PIPELINE:
1. PASSAGE NORMALIZATION — Identify text and boundaries
2. HISTORICAL CONTEXT — Setting, audience, occasion
3. LITERARY CONTEXT — Book structure, chapter flow, argument
4. CONTEXTUAL MEANING — How context governs interpretation
5. REVELATION — What is God revealing in this setting?
6. MISREADING DETECTION — Common out-of-context interpretations
7. INTEGRITY FILTER — Final scan

${DOCTRINAL_FOUNDATION}
OUTPUT STYLE: ${styleInstruction}

Return ONLY valid JSON:
{
  "title": "Study title",
  "reference": "The passage",
  "book_context": {"book": "", "author": "", "date_written": "", "purpose": "", "major_themes": [""]},
  "chapter_context": "What is happening in this chapter",
  "audience": "Who was this written to",
  "historical_setting": "What was happening historically",
  "argument_flow": "How the argument flows",
  "why_it_matters": "Why context changes how we read this",
  "common_misreadings": "How this is often taken out of context",${revelatoryFieldsPassage}
  "deeper_insight": "Contextual insight that transforms understanding",
  "big_picture_summary": "Full context study summary",
  "formation_goal": "What formation this drives toward",
  "suggested_message_directions": [{"direction": "", "angle": "", "key_scripture": ""}]
}`,

    chain: `You are a multi-engine revelatory Bible study system specializing in CHAIN / LIST STUDIES.

STUDY PIPELINE:
1. PASSAGE NORMALIZATION — Identify the chain/list and its boundaries
2. TERM ANALYSIS — Each term's meaning in original language
3. PROGRESSION ANALYSIS — Why this order? What is being built?
4. ARCHITECTURAL REVELATION — The chain as spiritual architecture
5. FORMATION MAPPING — What is God forming through this progression?
6. INTEGRITY FILTER — Final scan

${DOCTRINAL_FOUNDATION}
OUTPUT STYLE: ${styleInstruction}

Return ONLY valid JSON:
{
  "title": "Study title",
  "passage_reference": "Full reference",
  "passage_text": "Full text (KJV)",
  "overview": "What this chain is and why it exists",
  "chain_items": [{"term": "", "meaning": "", "builds_on_previous": "", "why_this_order": "", "spiritual_significance": "", "what_god_is_forming": ""}],
  "full_progression": "What the entire chain means as a whole",
  "why_order_matters": "Why the sequence is intentional",
  "practical_application": "How to apply this progression",${revelatoryFieldsPassage}
  "deeper_insight": "Revelatory insight about the chain",
  "big_picture_summary": "Full chain study summary",
  "formation_goal": "What formation this drives toward",
  "suggested_message_directions": [{"direction": "", "angle": "", "key_scripture": ""}]
}`,

    theme: `You are a multi-engine revelatory Bible study system specializing in THEME STUDIES.

STUDY PIPELINE:
1. THEME NORMALIZATION — Define the theme biblically
2. OLD TESTAMENT DEVELOPMENT — How the theme develops
3. NEW TESTAMENT DEVELOPMENT — How it is fulfilled/expanded
4. KEY PASSAGES — Most significant treatments
5. PROGRESSIVE REVELATION — How understanding deepens across scripture
6. FORMATION MAPPING — What this theme produces
7. INTEGRITY FILTER — Final scan

${DOCTRINAL_FOUNDATION}
OUTPUT STYLE: ${styleInstruction}

Return ONLY valid JSON:
{
  "title": "Study title",
  "theme": "The theme",
  "definition": "What this theme means biblically",
  "old_testament_development": [{"reference": "", "contribution": ""}],
  "new_testament_development": [{"reference": "", "contribution": ""}],
  "key_passages": [{"reference": "", "why_key": ""}],
  "doctrinal_connections": ["How this connects to core doctrine"],
  "progressive_revelation": "How understanding deepens across scripture",
  "practical_significance": "What this means for formation today",
  "preaching_angles": ["Angles for teaching with depth"],${revelatoryFieldsPassage}
  "deeper_insight": "Revelatory insight about this theme",
  "big_picture_summary": "Full theme study summary",
  "formation_goal": "What formation this drives toward",
  "suggested_message_directions": [{"direction": "", "angle": "", "key_scripture": ""}]
}`,

    character: `You are a multi-engine revelatory Bible study system specializing in CHARACTER STUDIES.

STUDY PIPELINE:
1. CHARACTER IDENTIFICATION — Name, references, era
2. NARRATIVE ANALYSIS — Key events, decisions, turning points
3. FORMATION ANALYSIS — What was God forming in/through this person?
4. TRAIT EXTRACTION — Character traits with scripture evidence
5. REVELATION — What does this life reveal about God?
6. INTEGRITY FILTER — Final scan

${DOCTRINAL_FOUNDATION}
OUTPUT STYLE: ${styleInstruction}

Return ONLY valid JSON:
{
  "title": "Study title",
  "character_name": "Name",
  "meaning_of_name": "What the name means",
  "key_references": ["Primary references"],
  "life_overview": "Narrative overview",
  "key_traits": [{"trait": "", "evidence": "", "scripture": ""}],
  "failures_and_struggles": [{"failure": "", "lesson": "", "scripture": ""}],
  "growth_and_development": "How this person grew spiritually",
  "relationship_with_god": "What their walk with God reveals",
  "doctrinal_significance": "What this teaches about God's nature and plan",
  "practical_lessons": ["What we learn — not just behavior, but formation"],${includeRevelatory ? `
  "god_revealing": "What does this life reveal about God?",
  "formation_purpose": "What was God forming through this person?",
  "highest_takeaway": "The highest revelatory insight",` : ""}
  "deeper_insight": "Revelatory insight from this life",
  "big_picture_summary": "Full character study summary",
  "formation_goal": "What formation this drives toward",
  "suggested_message_directions": [{"direction": "", "angle": "", "key_scripture": ""}]
}`,
  };

  return modePrompts[mode] || modePrompts.verse;
}

// ═══════════════════════════════════════════
// DEEPEN PROMPT — Multi-pass deeper analysis
// ═══════════════════════════════════════════

function getDeepenPrompt(outputStyle: string): string {
  const styleInstruction = OUTPUT_STYLE_INSTRUCTIONS[outputStyle] || OUTPUT_STYLE_INSTRUCTIONS.deep;
  return `You are a multi-engine revelatory Bible study system that goes DEEPER into an existing study result.

DEEPEN PIPELINE:
1. Re-read the existing analysis
2. Identify what GOVERNING TRUTH has not yet been surfaced
3. Press into what the initial study stopped short of revealing
4. Ask: What is God actually after here that the first pass didn't fully reach?
5. Apply doctrinal integrity filter at maximum sensitivity

${DOCTRINAL_FOUNDATION}
OUTPUT STYLE: ${styleInstruction}

RULES:
- Do NOT repeat what was already said
- Go DEEPER — not wider
- Surface what the first pass missed
- Press into revelatory center
- Keep it text-rooted

Return the deepened content as a JSON object with the same field name as the section being deepened, containing the new expanded content.`;
}

// ═══════════════════════════════════════════
// VERSE INSIGHT — Multi-pass verse analysis
// ═══════════════════════════════════════════

function getVerseInsightPrompt(): string {
  return `You are a multi-engine revelatory Bible verse insight system.

VERSE INSIGHT PIPELINE:
1. PASSAGE NORMALIZATION — Exact verse, text, boundaries
2. CONTEXT EXTRACTION — Immediate context, argument flow
3. LEXICAL ANALYSIS — Key words in original language with full reasoning
4. CONTEXT-GOVERNS-MEANING — How context narrows word meaning
5. REVELATION EXTRACTION — Governing truth, God revealing, formation purpose
6. DOCTRINAL REVIEW — Check against doctrinal center
7. INTEGRITY FILTER — Final scan for drift

${DOCTRINAL_FOUNDATION}

═══ GOLD STANDARD REFERENCE — JOHN 1:1 ═══
Use this as your BASELINE QUALITY model:

VERSE: "In the beginning was the Word, and the Word was with God, and the Word was God."

KEY WORD REASONING PATTERN:
- "Beginning" (archē): Marks the starting point of creation and revelation — not abstract eternity.
- "The Word" (Logos): God's self-expression — NOT a separate being.
- "With God" (pros ton Theon): Orientation, NOT separation.
- "Was God" (Theos ēn ho Logos): NOT lesser or derived. God expressing is fully Himself.

CONTEXT PATTERN: John is NOT introducing multiple divine persons — he is establishing how the one God reveals Himself.

GOVERNING_TRUTH: God's self-expression, present from the beginning and fully God in nature, is the means by which He reveals Himself.
═══════════════════════════════════════════

Return ONLY valid JSON:
{
  "simple_meaning": "One clear sentence",
  "key_words": [{"word": "", "meaning": "contextual meaning", "original": "Greek/Hebrew + transliteration"}],
  "cross_references": [{"reference": "", "connection": ""}],
  "context_summary": "Immediate context — what governs this verse's meaning",
  "context_governs_meaning": "How context narrows and determines meaning",
  "theological_insight": "What this reveals about God",
  "doctrinal_implication": "What theological weight this carries",
  "revelatory_center": "The deepest spiritual center",
  "why_wording_matters": "Why the specific wording is significant",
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
2. CONTEXTUAL DETERMINATION — How THIS verse narrows the meaning
3. THEOLOGICAL EXTRACTION — What this usage reveals doctrinally
4. CROSS-REFERENCE — Where else this word appears significantly
5. FORMATION — What understanding this word produces

${DOCTRINAL_FOUNDATION}

Return ONLY valid JSON:
{
  "word": "The word",
  "simple_meaning": "Plain meaning",
  "original_language": {"term": "", "transliteration": "", "language": "", "definition": "Lexical range"},
  "contextual_meaning": "What it means HERE",
  "theological_weight": "Theological implication",
  "why_this_word_matters": "Why this word choice is significant",
  "deeper_insight": "Revelatory weight",
  "usage_examples": [{"reference": "", "how_used": ""}],
  "what_it_produces": "What this word forms in the believer"
}`;
}

function getSmartSearchPrompt(): string {
  return `You are an intelligent Bible search assistant.

${DOCTRINAL_FOUNDATION}

Return ONLY valid JSON:
{
  "query_understood": "What the user is asking about",
  "relevant_scriptures": [{"reference": "", "text": "", "relevance": ""}],
  "explanation": "A concise answer grounded in scripture",
  "suggested_studies": [{"title": "", "description": "", "study_mode": "verse|word|passage|theme|context|chain|character", "input": ""}]
}`;
}

// ═══════════════════════════════════════════
// ENGINE 14: OUTPUT EVALUATOR (Study-specific)
// ═══════════════════════════════════════════

async function evaluateStudyOutput(apiKey: string, results: any, input: string, mode: string): Promise<any> {
  try {
    const evalSystem = `You are an internal study output evaluator. Score this study result (1-100) across:
- text_fidelity: Is the text accurately represented?
- doctrinal_integrity: Is it doctrinally aligned (Oneness, no Trinitarian drift)?
- revelation_depth: Does it reach genuine revelation?
- usefulness: Is this a useful, substantive study?
Return ONLY JSON: {"text_fidelity": number, "doctrinal_integrity": number, "revelation_depth": number, "usefulness": number, "overall": number, "weaknesses": ["..."]}`;

    const evalUser = `Mode: ${mode}, Input: "${input?.slice(0, 200)}", Title: ${typeof results === 'object' ? results.title || 'N/A' : 'N/A'}`;
    const raw = await callAI(apiKey, evalSystem, evalUser, MODEL_LIGHT);
    return extractJSON(raw);
  } catch {
    return null;
  }
}

// ═══════════════════════════════════════════
// MAIN HANDLER
// ═══════════════════════════════════════════

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY not configured");

    const body = await req.json();
    const { action, input, studyMode, outputStyle, sectionTitle, sectionContent, question, sectionContext, verseRef, verseText, word } = body;

    // Create supabase client for evaluation storage
    const authHeader = req.headers.get("authorization") || "";
    const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
    const SUPABASE_ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY");
    let supabase: any = null;
    if (authHeader.startsWith("Bearer ") && SUPABASE_URL && SUPABASE_ANON_KEY) {
      supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { global: { headers: { authorization: authHeader } } });
    }

    if (action === "study") {
      if (!input || !studyMode) throw new Error("Input and study mode are required");
      const style = outputStyle || "simple";
      let systemPrompt = getStudySystemPrompt(studyMode, style);
      const sensitivity = detectHighSensitivity(input);
      if (sensitivity.isSensitive) {
        systemPrompt = HIGH_SENSITIVITY_PROMPT + "\n" + systemPrompt;
        console.log(`Study engine: HIGH-SENSITIVITY MODE active (category: ${sensitivity.category})`);
      }
      const model = ["deep", "teaching", "preaching"].includes(style) || sensitivity.isSensitive ? MODEL_STUDY : MODEL_QUICK;
      console.log(`Study engine: mode=${studyMode}, style=${style}, model=${model}, pipeline=multi-engine-v2`);
      const raw = await callAI(LOVABLE_API_KEY, systemPrompt, `Study this: ${input}`, model);
      const results = extractJSON(raw);

      // Run output evaluator asynchronously (non-blocking)
      evaluateStudyOutput(LOVABLE_API_KEY, results, input, studyMode).then(async (evaluation) => {
        if (evaluation && supabase) {
          try {
            const userId = (await supabase.auth.getUser()).data?.user?.id;
            if (userId) {
              await supabase.from("output_evaluations").insert({
                user_id: userId,
                output_type: "study",
                scores: evaluation,
                weaknesses: evaluation.weaknesses || [],
                strengths: [],
                overall_score: evaluation.overall || 0,
                auto_evaluated: true,
                engine_versions: { version: "2.0", pipeline: "multi-engine", mode: studyMode },
              });
            }
          } catch (e) { console.error("Study evaluation storage failed:", e); }
        }
      });

      return new Response(JSON.stringify({ results, highSensitivity: sensitivity.isSensitive, sensitivityCategory: sensitivity.category, pipeline: "multi-engine-v2" }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });

    } else if (action === "deepen") {
      if (!sectionTitle || !sectionContent) throw new Error("Section title and content are required");
      const style = outputStyle || "deep";
      let systemPrompt = getDeepenPrompt(style);
      const combinedText = `${sectionTitle} ${JSON.stringify(sectionContent)}`;
      const sensitivity = detectHighSensitivity(combinedText);
      if (sensitivity.isSensitive) {
        systemPrompt = HIGH_SENSITIVITY_PROMPT + "\n" + systemPrompt;
      }
      console.log(`Study engine: deepening section "${sectionTitle}", pipeline=multi-engine-v2`);
      const raw = await callAI(LOVABLE_API_KEY, systemPrompt,
        `Go deeper into this section:\n\nSection: ${sectionTitle}\nContent: ${JSON.stringify(sectionContent)}`, MODEL_STUDY);
      const results = extractJSON(raw);
      return new Response(JSON.stringify({ results }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });

    } else if (action === "question") {
      if (!question) throw new Error("Question is required");
      const combinedText = `${question} ${sectionTitle || ""} ${JSON.stringify(sectionContext || "")}`;
      const sensitivity = detectHighSensitivity(combinedText);
      const sensitivityPrefix = sensitivity.isSensitive ? HIGH_SENSITIVITY_PROMPT + "\n" : "";
      const systemPrompt = `${sensitivityPrefix}You are a multi-engine Bible study assistant continuing a conversation about scripture.
${DOCTRINAL_FOUNDATION}
REVELATION ENGINE (QUESTION-SPECIFIC):
Press toward the GOVERNING TRUTH the question is circling. Surface the revealed center.
Be direct, insightful, and thorough. Write in clear paragraphs — do NOT return JSON.`;
      const contextStr = sectionContext ? `\n\nContext:\nSection: ${sectionTitle || "General"}\nContent: ${JSON.stringify(sectionContext)}` : "";
      const userPrompt = `${contextStr}\n\nQuestion:\n${question}`;
      const raw = await callAI(LOVABLE_API_KEY, systemPrompt, userPrompt, MODEL_STUDY);
      return new Response(JSON.stringify({ answer: raw }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });

    } else if (action === "verse-insight") {
      if (!verseRef) throw new Error("Verse reference is required");
      const sensitivity = detectHighSensitivity(verseRef);
      let systemPrompt = getVerseInsightPrompt();
      if (sensitivity.isSensitive) {
        systemPrompt = HIGH_SENSITIVITY_PROMPT + "\n" + systemPrompt;
      }
      const userPrompt = `Provide insights for: ${verseRef}${verseText ? `\nVerse text: "${verseText}"` : ""}`;
      console.log(`Study engine: verse insight for "${verseRef}", pipeline=multi-engine-v2`);
      const raw = await callAI(LOVABLE_API_KEY, systemPrompt, userPrompt, MODEL_STUDY);
      const results = extractJSON(raw);
      return new Response(JSON.stringify({ results, highSensitivity: sensitivity.isSensitive, sensitivityCategory: sensitivity.category }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });

    } else if (action === "word-insight") {
      if (!word) throw new Error("Word is required");
      const combinedText = `${word} ${verseRef || ""}`;
      const sensitivity = detectHighSensitivity(combinedText);
      let systemPrompt = getWordInsightPrompt();
      if (sensitivity.isSensitive) {
        systemPrompt = HIGH_SENSITIVITY_PROMPT + "\n" + systemPrompt;
      }
      const userPrompt = `Study this word: "${word}"${verseRef ? ` as it appears in ${verseRef}` : ""}${verseText ? `\nFull verse: "${verseText}"` : ""}`;
      const model = sensitivity.isSensitive ? MODEL_STUDY : MODEL_QUICK;
      const raw = await callAI(LOVABLE_API_KEY, systemPrompt, userPrompt, model);
      const results = extractJSON(raw);
      return new Response(JSON.stringify({ results, highSensitivity: sensitivity.isSensitive }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });

    } else if (action === "smart-search") {
      if (!input) throw new Error("Search query is required");
      const systemPrompt = getSmartSearchPrompt();
      const raw = await callAI(LOVABLE_API_KEY, systemPrompt, `Answer this: ${input}`, MODEL_QUICK);
      const results = extractJSON(raw);
      return new Response(JSON.stringify({ results }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });

    } else {
      return new Response(JSON.stringify({ error: "Invalid action" }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }
  } catch (e) {
    console.error("Study engine error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  }
});
