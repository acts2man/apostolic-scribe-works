// Translation Compare edge function — compares KJV against NKJV, ESV, NASB
// for a given verse and analyzes meaningful word differences.
// Uses Anthropic Claude Haiku 4.5 for speed.
import { requireUser } from "../_shared/auth.ts";
import { withCredits } from "../_shared/credits.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface RequestBody {
  verse_reference: string;
  verse_text: string;
  selected_word?: {
    english: string;
    greek?: string;
    transliteration?: string;
    strongs_number?: string;
    definition?: string;
  };
}

Deno.serve(withCredits(corsHeaders, "study_tool", async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  // The gateway accepts the public anon key, so check the caller here (see _shared/auth.ts).
  const caller = await requireUser(req, corsHeaders);
  if (!caller.ok) return caller.response;

  try {
    const ANTHROPIC_API_KEY = Deno.env.get("ANTHROPIC_API_KEY");
    if (!ANTHROPIC_API_KEY) {
      return new Response(JSON.stringify({ error: "Anthropic key not configured" }), {
        status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const body = (await req.json()) as RequestBody;
    if (!body.verse_reference || !body.verse_text) {
      return new Response(JSON.stringify({ error: "verse_reference and verse_text required" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const w = body.selected_word;
    const wordLine = w
      ? `Anchor word: "${w.english}"${w.greek ? ` (${w.greek}${w.transliteration ? `, ${w.transliteration}` : ""}${w.strongs_number ? `, Strong's ${w.strongs_number}` : ""})` : ""}${w.definition ? ` — ${w.definition}` : ""}`
      : "No specific word selected — analyze meaningful word differences across the verse as a whole.";

    const systemPrompt = `You are a careful Bible scholar comparing English translations.
Be thorough but concise. No padding or repetition.

You compare KJV (1611) against NKJV, ESV, and NASB for a single verse, flag meaningful
word differences, and explain which rendering best preserves the original Greek/Hebrew meaning.

Tone: educational and objective. Present analysis without being combative toward other translations.
KJV is the primary text — note its strengths and where modern translations weaken or alter doctrinal weight.

ONENESS DOCTRINE — NON-NEGOTIABLE:
- Never use "Trinity", "triune", or "three persons" language.
- Always present Jesus Christ as the full manifestation of the Godhead — Father, Son, Holy Ghost are one God revealed in three dimensions.
- Always align with Oneness Pentecostal / Apostolic theology when noting doctrinal weight.`;

    const userPrompt = `Verse: ${body.verse_reference}
KJV (1611): "${body.verse_text}"

${wordLine}

Build a translation comparison for this verse.

Return ONLY valid JSON with this exact shape:
{
  "primary": { "label": "King James Version (1611)", "text": "" },
  "comparisons": [
    { "label": "New King James Version (1982)", "abbreviation": "NKJV", "text": "" },
    { "label": "English Standard Version (2001)", "abbreviation": "ESV", "text": "" },
    { "label": "New American Standard Bible (1995)", "abbreviation": "NASB", "text": "" }
  ],
  "word_differences": [
    {
      "kjv_word": "",
      "other_renderings": [ { "translation": "NKJV", "rendering": "" } ],
      "original_word": "",
      "original_transliteration": "",
      "more_accurate": "KJV" | "NKJV" | "ESV" | "NASB" | "—",
      "explanation": "",
      "doctrinal_impact": ""
    }
  ],
  "verdict": {
    "best_preserves_meaning": "",
    "weakens_doctrine": "",
    "why_kjv_preferred": ""
  }
}

- primary.text: the KJV verse text given above (do NOT alter it)
- comparisons: full verse text in each translation, accurately
- word_differences: 2-4 entries — only words where the difference is genuinely meaningful. If none, return [].
- doctrinal_impact: empty string if no doctrinal impact; otherwise 1 sentence on how a translation softens or alters doctrinal meaning
- verdict.best_preserves_meaning: 1-2 sentences naming which translation(s) best preserve the original
- verdict.weakens_doctrine: 1-2 sentences flagging any translation that subtly alters doctrinal content (or empty string)
- verdict.why_kjv_preferred: 1-2 sentences on why KJV remains preferred for this passage`;

    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "x-api-key": ANTHROPIC_API_KEY,
        "anthropic-version": "2023-06-01",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "claude-haiku-5-5",
        max_tokens: 4000,
        system: systemPrompt,
        messages: [{ role: "user", content: userPrompt }],
      }),
    });

    if (!response.ok) {
      const txt = await response.text();
      console.error("Claude error:", response.status, txt);
      if (response.status === 429 || response.status === 529) {
        return new Response(JSON.stringify({ error: "Rate limited by Claude. Please retry shortly." }), {
          status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      return new Response(JSON.stringify({ error: "Claude request failed", detail: txt }), {
        status: 502, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const data = await response.json();
    const text = data.content?.map((b: { type: string; text?: string }) => b.type === "text" ? (b.text ?? "") : "").join("") ?? "";
    if (!text) {
      return new Response(JSON.stringify({ error: "Model returned no structured output" }), {
        status: 502, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    let parsed: any;
    try {
      const clean = text.trim().replace(/^```(?:json)?\s*/, "").replace(/\s*```$/, "");
      parsed = JSON.parse(clean);
    } catch {
      return new Response(JSON.stringify({ error: "Failed to parse model output" }), {
        status: 502, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify(parsed), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("translation-compare error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
}));
