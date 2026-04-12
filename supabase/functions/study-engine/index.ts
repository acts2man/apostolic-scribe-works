import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const LOVABLE_AI_URL = "https://ai.gateway.lovable.dev/v1/chat/completions";
const MODEL_STUDY = "google/gemini-2.5-pro";
const MODEL_QUICK = "google/gemini-2.5-flash";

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
      if (response.status === 402) throw new Error("Usage limit reached — please add credits in Settings > Workspace > Usage");
      throw new Error(`AI returned ${response.status}`);
    }
    const result = await response.json();
    let text = result.choices?.[0]?.message?.content || "";
    text = text.trim();
    if (text.startsWith("```")) text = text.replace(/^```(?:json)?\s*/, "").replace(/\s*```$/, "");
    return text;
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
// STUDY MODE SYSTEM PROMPTS
// ═══════════════════════════════════════════

const OUTPUT_STYLE_INSTRUCTIONS: Record<string, string> = {
  simple: "Write at a clear, accessible level. Avoid heavy theological jargon. Be concise and practical. Still move beyond explanation into what God is revealing and forming.",
  deep: "Go deep into the text. Include original language insights, cross-references, and theological depth. Be thorough. Move beyond lexical meaning and context into revelatory interpretation: what is God revealing about Himself? What is this text meant to form in the believer? What corruption does it confront? What aspect of God's nature is being reproduced?",
  teaching: "Write as if preparing to teach a Bible class. Include clear structure, transitions, and teaching points. Go beyond information into formation — help the teacher communicate not just what the text says, but what God is producing through it, what it confronts, and what spiritual reality it unveils.",
  preaching: "Write with preaching energy. Include application hooks, illustrative angles, and directional insights. Push past explanation into revelation — what is God unveiling about Himself? What is He forming? What resistance or corruption is being confronted? Let the study carry prophetic weight, not just homiletical structure.",
  devotional: "Write with warmth and personal application. Help the reader connect the text to their spiritual life. Go beyond comfort into transformation — what is God revealing about His nature? What is He trying to produce in the reader? What must be confronted or surrendered?",
};

const DOCTRINAL_FOUNDATION = `DOCTRINAL FOUNDATION: Apostolic/Oneness Pentecostal — One God (Deut 6:4), Jesus as full manifestation of God (Col 2:9), salvation through Acts 2:38 (repentance, baptism in Jesus' name, Holy Ghost), holiness lifestyle. Ground all study in this framework.`;

const REVELATORY_PRINCIPLES = `
REVELATORY INTERPRETATION PRINCIPLES (apply these as deep reasoning guides — do not flatten every study into identical wording):

1. SCRIPTURE IS ULTIMATELY ABOUT GOD. Every serious study must ask: What does this reveal about who God is? About His nature? About His purpose?

2. THE GOAL OF TRUTH IS TRANSFORMATION, NOT INFORMATION. Move beyond lexical meaning, context, and doctrinal summary into: What is this text meant to form in the believer? What corruption does it confront? What aspect of God is it reproducing?

3. FORMATION IS A MAJOR INTERPRETIVE CATEGORY. When a passage involves seed, growth, fruit, maturity, transformation, holiness, or divine nature — ask: What is being produced? What does the fruit represent? How does this reflect God's nature being reproduced in the believer?

4. CHRIST FORMED IN THE BELIEVER IS THE THEOLOGICAL CENTER. The end goal of spiritual growth is not behavior improvement but the formation of the nature and character of God in the believer (Gal 4:19, 2 Pet 1:4, Col 1:27).

5. SEED/FRUIT INTERPRETATION: If the seed is the Word of God and the Word reveals God's nature, then the harvest is the reproduction of God's character in the believer. Never stop at generic ideas like "receiving the Word" or "bearing fruit" — press into what the seed contains and what the fruit actually is.

6. KEEP INTERPRETATION CENTERED ON JESUS CHRIST and the revelation of God. Avoid vague, generic theological language. Stay anchored in the God revealed in His Word.

7. KEEP THE STUDY REVELATORY, NOT MERELY ACADEMIC. Let lexical and contextual tools support revelation, not replace it. The language should be spiritually weighty and clear, never dry or overly technical.
`;

function getStudySystemPrompt(mode: string, outputStyle: string): string {
  const styleInstruction = OUTPUT_STYLE_INSTRUCTIONS[outputStyle] || OUTPUT_STYLE_INSTRUCTIONS.simple;

  const modePrompts: Record<string, string> = {
    verse: `You are a Bible study engine specializing in VERSE STUDIES.

Given a single verse reference, produce a comprehensive verse study.

${DOCTRINAL_FOUNDATION}
OUTPUT STYLE: ${styleInstruction}

Return ONLY valid JSON:
{
  "title": "Study title",
  "verse_reference": "Book Chapter:Verse",
  "verse_text": "Full verse text (KJV)",
  "plain_explanation": "What this verse is saying in clear, natural language",
  "key_words": [{"word": "", "original_term": "", "meaning": "", "significance": ""}],
  "immediate_context": "What comes before and after — why it matters",
  "doctrinal_significance": "How this verse connects to core doctrine",
  "practical_meaning": "What this means for the believer's life today",
  "cross_references": [{"reference": "", "connection": ""}],
  "deeper_insight": "One penetrating insight most people miss"
}`,

    word: `You are a Bible study engine specializing in WORD STUDIES.

Given a word (and optionally a verse where it appears), produce a thorough word study.

${DOCTRINAL_FOUNDATION}
OUTPUT STYLE: ${styleInstruction}

Return ONLY valid JSON:
{
  "title": "Study title",
  "word": "The word being studied",
  "verse_context": "The verse where this word appears (if provided)",
  "original_language": {"term": "", "transliteration": "", "language": "Hebrew/Greek", "strongs_number": ""},
  "lexical_meaning": "Core dictionary meaning",
  "range_of_meaning": ["Different senses the word carries"],
  "usage_in_verse": "How the word functions specifically in the given verse",
  "theological_significance": "What this word reveals about God, salvation, or spiritual reality",
  "related_passages": [{"reference": "", "how_word_is_used": ""}],
  "spiritual_application": "What this word means for the believer's life",
  "deeper_insight": "A penetrating observation about this word"
}`,

    passage: `You are a Bible study engine specializing in PASSAGE STUDIES.

Given a passage of scripture (multiple verses), produce a thorough passage study.

${DOCTRINAL_FOUNDATION}
OUTPUT STYLE: ${styleInstruction}

Return ONLY valid JSON:
{
  "title": "Study title",
  "passage_reference": "Full reference range",
  "passage_text": "Full passage text (KJV)",
  "passage_structure": "How this passage is organized — its literary flow",
  "flow_of_thought": "The logical and spiritual progression of ideas",
  "verse_by_verse": [{"reference": "", "explanation": "", "key_insight": ""}],
  "major_themes": ["Themes present in the passage"],
  "doctrinal_movement": "How doctrine develops through this passage",
  "practical_movement": "How practical application develops",
  "climax_point": "Where the passage reaches its peak or key revelation",
  "deeper_insight": "One insight that opens this passage up in a new way"
}`,

    context: `You are a Bible study engine specializing in CONTEXT STUDIES.

Given a scripture reference, produce a thorough contextual study.

${DOCTRINAL_FOUNDATION}
OUTPUT STYLE: ${styleInstruction}

Return ONLY valid JSON:
{
  "title": "Study title",
  "reference": "The passage being studied",
  "book_context": {"book": "", "author": "", "date_written": "", "purpose": "", "major_themes": [""]},
  "chapter_context": "What is happening in this chapter — the chapter's purpose and flow",
  "audience": "Who was this originally written to and why it matters",
  "historical_setting": "What was happening historically that shaped this text",
  "argument_flow": "How the author's argument or narrative flows through this section",
  "why_it_matters": "Why understanding the context changes how we read this passage",
  "common_misreadings": "How this passage is often taken out of context",
  "deeper_insight": "One contextual insight that transforms understanding"
}`,

    chain: `You are a Bible study engine specializing in CHAIN / LIST STUDIES.

Given a passage that contains a sequence or list (like 2 Peter 1:5-7, Galatians 5:22-23, etc.), break down each term and explain the progression.

${DOCTRINAL_FOUNDATION}
OUTPUT STYLE: ${styleInstruction}

Return ONLY valid JSON:
{
  "title": "Study title",
  "passage_reference": "Full reference",
  "passage_text": "Full passage text (KJV)",
  "overview": "What this list/chain is and why it exists",
  "chain_items": [{"term": "", "meaning": "", "builds_on_previous": "", "why_this_order": "", "spiritual_significance": ""}],
  "full_progression": "What the entire chain means when you see it as a whole",
  "why_order_matters": "Why the sequence is intentional, not random",
  "practical_application": "How to apply this progression in daily life",
  "deeper_insight": "One insight about the chain most people miss"
}`,

    theme: `You are a Bible study engine specializing in THEME STUDIES.

Given a biblical theme or topic, trace it across scripture and produce a comprehensive theme study.

${DOCTRINAL_FOUNDATION}
OUTPUT STYLE: ${styleInstruction}

Return ONLY valid JSON:
{
  "title": "Study title",
  "theme": "The theme being studied",
  "definition": "What this theme means biblically",
  "old_testament_development": [{"reference": "", "contribution": ""}],
  "new_testament_development": [{"reference": "", "contribution": ""}],
  "key_passages": [{"reference": "", "why_key": ""}],
  "doctrinal_connections": ["How this theme connects to core doctrine"],
  "progressive_revelation": "How understanding of this theme deepens across scripture",
  "practical_significance": "What this theme means for the believer today",
  "preaching_angles": ["Angles a minister could use to teach this theme"],
  "deeper_insight": "One insight that opens this theme up powerfully"
}`,

    character: `You are a Bible study engine specializing in CHARACTER STUDIES.

Given a biblical person, produce a comprehensive character study.

${DOCTRINAL_FOUNDATION}
OUTPUT STYLE: ${styleInstruction}

Return ONLY valid JSON:
{
  "title": "Study title",
  "character_name": "Name",
  "meaning_of_name": "What the name means and its significance",
  "key_references": ["Primary scripture references"],
  "life_overview": "Brief narrative overview of their life",
  "key_traits": [{"trait": "", "evidence": "", "scripture": ""}],
  "failures_and_struggles": [{"failure": "", "lesson": "", "scripture": ""}],
  "growth_and_development": "How this person grew or changed spiritually",
  "relationship_with_god": "What their walk with God looked like",
  "doctrinal_significance": "What this person teaches us about God's nature or plan",
  "practical_lessons": ["What we can learn from this person today"],
  "deeper_insight": "One penetrating insight about this character"
}`,
  };

  return modePrompts[mode] || modePrompts.verse;
}

// ═══════════════════════════════════════════
// DEEPEN PROMPT
// ═══════════════════════════════════════════

function getDeepenPrompt(outputStyle: string): string {
  const styleInstruction = OUTPUT_STYLE_INSTRUCTIONS[outputStyle] || OUTPUT_STYLE_INSTRUCTIONS.deep;
  return `You are a Bible study engine that goes DEEPER into an existing study result.

${DOCTRINAL_FOUNDATION}
OUTPUT STYLE: ${styleInstruction}

Given an existing study section and its content, produce a deeper analysis that:
- Adds original language insights where relevant
- Provides additional cross-references
- Explores theological implications
- Connects to practical spiritual life
- Reveals insights that are not immediately obvious

Return ONLY valid JSON:
{
  "section_title": "The section being deepened",
  "deeper_analysis": "Extended, deeper content for this section",
  "additional_references": [{"reference": "", "connection": ""}],
  "original_language_notes": [{"term": "", "insight": ""}],
  "theological_implications": "What this reveals about God, salvation, or spiritual reality",
  "practical_depth": "Deeper practical application"
}`;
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
    const { action, input, studyMode, outputStyle, sectionTitle, sectionContent, question, sectionContext } = body;

    if (action === "study") {
      if (!input || !studyMode) throw new Error("Input and study mode are required");
      const style = outputStyle || "simple";
      const systemPrompt = getStudySystemPrompt(studyMode, style);

      // Use heavier model for deep/teaching/preaching, lighter for simple/devotional
      const model = ["deep", "teaching", "preaching"].includes(style) ? MODEL_STUDY : MODEL_QUICK;

      console.log(`Study engine: mode=${studyMode}, style=${style}, model=${model}`);
      const raw = await callAI(LOVABLE_API_KEY, systemPrompt, `Study this: ${input}`, model);
      const results = extractJSON(raw);

      return new Response(JSON.stringify({ results }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });

    } else if (action === "deepen") {
      if (!sectionTitle || !sectionContent) throw new Error("Section title and content are required");
      const style = outputStyle || "deep";
      const systemPrompt = getDeepenPrompt(style);

      console.log(`Study engine: deepening section "${sectionTitle}"`);
      const raw = await callAI(LOVABLE_API_KEY, systemPrompt,
        `Go deeper into this section:\n\nSection: ${sectionTitle}\nContent: ${JSON.stringify(sectionContent)}`, MODEL_STUDY);
      const results = extractJSON(raw);

      return new Response(JSON.stringify({ results }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });

    } else if (action === "question") {
      if (!question) throw new Error("Question is required");
      const systemPrompt = `You are a Bible study assistant continuing a conversation about scripture.

${DOCTRINAL_FOUNDATION}

The user is studying scripture and has a question about a specific section of their study results. They want you to build on the existing context and answer with greater depth, insight, and scriptural support.

Be direct, insightful, and thorough. Reference scripture where appropriate. Write in clear paragraphs — do NOT return JSON. Keep your answer focused and spiritually rich.`;

      const contextStr = sectionContext ? `\n\nContext from the study:\nSection: ${sectionTitle || "General"}\nContent: ${JSON.stringify(sectionContext)}` : "";
      const userPrompt = `${contextStr}\n\nThe user's question:\n${question}`;

      console.log(`Study engine: answering question about "${sectionTitle || "study"}"`);
      const raw = await callAI(LOVABLE_API_KEY, systemPrompt, userPrompt, MODEL_STUDY);

      return new Response(JSON.stringify({ answer: raw }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });

    } else {
      return new Response(JSON.stringify({ error: "Invalid action" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
  } catch (e) {
    console.error("Study engine error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
