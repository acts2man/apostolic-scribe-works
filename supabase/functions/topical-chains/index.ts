// Topical Chains edge function — generates 3-5 doctrinal topical chains for a
// verse / selected word. Uses Anthropic Claude Haiku 4.5 for speed.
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
      : "No specific word selected — anchor chains in the verse as a whole.";

    const systemPrompt = `You are an apostolic Bible teacher building topical scripture chains.
Be thorough but concise. Target 600-800 words maximum. No padding or repetition.

TOPICAL CHAIN STANDARDS — non-negotiable:
- NEVER return one-word or shallow themes ("Faith", "Love", "Hope", "Salvation"). Each theme must be a specific, doctrinal or transformational statement (e.g., "The Power of the Gospel Unto Salvation", "Righteousness Revealed Through Faith", "From Shame to Boldness in Christ").
- Each chain must have 3-5 scriptures that show clear PROGRESSION — promise → fulfillment, problem → answer, shadow → substance, or doctrine built across covenants. Never a random pile of verses.
- Every scripture must genuinely support the stated theme. No filler.
- Chains must be preachable immediately — a minister should be able to build a sermon from any one of them without further research.
- Prefer chains that move the hearer (transformation, identity, authority, kingdom, covenant, Spirit, gospel) over abstract topical study.

ONENESS DOCTRINE — NON-NEGOTIABLE:
- Never use "Trinity", "triune", or "three persons" language.
- Always present Jesus Christ as the full manifestation of the Godhead — Father, Son, Holy Ghost are one God revealed in three dimensions.
- Always present Acts 2:38 as the complete salvation pattern: repentance + baptism in Jesus Name + Holy Ghost with tongues.
- Always align with Oneness Pentecostal / Apostolic theology.`;

    const userPrompt = `Verse: ${body.verse_reference}
"${body.verse_text}"

${wordLine}

Build 3-5 topical chains rooted in this verse / word.

Return ONLY valid JSON with this exact shape:
{"topical_chains":[{"theme":"","summary":"","scriptures":[],"progression_note":""}]}

- theme: full doctrinal/transformational statement (not one word)
- summary: 1-2 sentences explaining the chain
- scriptures: 3-5 verse refs in canonical or progression order
- progression_note: 1 sentence on how the verses build on each other`;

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
    console.error("topical-chains error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
}));
