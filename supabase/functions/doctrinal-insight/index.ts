// Doctrinal Insight edge function — generates theological commentary, doctrinal meaning,
// preaching points, and topical chains for an interlinear word study.
// Uses OpenAI directly per user preference.

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface RelatedVerse {
  verse_id: string;
  text?: string;
}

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
  related_verses?: RelatedVerse[];
  cross_references?: string[];
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const OPENAI_API_KEY = Deno.env.get("OPENAI_API_KEY");
    if (!OPENAI_API_KEY) {
      return new Response(JSON.stringify({ error: "OpenAI key not configured" }), {
        status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const body = (await req.json()) as RequestBody;
    if (!body.verse_reference || !body.verse_text) {
      return new Response(JSON.stringify({ error: "verse_reference and verse_text required" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const word = body.selected_word;
    const wordLine = word
      ? `Selected word: "${word.english}"${word.greek ? ` (${word.greek}, ${word.transliteration ?? ""}, Strong's ${word.strongs_number ?? ""})` : ""}\nLexical meaning: ${word.definition ?? ""}${word.extended_definition ? ` — ${word.extended_definition}` : ""}`
      : "No specific word selected — give insight on the verse as a whole.";

    const relatedLine = (body.related_verses ?? []).length
      ? `Other verses where this same Greek/Hebrew root appears:\n${body.related_verses!.map(v => `  • ${v.verse_id}${v.text ? ` — "${v.text}"` : ""}`).join("\n")}`
      : "No related verses provided.";

    const xrefLine = (body.cross_references ?? []).length
      ? `Cross references already linked: ${body.cross_references!.join(", ")}`
      : "No cross references provided.";

    const systemPrompt = `You are a seasoned apostolic Bible teacher and exegete.
You write with conviction, scriptural depth, and pastoral clarity — never generic, never wishy-washy.
You ground every insight in the text and the original-language meaning when given.
You write for a minister preparing to teach or preach.
Output strictly through the provided tool — never plain prose.

TOPICAL CHAIN STANDARDS — non-negotiable:
- NEVER return one-word or shallow themes ("Faith", "Love", "Hope", "Salvation"). Each theme must be a specific, doctrinal or transformational statement (e.g., "The Power of the Gospel Unto Salvation", "Righteousness Revealed Through Faith", "From Shame to Boldness in Christ").
- Each chain must have 3–5 scriptures that show clear PROGRESSION — promise → fulfillment, problem → answer, shadow → substance, or doctrine built across covenants. Never a random pile of verses.
- Every scripture must genuinely support the stated theme. No filler. No "see also" verses that only loosely relate.
- Chains must be preachable immediately — a minister should be able to build a sermon from any one of them without further research.
- Prefer chains that move the hearer (transformation, identity, authority, kingdom, covenant, Spirit, gospel) over abstract topical study.`;

    const userPrompt = `Verse: ${body.verse_reference}
"${body.verse_text}"

${wordLine}

${relatedLine}

${xrefLine}

Generate a deep, ministry-grade study payload for this verse and word.`;

    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${OPENAI_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
        tools: [{
          type: "function",
          function: {
            name: "deliver_study",
            description: "Return doctrinal insight, theological meaning, preaching points, and topical chains.",
            parameters: {
              type: "object",
              properties: {
                doctrinal_insight: {
                  type: "string",
                  description: "2–4 paragraph doctrinal explanation of what this verse and word reveal. Anchored in the text.",
                },
                theological_meaning: {
                  type: "string",
                  description: "1–2 paragraph explanation of the broader theological significance and how this connects to the redemptive arc of scripture.",
                },
                preaching_points: {
                  type: "array",
                  description: "3–5 sharp, preachable points a minister could build a message around. Each point is one declarative sentence followed by a one-sentence explanation.",
                  items: { type: "string" },
                  minItems: 3,
                  maxItems: 5,
                },
                topical_chains: {
                  type: "array",
                  description: "3–5 strong, preachable topical chains drawn from this verse, its cross references, and (if given) the selected word's lexical meaning. Each chain must obey the TOPICAL CHAIN STANDARDS in the system prompt.",
                  items: {
                    type: "object",
                    properties: {
                      theme: { type: "string", description: "A specific, doctrinal or transformational statement — never a single abstract noun. Example: 'The Power of the Gospel Unto Salvation' (good), 'Faith' (bad)." },
                      summary: { type: "string", description: "1–2 sentences describing the spiritual progression this chain traces and why it matters for preaching." },
                      scriptures: {
                        type: "array",
                        description: "3–5 scripture references arranged in deliberate progression (promise → fulfillment, problem → answer, shadow → substance, etc.). Each must directly support the theme.",
                        items: { type: "string", description: "Scripture reference like 'Romans 5:1'" },
                        minItems: 3,
                        maxItems: 5,
                      },
                      progression_note: {
                        type: "string",
                        description: "One sentence explaining the logical or redemptive progression between the listed scriptures.",
                      },
                    },
                    required: ["theme", "summary", "scriptures", "progression_note"],
                    additionalProperties: false,
                  },
                  minItems: 3,
                  maxItems: 5,
                },
                commentary: {
                  type: "string",
                  description: "1–2 paragraph verse-level commentary explaining the historical, literary, and pastoral context.",
                },
              },
              required: ["doctrinal_insight", "theological_meaning", "preaching_points", "topical_chains", "commentary"],
              additionalProperties: false,
            },
          },
        }],
        tool_choice: { type: "function", function: { name: "deliver_study" } },
        temperature: 0.7,
      }),
    });

    if (!response.ok) {
      const txt = await response.text();
      console.error("OpenAI error:", response.status, txt);
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limited by OpenAI. Please retry shortly." }), {
          status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      return new Response(JSON.stringify({ error: "OpenAI request failed", detail: txt }), {
        status: 502, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const data = await response.json();
    const toolCall = data.choices?.[0]?.message?.tool_calls?.[0];
    if (!toolCall?.function?.arguments) {
      return new Response(JSON.stringify({ error: "Model returned no structured output" }), {
        status: 502, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    let parsed: any;
    try {
      parsed = JSON.parse(toolCall.function.arguments);
    } catch {
      return new Response(JSON.stringify({ error: "Failed to parse model output" }), {
        status: 502, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify(parsed), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("doctrinal-insight error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
