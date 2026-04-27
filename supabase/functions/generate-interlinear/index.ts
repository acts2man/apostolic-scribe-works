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

Be accurate. Use real Strong's numbers. Cover every word in every verse.

CRITICAL: Return ONLY raw JSON. No markdown. No code fences. No explanation. No trailing commas. Start your response with { and end with }. Every string must be properly quoted and escaped. Do not include any text before or after the JSON object.`;

function extractJSON(text: string): any {
  let cleaned = text
    .replace(/```json\n?/gi, "")
    .replace(/```\n?/gi, "")
    .trim();

  const braceIdx = cleaned.indexOf("{");
  const bracketIdx = cleaned.indexOf("[");
  const firstBrace = Math.min(
    braceIdx === -1 ? Infinity : braceIdx,
    bracketIdx === -1 ? Infinity : bracketIdx,
  );

  const lastBrace = Math.max(
    cleaned.lastIndexOf("}"),
    cleaned.lastIndexOf("]"),
  );

  if (firstBrace !== Infinity && lastBrace !== -1) {
    cleaned = cleaned.slice(firstBrace, lastBrace + 1);
  }

  cleaned = cleaned.replace(/,\s*}/g, "}").replace(/,\s*]/g, "]");

  return JSON.parse(cleaned);
}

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

    console.log(
      "generate-interlinear called with:",
      JSON.stringify({
        book,
        chapter,
        testament,
        versesCount: verses?.length,
        firstVerseText: verses?.[0]?.text?.slice(0, 80),
      }),
    );

    if (!book || !chapter || !Array.isArray(verses) || verses.length === 0) {
      return new Response(
        JSON.stringify({ error: "book, chapter, and verses[] are required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    console.log(
      "Received verses:",
      verses.length,
      "First verse:",
      JSON.stringify(verses[0]),
    );

    const admin = createClient(SUPABASE_URL, SERVICE_ROLE);

    // 1. Cache check — only honor cache if it covers every requested verse.
    // Older partial caches (from failed batches) get refilled instead of served.
    const requestedVerseNums = new Set(verses.map((v) => v.verse));
    const { data: cached } = await admin
      .from("interlinear_cache")
      .select("data")
      .eq("book", book)
      .eq("chapter", chapter)
      .maybeSingle();

    let preExisting: InterlinearVerse[] = [];
    if (cached?.data) {
      const cachedVerses: InterlinearVerse[] = (cached.data as InterlinearPayload).verses ?? [];
      const cachedNums = new Set(cachedVerses.map((v) => v.verse));
      const allCovered = [...requestedVerseNums].every((n) => cachedNums.has(n));
      if (allCovered) {
        return new Response(
          JSON.stringify({ data: cached.data, cached: true }),
          { headers: { ...corsHeaders, "Content-Type": "application/json" } },
        );
      }
      preExisting = cachedVerses.filter((v) => requestedVerseNums.has(v.verse));
      console.log(
        "Cache incomplete — have",
        preExisting.length,
        "of",
        requestedVerseNums.size,
        "verses; regenerating missing ones.",
      );
    }

    // Only generate the verses we don't already have cached
    const haveNums = new Set(preExisting.map((v) => v.verse));
    const versesToGenerate = verses.filter((v) => !haveNums.has(v.verse));

    if (!ANTHROPIC_API_KEY) {
      return new Response(
        JSON.stringify({ error: "ANTHROPIC_API_KEY is not configured" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    // 2. Split verses into small batches and call Claude Haiku in parallel.
    // This dramatically cuts wall-clock time vs one giant request.
    const lang = testament === "OT" ? "Hebrew" : "Greek";
    const BATCH_SIZE = 4;
    const batches: VerseInput[][] = [];
    for (let i = 0; i < versesToGenerate.length; i += BATCH_SIZE) {
      batches.push(versesToGenerate.slice(i, i + BATCH_SIZE));
    }

    batches.forEach((batch, i) => {
      console.log(
        `Batch ${i}:`,
        batch.length,
        "verses",
        "First:",
        batch[0]?.verse,
        "Text preview:",
        batch[0]?.text?.slice(0, 50),
      );
    });

    async function runBatch(batch: VerseInput[]): Promise<InterlinearVerse[]> {
      const versesText = batch.map((v) => `Verse ${v.verse}: ${v.text}`).join("\n");
      const userPrompt = `Generate ${lang} interlinear data for ${book} chapter ${chapter}.

Provide a complete word-by-word breakdown for EVERY verse below. Cover every English word.

${versesText}

Return ONLY the JSON object, no prose.`;

      const resp = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "x-api-key": ANTHROPIC_API_KEY,
          "anthropic-version": "2023-06-01",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "claude-haiku-4-5-20251001",
          max_tokens: 4000,
          system: SYSTEM_PROMPT,
          messages: [{ role: "user", content: userPrompt }],
        }),
      });

      if (!resp.ok) {
        const errText = await resp.text();
        throw new Error(`Anthropic ${resp.status}: ${errText.slice(0, 200)}`);
      }

      const result = await resp.json();
      const rawText: string = result?.content?.[0]?.text ?? "";

      console.log(
        "Claude response length:",
        rawText.length,
        "Stop reason:",
        result?.stop_reason,
        "Preview:",
        rawText.slice(0, 100),
      );

      if (!rawText || rawText.length < 10) {
        console.error(
          "Claude returned empty/short response. Full prompt sent:",
          userPrompt,
        );
        return [];
      }

      let parsed: InterlinearPayload;
      try {
        parsed = extractJSON(rawText) as InterlinearPayload;
      } catch (parseErr) {
        console.error(
          "Batch parse failed:",
          parseErr instanceof Error ? parseErr.message : parseErr,
          "Stop reason:",
          result?.stop_reason,
          "Raw result tail:",
          rawText.slice(-200),
        );
        return [];
      }
      return parsed.verses ?? [];
    }

    let generatedVerses: InterlinearVerse[] = [];
    try {
      const results = await Promise.all(batches.map(runBatch));
      generatedVerses = results.flat();
    } catch (e) {
      console.error("Batch generation failed", e);
      return new Response(
        JSON.stringify({ error: e instanceof Error ? e.message : "Generation failed" }),
        { status: 502, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const allVerses: InterlinearVerse[] = [...preExisting, ...generatedVerses]
      .sort((a, b) => a.verse - b.verse);

    if (!allVerses.length) {
      return new Response(
        JSON.stringify({ error: "Empty interlinear response" }),
        { status: 502, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const payload: InterlinearPayload = { verses: allVerses };

    // 4. Cache only when we have every requested verse — never persist partial results.
    const coveredNums = new Set(allVerses.map((v) => v.verse));
    const isComplete = [...requestedVerseNums].every((n) => coveredNums.has(n));

    if (isComplete) {
      const { error: upsertErr } = await admin
        .from("interlinear_cache")
        .upsert({ book, chapter, data: payload }, { onConflict: "book,chapter" });
      if (upsertErr) console.error("Cache upsert failed", upsertErr);
    } else {
      console.warn(
        "Skipping cache write — incomplete result.",
        "Have",
        coveredNums.size,
        "of",
        requestedVerseNums.size,
        "verses.",
      );
    }

    return new Response(
      JSON.stringify({ data: payload, cached: false, complete: isComplete }),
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
