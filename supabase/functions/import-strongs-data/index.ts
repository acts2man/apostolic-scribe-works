// One-time import: fetches the KJV-with-Strong's dataset (kaiserlik/kjv,
// per-book JSON files using the format `text[H1234] more text[G5678]`),
// parses it into per-verse word arrays, and upserts into `kjv_strongs`.
//
// Uses upsert on (book, chapter, verse). NOT safe to re-run any more: it would
// undo the 2026-12-14 KJV text repair (see CLAUDE.md).
// Insert in batches of 500 to avoid timeouts.
//
// Admin only: the caller must send the service-role key (or be a signed-in
// owner/admin).
//   curl -X POST -H "Authorization: Bearer <service-role key>" \
//     https://<project>.functions.supabase.co/import-strongs-data
//
// Optional body: { "books": ["John", "Genesis"] } to import a subset.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
import { requireAdminOrService } from "../_shared/auth.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_ROLE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

// Map dataset short codes -> canonical book names used by the Bible Reader.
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

interface WordToken {
  word: string;
  strongs: string | null;
}

// Parse "In the beginning[H7225] God[H430] created[H1254][H853] the heaven[H8064]"
// into [{word:"In",strongs:null},{word:"the",strongs:null},{word:"beginning",strongs:"H7225"}, ...]
// Italic markers <em>...</em> are stripped. Multiple Strong's tags after a single
// word are merged with "+", attached to that word.
function parseEnText(en: string): WordToken[] {
  // Strip italics markers
  const clean = en.replace(/<\/?em>/gi, "");

  // Tokenize into pieces of either a word-run or a [Hxxx]/[Gxxx] tag.
  // A "word" run is anything that isn't whitespace and isn't a [tag].
  const tokens: WordToken[] = [];
  const re = /\[([HG]\d+[A-Za-z]?)\]|([^\s\[\]]+)/g;
  let m: RegExpExecArray | null;

  while ((m = re.exec(clean)) !== null) {
    const tag = m[1];
    const word = m[2];

    if (tag) {
      // Attach to most recent word that has no Strong's yet, otherwise append
      for (let i = tokens.length - 1; i >= 0; i--) {
        if (tokens[i].word.match(/[A-Za-z]/)) {
          tokens[i].strongs = tokens[i].strongs
            ? `${tokens[i].strongs}+${tag}`
            : tag;
          break;
        }
      }
    } else if (word) {
      tokens.push({ word, strongs: null });
    }
  }

  return tokens;
}

interface ImportRow {
  book: string;
  chapter: number;
  verse: number;
  words: WordToken[];
}

async function fetchBook(code: string): Promise<ImportRow[] | null> {
  const url = `https://raw.githubusercontent.com/kaiserlik/kjv/main/${code}.json`;
  const resp = await fetch(url);
  if (!resp.ok) {
    console.error(`Failed to fetch ${code}: ${resp.status}`);
    return null;
  }
  const bookName = BOOK_MAP[code];
  if (!bookName) {
    console.error(`No book name mapping for ${code}`);
    return null;
  }

  // The upstream dataset has malformed JSON in some books (bad escape sequences
  // inside the non-English translations). Instead of trusting JSON.parse, we
  // pull out only the English fields with a regex — that's all we need.
  const text = await resp.text();
  const rows: ImportRow[] = [];

  // Match keys like "Mar|1|1":{"en":"<verse text>"
  const re = new RegExp(
    `"${code}\\|(\\d+)\\|(\\d+)"\\s*:\\s*\\{\\s*"en"\\s*:\\s*"((?:\\\\.|[^"\\\\])*)"`,
    "g",
  );

  let m: RegExpExecArray | null;
  const seen = new Set<string>();
  while ((m = re.exec(text)) !== null) {
    const chapter = Number(m[1]);
    const verse = Number(m[2]);
    const key = `${chapter}|${verse}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const en = m[3]
      .replace(/\\"/g, '"')
      .replace(/\\\\/g, "\\")
      .replace(/\\n/g, "\n")
      .replace(/\\t/g, "\t")
      .replace(/\\r/g, "\r")
      .replace(/\\\//g, "/");
    if (!Number.isFinite(chapter) || !Number.isFinite(verse) || !en) continue;
    rows.push({
      book: bookName,
      chapter,
      verse,
      words: parseEnText(en),
    });
  }

  return rows;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  // The gateway accepts the public anon key, so check the caller here (see _shared/auth.ts).
  const caller = await requireAdminOrService(req, corsHeaders);
  if (!caller.ok) return caller.response;

  try {
    let booksFilter: string[] | null = null;
    if (req.method === "POST") {
      try {
        const body = await req.json();
        if (Array.isArray(body?.books)) booksFilter = body.books as string[];
      } catch {
        // ignore — empty body is fine
      }
    }

    const admin = createClient(SUPABASE_URL, SERVICE_ROLE);

    const codes = Object.keys(BOOK_MAP).filter((code) => {
      if (!booksFilter) return true;
      return booksFilter.includes(BOOK_MAP[code]) || booksFilter.includes(code);
    });

    let totalInserted = 0;
    const summary: Record<string, number> = {};
    const errors: string[] = [];

    for (const code of codes) {
      const bookName = BOOK_MAP[code];
      console.log(`Importing ${code} (${bookName})...`);
      let rows: ImportRow[] | null = null;
      try {
        rows = await fetchBook(code);
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        console.error(`Fetch/parse failed for ${code}:`, msg);
        errors.push(`${code}: ${msg}`);
        continue;
      }
      if (!rows || rows.length === 0) {
        errors.push(`${code}: no rows`);
        continue;
      }

      // Upsert in batches of 500
      for (let i = 0; i < rows.length; i += 500) {
        const batch = rows.slice(i, i + 500);
        const { error } = await admin
          .from("kjv_strongs")
          .upsert(batch, { onConflict: "book,chapter,verse" });
        if (error) {
          console.error(`Upsert error for ${code} batch ${i}:`, error.message);
          errors.push(`${code} batch ${i}: ${error.message}`);
        } else {
          totalInserted += batch.length;
        }
      }

      summary[bookName] = rows.length;
    }

    return new Response(
      JSON.stringify({
        ok: true,
        totalVersesUpserted: totalInserted,
        booksProcessed: Object.keys(summary).length,
        summary,
        errors,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (e) {
    console.error("import-strongs-data error", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});
