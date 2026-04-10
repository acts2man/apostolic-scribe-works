import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
    const SUPABASE_ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY not configured");

    // Validate auth via RLS — user client will only see their own rows
    const authHeader = req.headers.get("authorization") || "";
    if (!authHeader.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const supabase = createClient(SUPABASE_URL!, SUPABASE_ANON_KEY!, {
      global: { headers: { authorization: authHeader } },
    });

    const { action, topic, voiceProfile } = await req.json();

    // Fetch all KB entries for this user
    const { data: entries, error: dbError } = await supabase
      .from("knowledge_base_entries")
      .select("title, content, tags, scripture_refs, tone")
      .order("created_at", { ascending: false });

    if (dbError) throw dbError;

    if (!entries || entries.length === 0) {
      return new Response(JSON.stringify({
        error: "No entries found. Upload content to your Knowledge Base first.",
      }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    // Build a content digest (limit to ~8000 words to stay within context)
    let wordCount = 0;
    const digest: string[] = [];
    for (const entry of entries) {
      const snippet = entry.content?.slice(0, 3000) || "";
      const words = snippet.split(/\s+/).length;
      if (wordCount + words > 8000) break;
      wordCount += words;
      digest.push(`--- "${entry.title}" ${entry.tone ? `(tone: ${entry.tone})` : ""} ${entry.tags?.length ? `[tags: ${entry.tags.join(", ")}]` : ""} ${entry.scripture_refs?.length ? `[scriptures: ${entry.scripture_refs.join(", ")}]` : ""}\n${snippet}`);
    }

    const contentDigest = digest.join("\n\n");

    if (action === "analyze") {
      const systemPrompt = `You are an expert preaching voice analyst for an Apostolic ministry tool. Your job is to deeply study this preacher's uploaded sermons and extract a comprehensive voice profile that could be used to ghostwrite in their exact voice.

Study their content carefully and extract:
1. Their EXACT speech patterns — how they open sentences, transition between points, build intensity
2. Signature phrases and recurring expressions they use (quote them exactly)
3. How they address the congregation (e.g. "somebody", "if you're in this place", "can I tell you something")
4. Their rhythm — do they use short punchy sentences? Long flowing ones? Repetition for emphasis?
5. How they handle Scripture — do they read it first then explain? Weave it in conversationally?
6. Their emotional arc — how do they build from opening to climax to altar call?
7. Vocabulary patterns — do they use formal theological language or conversational street-level talk?

Return ONLY valid JSON with this structure:
{
  "confidence": <number 0-100>,
  "tones": [{"name": "<tone>", "percentage": <number>}],
  "styleTraits": ["<specific observable trait>", ...],
  "commonThemes": ["<theme>", ...],
  "favoriteScriptures": ["<ref>", ...],
  "structurePattern": "<detailed description of how they build a sermon from open to close>",
  "signaturePhrases": ["<exact phrases they repeat across sermons>", ...],
  "audienceAddress": "<how they talk TO the congregation — direct quotes of their style>",
  "sentenceRhythm": "<short/long/mixed, repetition patterns, how they build intensity>",
  "scriptureStyle": "<how they introduce and use scripture in their flow>",
  "emotionalArc": "<how they move from calm to intense, where the crescendo hits>",
  "vocabularyLevel": "<formal/conversational/mixed — with examples>",
  "summary": "<3-4 sentence summary capturing what makes this preacher's voice DISTINCT from a generic sermon>"
}

Be EXTREMELY specific. Quote actual phrases from their content. Don't generalize — if they say "somebody" a lot, note that. If they use "→" thinking or build with "You don't just... you..." patterns, capture that. The goal is that someone reading this profile could immediately recognize this preacher.`;

      const userPrompt = `Analyze the following ${entries.length} sermon entries and extract this preacher's unique voice DNA:\n\n${contentDigest}`;

      const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${LOVABLE_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "google/gemini-3-flash-preview",
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userPrompt },
          ],
        }),
      });

      if (!response.ok) {
        const t = await response.text();
        console.error("AI error:", response.status, t);
        throw new Error("Failed to analyze voice profile");
      }

      const result = await response.json();
      let profileText = result.choices?.[0]?.message?.content || "";
      // Strip markdown fences
      profileText = profileText.trim();
      if (profileText.startsWith("```")) {
        profileText = profileText.replace(/^```(?:json)?\s*/, "").replace(/\s*```$/, "");
      }

      const profile = JSON.parse(profileText);
      profile.totalEntries = entries.length;
      profile.totalWords = entries.reduce((sum: number, e: any) => sum + (e.content?.split(/\s+/).length || 0), 0);

      return new Response(JSON.stringify(profile), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });

    } else if (action === "preview") {
      if (!topic) throw new Error("Topic is required for preview");

      let profileContext = "";
      if (voiceProfile) {
        profileContext = `

VOICE PROFILE (extracted from this preacher's actual sermons):
- Signature phrases they use: ${voiceProfile.signaturePhrases?.join("; ") || voiceProfile.styleTraits?.join("; ") || "N/A"}
- How they address the congregation: ${voiceProfile.audienceAddress || "N/A"}
- Sentence rhythm: ${voiceProfile.sentenceRhythm || "N/A"}
- How they use Scripture: ${voiceProfile.scriptureStyle || "N/A"}
- Emotional arc: ${voiceProfile.emotionalArc || "N/A"}
- Vocabulary level: ${voiceProfile.vocabularyLevel || "N/A"}
- Structure pattern: ${voiceProfile.structurePattern || "N/A"}
- Tones: ${voiceProfile.tones?.map((t: any) => `${t.name} (${t.percentage}%)`).join(", ") || "N/A"}
- Summary: ${voiceProfile.summary || "N/A"}`;
      }

      const systemPrompt = `You are ghostwriting a sermon excerpt that must sound EXACTLY like this specific preacher — not like a generic AI sermon. You have their actual sermon transcripts below AND a voice profile.

CRITICAL RULES:
- Use their EXACT speech patterns, sentence structures, and vocabulary from the samples
- If they say "somebody" or "can I tell you" or "I'm not just speaking words" — use those kinds of phrases
- Match their rhythm: if they use short punchy lines for emphasis, do that. If they repeat phrases for intensity, do that
- Match their Scripture style: if they read the verse then riff on it conversationally, do that
- This should sound like a TRANSCRIPT of them speaking from the pulpit, not like a written essay
- NO AI-sounding language. No "in conclusion," no "let us consider," no "it is imperative that we"
- Write it as spoken word — the way a real preacher talks, with their specific mannerisms
${profileContext}

Write ONE paragraph (4-6 sentences) on the given topic. Just write it as if this preacher is speaking. No intro, no explanation.`;

      const userPrompt = `Here are actual sermon transcripts from this preacher — study their exact voice, phrases, and rhythm:\n\n${contentDigest}\n\n---\n\nNow write a short sermon excerpt on this topic IN THEIR VOICE (not generic — sound like THEM): "${topic}"`;

      const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${LOVABLE_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "google/gemini-2.5-pro",
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userPrompt },
          ],
        }),
      });

      if (!response.ok) {
        const t = await response.text();
        console.error("AI error:", response.status, t);
        throw new Error("Failed to generate voice preview");
      }

      const result = await response.json();
      const preview = result.choices?.[0]?.message?.content || "";

      return new Response(JSON.stringify({ preview: preview.trim() }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ error: "Invalid action" }), {
      status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

  } catch (e) {
    console.error("Error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
