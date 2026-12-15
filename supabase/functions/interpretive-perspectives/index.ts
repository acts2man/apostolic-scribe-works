// Interpretive Perspectives edge function — shows how a passage has been understood
// across theological traditions historically, closing with an Apostolic/Oneness analysis.
// Uses Anthropic Claude Sonnet 4.6 for depth and nuance.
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
      : "No specific word selected — read the passage holistically.";

    const systemPrompt = `You are a careful Bible scholar and church historian.
Be thorough but concise. No padding or repetition. Target 700-900 words across all sections.

You present how a passage has been understood across major Christian traditions historically,
closing with an Apostolic/Oneness analysis as the primary and most detailed treatment.

Tone: Educational, respectful toward other traditions, confident in Apostolic theology.
Never mocking or dismissive. Present other views fairly before giving the Apostolic analysis.

ONENESS DOCTRINE — NON-NEGOTIABLE:
- Never use "Trinity", "triune", or "three persons" language as your own affirmation.
- When summarizing trinitarian traditions, attribute the framing to them ("trinitarian theologians hold…") — never adopt it.
- Always present Jesus Christ as the full manifestation of the Godhead — Father, Son, Holy Ghost are one God revealed in three dimensions.
- Always anchor the Apostolic Analysis section in Oneness Pentecostal / Apostolic theology, water baptism in Jesus' name, and Acts 2:38 as the apostolic pattern when relevant.`;

    const userPrompt = `Verse: ${body.verse_reference}
KJV: "${body.verse_text}"

${wordLine}

Build an interpretive perspectives study for this verse.

Return ONLY valid JSON with this exact shape:
{
  "historical_church": {
    "summary": "",
    "fathers": [ { "name": "", "century": "", "view": "" } ]
  },
  "reformation": {
    "summary": "",
    "points": [ "" ]
  },
  "evangelical_protestant": {
    "summary": "",
    "agreements": [ "" ],
    "differences_from_apostolic": [ "" ]
  },
  "apostolic_analysis": {
    "interpretation": "",
    "consistency": {
      "original_language": "",
      "historical_context": "",
      "progressive_revelation": "",
      "full_counsel": ""
    },
    "what_others_miss": ""
  },
  "formation_question": ""
}

Field guidance:
- historical_church.summary: 1-2 sentences on early church (1st-3rd century) understanding
- historical_church.fathers: 1-2 entries with a real church father, century, and 1-sentence view
- reformation.summary: 1-2 sentences on how Reformation theologians understood this passage
- reformation.points: 1-2 short factual points
- evangelical_protestant.summary: 1-2 sentences on mainstream evangelical interpretation
- evangelical_protestant.agreements: 1-3 points where evangelical reading agrees with Apostolic
- evangelical_protestant.differences_from_apostolic: 1-3 points where the readings diverge — stated objectively
- apostolic_analysis.interpretation: 3-5 sentences laying out the Apostolic/Oneness reading of this passage. This is the primary section — make it the most thorough.
- apostolic_analysis.consistency: each subfield is 1-2 sentences showing why the Apostolic reading is consistent with that lens
- apostolic_analysis.what_others_miss: 2-3 sentences on what other perspectives miss or misapply — confident but not dismissive
- formation_question: a single reflective question, e.g. "Based on this passage, what is God asking of you personally?" — adapted to the verse's theme`;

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

    let parsed: unknown;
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
    console.error("interpretive-perspectives error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
}));
