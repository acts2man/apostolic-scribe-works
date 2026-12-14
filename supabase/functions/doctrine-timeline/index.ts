// Doctrine Timeline edge function — traces the doctrine in a verse from its
// OT seed-form through progressive development to NT fulfillment.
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
      : "No specific word selected — anchor the doctrine in the verse as a whole.";

    const systemPrompt = `You are a seasoned apostolic Bible teacher tracing a doctrine through Scripture.
Be thorough but concise. No padding or repetition.

You build a progressive doctrinal timeline showing how a doctrine develops from its
earliest OT seed form, through OT/Gospel development, to its full NT revelation in Acts and the Epistles.

ONENESS DOCTRINE — NON-NEGOTIABLE:
- Never use "Trinity", "triune", or "three persons" language.
- Always present Jesus Christ as the full manifestation of the Godhead — Father, Son, Holy Ghost are one God revealed in three dimensions.
- Always present Acts 2:38 as the complete salvation pattern: repentance + baptism in Jesus Name + Holy Ghost with tongues.
- Always align with Oneness Pentecostal / Apostolic theology.`;

    const userPrompt = `Verse: ${body.verse_reference}
"${body.verse_text}"

${wordLine}

Build a Doctrine Timeline rooted in this verse.

Return ONLY valid JSON with this exact shape:
{
  "doctrine_identified": "",
  "ot_foundation": [
    { "reference": "Book Chapter:Verse", "verse_text_kjv": "", "establishes": "" }
  ],
  "progressive_development": [
    { "reference": "Book Chapter:Verse", "verse_text_kjv": "", "develops": "" }
  ],
  "nt_fulfillment": [
    { "reference": "Book Chapter:Verse", "verse_text_kjv": "", "fulfills": "" }
  ],
  "formation_implication": "",
  "apostolic_significance": ""
}

- doctrine_identified: ONE clear sentence stating the primary doctrine in this verse
- ot_foundation: 2-3 OT passages where the doctrine first appears in seed form
- progressive_development: 2-3 passages showing how it develops through OT → Gospels
- nt_fulfillment: 2-3 NT passages (especially Acts and the Epistles) showing full revelation
- Each verse object: brief KJV text + 1 sentence on what it establishes / develops / fulfills
- formation_implication: 2-3 sentences on what this doctrine practically requires of the believer
- apostolic_significance: 1-2 sentences ONLY if genuinely relevant to Apostolic/Oneness theology — return empty string "" if forcing it`;

    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "x-api-key": ANTHROPIC_API_KEY,
        "anthropic-version": "2023-06-01",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "claude-sonnet-5-5",
        max_tokens: 4500,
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
    console.error("doctrine-timeline error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
}));
