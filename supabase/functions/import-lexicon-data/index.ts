// One-time import: fetches Strong's Hebrew + Greek lexicon XML from
// scrollmapper/bible_databases and upserts into the `lexicon` table.
//
// Safe to re-run — upserts on strongs_number (primary key).
// Expected result: ~8,674 Hebrew + ~5,624 Greek = ~14,298 total entries.
//
// Trigger via curl or Supabase dashboard:
//   curl -X POST https://<project>.functions.supabase.co/import-lexicon-data \
//     -H "Authorization: Bearer <service-role-key>"

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const HEBREW_XML_URL =
  "https://raw.githubusercontent.com/scrollmapper/bible_databases/master/xml/strongs_hebrew_dictionary.xml";
const GREEK_XML_URL =
  "https://raw.githubusercontent.com/scrollmapper/bible_databases/master/xml/strongs_greek_dictionary.xml";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_ROLE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// Decode common XML character entities.
function decodeEntities(s: string): string {
  return s
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_: string, n: string) => String.fromCharCode(Number(n)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_: string, h: string) =>
      String.fromCharCode(parseInt(h, 16)));
}

// Extract the inner text of the first occurrence of <tag>...</tag>, decoded.
function extractTag(xml: string, tag: string): string {
  const re = new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, "i");
  const m = xml.match(re);
  return m ? decodeEntities(m[1].trim()) : "";
}

interface LexRow {
  strongs_number: string;
  word: string | null;
  definition: string | null;
  extended_definition: string | null;
}

// Parse all <item> blocks from a dictionary XML and return LexRow[].
// wordTag is "hebrew" for the Hebrew dictionary, "greek" for Greek.
// prefix is "H" or "G".
function parseXmlDictionary(xml: string, prefix: "H" | "G", wordTag: string): LexRow[] {
  const rows: LexRow[] = [];
  const itemRe = /<item>([\s\S]*?)<\/item>/gi;
  let m: RegExpExecArray | null;

  while ((m = itemRe.exec(xml)) !== null) {
    const body = m[1];
    const rawNum = extractTag(body, "strongs");
    if (!rawNum || !/^\d+$/.test(rawNum.trim())) continue;

    const strongsNumber = `${prefix}${rawNum.trim()}`;

    // `word` — original-language word character(s); fall back to transliteration
    const word = extractTag(body, wordTag) || extractTag(body, "xlit") || null;

    // `definition` — the primary Strong's definition (strongs_def tag)
    const definition = extractTag(body, "strongs_def") || null;

    // `extended_definition` — the KJV usage list (kjv_def tag)
    const extended_definition = extractTag(body, "kjv_def") || null;

    rows.push({ strongs_number: strongsNumber, word, definition, extended_definition });
  }

  return rows;
}

async function fetchXml(url: string): Promise<string> {
  const resp = await fetch(url);
  if (!resp.ok) {
    throw new Error(`Failed to fetch ${url}: HTTP ${resp.status} ${resp.statusText}`);
  }
  return resp.text();
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    if (!SUPABASE_URL || !SERVICE_ROLE) {
      throw new Error("Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY environment variables");
    }

    const admin = createClient(SUPABASE_URL, SERVICE_ROLE);

    console.log("Fetching Hebrew and Greek lexicon XML from scrollmapper...");
    const [hebrewXml, greekXml] = await Promise.all([
      fetchXml(HEBREW_XML_URL),
      fetchXml(GREEK_XML_URL),
    ]);
    console.log(`Hebrew XML: ${hebrewXml.length} bytes, Greek XML: ${greekXml.length} bytes`);

    const hebrewRows = parseXmlDictionary(hebrewXml, "H", "hebrew");
    const greekRows = parseXmlDictionary(greekXml, "G", "greek");
    console.log(`Parsed: ${hebrewRows.length} Hebrew entries, ${greekRows.length} Greek entries`);

    if (hebrewRows.length === 0 && greekRows.length === 0) {
      throw new Error(
        "Parsed 0 entries from both XML files. The XML format may have changed — check the tag structure.",
      );
    }

    const allRows = [...hebrewRows, ...greekRows];
    const BATCH_SIZE = 500;
    let inserted = 0;
    const errors: string[] = [];

    for (let i = 0; i < allRows.length; i += BATCH_SIZE) {
      const batch = allRows.slice(i, i + BATCH_SIZE);
      const { error } = await admin
        .from("lexicon")
        .upsert(batch, { onConflict: "strongs_number" });

      if (error) {
        console.error(`Upsert error at batch ${i}:`, error.message);
        errors.push(`batch starting at ${i}: ${error.message}`);
      } else {
        inserted += batch.length;
        if (i % 5000 === 0) console.log(`  upserted ${inserted} / ${allRows.length}...`);
      }
    }

    // Verify final row count
    const { count, error: countErr } = await admin
      .from("lexicon")
      .select("*", { count: "exact", head: true });

    if (countErr) console.error("Count query failed:", countErr.message);

    const result = {
      ok: errors.length === 0,
      parsed: {
        hebrew: hebrewRows.length,
        greek: greekRows.length,
        total: allRows.length,
      },
      upserted: inserted,
      totalRowsInTable: count ?? "unknown",
      errors: errors.length > 0 ? errors : undefined,
    };

    console.log("Import complete:", JSON.stringify(result));
    return new Response(JSON.stringify(result, null, 2), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    console.error("import-lexicon-data fatal error:", msg);
    return new Response(JSON.stringify({ ok: false, error: msg }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
