// One-time import: fetches KJV verse text from the same kaiserlik/kjv source used
// by import-strongs-data, strips Strong's tags, and upserts into the `verses` table.
//
// The verses table is actively queried by useChapterInterlinear and useInterlinear.
// It currently has only 3 rows; this fills all 31,102 KJV verses.
//
// Verse IDs are constructed to match parseReference() in useInterlinear.ts:
//   ${bookNameNoSpaces}_${chapter}_${verse}
//   e.g. "Genesis_1_1", "1Samuel_3_1", "SongofSolomon_1_1"
//
// Safe to re-run — upserts on the id primary key.
// Optional body: { "books": ["John", "Genesis"] } to import a subset.
//
// Trigger via curl or Supabase dashboard:
//   curl -X POST https://<project>.functions.supabase.co/import-verses-data \
//     -H "Authorization: Bearer <service-role-key>"

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_ROLE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// Matches import-strongs-data exactly — same short codes → canonical book names.
const BOOK_MAP: Record<string, string> = {
  Gen: "Genesis", Exo: "Exodus", Lev: "Leviticus", Num: "Numbers", Deu: "Deuteronomy",
  Jos: "Joshua", Jdg: "Judges", Rth: "Ruth",
  "1Sa": "1 Samuel", "2Sa": "2 Samuel", "1Ki": "1 Kings", "2Ki": "2 Kings",
  "1Ch": "1 Chronicles", "2Ch": "2 Chronicles",
  Ezr: "Ezra", Neh: "Nehemiah", Est: "Esther", Job: "Job", Psa: "Psalms",
  Pro: "Proverbs", Ecc: "Ecclesiastes", Sng: "Song of Solomon",
  Isa: "Isaiah", Jer: "Jeremiah", Lam: "Lamentations", Eze: "Ezekiel",
  Dan: "Daniel", Hos: "Hosea", Joe: "Joel", Amo: "Amos", Oba: "Obadiah",
  Jon: "Jonah", Mic: "Micah", Nah: "Nahum", Hab: "Habakkuk", Zep: "Zephaniah",
  Hag: "Haggai", Zec: "Zechariah", Mal: "Malachi",
  Mat: "Matthew", Mar: "Mark", Luk: "Luke", Jhn: "John", Act: "Acts",
  Rom: "Romans", "1Co": "1 Corinthians", "2Co": "2 Corinthians",
  Gal: "Galatians", Eph: "Ephesians", Phl: "Philippians", Col: "Colossians",
  "1Th": "1 Thessalonians", "2Th": "2 Thessalonians",
  "1Ti": "1 Timothy", "2Ti": "2 Timothy", Tit: "Titus", Phm: "Philemon",
  Heb: "Hebrews", Jas: "James", "1Pe": "1 Peter", "2Pe": "2 Peter",
  "1Jo": "1 John", "2Jo": "2 John", "3Jo": "3 John", Jde: "Jude", Rev: "Revelation",
};

interface VerseRow {
  id: string;
  book: string;
  chapter: number;
  verse: number;
  text_kjv: string;
}

// Strip Strong's number tags like [H7225] and [G3588] from verse text.
function stripStrongsTags(text: string): string {
  return text
    .replace(/\[[HG]\d+[A-Za-z]?\]/g, "")  // remove [H1234] / [G1234a]
    .replace(/<\/?em>/gi, "")               // remove italic markers
    .replace(/\s{2,}/g, " ")               // collapse multiple spaces
    .trim();
}

async function fetchBookVerses(code: string): Promise<VerseRow[] | null> {
  const url = `https://raw.githubusercontent.com/kaiserlik/kjv/main/${code}.json`;
  const resp = await fetch(url);
  if (!resp.ok) {
    console.error(`Failed to fetch ${code}: HTTP ${resp.status}`);
    return null;
  }

  const bookName = BOOK_MAP[code];
  if (!bookName) {
    console.error(`No canonical name for book code: ${code}`);
    return null;
  }

  // parseReference() in useInterlinear.ts strips spaces from book name for the ID.
  const idBook = bookName.replace(/\s+/g, "");

  // The JSON has malformed escape sequences in non-English fields; use regex to
  // extract only the English text — the same approach as import-strongs-data.
  const text = await resp.text();
  const rows: VerseRow[] = [];
  const re = new RegExp(
    `"${code}\\|(\\d+)\\|(\\d+)"\\s*:\\s*\\{\\s*"en"\\s*:\\s*"((?:\\\\.|[^"\\\\])*)"`,
    "g",
  );

  let m: RegExpExecArray | null;
  const seen = new Set<string>();

  while ((m = re.exec(text)) !== null) {
    const chapter = Number(m[1]);
    const verse = Number(m[2]);
    if (!Number.isFinite(chapter) || !Number.isFinite(verse)) continue;

    const key = `${chapter}|${verse}`;
    if (seen.has(key)) continue;
    seen.add(key);

    // Unescape JSON string content
    const rawEn = m[3]
      .replace(/\\"/g, '"')
      .replace(/\\\\/g, "\\")
      .replace(/\\n/g, "\n")
      .replace(/\\t/g, "\t")
      .replace(/\\r/g, "\r")
      .replace(/\\\//g, "/");

    const text_kjv = stripStrongsTags(rawEn);
    if (!text_kjv) continue;

    rows.push({
      id: `${idBook}_${chapter}_${verse}`,
      book: bookName,
      chapter,
      verse,
      text_kjv,
    });
  }

  return rows;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    if (!SUPABASE_URL || !SERVICE_ROLE) {
      throw new Error("Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY");
    }

    let booksFilter: string[] | null = null;
    if (req.method === "POST") {
      try {
        const body = await req.json();
        if (Array.isArray(body?.books)) booksFilter = body.books as string[];
      } catch {
        // empty body is fine
      }
    }

    const admin = createClient(SUPABASE_URL, SERVICE_ROLE);
    const codes = Object.keys(BOOK_MAP).filter((code) => {
      if (!booksFilter) return true;
      return booksFilter!.includes(BOOK_MAP[code]) || booksFilter!.includes(code);
    });

    let totalInserted = 0;
    const summary: Record<string, number> = {};
    const errors: string[] = [];
    const BATCH_SIZE = 500;

    for (const code of codes) {
      const bookName = BOOK_MAP[code];
      console.log(`Importing ${code} (${bookName})...`);

      let rows: VerseRow[] | null = null;
      try {
        rows = await fetchBookVerses(code);
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        console.error(`Fetch/parse failed for ${code}:`, msg);
        errors.push(`${code}: ${msg}`);
        continue;
      }

      if (!rows || rows.length === 0) {
        errors.push(`${code}: no rows returned`);
        continue;
      }

      for (let i = 0; i < rows.length; i += BATCH_SIZE) {
        const batch = rows.slice(i, i + BATCH_SIZE);
        const { error } = await admin
          .from("verses")
          .upsert(batch, { onConflict: "id" });

        if (error) {
          console.error(`Upsert error for ${code} batch ${i}:`, error.message);
          errors.push(`${code} batch ${i}: ${error.message}`);
        } else {
          totalInserted += batch.length;
        }
      }

      summary[bookName] = rows.length;
    }

    // Verify final row count
    const { count, error: countErr } = await admin
      .from("verses")
      .select("*", { count: "exact", head: true });

    if (countErr) console.error("Count query failed:", countErr.message);

    const result = {
      ok: errors.length === 0,
      booksProcessed: Object.keys(summary).length,
      totalVersesUpserted: totalInserted,
      totalRowsInTable: count ?? "unknown",
      summary,
      errors: errors.length > 0 ? errors : undefined,
    };

    console.log("Import complete:", JSON.stringify(result));
    return new Response(JSON.stringify(result, null, 2), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    console.error("import-verses-data fatal error:", msg);
    return new Response(JSON.stringify({ ok: false, error: msg }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
