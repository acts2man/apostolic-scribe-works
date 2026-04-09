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

    const { action, topic } = await req.json();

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
      const systemPrompt = `You are a preaching voice analyst for an Apostolic ministry tool. Analyze the preacher's uploaded content and extract a detailed voice profile.

Return ONLY valid JSON with this structure:
{
  "confidence": <number 0-100 based on how much content you have to work with>,
  "tones": [{"name": "<tone>", "percentage": <number>}],
  "styleTraits": ["<trait1>", "<trait2>", ...],
  "commonThemes": ["<theme1>", "<theme2>", ...],
  "favoriteScriptures": ["<ref1>", "<ref2>", ...],
  "structurePattern": "<description of how they typically structure messages>",
  "summary": "<2-3 sentence summary of this preacher's unique voice, cadence, and approach>"
}

Base your analysis on the actual content provided. Be specific and honest — don't make up traits that aren't evident in the content. If there's limited content, reflect that in a lower confidence score.`;

      const userPrompt = `Analyze the following ${entries.length} entries from this preacher's Knowledge Base and extract their unique voice profile:\n\n${contentDigest}`;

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

      const { voiceProfile } = await req.json().catch(() => ({}));

      let profileContext = "";
      if (voiceProfile) {
        profileContext = `\n\nVOICE PROFILE (from prior analysis of this preacher's content):
- Tones: ${voiceProfile.tones?.map((t: any) => `${t.name} (${t.percentage}%)`).join(", ") || "N/A"}
- Style traits: ${voiceProfile.styleTraits?.join(", ") || "N/A"}
- Common themes: ${voiceProfile.commonThemes?.join(", ") || "N/A"}
- Favorite scriptures: ${voiceProfile.favoriteScriptures?.join(", ") || "N/A"}
- Structure pattern: ${voiceProfile.structurePattern || "N/A"}
- Summary: ${voiceProfile.summary || "N/A"}`;
      }

      const systemPrompt = `You are writing a short sermon sample paragraph in this preacher's exact voice and style. You have both their raw content AND a structured voice profile extracted from that content. Match their cadence, word choices, sentence structure, spiritual emphasis, and flow precisely. Write as if this preacher is speaking from their own pulpit.${profileContext}

Write exactly ONE paragraph (4-6 sentences) on the given topic. Do NOT explain what you're doing — just write the paragraph as if the preacher wrote it.`;

      const userPrompt = `Here is the preacher's content for voice reference:\n\n${contentDigest}\n\n---\n\nNow write a short sample paragraph on this topic in their voice: "${topic}"`;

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
