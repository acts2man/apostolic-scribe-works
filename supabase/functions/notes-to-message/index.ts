import { withMeter } from "../_shared/meter.ts";
import { onlyFromOurServer } from "../_shared/credits.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

// ═══════════════════════════════════════════
// MULTI-ENGINE NOTES-TO-MESSAGE SYSTEM — v2
// ═══════════════════════════════════════════
// Pipeline: Normalize → Interpret → Preaching Mind → Structure → Build → Theological Review → Format

const ANTHROPIC_API_URL = "https://api.anthropic.com/v1/messages";
const ANTHROPIC_VERSION = "2023-06-01";
const MODEL_INTERPRET = "claude-sonnet-5-5";
const MODEL_STRUCTURE = "claude-haiku-5-5";
const MODEL_LIGHT = "claude-haiku-5-5";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

function extractJSON(text: string): string {
  let clean = text.trim();
  if (clean.startsWith("```")) clean = clean.replace(/^```(?:json)?\s*/, "").replace(/\s*```$/, "");
  const starts = [clean.indexOf("{"), clean.indexOf("[")].filter(i => i >= 0).sort((a, b) => a - b);
  if (starts.length > 0) {
    const start = starts[0];
    const end = Math.max(clean.lastIndexOf("}"), clean.lastIndexOf("]"));
    if (end > start) return clean.slice(start, end + 1);
  }
  return clean;
}

async function callAI(apiKey: string, system: string, user: string, model: string = MODEL_INTERPRET, maxTokens = 8192): Promise<string> {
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
  return text;
}



// ═══════════════════════════════════════════
// DOCTRINAL ENGINE
// ═══════════════════════════════════════════

const DOCTRINAL_ENGINE = `
DOCTRINAL CONSISTENCY ENGINE (PLATFORM-WIDE ALIGNMENT LAYER):

═══ THEOLOGICAL CENTER ═══
- GOD IS CENTRAL, NOT MAN. Do not make the message man-centered or self-help-centered.
- JESUS CHRIST IS CENTRAL. Keep truth anchored in the revelation of God through Christ.
- SCRIPTURE IS THE AUTHORITY. Treat scripture as divine revelation with transformative intent — NOT as information, NOT as life tips.
- TRANSFORMATION IS THE GOAL. Move beyond information into what God is revealing, confronting, and forming.
- TRUTH MUST PRODUCE OBEDIENCE.

═══ THEOLOGICAL INTERPRETIVE CENTER ═══
- GOD IS ONE (Deut 6:4). Interpret from God's oneness, not plurality of persons.
- JESUS CHRIST is the full revelation and manifestation of God (Col 2:9, 1 Tim 3:16, John 14:9).
- THE WORD (LOGOS) is God's self-expression toward creation — not a second eternal category.
- Do NOT use: "distinct persons", "co-equal persons", "second person of the Trinity", "eternal self-expression", any Trinitarian person-distinction language.
- Use: God's self-expression, self-revelation, manifestation, fullness, divine nature revealed.

═══ GUARDRAIL CHECKS ═══
1. Is scripture treated as REVELATION, not just information?
2. Is Jesus Christ kept central where appropriate?
3. Is TRANSFORMATION prioritized over motivation?
4. Is there vague generic Christianity? → DEEPEN to specific truth.
5. Is scripture flattened into life tips? → RESTORE revelatory depth.
6. Has Trinitarian drift crept in? → REVISE.
7. For sensitive verses: apply stricter theological alignment.
If any check fails, REVISE before returning.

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
- These rules override any default theology the model might generate.
`;

// ═══════════════════════════════════════════
// UNIVERSAL INPUT NORMALIZER — SERVICE 1
// ═══════════════════════════════════════════

const SCRIPTURE_REF_PATTERN = /(?:Genesis|Gen|Exodus|Exod|Leviticus|Lev|Numbers|Num|Deuteronomy|Deut|Joshua|Josh|Judges|Judg|Ruth|1\s*Samuel|1\s*Sam|2\s*Samuel|2\s*Sam|1\s*Kings|2\s*Kings|1\s*Chronicles|1\s*Chr|2\s*Chronicles|2\s*Chr|Ezra|Nehemiah|Neh|Esther|Esth|Job|Psalms?|Ps|Proverbs|Prov|Ecclesiastes|Eccl|Song\s*of\s*Solomon|Isa(?:iah)?|Jeremiah|Jer|Lamentations|Lam|Ezekiel|Ezek|Daniel|Dan|Hosea|Hos|Joel|Amos|Obadiah|Obad|Jonah|Micah|Mic|Nahum|Nah|Habakkuk|Hab|Zephaniah|Zeph|Haggai|Hag|Zechariah|Zech|Malachi|Mal|Matthew|Matt|Mark|Luke|John|Acts|Romans|Rom|1\s*Corinthians|1\s*Cor|2\s*Corinthians|2\s*Cor|Galatians|Gal|Ephesians|Eph|Philippians|Phil|Colossians|Col|1\s*Thessalonians|1\s*Thess|2\s*Thessalonians|2\s*Thess|1\s*Timothy|1\s*Tim|2\s*Timothy|2\s*Tim|Titus|Philemon|Phlm|Hebrews|Heb|James|Jas|1\s*Peter|1\s*Pet|2\s*Peter|2\s*Pet|1\s*John|2\s*John|3\s*John|Jude|Revelation|Rev)\s+\d+(?::\d+(?:\s*-\s*\d+)?)?/gi;

function cleanTranscript(text: string): string {
  if (!text) return "";
  let cleaned = text
    .replace(/\b(um+|uh+|ah+|er+|like,?\s+|you know,?\s+|I mean,?\s+|basically,?\s+|actually,?\s+|so,?\s+|well,?\s+|right,?\s+|okay,?\s+)\b/gi, " ")
    .replace(/\b(\w+)\s+\1\b/gi, "$1")
    .replace(/\b((\w+\s+){1,3})\1+/gi, "$1")
    .replace(/\s{2,}/g, " ")
    .trim();
  if (cleaned.length > 0) cleaned = cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
  return cleaned;
}

interface NormalizedNotesInput {
  input_type: string;
  raw_text: string;
  cleaned_text: string;
  scripture_refs: string[];
  user_goal: string;
  source_context: { notes_text: string; highlights_text: string; scripture: string; direction: string };
  metadata: Record<string, any>;
}

function normalizeNotesInput(body: any): NormalizedNotesInput {
  const notesArr = body.notes || [];
  const highlightsArr = body.highlights || [];

  const notesText = notesArr.map((n: any) =>
    `${n.content || ""} ${n.highlighted_text ? `[highlighted: "${n.highlighted_text}"]` : ""} ${n.source_verse ? `(${n.source_verse})` : ""}`
  ).join("\n");

  const highlightsText = highlightsArr.map((h: any) =>
    `"${h.highlighted_text}" (${h.highlight_color}: ${h.source_verse || "no ref"})`
  ).join("\n");

  const rawText = `${notesText}\n${highlightsText}`.trim();
  const cleanedText = rawText.replace(/\s{2,}/g, " ").trim();

  // Extract scripture refs from all notes content
  const refs: string[] = [];
  if (body.scripture) refs.push(body.scripture);
  const found = rawText.match(SCRIPTURE_REF_PATTERN);
  if (found) refs.push(...found.map((r: string) => r.trim()));
  for (const n of notesArr) {
    if (n.source_verse) refs.push(n.source_verse);
  }
  for (const h of highlightsArr) {
    if (h.source_verse) refs.push(h.source_verse);
  }

  // Detect input type
  let inputType = "notes";
  if (body.voiceTranscript) inputType = "voice_transcript";

  // Detect goal
  const action = (body.action || "").toLowerCase();
  let userGoal = "sermon";
  if (action === "interpret") userGoal = "insight";
  if (action === "build") userGoal = "sermon";

  console.log(`[INPUT NORMALIZER] type=${inputType}, goal=${userGoal}, refs=${[...new Set(refs)].length}, notes=${notesArr.length}, highlights=${highlightsArr.length}`);

  return {
    input_type: inputType,
    raw_text: rawText,
    cleaned_text: cleanedText,
    scripture_refs: [...new Set(refs)],
    user_goal: userGoal,
    source_context: {
      notes_text: notesText,
      highlights_text: highlightsText,
      scripture: body.scripture || "",
      direction: body.direction || "",
    },
    metadata: {
      mode: body.mode,
      structure: body.structure,
      direction: body.direction,
    },
  };
}

serve(withMeter(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  // Only the orchestrator calls this, after charging the member's credits.
  // Called directly (anon key or a member's token) it would run the model for free.
  const refused = onlyFromOurServer(req, corsHeaders);
  if (refused) return refused;

  try {
    const ANTHROPIC_API_KEY = Deno.env.get("ANTHROPIC_API_KEY");
    if (!ANTHROPIC_API_KEY) throw new Error("ANTHROPIC_API_KEY not configured");
    const SUPABASE_URL = Deno.env.get("SUPABASE_URL") || "";
    const SUPABASE_ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY") || "";
    const authHeader = req.headers.get("authorization") || "";

    const body = await req.json();
    const { action, notes, highlights, scripture, direction, mode, structure } = body;

    // Normalize input FIRST — no raw text passes downstream
    const normalized = normalizeNotesInput(body);

    // ═══ SERVICE 3: PREACHING MIND ENGINE (active cognitive reasoning) ═══
    let preachingMindBlock = "";
    let correctionBlock = "";
    let cognitiveDirectivesBlock = "";
    if (authHeader.startsWith("Bearer ") && SUPABASE_URL && SUPABASE_ANON_KEY) {
      const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { global: { headers: { authorization: authHeader } } });
      // Explicit owner scope — voice_profiles carries an admin-wide SELECT policy, so
      // for an admin RLS returns every user's row and .maybeSingle() errors on more
      // than one, silently yielding no voice profile.
      const userId = (await supabase.auth.getUser()).data?.user?.id;
      // startsWith("Bearer ") above verifies nothing — an anon key passes it. Without a
      // verified user, .eq("user_id", undefined) is sent as user_id=eq.undefined and
      // Postgres rejects it (22P02 invalid input syntax for type uuid); the code reads
      // only .data, so it would fall through with no voice profile and say nothing.
      // These blocks are optional enrichment, so skip the queries and log it loudly
      // rather than failing the whole request.
      if (!userId) {
        console.error("[NOTES-TO-MESSAGE] No verified user on the request — skipping the Preaching Mind blocks. Output will NOT carry this user's voice.");
      }
      const [vpResult, corrResult] = userId
        ? await Promise.all([
            supabase.from("voice_profiles").select("preaching_mind, core_identity, overall_confidence, total_uploads_analyzed").eq("user_id", userId).maybeSingle(),
            supabase.from("correction_memory").select("correction_type, correction_text, context").eq("active", true).order("applied_count", { ascending: false }).limit(15),
          ])
        : [{ data: null }, { data: null }];

      const vp = vpResult.data;
      const pm = vp?.preaching_mind || {};
      const hasMindData = pm.entry_pattern?.dominant_pattern || pm.revelation_development?.dominant_method;

      if (hasMindData) {
        preachingMindBlock = `

═══ PREACHING MIND ENGINE (HOW THIS PREACHER THINKS) ═══
COGNITIVE PROFILE (from ${vp?.total_uploads_analyzed || 0} analyzed sermons):
  ENTRY PATTERN: ${pm.entry_pattern?.dominant_pattern || "unknown"}
${pm.entry_pattern?.how_burden_enters ? `    How burden enters: ${pm.entry_pattern.how_burden_enters}` : ""}
  REVELATION DEVELOPMENT: ${pm.revelation_development?.dominant_method || "unknown"}
${pm.revelation_development?.how_truth_unfolds ? `    How truth unfolds: ${pm.revelation_development.how_truth_unfolds}` : ""}
  CONCEPT EXPANSION: ${pm.concept_expansion?.dominant_style || "unknown"} (dwell: ${pm.concept_expansion?.dwell_time || "moderate"})
${pm.concept_expansion?.expansion_method ? `    Expansion method: ${pm.concept_expansion.expansion_method}` : ""}
  INTERPRETIVE HABIT: ${pm.interpretive_habit?.dominant_approach || "unknown"}
${pm.interpretive_habit?.scripture_reasoning ? `    Scripture reasoning: ${pm.interpretive_habit.scripture_reasoning}` : ""}
  BURDEN FRAMING: ${pm.burden_framing?.dominant_frame || "unknown"}
  APPLICATION LOGIC: ${pm.application_logic?.dominant_method || "unknown"}
  GOVERNING METAPHORS: ${pm.governing_metaphors?.dominant_framework || "unknown"}
${pm.governing_metaphors?.recurring_frameworks?.slice(0, 3).map((f: any) => `    - ${f.framework}: ${f.description}`).join("\n") || ""}

CRITICAL: Preserve this preacher's thinking pattern in the message structure and content. Do NOT flatten into a generic sermon pattern.`;

        // Active cognitive reasoning for notes-to-message
        // We'll run this after interpretation to get burden-specific directives
        if (action === "structure" || action === "build") {
          try {
            console.log("[PREACHING MIND ENGINE] Running active cognitive reasoning for notes-to-message...");
            const directionData = action === "structure" ? body.direction : body.structure;
            const currentBurden = directionData?.core_burden || directionData?.explicit_burden || "";
            const currentTension = directionData?.deepest_tension || directionData?.main_tension || "";
            const currentFramework = directionData?.implied_framework || directionData?.governing_truth || "";

            if (currentBurden) {
              const mindSystem = `You are the Preaching Mind Engine for a notes-to-message pipeline.
You model HOW a preacher THINKS — not how they sound. Given the cognitive profile and current burden, generate specific directives.

COGNITIVE PROFILE:
- Entry: ${pm.entry_pattern?.dominant_pattern || "unknown"}
- Revelation: ${pm.revelation_development?.dominant_method || "unknown"}
- Expansion: ${pm.concept_expansion?.dominant_style || "unknown"} (dwell: ${pm.concept_expansion?.dwell_time || "moderate"})
- Interpretive: ${pm.interpretive_habit?.dominant_approach || "unknown"}
- Burden Framing: ${pm.burden_framing?.dominant_frame || "unknown"}
- Application: ${pm.application_logic?.dominant_method || "unknown"}
- Governing: ${pm.governing_metaphors?.dominant_framework || "unknown"}

Return ONLY valid JSON:
{
  "entry_strategy": "How this preacher would enter THIS message",
  "revelation_approach": "How this preacher would develop revelation for THIS burden",
  "concept_handling": "How to handle the core concept — deep or wide?",
  "scripture_reasoning": "How to reason from scripture for THIS topic",
  "application_method": "How to bridge truth to listener",
  "governing_framework": "What system/metaphor fits THIS burden",
  "intensity_shape": "How intensity should build"
}`;

              const mindUser = `BURDEN: ${currentBurden}
TENSION: ${currentTension}
FRAMEWORK: ${currentFramework}
THINKING PATTERN: ${directionData?.detected_thinking_pattern || "Not detected"}

How would THIS preacher naturally think through this? Return ONLY valid JSON.`;

              const mindRaw = await callAI(ANTHROPIC_API_KEY, mindSystem, mindUser, "claude-sonnet-5-5");
              const directives = JSON.parse(extractJSON(mindRaw));
              cognitiveDirectivesBlock = `

═══ ACTIVE COGNITIVE DIRECTIVES FOR THIS MESSAGE ═══
  ENTRY STRATEGY: ${directives.entry_strategy}
  REVELATION APPROACH: ${directives.revelation_approach}
  CONCEPT HANDLING: ${directives.concept_handling}
  SCRIPTURE REASONING: ${directives.scripture_reasoning}
  APPLICATION METHOD: ${directives.application_method}
  GOVERNING FRAMEWORK: ${directives.governing_framework}
  INTENSITY SHAPE: ${directives.intensity_shape}

CRITICAL: Follow these directives. Generate INSIDE this preacher's thinking pattern.`;
              console.log("[PREACHING MIND ENGINE] Active directives generated for notes-to-message.");
            }
          } catch (e) {
            console.error("[PREACHING MIND ENGINE] Active reasoning failed for notes-to-message:", e);
          }
        }
      }

      const corrections = corrResult.data || [];
      if (corrections.length > 0) {
        correctionBlock = `\n═══ CORRECTION MEMORY (${corrections.length} active — APPLY ALL) ═══\n`;
        for (const c of corrections) {
          correctionBlock += `- [${c.correction_type}] "${c.correction_text}"${c.context ? ` — ${c.context}` : ""}\n`;
        }
      }
    }

    // ═══════ ENGINE 2: MEANING EXTRACTION (INTERPRET NOTES) ═══════
    // This IS the Meaning Extraction Engine for notes-to-message.
    // It determines what the preacher is actually communicating
    // before any structuring or drafting begins.
    if (action === "interpret") {
      const systemPrompt = `You are the Meaning Extraction Engine for a multi-engine notes-to-message system.

PURPOSE: Determine what the preacher is ACTUALLY communicating in their scattered notes
before any structuring or content generation begins.

You are NOT generating a message. You are extracting the MEANING hidden in the notes.

MUST EXTRACT:
1. EXPLICIT BURDEN — What the preacher directly stated in their notes.
2. IMPLICIT BURDEN — What they're building toward underneath. What's forming but not yet articulated.
3. GOVERNING CONCEPT — The single deepest idea these notes are circling around.
4. MAIN TENSION — What is unresolved. What false assumption or resistance is being confronted.
5. DOCTRINAL CENTER — What doctrine or scriptural principle is at stake.
6. FORMATION GOAL — What God is forming through this truth.
7. AUDIENCE NEED — What the listener is carrying. Why this message matters for them.
8. SUGGESTED DIRECTION — Where the message naturally wants to go.

PREACHING MIND DETECTION:
Also detect HOW the preacher is already thinking in their notes:
- What theological reasoning is already present?
- What governing law or framework is implied?
- What type of message skeleton is forming?

${DOCTRINAL_ENGINE}
${preachingMindBlock}
${correctionBlock}

LOGIC RULES:
- Distinguish what the preacher explicitly says from what they're implicitly building toward.
- Identify the spiritual/theological PROBLEM at the center.
- Preserve nuance — do NOT flatten into generic categories.
- Do NOT generate sermon prose or polished output yet.

Respond in JSON:
{
  "explicit_burden": "What the preacher directly stated — their surface-level focus",
  "implicit_burden": "What's underneath — what they're building toward but haven't fully articulated",
  "governing_concept": "The single deepest idea these notes are circling around",
  "main_tension": "The deepest tension or confrontation these notes expose",
  "doctrinal_center": "What doctrine is at stake",
  "formation_goal": "What God is forming through this truth",
  "audience_need": "What the listener needs — written with empathy",
  "suggested_direction": "Where the message naturally wants to go — specific, not generic",
  "key_themes": ["3-5 key themes"],
  "repeated_ideas": ["patterns or recurring emphases"],
  "scripture_anchors": ["key scriptures from the notes"],
  "detected_thinking_pattern": "HOW is the preacher reasoning in these notes?",
  "implied_framework": "What governing metaphor or law is implied?",
  "core_burden": "Same as explicit_burden — legacy compat",
  "governing_truth": "Same as governing_concept — legacy compat",
  "deepest_tension": "Same as main_tension — legacy compat",
  "message_direction": "Same as suggested_direction — legacy compat",
  "tone_detected": "One or two words — the emotional weight",
  "summary": "2-3 sentence natural language summary"
}`;

      const userPrompt = `Here are the study notes and highlights to interpret:

NOTES:
${normalized.source_context.notes_text || "(none)"}

HIGHLIGHTS:
${normalized.source_context.highlights_text || "(none)"}

SCRIPTURE CONTEXT: ${scripture || "(general study)"}
Scripture refs detected: ${normalized.scripture_refs.join(", ") || "None"}

CRITICAL: Do NOT use tone or goal categories to drive meaning extraction.
Detect the burden from the preacher's own notes, not from external labels.
This engine operates BEFORE any structuring or drafting.

Analyze these and extract the real burden and meaning.`;

      const raw = await callAI(ANTHROPIC_API_KEY, systemPrompt, userPrompt, MODEL_INTERPRET);
      const parsed = JSON.parse(extractJSON(raw));
      return new Response(JSON.stringify({ results: parsed }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // ═══════ ENGINE 6: STRUCTURE ═══════
    if (action === "structure") {
      const systemPrompt = `You are the architecture engine of a multi-engine notes-to-message system.

REVELATION ENGINE: Before structuring, silently identify:
1. What is the GOVERNING TRUTH — the deepest insight holding these notes together?
2. What is the DEEPEST TENSION — what false assumption or resistance is being confronted?
3. What is God revealing about HIMSELF through this?
4. What is this message trying to PRODUCE in the believer?
5. What would a SHALLOW READING of these notes miss?
6. What BROADER SCRIPTURAL WITNESS confirms this?

Build the structure around the GOVERNING TRUTH. The deepest tension drives the flow from revelation to transformation.

${DOCTRINAL_ENGINE}
${preachingMindBlock}
${cognitiveDirectivesBlock}
${correctionBlock}

Generate a message structure based on the interpretation.

Mode: "${mode || "refined"}" — ${mode === "raw" ? "stay closer to the original notes with minimal restructuring" : "develop into a fully structured, sermon-ready flow"}.

      Respond in JSON:
{
  "title_options": ["3 title suggestions"],
  "thesis": "central truth or proposition",
  "governing_truth": "the governing revealed insight — the deepest center",
  "deepest_tension": "the deepest tension driving the message",
  "what_god_is_revealing": "what God is revealing about Himself through this",
  "what_this_produces": "what this message is designed to produce",
  "what_shallow_readings_miss": "what surface-level study of these notes would miss",
  "broader_scriptural_witness": "passages that confirm and deepen the revelation",
  "opening_strategy": "HOW to enter the message — what enters first, what tension opens it",
  "message_flow": ["4-6 movement descriptions"],
  "sections": [
    {
      "heading": "string",
      "purpose": "what this section accomplishes in the listener",
      "revelation_goal": "what truth is being uncovered in this movement",
      "application_goal": "how this truth becomes personal",
      "key_scripture": "string or null",
      "notes_connection": "how this connects to original notes"
    }
  ],
  "climax_point": "where maximum intensity is reached",
  "opening_angle": "same as opening_strategy — legacy compat",
  "closing_direction": "how the message should land",
  "response_direction": "what the listener does"
}`;

      const userPrompt = `Build a message structure from this interpretation:

CORE BURDEN: ${direction?.core_burden || ""}
GOVERNING TRUTH: ${direction?.governing_truth || ""}
KEY THEMES: ${(direction?.key_themes || []).join(", ")}
MESSAGE DIRECTION: ${direction?.message_direction || ""}
TONE: ${direction?.tone_detected || ""}
SCRIPTURES: ${(direction?.scripture_anchors || []).join(", ")}
THINKING PATTERN: ${direction?.detected_thinking_pattern || ""}
FRAMEWORK: ${direction?.implied_framework || ""}

${direction?.adjustment ? `USER ADJUSTMENT: ${direction.adjustment}` : ""}

Generate the structure now.`;

      const raw = await callAI(ANTHROPIC_API_KEY, systemPrompt, userPrompt, MODEL_STRUCTURE);
      const parsed = JSON.parse(extractJSON(raw));
      return new Response(JSON.stringify({ results: parsed }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // ═══════ ENGINE 7: BUILD MESSAGE (with recursive self-challenge) ═══════
    if (action === "build") {
      const buildType = structure?.buildType || "outline";
      const buildInstructions: Record<string, string> = {
        outline: "Generate a clean message outline with headings, sub-points, and scripture references.",
        opening: "Write only the opening — the first 2-3 paragraphs that set tone, context, and direction.",
        skeleton: "Generate a message skeleton with headings, transitions, scripture placements, and direction notes.",
        full: "Generate a complete message manuscript with full paragraphs, transitions, scripture integration, and strong closing.",
      };

      const systemPrompt = `You are the draft engine of a multi-engine notes-to-message system, generating a ${buildType}.

${buildInstructions[buildType] || buildInstructions.outline}

${DOCTRINAL_ENGINE}
${preachingMindBlock}
${cognitiveDirectivesBlock}
${correctionBlock}

Write in a natural preaching voice — warm, clear, grounded in truth.

Respond in JSON:
{
  "title": "string",
  "type": "${buildType}",
  "content": "the generated content in markdown format",
  "scripture_refs": ["all scriptures referenced"]
}`;

      const userPrompt = `Build a ${buildType} from this structure:

TITLE: ${structure?.title || structure?.title_options?.[0] || "Untitled"}
THESIS: ${structure?.thesis || ""}
GOVERNING TRUTH: ${structure?.governing_truth || ""}
SECTIONS:
${(structure?.sections || []).map((s: any, i: number) => `${i + 1}. ${s.heading} — ${s.focus} (${s.key_scripture || "no scripture"})`).join("\n")}

OPENING: ${structure?.opening_angle || ""}
CLOSING: ${structure?.closing_direction || ""}

Generate the ${buildType} now.`;

      const raw = await callAI(ANTHROPIC_API_KEY, systemPrompt, userPrompt, MODEL_INTERPRET);
      let parsed = JSON.parse(extractJSON(raw));

      // ═══ SELF-CHALLENGE for build output ═══
      let recursion_count = 0;
      try {
        if (buildType === "full" || buildType === "skeleton") {
          const challengeSystem = `You are the Self-Challenge Layer. Challenge this notes-to-message output before the user sees it.

Ask:
1. Does the opening match the burden from the original notes?
2. Is the structure carrying the governing truth or drifting to generic content?
3. Did it preserve the preacher's reasoning pattern from their notes?
4. Is the application earned or tacked on?
5. Has any doctrinal drift occurred?

Return ONLY valid JSON:
{
  "outcome": "APPROVE|DEEPEN|RECHECK",
  "reason": "Why",
  "depth_score": 0.0-1.0,
  "thinking_pattern_fidelity": 0.0-1.0
}`;

          const challengeRaw = await callAI(ANTHROPIC_API_KEY, challengeSystem, `CHALLENGE:\n${parsed.content?.slice(0, 2000) || JSON.stringify(parsed).slice(0, 2000)}`, "claude-haiku-5-5");
          const challenge = JSON.parse(extractJSON(challengeRaw));
          console.log(`[Notes-to-Message] Self-Challenge: ${challenge.outcome} — ${challenge.reason?.slice(0, 60)}`);

          if (challenge.outcome === "DEEPEN" && challenge.depth_score < 0.7) {
            console.log("♻️ Notes-to-Message RECURSION: Deepening build output...");
            const deepenSystem = `${systemPrompt}\n\nCRITICAL REVISION INSTRUCTION: The previous draft was challenged for being too shallow. Deepen the revelation and governing truth. Challenge reason: "${challenge.reason}". Make the output more revelatory, not just informational.`;
            const deeperRaw = await callAI(ANTHROPIC_API_KEY, deepenSystem, userPrompt, MODEL_INTERPRET);
            parsed = JSON.parse(extractJSON(deeperRaw));
            recursion_count++;
            console.log("♻️ Deepened build output generated.");
          }
        }
      } catch (e) {
        console.error("Notes-to-message self-challenge failed:", e);
      }

      return new Response(JSON.stringify({ results: parsed, recursion_count }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ error: "Invalid action", ok: false }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

  } catch (e) {
    console.error("notes-to-message error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error", ok: false }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
}));
