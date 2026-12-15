// Imports Treasury of Scripture Knowledge cross-references for KJV.
// Source: CrossReferences-org/bible-cross-references (CC BY-SA 4.0)
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { requireAdminOrService } from "../_shared/auth.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const TSK_URL = "https://raw.githubusercontent.com/CrossReferences-org/bible-cross-references/main/kjv/crossreferences_kjv.tsv";

// Map abbreviations used in the dataset to full book names matching kjv_strongs + verses
const BOOK_MAP: Record<string, { name: string; num: number }> = {
  Gen: { name: "Genesis", num: 1 }, Exod: { name: "Exodus", num: 2 }, Lev: { name: "Leviticus", num: 3 },
  Num: { name: "Numbers", num: 4 }, Deut: { name: "Deuteronomy", num: 5 }, Josh: { name: "Joshua", num: 6 },
  Judg: { name: "Judges", num: 7 }, Ruth: { name: "Ruth", num: 8 },
  "1 Sam": { name: "1 Samuel", num: 9 }, "2 Sam": { name: "2 Samuel", num: 10 },
  "1 Kgs": { name: "1 Kings", num: 11 }, "2 Kgs": { name: "2 Kings", num: 12 },
  "1 Chr": { name: "1 Chronicles", num: 13 }, "2 Chr": { name: "2 Chronicles", num: 14 },
  Ezra: { name: "Ezra", num: 15 }, Neh: { name: "Nehemiah", num: 16 }, Esth: { name: "Esther", num: 17 },
  Job: { name: "Job", num: 18 }, Ps: { name: "Psalms", num: 19 }, Prov: { name: "Proverbs", num: 20 },
  Eccl: { name: "Ecclesiastes", num: 21 }, Song: { name: "Song of Solomon", num: 22 },
  Isa: { name: "Isaiah", num: 23 }, Jer: { name: "Jeremiah", num: 24 }, Lam: { name: "Lamentations", num: 25 },
  Ezek: { name: "Ezekiel", num: 26 }, Dan: { name: "Daniel", num: 27 }, Hos: { name: "Hosea", num: 28 },
  Joel: { name: "Joel", num: 29 }, Amos: { name: "Amos", num: 30 }, Obad: { name: "Obadiah", num: 31 },
  Jonah: { name: "Jonah", num: 32 }, Mic: { name: "Micah", num: 33 }, Nah: { name: "Nahum", num: 34 },
  Hab: { name: "Habakkuk", num: 35 }, Zeph: { name: "Zephaniah", num: 36 }, Hag: { name: "Haggai", num: 37 },
  Zech: { name: "Zechariah", num: 38 }, Mal: { name: "Malachi", num: 39 },
  Matt: { name: "Matthew", num: 40 }, Mark: { name: "Mark", num: 41 }, Luke: { name: "Luke", num: 42 },
  John: { name: "John", num: 43 }, Acts: { name: "Acts", num: 44 }, Rom: { name: "Romans", num: 45 },
  "1 Cor": { name: "1 Corinthians", num: 46 }, "2 Cor": { name: "2 Corinthians", num: 47 },
  Gal: { name: "Galatians", num: 48 }, Eph: { name: "Ephesians", num: 49 }, Phil: { name: "Philippians", num: 50 },
  Col: { name: "Colossians", num: 51 },
  "1 Thess": { name: "1 Thessalonians", num: 52 }, "2 Thess": { name: "2 Thessalonians", num: 53 },
  "1 Tim": { name: "1 Timothy", num: 54 }, "2 Tim": { name: "2 Timothy", num: 55 },
  Titus: { name: "Titus", num: 56 }, Phlm: { name: "Philemon", num: 57 }, Heb: { name: "Hebrews", num: 58 },
  Jas: { name: "James", num: 59 }, "1 Pet": { name: "1 Peter", num: 60 }, "2 Pet": { name: "2 Peter", num: 61 },
  "1 John": { name: "1 John", num: 62 }, "2 John": { name: "2 John", num: 63 }, "3 John": { name: "3 John", num: 64 },
  Jude: { name: "Jude", num: 65 }, Rev: { name: "Revelation", num: 66 },
};

// Parse a single reference token like "Gen 1:1", "Ps 33:6,9", "Prov 8:22-24", "Matt 21:1-46"
// Returns expanded verse strings ("Genesis 1:1", "Psalms 33:6", "Psalms 33:9", ...)
// Maintains lastBook context for tokens that omit the book (continuations within a chain).
function expandReference(token: string, lastBook: string): { verses: string[]; book: string } {
  token = token.trim();
  if (!token) return { verses: [], book: lastBook };

  // Try to match book name (longest match wins): "1 Cor 8:6" vs "1 Cor"
  let book = "";
  let rest = token;
  const sortedKeys = Object.keys(BOOK_MAP).sort((a, b) => b.length - a.length);
  for (const k of sortedKeys) {
    if (token.startsWith(k + " ") || token === k) {
      book = k;
      rest = token.slice(k.length).trim();
      break;
    }
  }
  if (!book) book = lastBook;
  if (!book || !BOOK_MAP[book]) return { verses: [], book };

  const fullBook = BOOK_MAP[book].name;

  // rest looks like "1:1" or "8:22-24" or "33:6,9" or "1:1-46"
  const m = rest.match(/^(\d+):(.+)$/);
  if (!m) return { verses: [], book };
  const chapter = parseInt(m[1]);
  const versePart = m[2];

  const verses: string[] = [];
  for (const part of versePart.split(",")) {
    const range = part.trim().match(/^(\d+)(?:-(\d+))?$/);
    if (!range) continue;
    const start = parseInt(range[1]);
    const end = range[2] ? parseInt(range[2]) : start;
    // Cap absurd ranges (chapter-spanning) at +50 to avoid huge expansions
    const safeEnd = Math.min(end, start + 50);
    for (let v = start; v <= safeEnd; v++) {
      verses.push(`${fullBook} ${chapter}:${v}`);
    }
  }
  return { verses, book };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  // The gateway accepts the public anon key, so check the caller here (see _shared/auth.ts).
  const caller = await requireAdminOrService(req, corsHeaders);
  if (!caller.ok) return caller.response;

  try {
    const body = req.method === "POST" ? await req.json().catch(() => ({})) : {};
    const startBook = Number(body.startBook ?? 1);
    const endBook = Number(body.endBook ?? 66);

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    console.log(`Fetching TSK for books ${startBook}-${endBook}...`);
    const res = await fetch(TSK_URL);
    if (!res.ok) throw new Error(`Failed to fetch TSK: ${res.status}`);
    const text = await res.text();

    const lines = text.split("\n");
    const rows: { source_verse: string; target_verse: string }[] = [];
    const seen = new Set<string>();

    for (let i = 1; i < lines.length; i++) {
      const line = lines[i];
      if (!line) continue;
      const cols = line.split("\t");
      if (cols.length < 5) continue;
      const [bookAbbr, chStr, vsStr, _anchor, refsStr] = cols;
      const srcMeta = BOOK_MAP[bookAbbr];
      if (!srcMeta) continue;
      if (srcMeta.num < startBook || srcMeta.num > endBook) continue;
      const sourceVerse = `${srcMeta.name} ${parseInt(chStr)}:${parseInt(vsStr)}`;

      let lastBook = bookAbbr;
      for (const refToken of refsStr.split("|")) {
        const { verses, book } = expandReference(refToken, lastBook);
        lastBook = book;
        for (const tv of verses) {
          const key = `${sourceVerse}|${tv}`;
          if (seen.has(key)) continue;
          seen.add(key);
          rows.push({ source_verse: sourceVerse, target_verse: tv });
        }
      }
    }

    console.log(`Parsed ${rows.length} unique cross-refs in range. Inserting...`);

    const CHUNK = 2000;
    let inserted = 0;
    for (let i = 0; i < rows.length; i += CHUNK) {
      const slice = rows.slice(i, i + CHUNK);
      const { error } = await supabase.from("cross_references").insert(slice);
      if (error) throw error;
      inserted += slice.length;
    }

    return new Response(
      JSON.stringify({ ok: true, startBook, endBook, parsed: rows.length, inserted }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (e) {
    console.error("import-cross-references error:", e);
    return new Response(JSON.stringify({ error: String((e as Error).message ?? e) }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
