// Returns Strong's-tagged interlinear data for a Bible chapter by reading from
// the pre-built `kjv_strongs` table. No AI calls — fast and deterministic.
//
// Same signature as before: { book, chapter, verses?, testament? }.
// Response shape matches what the Bible Reader already expects:
//   { data: { verses: [{ verse, words: [{ english, original, transliteration, strongs, definition }] }] } }
// When no rows exist for the chapter yet, returns the plain verse text with
// no Strong's numbers and `strongs_available: false` so the UI can degrade gracefully.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_ROLE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

interface VerseInput {
  verse: number;
  text: string;
}

interface StoredWord {
  word: string;
  strongs: string | null;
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

function plainTextToWords(text: string): InterlinearWord[] {
  return text
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => ({
      english: w,
      original: "",
      transliteration: "",
      strongs: "",
      definition: "",
    }));
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const body = (await req.json()) as {
      book: string;
      chapter: number;
      verses?: VerseInput[];
      testament?: "OT" | "NT";
    };

    const { book, chapter, verses } = body;

    if (!book || !chapter) {
      return new Response(
        JSON.stringify({ error: "book and chapter are required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const admin = createClient(SUPABASE_URL, SERVICE_ROLE);

    // Optional verse-range narrowing — if the caller provided a verses[] list,
    // only return those verse numbers.
    const requestedVerseNums = verses && verses.length > 0
      ? new Set(verses.map((v) => v.verse))
      : null;

    let query = admin
      .from("kjv_strongs")
      .select("verse, words")
      .eq("book", book)
      .eq("chapter", chapter)
      .order("verse", { ascending: true });

    if (requestedVerseNums) {
      query = query.in("verse", [...requestedVerseNums]);
    }

    const { data: rows, error } = await query;

    if (error) {
      console.error("kjv_strongs query error", error);
      return new Response(
        JSON.stringify({ error: error.message }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    // Graceful fallback when no Strong's data exists yet for this chapter.
    if (!rows || rows.length === 0) {
      const fallbackVerses: InterlinearVerse[] = (verses ?? []).map((v) => ({
        verse: v.verse,
        words: plainTextToWords(v.text),
      }));

      return new Response(
        JSON.stringify({
          data: { verses: fallbackVerses },
          strongs_available: false,
          cached: false,
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const interlinearVerses: InterlinearVerse[] = (rows as Array<{ verse: number; words: StoredWord[] }>).map((r) => ({
      verse: r.verse,
      words: (r.words ?? []).map((w) => ({
        english: w.word,
        original: "",
        transliteration: "",
        strongs: w.strongs ?? "",
        definition: "",
      })),
    }));

    return new Response(
      JSON.stringify({
        data: { verses: interlinearVerses },
        strongs_available: true,
        cached: true,
      }),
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
