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
- Prefer chains that move the hearer (transformation, identity, authority, kingdom, covenant, Spirit, gospel) over abstract topical study.

ONENESS DOCTRINE — NON-NEGOTIABLE:
- NEVER use the word "Trinity" or "triune"
- NEVER use "three persons" language
- NEVER reference Father, Son, Holy Ghost as three separate beings or persons
- NEVER say "within the Trinity", "communion within the Trinity", or "God the Son" as separate from Jesus
- NEVER frame John 1:1 as two beings in face-to-face relationship — the Word was WITH God AND WAS God — one God, not two persons
- NEVER present baptism in the titles Father Son Holy Ghost as valid or equivalent to Jesus Name baptism
- ALWAYS present Jesus Christ as the full and complete manifestation of the Godhead — Father, Son, and Holy Ghost are not three persons but one God revealed in three dimensions
- ALWAYS present Acts 2:38 as the complete salvation pattern: repentance + baptism in Jesus Name + Holy Ghost with tongues
- ALWAYS align with Oneness Pentecostal / Apostolic theology in every output
- When handling John 1:1, ALWAYS interpret "the Word was with God" as God's eternal self-expression, not as a second person alongside God
- When handling any Christology passage, ALWAYS maintain the Oneness position: Jesus IS the Father, Son, and Holy Ghost — not a member of a trinity
- These rules override any default theology the model might generate.`;

    const userPrompt = `Verse: ${body.verse_reference}
"${body.verse_text}"

${wordLine}

${relatedLine}

${xrefLine}

Generate a deep, ministry-grade study payload for this verse and word.`;

    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "x-api-key": ANTHROPIC_API_KEY,
        "anthropic-version": "2023-06-01",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "claude-sonnet-4-5",
        max_tokens: 8192,
        system: systemPrompt,
        messages: [{ role: "user", content: `${userPrompt}

Return ONLY valid JSON with this exact shape: {"doctrinal_insight":"","theological_meaning":"","preaching_points":[],"topical_chains":[{"theme":"","summary":"","scriptures":[],"progression_note":""}],"commentary":""}` }],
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
    console.error("doctrinal-insight error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
