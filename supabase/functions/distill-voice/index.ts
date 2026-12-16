// ─────────────────────────────────────────────────────────────────────────────
// distill-voice — one-time, per-sermon voice extraction
//
// WHAT THIS IS FOR
// generate-direct ships every knowledge base entry WHOLE on every cold run. For
// this owner that is ~105,000 tokens, written at 2x input ($0.85 per cold run,
// every run, forever). Most of those tokens are expository stretches where any
// careful teacher sounds much the same. Voice is concentrated in a minority of
// the text: how he enters a passage, where exposition turns into declaration, the
// drumbeat repetition, the power statements, and the close.
//
// This function extracts those passages ONCE per sermon and stores them, so the
// generation prompt can carry the dense part instead of the whole manuscript.
//
// EXTRACTION, NOT SUMMARISATION — this is the whole point.
// The output is the preacher's own words, copied exactly. We are NOT producing a
// description of his style. generate-direct deliberately excludes the
// preaching_mind / cadence_profile labels for a documented reason: abstraction
// vocabulary makes the model write what it imagines that style sounds like, and
// the result is a generic preacher who has been told about him. Examples show;
// descriptions tell. This keeps showing, with less text.
//
// COST: Haiku, one call per sermon, run once. Pennies for an entire corpus.
// SAFETY: writes only voice_extract* columns. `content` is never read-modified,
// never overwritten, never deleted. Drop the columns and nothing is lost.
// ─────────────────────────────────────────────────────────────────────────────

import { withMeter } from "../_shared/meter.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

const ANTHROPIC_API_URL = "https://api.anthropic.com/v1/messages";
const ANTHROPIC_VERSION = "2023-06-01";
const MODEL = "claude-haiku-5-5";

const log = (step: string, d?: unknown) =>
  console.log(`[DISTILL-VOICE] ${step}${d ? ` - ${JSON.stringify(d)}` : ""}`);

const EXTRACTION_SYSTEM = `You extract the passages from a preacher's sermon where HIS VOICE is most concentrated.

You are not summarising. You are not describing. You are not improving. You are selecting and copying.

COPY VERBATIM. Every word you return must appear in the source exactly as written, with the same punctuation, the same ellipses, the same line breaks, the same capitalisation. If you cannot copy it exactly, leave it out.

KEEP the passages where this preacher sounds like himself and not like any other teacher:
- How he ENTERS the text — his first moves, how he brings the hearer in.
- Where exposition TURNS into declaration — the pivot from explaining to proclaiming.
- DRUMBEAT repetition — phrases he repeats to build pressure.
- POWER STATEMENTS — short declarative lines at a section's peak.
- How he APPLIES it to the hearer — confrontation, diagnosis, identity.
- The CLOSE and the altar call.
- Any distinctive rhythm: breath-pause ellipses, direct address, short hammering sentences.

DROP the passages where he sounds like any careful teacher:
- Long verse-by-verse walkthroughs that mainly restate the text.
- Extended quoted scripture with little of his own language around it.
- Historical or background explanation carried by the facts rather than by his voice.
- Repetition of the SAME rhetorical move you have already captured once.

LENGTH: aim for roughly a quarter to a third of the original. Better to keep a whole strong passage than many fragments.

FORMAT: return only the kept passages, in the order they appear, separated by a blank line and a line containing exactly "[...]" where material was skipped. No preamble, no headings, no commentary, no explanation of your choices. If the sermon is already short and dense, return it unchanged.`;

interface KbRow {
  id: string;
  title: string;
  content: string | null;
}

async function extractOne(apiKey: string, row: KbRow): Promise<string | null> {
  const res = await fetch(ANTHROPIC_API_URL, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": ANTHROPIC_VERSION,
    },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: 8000,
      system: EXTRACTION_SYSTEM,
      messages: [
        {
          role: "user",
          content: `SERMON TITLE: ${row.title}\n\n${(row.content ?? "").trim()}`,
        },
      ],
    }),
  });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    log("anthropic error", { id: row.id, status: res.status, body: body.slice(0, 300) });
    return null;
  }

  const json = await res.json();
  const text = (json?.content ?? [])
    .filter((b: { type?: string }) => b?.type === "text")
    .map((b: { text?: string }) => b.text ?? "")
    .join("")
    .trim();

  return text.length > 0 ? text : null;
}

Deno.serve(withMeter(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
    const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const ANTHROPIC_API_KEY = Deno.env.get("ANTHROPIC_API_KEY");
    if (!ANTHROPIC_API_KEY) throw new Error("ANTHROPIC_API_KEY is not set");

    // INTERNAL ONLY. This function spends Anthropic credits per call, so the
    // gateway JWT check is off (config.toml) and the caller is authenticated here
    // instead: the service role key, compared in full. Without this, anyone who
    // learned the URL could bill the owner's account by looping requests.
    const auth = req.headers.get("Authorization") ?? "";
    const presented = auth.replace(/^Bearer\s+/i, "").trim();
    if (!presented || presented !== SERVICE_KEY) {
      log("unauthorized");
      return new Response(JSON.stringify({ success: false, error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const body = await req.json().catch(() => ({}));
    const userId: string | undefined = body.user_id;
    const limit: number = Math.min(Number(body.limit ?? 50), 200);
    const redo: boolean = body.redo === true;

    // This function is invoked server-side with the service role key, so it takes
    // an explicit user_id. RLS does not scope a service-role client, so the filter
    // below is what guarantees one user's corpus is never mixed with another's.
    if (!userId) throw new Error("user_id is required");

    const admin = createClient(SUPABASE_URL, SERVICE_KEY, {
      auth: { persistSession: false },
    });

    let q = admin
      .from("knowledge_base_entries")
      .select("id, title, content")
      .eq("user_id", userId)
      .not("content", "is", null)
      .order("created_at", { ascending: true })
      .limit(limit);
    if (!redo) q = q.is("voice_extract", null);

    const { data: rows, error } = await q;
    if (error) throw new Error(`Load failed: ${error.message}`);

    log("loaded", { userId, candidates: rows?.length ?? 0, redo });

    const results: Array<Record<string, unknown>> = [];

    for (const row of (rows ?? []) as KbRow[]) {
      const srcChars = (row.content ?? "").length;
      if (srcChars === 0) continue;

      const extract = await extractOne(ANTHROPIC_API_KEY, row);
      if (!extract) {
        results.push({ id: row.id, title: row.title, ok: false, reason: "extraction failed" });
        continue;
      }

      // Guard against the model paraphrasing instead of copying. A real extract is
      // a SUBSET of the source, so it must be shorter. If it comes back longer, it
      // invented text, and storing it would quietly poison the voice corpus.
      if (extract.length > srcChars) {
        results.push({
          id: row.id, title: row.title, ok: false,
          reason: `extract longer than source (${extract.length} > ${srcChars}) — likely paraphrased, not copied`,
        });
        continue;
      }

      const tokens = Math.ceil(extract.length / 2.9);
      const { error: upErr } = await admin
        .from("knowledge_base_entries")
        .update({
          voice_extract: extract,
          voice_extract_tokens: tokens,
          voice_extract_at: new Date().toISOString(),
        })
        .eq("id", row.id)
        .eq("user_id", userId);

      if (upErr) {
        results.push({ id: row.id, title: row.title, ok: false, reason: upErr.message });
        continue;
      }

      results.push({
        id: row.id,
        title: row.title,
        ok: true,
        source_chars: srcChars,
        extract_chars: extract.length,
        kept_pct: Math.round((extract.length / srcChars) * 100),
        extract_tokens: tokens,
      });
      log("extracted", { title: row.title, kept_pct: Math.round((extract.length / srcChars) * 100) });
    }

    const ok = results.filter((r) => r.ok);
    return new Response(
      JSON.stringify({
        success: true,
        processed: results.length,
        succeeded: ok.length,
        failed: results.length - ok.length,
        results,
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    log("ERROR", { message });
    return new Response(JSON.stringify({ success: false, error: message }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
}));
