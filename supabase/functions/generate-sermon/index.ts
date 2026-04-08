import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { action, topic, scripture, context, audience, tone, goal, useVoice, voiceProfile, prompt, section, currentContent } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    let systemPrompt = "";
    let userPrompt = "";

    if (action === "generate") {
      systemPrompt = `You are a sermon development assistant for Apostolic/Pentecostal ministers. You help preachers craft powerful, Spirit-filled messages rooted in sound doctrine.

IMPORTANT: You are a ministry tool — a system that assists preachers. Never refer to yourself as "AI" or suggest you are replacing the preacher. Frame everything as helping the minister develop their message.

You must return valid JSON with this exact structure:
{
  "titles": ["title1", "title2", "title3"],
  "bigIdea": "central burden statement",
  "hook": "opening hook paragraph",
  "points": [
    {
      "title": "Point title",
      "sub": "Subpoint explanation",
      "scripture": "Scripture reference",
      "supportingScriptures": ["Ref 1", "Ref 2"]
    }
  ],
  "illustrations": ["illustration 1", "illustration 2"],
  "application": "application paragraph",
  "closing": "closing and altar call direction",
  "apostolicInsight": {
    "doctrinalConnections": ["connection to Apostolic doctrine 1", "connection 2"],
    "emphasisPoints": ["key emphasis 1", "key emphasis 2"],
    "preachingDirection": "suggested Apostolic direction for this message"
  }
}`;

      const voiceInstruction = useVoice && voiceProfile
        ? `\n\nADAPT the sermon to match this preacher's voice profile:
- Dominant tones: ${voiceProfile.tones?.map((t: any) => `${t.name} (${t.percentage}%)`).join(", ")}
- Style traits: ${voiceProfile.styleTraits?.join(", ")}
- Common themes: ${voiceProfile.commonThemes?.join(", ")}
- Favorite scriptures: ${voiceProfile.favoriteScriptures?.join(", ")}
- Voice summary: ${voiceProfile.summary}

Make the output feel like this preacher wrote it — match their cadence, structure preference, and spiritual emphasis.`
        : "";

      userPrompt = `Generate a structured sermon with these parameters:
- Topic: ${topic || "Not specified"}
- Scripture: ${scripture || "Not specified"}
- Additional context: ${context || "None"}
- Audience: ${audience || "General"}
- Tone: ${tone || "Teaching"}
- Message Goal: ${goal || "Build Faith"}
${voiceInstruction}

Generate 3 title ideas, a central burden, opening hook, 3-4 main points with subpoints and supporting scriptures, 2 illustrations, an application section, a closing/altar call direction, and an "apostolicInsight" section with doctrinal connections, emphasis points, and a suggested preaching direction rooted in Apostolic theology.

Return ONLY valid JSON, no markdown formatting.`;

    } else if (action === "quick-generate") {
      systemPrompt = `You are a sermon development assistant for Apostolic/Pentecostal ministers. Return a complete structured sermon as valid JSON with this structure:
{
  "titles": ["title1", "title2", "title3"],
  "bigIdea": "central burden",
  "hook": "opening hook",
  "points": [{"title": "...", "sub": "...", "scripture": "...", "supportingScriptures": ["..."]}],
  "illustrations": ["..."],
  "application": "...",
  "closing": "...",
  "apostolicInsight": {
    "doctrinalConnections": ["..."],
    "emphasisPoints": ["..."],
    "preachingDirection": "..."
  }
}

Never refer to yourself as AI. You are a ministry assistant system.`;

      userPrompt = `Generate a full structured sermon from this idea: "${prompt}"

Return ONLY valid JSON, no markdown.`;

    } else if (action === "enhance") {
      systemPrompt = `You are a sermon enhancement assistant for Apostolic/Pentecostal ministers. You refine and improve sermon content. Never refer to yourself as AI. Return ONLY the enhanced text, no JSON wrapping or markdown.`;

      const enhanceMap: Record<string, string> = {
        "revelatory": "Make this more revelatory — add deeper spiritual insight, prophetic depth, and fresh revelation that will stir the hearts of believers.",
        "transitions": "Strengthen the transitions between sections — make the flow smoother and more compelling, building momentum throughout.",
        "depth": "Add more theological depth — include additional scripture cross-references, doctrinal connections, and layers of meaning.",
        "evangelistic": "Make this more evangelistic — increase the urgency, add a clearer gospel presentation, and strengthen the call to respond.",
        "clarity": "Simplify for clarity — make the language more accessible, the structure clearer, and the application more direct without losing spiritual power.",
      };

      userPrompt = `${enhanceMap[section] || "Enhance this content."}\n\nOriginal content:\n${currentContent}`;

    } else if (action === "apostolic-insight") {
      systemPrompt = `You are a doctrinal assistant for Apostolic/Pentecostal ministers. You provide Apostolic interpretation, doctrinal themes, supporting scriptures, and preaching angles. Never refer to yourself as AI. You are a ministry study system.

Return valid JSON with this structure:
{
  "topic": "...",
  "apostolicInterpretation": "...",
  "doctrinalThemes": ["Oneness", "Salvation (Acts 2:38)", ...],
  "supportingScriptures": [{"reference": "...", "connection": "..."}],
  "preachingAngles": ["..."],
  "relatedResources": ["..."]
}

Use Apostolic/Oneness Pentecostal theological perspective. Focus on Acts 2:38 salvation, Oneness of God, holiness, and Spirit-filled living.`;

      userPrompt = `Provide Apostolic doctrinal insight for: "${prompt}"

Return ONLY valid JSON, no markdown.`;

    } else if (action === "generate-topics") {
      systemPrompt = `You are a sermon topic generator for Apostolic/Pentecostal ministers. Generate sermon ideas as valid JSON array. Never refer to yourself as AI.

Return this format:
[
  {"title": "...", "direction": "...", "scripture": "..."},
  ...
]`;

      userPrompt = `Generate 7 sermon topic ideas related to: "${prompt}"

Each should have a compelling title, a brief direction/angle, and a suggested anchor scripture. Return ONLY valid JSON array.`;
    }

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
        stream: true,
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "The system is processing many requests. Please wait a moment and try again." }), {
          status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "Usage limit reached. Please add credits in Settings → Workspace → Usage." }), {
          status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const t = await response.text();
      console.error("Gateway error:", response.status, t);
      return new Response(JSON.stringify({ error: "Failed to generate sermon content." }), {
        status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(response.body, {
      headers: { ...corsHeaders, "Content-Type": "text/event-stream" },
    });
  } catch (e) {
    console.error("Error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
