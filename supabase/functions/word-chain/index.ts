// Word Chain edge function — traces a Greek/Hebrew word through Scripture in
// canonical order, showing 4-6 key occurrences and how meaning develops.
// Uses Anthropic Claude Sonnet 4-6.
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
    extended_definition?: string;
  };
  related_verses?: { verse_id: string; text?: string }[];
  total_occurrences?: number;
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
    const wordHeader = w
      ? `Word being traced: "${w.english}"${w.greek ? ` — ${w.greek} (${w.transliteration ?? ""})` : ""}${w.strongs_number ? ` — Strong's ${w.strongs_number}` : ""}
Lexical meaning: ${w.definition ?? "—"}${w.extended_definition ? ` | ${w.extended_definition}` : ""}`
      : `No specific word selected — choose the most theologically significant word from the verse and trace it.`;

    const occurrencesLine = body.total_occurrences != null
      ? `Total occurrences in Scripture (from interlinear DB): ${body.total_occurrences}`
      : "Total occurrences: estimate based on canonical knowledge.";

    const relatedLine = (body.related_verses ?? []).length
      ? `Sample of verses where this root appears (use as anchors when possible):\n${body.related_verses!.slice(0, 12).map(v => `  • ${v.verse_id}${v.text ? ` — "${v.text}"` : ""}`).join("\n")}`
      : "No related-verse samples provided — pick canonical occurrences from your knowledge.";

    const systemPrompt = `You are an apostolic Bible exegete tracing a single word through Scripture.
Be thorough but concise. Target 600-800 words maximum. No padding or repetition.

You build a canonical-order timeline of how this word's meaning develops across Scripture.
Cover (when applicable): Old Testament foundation → Gospels → Acts → Epistles → Revelation.
Pick 4-6 key occurrences only — the ones that genuinely shift or deepen the meaning.

ONENESS DOCTRINE — NON-NEGOTIABLE:
- Never use "Trinity", "triune", or "three persons" language.
- Always present Jesus Christ as the full manifestation of the Godhead — one God revealed as Father, Son, Holy Ghost.
- Always present Acts 2:38 as the complete salvation pattern.
- Always align with Oneness Pentecostal / Apostolic theology.`;

    const userPrompt = `Originating verse: ${body.verse_reference}
"${body.verse_text}"

${wordHeader}

${occurrencesLine}

${relatedLine}

Build a Word Chain that traces this word canonically through Scripture.

Return ONLY valid JSON with this exact shape:
{
  "word": {
    "english": "",
    "original": "",
    "transliteration": "",
    "strongs_number": "",
    "total_occurrences": 0
  },
  "occurrences": [
    {
      "era": "Old Testament" | "Gospels" | "Acts" | "Epistles" | "Revelation",
      "reference": "Book Chapter:Verse",
      "verse_text_kjv": "",
      "usage_here": "",
      "adds_to_meaning": ""
    }
  ],
  "full_picture": {
    "across_usages": "",
    "theological_significance": "",
    "changes_how_you_read_origin": ""
  }
}

- occurrences: 4-6 entries in canonical order
- usage_here: 1-2 sentences on how the word functions in THIS verse specifically
- adds_to_meaning: 1-2 sentences on what this occurrence adds to the word's full meaning
- full_picture.across_usages: 2-3 sentences summarizing the word's full semantic range
- full_picture.theological_significance: 2-3 sentences on the apostolic doctrinal weight of this word
- full_picture.changes_how_you_read_origin: 1-2 sentences on how this changes how the minister reads the original verse`;

    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "x-api-key": ANTHROPIC_API_KEY,
        "anthropic-version": "2023-06-01",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "claude-sonnet-5-5",
        max_tokens: 5000,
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
    console.error("word-chain error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
}));
