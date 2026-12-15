// Imports Strong's Hebrew + Greek lexicon from openscriptures/strongs (public domain).
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { requireAdminOrService } from "../_shared/auth.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const HEBREW_URL = "https://raw.githubusercontent.com/openscriptures/strongs/master/hebrew/strongs-hebrew-dictionary.js";
const GREEK_URL = "https://raw.githubusercontent.com/openscriptures/strongs/master/greek/strongs-greek-dictionary.js";

function parseDictionary(js: string): Record<string, any> {
  // Files look like: var strongsHebrewDictionary = { "H1": {...}, ... };
  const start = js.indexOf("{");
  const end = js.lastIndexOf("}");
  if (start === -1 || end === -1) throw new Error("Could not find JSON object");
  const jsonStr = js.slice(start, end + 1);
  return JSON.parse(jsonStr);
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  // The gateway accepts the public anon key, so check the caller here (see _shared/auth.ts).
  const caller = await requireAdminOrService(req, corsHeaders);
  if (!caller.ok) return caller.response;

  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const [hebRes, grkRes] = await Promise.all([fetch(HEBREW_URL), fetch(GREEK_URL)]);
    if (!hebRes.ok || !grkRes.ok) throw new Error("Failed to fetch dictionaries");
    const [hebJs, grkJs] = await Promise.all([hebRes.text(), grkRes.text()]);

    const hebrew = parseDictionary(hebJs);
    const greek = parseDictionary(grkJs);

    const rows: any[] = [];
    for (const [num, entry] of Object.entries(hebrew)) {
      const e = entry as any;
      rows.push({
        strongs_number: num, // e.g. H1
        word: e.lemma ?? e.xlit ?? "",
        definition: e.strongs_def ?? e.kjv_def ?? "",
        extended_definition: [e.derivation, e.kjv_def, e.strongs_def].filter(Boolean).join(" — "),
      });
    }
    for (const [num, entry] of Object.entries(greek)) {
      const e = entry as any;
      rows.push({
        strongs_number: num,
        word: e.lemma ?? e.translit ?? "",
        definition: e.strongs_def ?? e.kjv_def ?? "",
        extended_definition: [e.derivation, e.kjv_def, e.strongs_def].filter(Boolean).join(" — "),
      });
    }

    // Upsert in chunks
    const CHUNK = 1000;
    let upserted = 0;
    for (let i = 0; i < rows.length; i += CHUNK) {
      const slice = rows.slice(i, i + CHUNK);
      const { error } = await supabase.from("lexicon").upsert(slice, { onConflict: "strongs_number" });
      if (error) throw error;
      upserted += slice.length;
    }

    return new Response(
      JSON.stringify({ ok: true, hebrewCount: Object.keys(hebrew).length, greekCount: Object.keys(greek).length, upserted }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (e) {
    console.error("import-lexicon-data error:", e);
    return new Response(JSON.stringify({ error: String((e as Error).message ?? e) }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
