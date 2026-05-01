// Imports Treasury of Scripture Knowledge cross-references from openbible.info (public domain).
// Source: https://www.openbible.info/labs/cross-references/
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const TSK_URL = "https://a.openbible.info/data/cross-references.txt";

// OpenBible uses standard book abbreviations like "Gen.1.1". Map to full book names matching kjv_strongs.
const BOOK_MAP: Record<string, { name: string; num: number }> = {
  Gen: { name: "Genesis", num: 1 }, Exod: { name: "Exodus", num: 2 }, Lev: { name: "Leviticus", num: 3 },
  Num: { name: "Numbers", num: 4 }, Deut: { name: "Deuteronomy", num: 5 }, Josh: { name: "Joshua", num: 6 },
  Judg: { name: "Judges", num: 7 }, Ruth: { name: "Ruth", num: 8 },
  "1Sam": { name: "1 Samuel", num: 9 }, "2Sam": { name: "2 Samuel", num: 10 },
  "1Kgs": { name: "1 Kings", num: 11 }, "2Kgs": { name: "2 Kings", num: 12 },
  "1Chr": { name: "1 Chronicles", num: 13 }, "2Chr": { name: "2 Chronicles", num: 14 },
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
  "1Cor": { name: "1 Corinthians", num: 46 }, "2Cor": { name: "2 Corinthians", num: 47 },
  Gal: { name: "Galatians", num: 48 }, Eph: { name: "Ephesians", num: 49 }, Phil: { name: "Philippians", num: 50 },
  Col: { name: "Colossians", num: 51 },
  "1Thess": { name: "1 Thessalonians", num: 52 }, "2Thess": { name: "2 Thessalonians", num: 53 },
  "1Tim": { name: "1 Timothy", num: 54 }, "2Tim": { name: "2 Timothy", num: 55 },
  Titus: { name: "Titus", num: 56 }, Phlm: { name: "Philemon", num: 57 }, Heb: { name: "Hebrews", num: 58 },
  Jas: { name: "James", num: 59 }, "1Pet": { name: "1 Peter", num: 60 }, "2Pet": { name: "2 Peter", num: 61 },
  "1John": { name: "1 John", num: 62 }, "2John": { name: "2 John", num: 63 }, "3John": { name: "3 John", num: 64 },
  Jude: { name: "Jude", num: 65 }, Rev: { name: "Revelation", num: 66 },
};

// "Gen.1.1" or "Gen.1.1-Gen.1.3" → "Genesis 1:1" (use start of range), plus book number for filtering
function parseRef(ref: string): { full: string; bookNum: number } | null {
  const start = ref.split("-")[0];
  const parts = start.split(".");
  if (parts.length < 3) return null;
  const [book, ch, vs] = parts;
  const m = BOOK_MAP[book];
  if (!m) return null;
  return { full: `${m.name} ${parseInt(ch)}:${parseInt(vs)}`, bookNum: m.num };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const body = req.method === "POST" ? await req.json().catch(() => ({})) : {};
    const startBook = Number(body.startBook ?? 1);
    const endBook = Number(body.endBook ?? 66);

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    console.log(`Fetching TSK data for books ${startBook}-${endBook}...`);
    const res = await fetch(TSK_URL);
    if (!res.ok) throw new Error(`Failed to fetch TSK: ${res.status}`);
    const text = await res.text();

    const rows: { source_verse: string; target_verse: string }[] = [];
    const lines = text.split("\n");
    for (const line of lines) {
      if (!line || line.startsWith("From")) continue; // header
      const cols = line.split("\t");
      if (cols.length < 2) continue;
      const src = parseRef(cols[0]);
      const tgt = parseRef(cols[1]);
      if (!src || !tgt) continue;
      if (src.bookNum < startBook || src.bookNum > endBook) continue;
      rows.push({ source_verse: src.full, target_verse: tgt.full });
    }

    console.log(`Parsed ${rows.length} cross-refs in range. Inserting...`);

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
