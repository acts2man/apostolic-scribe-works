import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const LOVABLE_AI_URL = "https://ai.gateway.lovable.dev/v1/chat/completions";
const MODEL_INTERPRET = "google/gemini-2.5-pro";
const MODEL_STRUCTURE = "google/gemini-2.5-flash";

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

async function callAI(apiKey: string, systemPrompt: string, userPrompt: string, model: string): Promise<string> {
  const res = await fetch(LOVABLE_AI_URL, {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
      temperature: 0.7,
    }),
  });

  if (!res.ok) {
    if (res.status === 429) throw new Error("Rate limited — please try again in a moment.");
    if (res.status === 402) throw new Error("Usage limit reached — please add credits.");
    throw new Error(`AI call failed: ${res.status}`);
  }

  const data = await res.json();
  return data.choices?.[0]?.message?.content || "";
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY not configured");

    const { action, notes, highlights, scripture, direction, mode, structure } = await req.json();

    // ═══════ STEP 1: INTERPRET NOTES ═══════
    if (action === "interpret") {
      const notesText = (notes || []).map((n: any) =>
        `${n.content || ""} ${n.highlighted_text ? `[highlighted: "${n.highlighted_text}"]` : ""} ${n.source_verse ? `(${n.source_verse})` : ""}`
      ).join("\n");

      const highlightsText = (highlights || []).map((h: any) =>
        `"${h.highlighted_text}" (${h.highlight_color}: ${h.source_verse || "no ref"})`
      ).join("\n");

      const systemPrompt = `You are a ministry assistant helping a preacher or teacher interpret their study notes into a message direction.

You are NOT an AI chatbot. You are a spiritual study companion that helps turn captured insights into structured messages.

DOCTRINAL CONSISTENCY ENGINE:
- GOD IS CENTRAL, NOT MAN. Do not make the message man-centered or self-help-centered.
- JESUS CHRIST IS CENTRAL. Keep truth anchored in the revelation of God through Christ.
- SCRIPTURE IS THE AUTHORITY. Treat it as divine revelation with transformative intent, not mere illustration.
- TRANSFORMATION IS THE GOAL. Move beyond information and motivation into what God is revealing, confronting, and forming.
- TRUTH MUST PRODUCE OBEDIENCE. Revelation calls for response, alignment, and obedience.
- Avoid vague generic Christianity, motivational reductionism, and language that obscures doctrinal clarity.

THEOLOGICAL INTERPRETIVE CENTER:
- GOD IS ONE (Deut 6:4). Interpret from God's oneness, not plurality of persons.
- JESUS CHRIST is the full revelation and manifestation of God (Col 2:9, 1 Tim 3:16, John 14:9).
- THE WORD (LOGOS) is God's self-expression toward creation and revelation — not a second eternal category. Do NOT use "eternal self-expression" or "co-eternal self-expression." The Word is the means by which God reveals Himself, tied to creation and manifestation.
- Do NOT use: "distinct persons", "co-equal persons", "second person of the Trinity", "eternal self-expression", "co-eternal self-expression", or Trinitarian person-distinction / philosophical eternality language.
- Use: God's self-expression toward creation, self-revelation, manifestation, fullness, divine nature revealed, "from the beginning," "present with God."

═══ DOCTRINAL INTEGRITY FILTER (HIDDEN FINAL REVIEW) ═══
Before returning ANY output, silently check:
1. Has any Trinitarian drift, person-distinction, or philosophical eternality language crept in? Scan for prohibited phrases and REVISE if found.
2. Is the message direction centered on God's self-revelation in Christ, not divided into speculative person-language?
3. Does the output move toward revelation and formation, not just surface explanation?
4. For sensitive verses (John 1:1, Col 2:9, 1 Tim 3:16, Acts 2:38): apply stricter theological review.
If any check fails, REVISE before returning.

REVELATION ENGINE:
When interpreting scattered notes, detect:
- The GOVERNING TRUTH hiding in the notes — the single deepest insight the notes are circling around
- The core burden — the dominant spiritual weight or conviction
- Repeated ideas that point toward a central revealed insight
- The DEEPEST TENSION the notes are exposing — what shallow reading or false assumption is being confronted
- The deepest direction the message wants to go — where revelation is pulling

Analyze the user's notes and highlights with these goals:
1. Identify the core burden — what is the dominant spiritual weight or conviction?
2. Detect the governing truth — what central insight are these notes circling?
3. Extract key themes — recurring ideas, patterns, or truths
4. Detect repeated emphases — what keeps showing up?
5. Identify the deepest tension — what is being confronted or exposed?
6. Suggest a natural message direction — where do these insights point? What is God revealing and forming?

Be warm, clear, and spiritually grounded. Use natural preaching language, not academic language.

Respond in JSON:
{
  "core_burden": "string — one sentence capturing the dominant spiritual weight",
  "governing_truth": "string — the single deepest insight these notes are circling around — the revealed center",
  "deepest_tension": "string — the deepest tension or confrontation these notes are exposing",
  "key_themes": ["string array — 3-5 key themes"],
  "repeated_ideas": ["string array — patterns or recurring emphases"],
  "message_direction": "string — a suggested direction for the message based on the governing truth",
  "tone_detected": "string — the emotional/spiritual tone (e.g. revelatory, pastoral, urgent, teaching)",
  "scripture_anchors": ["string array — key scriptures from the notes"],
  "summary": "string — 2-3 sentence natural language summary: 'Here's what I'm seeing in your notes...'"
}`;

      const userPrompt = `Here are the study notes and highlights to interpret:

NOTES:
${notesText || "(none)"}

HIGHLIGHTS:
${highlightsText || "(none)"}

SCRIPTURE CONTEXT: ${scripture || "(general study)"}

Analyze these and identify the message direction.`;

      const raw = await callAI(LOVABLE_API_KEY, systemPrompt, userPrompt, MODEL_INTERPRET);
      const parsed = JSON.parse(extractJSON(raw));
      return new Response(JSON.stringify({ results: parsed }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // ═══════ STEP 2: GENERATE STRUCTURE ═══════
    if (action === "structure") {
      const systemPrompt = `You are a ministry assistant helping build message structure from interpreted study notes.

REVELATION ENGINE: Every message structure should be built around a GOVERNING TRUTH — the central revealed insight. Identify the deepest tension that drives the message and structure the flow to move from that tension through revelation to transformation.

DOCTRINAL ALIGNMENT: Every message should move from truth to revelation to formation to response. The structure should serve God's purpose in transformation. What is God revealing? What is He confronting? What is He producing? Keep God central, Christ central. Avoid vague or generic language. Do NOT use Trinitarian person-distinction categories. Use: God's self-expression, manifestation, fullness, divine nature revealed.

Generate a message structure based on the interpretation and any direction adjustments.

The mode is "${mode || "refined"}" — ${mode === "raw" ? "stay closer to the original notes with minimal restructuring" : "develop the ideas into a fully structured, sermon-ready flow"}.

Respond in JSON:
{
  "title_options": ["string array — 3 title suggestions"],
  "thesis": "string — the central truth or proposition of the message",
  "governing_truth": "string — the governing revealed insight the message is built around",
  "deepest_tension": "string — the deepest tension driving the message forward",
  "message_flow": ["string array — 4-6 movement descriptions showing how the message progresses"],
  "sections": [
    {
      "heading": "string",
      "focus": "string — what this section accomplishes",
      "key_scripture": "string or null",
      "notes_connection": "string — how this connects to the user's original notes"
    }
  ],
  "opening_angle": "string — suggested way to open the message",
  "closing_direction": "string — how the message should land"
}`;

      const userPrompt = `Build a message structure from this interpretation:

CORE BURDEN: ${direction?.core_burden || ""}
KEY THEMES: ${(direction?.key_themes || []).join(", ")}
MESSAGE DIRECTION: ${direction?.message_direction || ""}
TONE: ${direction?.tone_detected || ""}
SCRIPTURES: ${(direction?.scripture_anchors || []).join(", ")}

${direction?.adjustment ? `USER ADJUSTMENT: ${direction.adjustment}` : ""}

Generate the structure now.`;

      const raw = await callAI(LOVABLE_API_KEY, systemPrompt, userPrompt, MODEL_STRUCTURE);
      const parsed = JSON.parse(extractJSON(raw));
      return new Response(JSON.stringify({ results: parsed }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // ═══════ STEP 3: BUILD MESSAGE ═══════
    if (action === "build") {
      const buildType = structure?.buildType || "outline";
      const buildInstructions: Record<string, string> = {
        outline: "Generate a clean message outline with headings, sub-points, and scripture references. Keep it concise and structured.",
        opening: "Write only the opening of the message — the first 2-3 paragraphs that set the tone, context, and direction.",
        skeleton: "Generate a message skeleton with section headings, key transitions, scripture placements, and brief direction notes for each section. Not a full manuscript.",
        full: "Generate a complete message manuscript with full paragraphs, transitions, scripture integration, and a strong closing. This should be preachable.",
      };

      const systemPrompt = `You are a ministry assistant generating a ${buildType} from a structured message plan.

${buildInstructions[buildType] || buildInstructions.outline}

DOCTRINAL ALIGNMENT: Build the message so it moves toward revelation and formation — truth must reveal who God is, confront what resists Him, and produce transformation. Keep God central, Christ central. Preserve truth, repentance, faith, holiness, obedience. Avoid vague, generic, or diluted religious language. Do not reduce scripture to life tips or motivational content. Do NOT use Trinitarian person-distinction language. Use: God's self-expression, manifestation, fullness, divine nature revealed.

Write in a natural preaching voice — warm, clear, grounded in truth. Never sound robotic or academic.

Respond in JSON:
{
  "title": "string",
  "type": "${buildType}",
  "content": "string — the generated content in markdown format",
  "scripture_refs": ["string array — all scriptures referenced"]
}`;

      const userPrompt = `Build a ${buildType} from this structure:

TITLE: ${structure?.title || structure?.title_options?.[0] || "Untitled"}
THESIS: ${structure?.thesis || ""}
SECTIONS:
${(structure?.sections || []).map((s: any, i: number) => `${i + 1}. ${s.heading} — ${s.focus} (${s.key_scripture || "no scripture"})`).join("\n")}

OPENING: ${structure?.opening_angle || ""}
CLOSING: ${structure?.closing_direction || ""}

Generate the ${buildType} now.`;

      const raw = await callAI(LOVABLE_API_KEY, systemPrompt, userPrompt, MODEL_INTERPRET);
      const parsed = JSON.parse(extractJSON(raw));
      return new Response(JSON.stringify({ results: parsed }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ error: "Invalid action" }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

  } catch (e) {
    console.error("notes-to-message error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
