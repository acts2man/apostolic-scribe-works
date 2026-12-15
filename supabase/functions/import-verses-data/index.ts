// Derives plain text verses from kjv_strongs (no external fetch).
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { requireAdminOrService } from "../_shared/auth.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  // The gateway accepts the public anon key, so check the caller here (see _shared/auth.ts).
  const caller = await requireAdminOrService(req, corsHeaders);
  if (!caller.ok) return caller.response;
  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );
    // Use raw SQL via rpc-less approach: call a one-shot insert via PostgREST is not possible;
    // instead, page through kjv_strongs and build plain text rows.
    let from = 0;
    const PAGE = 2000;
    let inserted = 0;
    while (true) {
      const { data, error } = await supabase
        .from("kjv_strongs")
        .select("book,chapter,verse,words")
        .range(from, from + PAGE - 1);
      if (error) throw error;
      if (!data || data.length === 0) break;
      const rows = data.map((r: any) => {
        const words = Array.isArray(r.words) ? r.words : [];
        const text = words
          .map((w: any) => (typeof w === "string" ? w : (w?.text ?? w?.word ?? "")))
          .filter(Boolean)
          .join(" ")
          .replace(/\s+/g, " ")
          .trim();
        return {
          id: `${r.book} ${r.chapter}:${r.verse}`,
          book: r.book,
          chapter: r.chapter,
          verse: r.verse,
          text_kjv: text,
        };
      });
      const { error: upErr } = await supabase.from("verses").upsert(rows, { onConflict: "id" });
      if (upErr) throw upErr;
      inserted += rows.length;
      if (data.length < PAGE) break;
      from += PAGE;
    }
    return new Response(JSON.stringify({ ok: true, inserted }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    return new Response(JSON.stringify({ error: String((e as Error).message ?? e) }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
