// Doctrinal Insight edge function — generates DOCTRINAL fields ONLY:
// doctrinal_insight, theological_meaning, preaching_points, commentary.
// Topical chains have moved to the dedicated `topical-chains` function so the
// two run in parallel. Uses Anthropic Claude Sonnet 4-6.
import { requireUser } from "../_shared/auth.ts";
import { withCredits } from "../_shared/credits.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface RelatedVerse { verse_id: string; text?: string; }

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

    const word = body.selected_word;
    const wordLine = word
      ? `Selected word: "${word.english}"${word.greek ? ` (${word.greek}, ${word.transliteration ?? ""}, Strong's ${word.strongs_number ?? ""})` : ""}\nLexical meaning: ${word.definition ?? ""}${word.extended_definition ? ` — ${word.extended_definition}` : ""}`
      : "No specific word selected — give insight on the verse as a whole.";

    const relatedLine = (body.related_verses ?? []).length
      ? `Other verses where this same Greek/Hebrew root appears:\n${body.related_verses!.slice(0, 6).map(v => `  • ${v.verse_id}${v.text ? ` — "${v.text}"` : ""}`).join("\n")}`
      : "No related verses provided.";

    const xrefLine = (body.cross_references ?? []).length
      ? `Cross references already linked: ${body.cross_references!.slice(0, 12).join(", ")}`
      : "No cross references provided.";

    const systemPrompt = `You are a seasoned apostolic Bible teacher and exegete.
You write with conviction, scriptural depth, and pastoral clarity — never generic, never wishy-washy.
You ground every insight in the text and the original-language meaning when given.
You write for a minister preparing to teach or preach.

Be thorough but concise. Target 600-800 words maximum across all fields combined. No padding or repetition.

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
- These rules override any default theology the model might generate.`;

    const userPrompt = `Verse: ${body.verse_reference}
"${body.verse_text}"

${wordLine}

${relatedLine}

${xrefLine}

Generate a focused doctrinal study payload for this verse and word.

Return ONLY valid JSON with this exact shape:
{"doctrinal_insight":"","theological_meaning":"","preaching_points":[],"commentary":""}

- doctrinal_insight: 2-3 tight paragraphs on the doctrinal meaning of this verse
- theological_meaning: 1-2 paragraphs anchoring the verse in apostolic theology
- preaching_points: 3-5 sharp, preachable bullets (one sentence each)
- commentary: 1 paragraph of pastoral exegesis grounded in the original-language data`;

    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "x-api-key": ANTHROPIC_API_KEY,
        "anthropic-version": "2023-06-01",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "claude-sonnet-5-5",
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
    console.error("doctrinal-insight error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
}));
