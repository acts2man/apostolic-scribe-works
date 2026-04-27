// Generates Greek/Hebrew interlinear data for a Bible chapter on demand using
// Anthropic Claude, then caches it in `interlinear_cache` so subsequent loads
// are instant. Returns the cached row when available.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_ROLE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const ANTHROPIC_API_KEY = Deno.env.get("ANTHROPIC_API_KEY")!;

interface VerseInput {
  verse: number;
  text: string;
}

interface InterlinearWord {
  english: string;
  original: string;
  transliteration: string;
  strongs: string;
  definition: string;
}

interface InterlinearVerse {
  verse: number;
  words: InterlinearWord[];
}

interface InterlinearPayload {
  verses: InterlinearVerse[];
}

const SYSTEM_PROMPT = `You are a biblical language expert.
Break down each verse word by word and return structured JSON.

For New Testament (Greek):
Return the Greek word, transliteration, Strong's G number, and brief definition for each English word.

For Old Testament (Hebrew):
Return the Hebrew word, transliteration, Strong's H number, and brief definition for each English word.

Return ONLY valid JSON in this format:
{
  "verses": [
    {
      "verse": 1,
      "words": [
        { "english": "In", "original": "Ἐν", "transliteration": "en", "strongs": "G1722", "definition": "in, by, with" }
      ]
    }
  ]
}

Be accurate. Use real Strong's numbers. Cover every word in every verse.`;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { book, chapter, verses, testament } = (await req.json()) as {
      book: string;
      chapter: number;
      verses: VerseInput[];
      testament: "OT" | "NT";
    };

    if (!book || !chapter || !Array.isArray(verses) || verses.length === 0) {
      return new Response(
        JSON.stringify({ error: "book, chapter, and verses[] are required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const admin = createClient(SUPABASE_URL, SERVICE_ROLE);

    // 1. Cache check
    const { data: cached } = await admin
      .from("interlinear_cache")
      .select("data")
      .eq("book", book)
      .eq("chapter", chapter)
      .maybeSingle();

    if (cached?.data) {
      return new Response(
        JSON.stringify({ data: cached.data, cached: true }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    if (!ANTHROPIC_API_KEY) {
      return new Response(
        JSON.stringify({ error: "ANTHROPIC_API_KEY is not configured" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    // 2. Build the prompt for Claude
    const lang = testament === "OT" ? "Hebrew" : "Greek";
    const versesText = verses.map((v) => `Verse ${v.verse}: ${v.text}`).join("\n");
    const userPrompt = `Generate ${lang} interlinear data for ${book} chapter ${chapter}.

Provide a complete word-by-word breakdown for EVERY verse below. Cover every English word.

${versesText}

Return ONLY the JSON object, no prose.`;

    const anthropicResp = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "x-api-key": ANTHROPIC_API_KEY,
        "anthropic-version": "2023-06-01",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "claude-sonnet-4-20250514",
        max_tokens: 16000,
        system: SYSTEM_PROMPT,
        messages: [{ role: "user", content: userPrompt }],
      }),
    });

    if (!anthropicResp.ok) {
      const errText = await anthropicResp.text();
      console.error("Anthropic error", anthropicResp.status, errText);
      return new Response(
        JSON.stringify({ error: `Generation failed: ${anthropicResp.status}` }),
        { status: 502, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const result = await anthropicResp.json();
    const rawText: string = result?.content?.[0]?.text ?? "";

    // 3. Extract JSON (Claude sometimes wraps in fences)
    let jsonStr = rawText.trim();
    const fenceMatch = jsonStr.match(/```(?:json)?\s*([\s\S]*?)```/);
    if (fenceMatch) jsonStr = fenceMatch[1].trim();
    const firstBrace = jsonStr.indexOf("{");
    const lastBrace = jsonStr.lastIndexOf("}");
    if (firstBrace >= 0 && lastBrace > firstBrace) {
      jsonStr = jsonStr.slice(firstBrace, lastBrace + 1);
    }

    let payload: InterlinearPayload;
    try {
      payload = JSON.parse(jsonStr);
    } catch (e) {
      console.error("Failed to parse Claude JSON", e, rawText.slice(0, 500));
      return new Response(
        JSON.stringify({ error: "Could not parse interlinear response" }),
        { status: 502, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    if (!payload?.verses?.length) {
      return new Response(
        JSON.stringify({ error: "Empty interlinear response" }),
        { status: 502, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    // 4. Cache for next time
    const { error: upsertErr } = await admin
      .from("interlinear_cache")
      .upsert({ book, chapter, data: payload }, { onConflict: "book,chapter" });

    if (upsertErr) console.error("Cache upsert failed", upsertErr);

    return new Response(
      JSON.stringify({ data: payload, cached: false }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (e) {
    console.error("generate-interlinear error", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});
