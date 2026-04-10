import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

// ═══════════════════════════════════════════
// CONTEXT INTERPRETER LAYER
// The critical middle layer between embeddings retrieval and generation.
// Raw content NEVER passes to generation — only structured summaries.
// ═══════════════════════════════════════════

interface RetrievedItem {
  id: string;
  content: string;
  title?: string;
  similarity: number;
  source_table: string;
  category?: string;
  tags?: string[];
  scripture_refs?: string[];
  tone?: string;
  // Check-in specific
  battle_category?: string;
  emotion_tags?: string[];
  trigger_tags?: string[];
  feeling?: string;
  self_reported_victory?: boolean;
  created_at?: string;
}

interface ContextSummary {
  theme_summary: string;
  tone_summary: string;
  pattern_summary: string;
  emphasis_points: string[];
  user_specific_patterns: string[];
  scripture_themes: string[];
  influence_items: {
    id: string;
    source_table: string;
    category: string; // structure | tone | theme | pattern | scripture
    weight: string; // strong | moderate | weak
    insight: string;
  }[];
  conflict_resolution: string;
  pattern_frequency?: {
    pattern: string;
    count: number;
    first_seen: string;
    last_seen: string;
  }[];
}

async function callAI(apiKey: string, systemPrompt: string, userPrompt: string): Promise<string> {
  const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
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
    if (response.status === 429) throw new Error("Rate limited — please try again");
    if (response.status === 402) throw new Error("Usage limit reached");
    throw new Error("AI call failed");
  }

  const result = await response.json();
  let text = result.choices?.[0]?.message?.content || "";
  text = text.trim();
  if (text.startsWith("```")) {
    text = text.replace(/^```(?:json)?\s*/, "").replace(/\s*```$/, "");
  }
  return text;
}

async function generateEmbedding(apiKey: string, text: string): Promise<number[]> {
  const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "google/gemini-2.5-flash-lite",
      messages: [
        {
          role: "system",
          content: "You are an embedding generator. Given text, produce a semantic embedding vector of exactly 768 floating point numbers between -1 and 1. Return ONLY a JSON array of 768 numbers."
        },
        { role: "user", content: `Generate embedding for:\n\n${text.slice(0, 4000)}` }
      ],
    }),
  });

  if (!response.ok) throw new Error("Embedding generation failed");
  const result = await response.json();
  let t = result.choices?.[0]?.message?.content || "";
  t = t.trim();
  if (t.startsWith("```")) t = t.replace(/^```(?:json)?\s*/, "").replace(/\s*```$/, "");
  return JSON.parse(t);
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) throw new Error("Missing authorization");

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const apiKey = Deno.env.get("LOVABLE_API_KEY")!;

    const supabase = createClient(supabaseUrl, supabaseKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) throw new Error("Unauthorized");

    const body = await req.json();
    const { action } = body;

    // ═══════════════════════════════════════════
    // ACTION: interpret-for-sermon
    // Retrieves and interprets context for sermon generation
    // ═══════════════════════════════════════════
    if (action === "interpret-for-sermon") {
      const { topic, scripture, context: sermonContext } = body;
      const queryText = [topic, scripture, sermonContext].filter(Boolean).join(". ");

      if (!queryText.trim()) {
        return new Response(JSON.stringify({ context_summary: null }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      // Generate embedding for the query
      console.log("Generating query embedding for sermon context...");
      const queryEmbedding = await generateEmbedding(apiKey, queryText);

      // Semantic search on preaching KB (max 5 results)
      const { data: kbMatches, error: kbErr } = await supabase.rpc("match_knowledge_base", {
        query_embedding: JSON.stringify(queryEmbedding),
        match_threshold: 0.25,
        match_count: 5,
        p_user_id: user.id,
      });

      if (kbErr) console.error("KB match error:", kbErr);

      const retrievedItems: RetrievedItem[] = (kbMatches || []).map((m: any) => ({
        id: m.id,
        content: (m.content || "").slice(0, 2000),
        title: m.title,
        similarity: m.similarity,
        source_table: "knowledge_base_entries",
        tags: m.tags,
        scripture_refs: m.scripture_refs,
        tone: m.tone,
      }));

      if (retrievedItems.length === 0) {
        console.log("No semantic matches found — returning null context");
        return new Response(JSON.stringify({ context_summary: null }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      // ═══ CONTEXT INTERPRETER: Convert raw to structured summary ═══
      const interpreterPrompt = `You are the Context Interpreter — a critical layer between memory retrieval and content generation.

YOUR RULES:
1. NEVER pass raw content through. Convert everything to structured insights.
2. NO direct phrases, quotes, or paragraph blocks from retrieved content.
3. Extract PATTERNS, THEMES, TONE, EMPHASIS — not words.
4. Limit to the most relevant insights only.
5. Tag each insight by category: structure, tone, theme, pattern, or scripture.
6. Assign influence weight: strong (directly relevant), moderate (related), weak (tangential).
7. If items conflict, choose the dominant theme and note the conflict.
8. Section-level influence: each section of a sermon should use max 1-2 contextual influences.

RETRIEVED ITEMS (from preacher's own sermon library):
${retrievedItems.map((item, i) => `
[${i + 1}] "${item.title}" (similarity: ${(item.similarity * 100).toFixed(0)}%)
Tags: ${(item.tags || []).join(", ") || "none"}
Scripture: ${(item.scripture_refs || []).join(", ") || "none"}
Tone: ${item.tone || "unknown"}
Content preview: ${item.content.slice(0, 800)}
`).join("\n")}

QUERY CONTEXT: ${queryText}

Return ONLY valid JSON:
{
  "theme_summary": "What this preacher's content reveals about how they think about this topic (2-3 sentences of INSIGHT, not content)",
  "tone_summary": "The emotional and rhetorical approach this preacher takes with this type of content (1-2 sentences)",
  "pattern_summary": "Structural or developmental patterns observed — how they build toward ideas (1-2 sentences)",
  "emphasis_points": ["key emphasis 1", "key emphasis 2", "key emphasis 3"],
  "scripture_themes": ["scripture theme 1", "scripture theme 2"],
  "influence_items": [
    {
      "id": "source record id",
      "source_table": "knowledge_base_entries",
      "category": "theme|tone|structure|pattern|scripture",
      "weight": "strong|moderate|weak",
      "insight": "One sentence of what this item reveals about the preacher's approach (NOT raw content)"
    }
  ],
  "conflict_resolution": "If themes conflict, which dominant direction to take and why (or 'No conflicts')"
}`;

      const interpreted = await callAI(apiKey, interpreterPrompt, "Interpret the retrieved context into a structured summary. Return ONLY valid JSON.");

      let contextSummary: ContextSummary;
      try {
        contextSummary = JSON.parse(interpreted);
      } catch {
        console.error("Failed to parse interpreter output:", interpreted.slice(0, 300));
        return new Response(JSON.stringify({ context_summary: null }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      return new Response(JSON.stringify({ context_summary: contextSummary }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // ═══════════════════════════════════════════
    // ACTION: interpret-for-victory
    // Retrieves and interprets context for Victory Assistant
    // ═══════════════════════════════════════════
    if (action === "interpret-for-victory") {
      const { input, battleCategory } = body;
      if (!input) throw new Error("input required");

      console.log("Generating query embedding for victory context...");
      const queryEmbedding = await generateEmbedding(apiKey, input);

      // Search BOTH victory KB and check-in history in parallel
      const [victoryKBResult, checkinResult] = await Promise.all([
        supabase.rpc("match_victory_knowledge_base", {
          query_embedding: JSON.stringify(queryEmbedding),
          match_threshold: 0.25,
          match_count: 5,
          p_user_id: user.id,
        }),
        supabase.rpc("match_victory_checkins", {
          query_embedding: JSON.stringify(queryEmbedding),
          match_threshold: 0.2,
          match_count: 5,
          p_user_id: user.id,
        }),
      ]);

      const victoryKBMatches = victoryKBResult.data || [];
      const checkinMatches = checkinResult.data || [];

      const allItems: RetrievedItem[] = [
        ...victoryKBMatches.map((m: any) => ({
          id: m.id,
          content: (m.content || "").slice(0, 1500),
          title: m.title,
          similarity: m.similarity,
          source_table: "victory_knowledge_base",
          category: m.category,
          tags: m.tags,
        })),
        ...checkinMatches.map((m: any) => ({
          id: m.id,
          content: (m.freeform_text || "").slice(0, 800),
          similarity: m.similarity,
          source_table: "victory_checkins",
          battle_category: m.battle_category,
          emotion_tags: m.emotion_tags,
          trigger_tags: m.trigger_tags,
          feeling: m.feeling,
          self_reported_victory: m.self_reported_victory,
          created_at: m.created_at,
        })),
      ];

      if (allItems.length === 0) {
        return new Response(JSON.stringify({ context_summary: null, pattern_frequency: [] }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      // Detect pattern frequency from check-ins
      const emotionCounts: Record<string, number> = {};
      const triggerCounts: Record<string, number> = {};
      const categoryCounts: Record<string, number> = {};
      for (const item of checkinMatches) {
        if (item.battle_category) categoryCounts[item.battle_category] = (categoryCounts[item.battle_category] || 0) + 1;
        for (const e of (item.emotion_tags || [])) emotionCounts[e] = (emotionCounts[e] || 0) + 1;
        for (const t of (item.trigger_tags || [])) triggerCounts[t] = (triggerCounts[t] || 0) + 1;
      }

      const patternFrequency = [
        ...Object.entries(categoryCounts).map(([p, c]) => ({ pattern: `Battle: ${p}`, count: c })),
        ...Object.entries(emotionCounts).filter(([_, c]) => c >= 2).map(([p, c]) => ({ pattern: `Emotion: ${p}`, count: c })),
        ...Object.entries(triggerCounts).filter(([_, c]) => c >= 2).map(([p, c]) => ({ pattern: `Trigger: ${p}`, count: c })),
      ].sort((a, b) => b.count - a.count);

      // ═══ CONTEXT INTERPRETER for Victory ═══
      const interpreterPrompt = `You are the Context Interpreter for a spiritual Victory Assistant.

YOUR RULES:
1. NEVER pass raw content through. Convert to structured insights about THIS PERSON.
2. Extract PATTERNS — emotional patterns, trigger patterns, battle patterns, growth patterns.
3. Identify what scripture themes would be most relevant based on their history.
4. Note the person's tone/approach — how they talk about their struggles.
5. If patterns repeat, flag them as significant with the count.
6. NO direct quotes from their entries. Only INSIGHTS about what the entries reveal.
7. Assign influence weight: strong (directly relevant to current input), moderate (related pattern), weak (background context).

RETRIEVED PERSONAL CONTEXT:
${allItems.map((item, i) => {
  if (item.source_table === "victory_knowledge_base") {
    return `[${i + 1}] LIFE CONTEXT — "${item.title}" (${item.category}, similarity: ${(item.similarity * 100).toFixed(0)}%)
Content: ${item.content.slice(0, 600)}`;
  } else {
    return `[${i + 1}] PAST CHECK-IN (${item.created_at || "unknown date"}, similarity: ${(item.similarity * 100).toFixed(0)}%)
Category: ${item.battle_category || "unspecified"}, Feeling: ${item.feeling || "?"}, Emotions: [${(item.emotion_tags || []).join(",")}], Triggers: [${(item.trigger_tags || []).join(",")}]${item.self_reported_victory ? " ✓ VICTORY" : ""}
Text: ${item.content.slice(0, 400)}`;
  }
}).join("\n\n")}

PATTERN FREQUENCY DATA:
${patternFrequency.length > 0 ? patternFrequency.map(p => `- ${p.pattern}: appeared ${p.count} times`).join("\n") : "No recurring patterns detected yet"}

CURRENT INPUT: "${input}"${battleCategory ? ` (Category: ${battleCategory})` : ""}

Return ONLY valid JSON:
{
  "theme_summary": "What this person's history reveals about this type of struggle (2-3 sentences)",
  "tone_summary": "How to approach this person based on their pattern — gentle, direct, encouraging, challenging (1-2 sentences)",
  "pattern_summary": "Recurring patterns connected to this struggle — what keeps showing up (1-2 sentences)",
  "emphasis_points": ["what to emphasize in the response based on their history"],
  "user_specific_patterns": ["specific pattern observed about THIS person"],
  "scripture_themes": ["scripture themes most relevant based on their patterns"],
  "influence_items": [
    {
      "id": "source id",
      "source_table": "table name",
      "category": "theme|tone|pattern|scripture",
      "weight": "strong|moderate|weak",
      "insight": "What this reveals about the person's spiritual journey (NOT raw content)"
    }
  ],
  "conflict_resolution": "Dominant direction for the response",
  "pattern_frequency": [
    {"pattern": "name", "count": number, "first_seen": "date or unknown", "last_seen": "date or unknown"}
  ]
}`;

      const interpreted = await callAI(apiKey, interpreterPrompt, "Interpret the victory context. Return ONLY valid JSON.");

      let contextSummary: ContextSummary;
      try {
        contextSummary = JSON.parse(interpreted);
      } catch {
        console.error("Failed to parse victory interpreter:", interpreted.slice(0, 300));
        contextSummary = {
          theme_summary: "",
          tone_summary: "",
          pattern_summary: "",
          emphasis_points: [],
          user_specific_patterns: [],
          scripture_themes: [],
          influence_items: [],
          conflict_resolution: "No data",
          pattern_frequency: patternFrequency.map(p => ({ ...p, first_seen: "unknown", last_seen: "unknown" })),
        };
      }

      return new Response(JSON.stringify({ context_summary: contextSummary }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    throw new Error(`Unknown action: ${action}`);
  } catch (error: any) {
    console.error("Context interpreter error:", error);
    return new Response(JSON.stringify({ error: error.message }), {
      status: error.message === "Unauthorized" ? 401 : 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
