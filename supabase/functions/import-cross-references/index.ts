// One-time import: fetches Treasury of Scripture Knowledge (TSK) cross-reference
// data from scrollmapper/bible_databases and inserts into `cross_references`.
//
// The TSK contains ~340,000+ verse-to-verse pairs stored as:
//   source_verse TEXT  (e.g. "John_3_16")
//   target_verse TEXT  (e.g. "Romans_5_8")
//
// Both values use the verse ID format that parseReference() in useInterlinear.ts
// produces: `${bookNameNoSpaces}_${chapter}_${verse}`.
//
// IDEMPOTENCY NOTE:
//   The cross_references table has no unique constraint on (source_verse, target_verse),
//   so re-running will create duplicates unless you pass { "force": true } in the
//   request body, which truncates the table first.
//
// TIMEOUT MANAGEMENT:
//   340K rows in batches of 500 = ~680 DB calls. To stay within edge function
//   timeouts, use the optional `startBook` / `endBook` parameters (1–66) to
//   import a range of books per call. The function returns `lastBookProcessed`
//   so you know where to resume. Recommended chunk: 10–15 books per call.
//
//   Example — import entire Bible in chunks:
//     {"startBook": 1,  "endBook": 15}   → Genesis–Ezra
//     {"startBook": 16, "endBook": 30}
//     {"startBook": 31, "endBook": 45}
//     {"startBook": 46, "endBook": 60}
//     {"startBook": 61, "endBook": 66}
//
//   Or trigger a full import (may timeout on free-tier plans):
//     {}

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const TSK_URL =
  "https://raw.githubusercontent.com/scrollmapper/bible_databases/master/formats/txt/cross_references.txt";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_ROLE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// Canonical book names indexed 1–66, matching the BOOK_MAP in import-strongs-data
// and the full names used in the verses table.
const BOOK_NAMES: Record<number, string> = {
  1: "Genesis", 2: "Exodus", 3: "Leviticus", 4: "Numbers", 5: "Deuteronomy",
  6: "Joshua", 7: "Judges", 8: "Ruth", 9: "1 Samuel", 10: "2 Samuel",
  11: "1 Kings", 12: "2 Kings", 13: "1 Chronicles", 14: "2 Chronicles",
  15: "Ezra", 16: "Nehemiah", 17: "Esther", 18: "Job", 19: "Psalms",
  20: "Proverbs", 21: "Ecclesiastes", 22: "Song of Solomon", 23: "Isaiah",
  24: "Jeremiah", 25: "Lamentations", 26: "Ezekiel", 27: "Daniel",
  28: "Hosea", 29: "Joel", 30: "Amos", 31: "Obadiah", 32: "Jonah",
  33: "Micah", 34: "Nahum", 35: "Habakkuk", 36: "Zephaniah", 37: "Haggai",
  38: "Zechariah", 39: "Malachi",
  40: "Matthew", 41: "Mark", 42: "Luke", 43: "John", 44: "Acts",
  45: "Romans", 46: "1 Corinthians", 47: "2 Corinthians", 48: "Galatians",
  49: "Ephesians", 50: "Philippians", 51: "Colossians",
  52: "1 Thessalonians", 53: "2 Thessalonians",
  54: "1 Timothy", 55: "2 Timothy", 56: "Titus", 57: "Philemon",
  58: "Hebrews", 59: "James", 60: "1 Peter", 61: "2 Peter",
  62: "1 John", 63: "2 John", 64: "3 John", 65: "Jude", 66: "Revelation",
};

// Construct the verse ID that matches parseReference() output in useInterlinear.ts:
// "1 Samuel" → "1Samuel", "Song of Solomon" → "SongofSolomon"
function makeVerseId(bookNum: number, chapter: number, verse: number): string | null {
  const bookName = BOOK_NAMES[bookNum];
  if (!bookName) return null;
  const idBook = bookName.replace(/\s+/g, "");
  return `${idBook}_${chapter}_${verse}`;
}

interface CrossRefRow {
  source_verse: string;
  target_verse: string;
}

// Parse the TSK tab-separated text.
// Line format: from_book\tfrom_chapter\tfrom_verse\tto_book\tto_chapter\tto_verse[\tvotes]
// First line is a header — skipped automatically by checking if col[0] parses as a number.
function parseTskLines(
  text: string,
  startBook: number,
  endBook: number,
): { rows: CrossRefRow[]; skipped: number } {
  const rows: CrossRefRow[] = [];
  let skipped = 0;

  for (const rawLine of text.split("\n")) {
    const line = rawLine.trim();
    if (!line) continue;

    const cols = line.split("\t");
    if (cols.length < 6) continue;

    const fromBook = parseInt(cols[0], 10);
    const fromChap = parseInt(cols[1], 10);
    const fromVerse = parseInt(cols[2], 10);
    const toBook = parseInt(cols[3], 10);
    const toChap = parseInt(cols[4], 10);
    const toVerse = parseInt(cols[5], 10);

    // Skip header row and any non-numeric rows
    if (
      !Number.isFinite(fromBook) ||
      !Number.isFinite(fromChap) ||
      !Number.isFinite(fromVerse) ||
      !Number.isFinite(toBook) ||
      !Number.isFinite(toChap) ||
      !Number.isFinite(toVerse)
    ) {
      skipped++;
      continue;
    }

    // Filter to requested book range (source book)
    if (fromBook < startBook || fromBook > endBook) continue;

    const source = makeVerseId(fromBook, fromChap, fromVerse);
    const target = makeVerseId(toBook, toChap, toVerse);
    if (!source || !target) {
      skipped++;
      continue;
    }

    rows.push({ source_verse: source, target_verse: target });
  }

  return { rows, skipped };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    if (!SUPABASE_URL || !SERVICE_ROLE) {
      throw new Error("Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY");
    }

    let startBook = 1;
    let endBook = 66;
    let force = false;

    if (req.method === "POST") {
      try {
        const body = await req.json();
        if (typeof body?.startBook === "number") startBook = body.startBook;
        if (typeof body?.endBook === "number") endBook = body.endBook;
        if (typeof body?.force === "boolean") force = body.force;
      } catch {
        // empty body is fine
      }
    }

    if (startBook < 1 || endBook > 66 || startBook > endBook) {
      return new Response(
        JSON.stringify({ ok: false, error: "startBook must be 1–66, endBook >= startBook" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const admin = createClient(SUPABASE_URL, SERVICE_ROLE);

    // Guard against accidental duplicate imports
    if (!force) {
      const { count } = await admin
        .from("cross_references")
        .select("*", { count: "exact", head: true });
      if ((count ?? 0) > 100) {
        return new Response(
          JSON.stringify({
            ok: false,
            error: `Table already has ${count} rows. Pass { "force": true } to truncate and re-import.`,
            currentCount: count,
          }),
          { status: 409, headers: { ...corsHeaders, "Content-Type": "application/json" } },
        );
      }
    }

    // Truncate if force=true and this is a full import starting from book 1
    if (force && startBook === 1) {
      console.log("force=true + startBook=1: deleting all existing cross_references...");
      const { error: delErr } = await admin
        .from("cross_references")
        .delete()
        .gte("id", "00000000-0000-0000-0000-000000000000"); // matches all UUIDs
      if (delErr) throw new Error(`Failed to clear table: ${delErr.message}`);
      console.log("Table cleared.");
    }

    console.log(`Fetching TSK cross-reference data (books ${startBook}–${endBook})...`);
    const resp = await fetch(TSK_URL);
    if (!resp.ok) throw new Error(`TSK fetch failed: HTTP ${resp.status} ${resp.statusText}`);
    const text = await resp.text();
    console.log(`TSK file: ${text.length} bytes`);

    const { rows, skipped } = parseTskLines(text, startBook, endBook);
    console.log(`Parsed ${rows.length} entries for books ${startBook}–${endBook} (${skipped} skipped)`);

    if (rows.length === 0) {
      return new Response(
        JSON.stringify({
          ok: true,
          inserted: 0,
          skipped,
          note: `No cross-reference rows found for books ${startBook}–${endBook}. Check that the TSK URL is valid.`,
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const BATCH_SIZE = 500;
    let inserted = 0;
    const errors: string[] = [];

    for (let i = 0; i < rows.length; i += BATCH_SIZE) {
      const batch = rows.slice(i, i + BATCH_SIZE);
      const { error } = await admin.from("cross_references").insert(batch);

      if (error) {
        console.error(`Insert error at batch ${i}:`, error.message);
        errors.push(`batch starting at ${i}: ${error.message}`);
      } else {
        inserted += batch.length;
        if (i % 10000 === 0) console.log(`  inserted ${inserted} / ${rows.length}...`);
      }
    }

    const { count } = await admin
      .from("cross_references")
      .select("*", { count: "exact", head: true });

    const result = {
      ok: errors.length === 0,
      booksProcessed: `${startBook}–${endBook}`,
      parsed: rows.length,
      inserted,
      skipped,
      totalRowsInTable: count ?? "unknown",
      errors: errors.length > 0 ? errors : undefined,
    };

    console.log("Import complete:", JSON.stringify(result));
    return new Response(JSON.stringify(result, null, 2), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    console.error("import-cross-references fatal error:", msg);
    return new Response(JSON.stringify({ ok: false, error: msg }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
