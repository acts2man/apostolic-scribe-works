import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const LOVABLE_AI_URL = "https://ai.gateway.lovable.dev/v1/chat/completions";
const MODEL_BURDEN = "google/gemini-3-flash-preview";
const MODEL_INTERPRET = "google/gemini-2.5-flash";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

async function callAI(apiKey: string, systemPrompt: string, userPrompt: string, model = MODEL_BURDEN): Promise<string> {
  const response = await fetch(LOVABLE_AI_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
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
    if (response.status === 402) throw new Error("Usage limit reached — please add credits");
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
  // Use Lovable AI gateway for embeddings via tool calling workaround
  // Fall back to OpenAI embeddings since Lovable AI doesn't support embeddings directly
  const openaiKey = Deno.env.get("OPENAI_API_KEY");
  if (!openaiKey) throw new Error("Embedding service not available");

  const response = await fetch("https://api.openai.com/v1/embeddings", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${openaiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "text-embedding-3-small",
      input: text.slice(0, 8000),
      dimensions: 768,
    }),
  });

  if (!response.ok) throw new Error("Embedding generation failed");
  const result = await response.json();
  return result.data[0].embedding;
}

// ═══════════════════════════════════════════
// BURDEN INTERPRETER
// The first stage of the sermon-building engine.
// Understands the real spiritual burden behind the user's input
// before any sermon content is generated.
// ═══════════════════════════════════════════

const BURDEN_SYSTEM_PROMPT = `You are the first stage of a sermon-building engine.

Your job is not to preach or write a sermon yet.

Your job is to understand the real spiritual burden behind the user's input.

You must identify:
- what issue or tension needs to be addressed
- what the listener is likely feeling or facing
- what truth must be revealed
- what kind of message this should become

Rules:
- Be scripture-first
- Be clear and structured
- Do not use preaching language
- Do not imitate the user's phrases
- Do not draft sermon paragraphs
- Think like a preacher preparing, not preaching

Return only valid JSON.

Output schema:
{
  "burden_statement": "",
  "problem_to_address": "",
  "audience_need": "",
  "key_truth_to_reveal": "",
  "suggested_direction": "",
  "tone_of_message": "",
  "possible_outcome_for_listener": ""
}`;

// ═══════════════════════════════════════════
// SERMON ARCHITECT
// The second stage of the sermon-building engine.
// Builds sermon architecture before any drafting begins.
// ═══════════════════════════════════════════

const ARCHITECT_SYSTEM_PROMPT = `You are the second stage of a sermon-building engine.

Your job is to build sermon architecture before any sermon drafting begins.

You must create:
- strong title options
- a clear thesis
- the opening direction
- the movement of the sermon
- where the message should climax
- what kind of response it should call for

Rules:
- Do not write the full sermon
- Do not use filler preaching phrases
- Do not imitate catchphrases
- Build a message that progresses logically and spiritually
- The structure must move from tension to revelation to application to response
- Keep it preachable, not academic

Return only valid JSON.

Output schema:
{
  "title_options": ["", "", ""],
  "thesis": "",
  "opening_direction": "",
  "movements": [
    {
      "movement_number": 1,
      "title": "",
      "purpose": ""
    }
  ],
  "climax_point": "",
  "response_direction": ""
}`;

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
    category: string;
    weight: string;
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

export interface BurdenAnalysis {
  burden_statement: string;
  problem_to_address: string;
  audience_need: string;
  key_truth_to_reveal: string;
  suggested_direction: string;
  tone_of_message: string;
  possible_outcome_for_listener: string;
}

export interface SermonArchitecture {
  title_options: string[];
  thesis: string;
  opening_direction: string;
  movements: {
    movement_number: number;
    title: string;
    purpose: string;
  }[];
  climax_point: string;
  response_direction: string;
}

export interface SectionRevelation {
  section_title: string;
  scripture_focus: string;
  tension: string;
  revelation: string;
  application_direction: string;
  transition_to_next: string;
}

export interface SectionRevelations {
  section_revelations: SectionRevelation[];
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) throw new Error("Missing authorization");

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const lovableKey = Deno.env.get("LOVABLE_API_KEY")!;
    if (!lovableKey) throw new Error("LOVABLE_API_KEY is not configured");

    const supabase = createClient(supabaseUrl, supabaseKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const body = await req.json();
    const { action } = body;

    // ═══════════════════════════════════════════
    // ACTION: burden-analysis (Pass 0 for sermon generation)
    // ═══════════════════════════════════════════
    if (action === "burden-analysis") {
      const { topic, scripture, burden: burdenInput, audience, toneGoal, notes, context: sermonContext } = body;
      const queryText = [topic, scripture, burdenInput, sermonContext].filter(Boolean).join(". ");

      if (!queryText.trim()) {
        return new Response(JSON.stringify({ burden: null, context_summary: null }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      // Run burden analysis and KB semantic search in parallel
      const burdenPromise = callAI(lovableKey, BURDEN_SYSTEM_PROMPT,
        `Topic: ${topic || "Not specified"}

Scripture: ${scripture || "Not specified"}

Burden: ${burdenInput || "Not specified"}

Audience: ${audience || "General"}

Tone Goal: ${toneGoal || "Not specified"}

Notes: ${notes || "None"}

Interpret the real burden behind this message idea.

Return ONLY valid JSON.`);

      // Semantic KB search
      let contextSummary: ContextSummary | null = null;
      let kbSearchPromise: Promise<void> = Promise.resolve();

      const openaiKey = Deno.env.get("OPENAI_API_KEY");
      if (openaiKey) {
        kbSearchPromise = (async () => {
          try {
            const queryEmbedding = await generateEmbedding(openaiKey, queryText);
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

            if (retrievedItems.length === 0) return;

            const interpreterPrompt = `You are the Context Interpreter — a layer between memory retrieval and content generation.

YOUR RULES:
1. NEVER pass raw content through. Convert to structured insights.
2. NO direct phrases or quotes from retrieved content.
3. Extract PATTERNS, THEMES, TONE, EMPHASIS.
4. Tag each insight by category: structure, tone, theme, pattern, or scripture.
5. Assign influence weight: strong, moderate, or weak.
6. If items conflict, choose the dominant theme.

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
  "theme_summary": "...",
  "tone_summary": "...",
  "pattern_summary": "...",
  "emphasis_points": [],
  "scripture_themes": [],
  "influence_items": [{"id":"","source_table":"","category":"","weight":"","insight":""}],
  "conflict_resolution": ""
}`;

            const interpreted = await callAI(lovableKey, interpreterPrompt, "Interpret the retrieved context. Return ONLY valid JSON.", MODEL_INTERPRET);
            try { contextSummary = JSON.parse(interpreted); } catch {
              console.error("Failed to parse interpreter output");
            }
          } catch (e) {
            console.error("KB search error:", e);
          }
        })();
      }

      const [burdenRaw] = await Promise.all([burdenPromise, kbSearchPromise]);

      let burden: BurdenAnalysis | null = null;
      try { burden = JSON.parse(burdenRaw); } catch {
        console.error("Failed to parse burden analysis:", burdenRaw.slice(0, 300));
      }

      console.log("Burden analysis complete:", burden?.burden_statement?.slice(0, 80));
      if (contextSummary) {
        console.log("Context summary: ", contextSummary.influence_items?.length || 0, "influence items");
      }

      return new Response(JSON.stringify({ burden, context_summary: contextSummary }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // ═══════════════════════════════════════════
    // ACTION: sermon-architect (Pass 0b — build architecture from burden)
    // ═══════════════════════════════════════════
    if (action === "sermon-architect") {
      const { topic, scripture, burden: burdenData, audience, toneGoal } = body;

      if (!burdenData) {
        return new Response(JSON.stringify({ error: "Burden analysis required before architecture" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const architectPrompt = `Based on the burden analysis below, build the sermon architecture.

BURDEN ANALYSIS:
- Burden Statement: ${burdenData.burden_statement}
- Problem to Address: ${burdenData.problem_to_address}
- Audience Need: ${burdenData.audience_need}
- Key Truth to Reveal: ${burdenData.key_truth_to_reveal}
- Suggested Direction: ${burdenData.suggested_direction}
- Tone: ${burdenData.tone_of_message}
- Desired Outcome: ${burdenData.possible_outcome_for_listener}

INPUT CONTEXT:
- Topic: ${topic || "Not specified"}
- Scripture: ${scripture || "Not specified"}
- Audience: ${audience || "General"}
- Tone Goal: ${toneGoal || "Not specified"}

Build the architecture now. Return ONLY valid JSON.`;

      const archRaw = await callAI(lovableKey, ARCHITECT_SYSTEM_PROMPT, architectPrompt);

      let architecture: SermonArchitecture | null = null;
      try { architecture = JSON.parse(archRaw); } catch {
        console.error("Failed to parse architecture:", archRaw.slice(0, 300));
      }

      console.log("Sermon architecture complete:", architecture?.thesis?.slice(0, 80));

      return new Response(JSON.stringify({ architecture }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // ═══════════════════════════════════════════
    // ACTION: section-revelations (Pass 0c — key revelations per movement)
    // ═══════════════════════════════════════════
    if (action === "section-revelations") {
      const { topic, scripture, burden: burdenData, architecture: archData } = body;

      if (!burdenData || !archData) {
        return new Response(JSON.stringify({ error: "Burden analysis and architecture required before section revelations" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const REVELATIONS_SYSTEM_PROMPT = `You are the third stage of a sermon-building engine.

Your job is to produce the key revelations for each sermon movement before any sermon wording begins.

For each movement, identify:
- what scripture is showing
- what tension exists in that section
- what revelation resolves or exposes that tension
- how that truth connects to the listener
- how the point should move the message forward

Rules:
- Do not write sermon paragraphs
- Do not preach yet
- Do not use repeated signature phrases
- Focus on insight, not performance
- Keep each section spiritually weighty and clear
- Make the progression feel intentional

Return only valid JSON.

Output schema:
{
  "section_revelations": [
    {
      "section_title": "",
      "scripture_focus": "",
      "tension": "",
      "revelation": "",
      "application_direction": "",
      "transition_to_next": ""
    }
  ]
}`;

      const revPrompt = `Based on the burden analysis and sermon architecture below, produce the key revelations for each movement.

BURDEN ANALYSIS:
- Burden Statement: ${burdenData.burden_statement}
- Problem to Address: ${burdenData.problem_to_address}
- Audience Need: ${burdenData.audience_need}
- Key Truth to Reveal: ${burdenData.key_truth_to_reveal}
- Suggested Direction: ${burdenData.suggested_direction}
- Tone: ${burdenData.tone_of_message}
- Desired Outcome: ${burdenData.possible_outcome_for_listener}

SERMON ARCHITECTURE:
- Thesis: ${archData.thesis}
- Opening Direction: ${archData.opening_direction}
- Movements:
${archData.movements?.map((m: any) => `  ${m.movement_number}. ${m.title} — ${m.purpose}`).join("\n") || "None"}
- Climax Point: ${archData.climax_point}
- Response Direction: ${archData.response_direction}

INPUT CONTEXT:
- Topic: ${topic || "Not specified"}
- Scripture: ${scripture || "Not specified"}

Produce the section revelations now. Return ONLY valid JSON.`;

      const revRaw = await callAI(lovableKey, REVELATIONS_SYSTEM_PROMPT, revPrompt);

      let revelations: SectionRevelations | null = null;
      try { revelations = JSON.parse(revRaw); } catch {
        console.error("Failed to parse section revelations:", revRaw.slice(0, 300));
      }

      console.log("Section revelations complete:", revelations?.section_revelations?.length || 0, "sections");

      return new Response(JSON.stringify({ revelations }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // ═══════════════════════════════════════════
    // ACTION: interpret-for-victory (kept for Victory Assistant)
    // ═══════════════════════════════════════════
    if (action === "interpret-for-victory") {
      const { input, battleCategory } = body;
      if (!input) throw new Error("input required");

      const openaiKey = Deno.env.get("OPENAI_API_KEY");
      if (!openaiKey) throw new Error("Embedding service not available");

      const queryEmbedding = await generateEmbedding(openaiKey, input);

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
          id: m.id, content: (m.content || "").slice(0, 1500), title: m.title,
          similarity: m.similarity, source_table: "victory_knowledge_base",
          category: m.category, tags: m.tags,
        })),
        ...checkinMatches.map((m: any) => ({
          id: m.id, content: (m.freeform_text || "").slice(0, 800),
          similarity: m.similarity, source_table: "victory_checkins",
          battle_category: m.battle_category, emotion_tags: m.emotion_tags,
          trigger_tags: m.trigger_tags, feeling: m.feeling,
          self_reported_victory: m.self_reported_victory, created_at: m.created_at,
        })),
      ];

      if (allItems.length === 0) {
        return new Response(JSON.stringify({ context_summary: null, pattern_frequency: [] }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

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

      const interpreterPrompt = `You are the Context Interpreter for a spiritual Victory Assistant.

YOUR RULES:
1. NEVER pass raw content through. Convert to structured insights about THIS PERSON.
2. Extract PATTERNS — emotional, trigger, battle, growth patterns.
3. Identify relevant scripture themes based on their history.
4. Note the person's tone/approach to their struggles.
5. NO direct quotes from their entries. Only INSIGHTS.

RETRIEVED PERSONAL CONTEXT:
${allItems.map((item, i) => {
  if (item.source_table === "victory_knowledge_base") {
    return `[${i + 1}] LIFE CONTEXT — "${item.title}" (${item.category}, similarity: ${(item.similarity * 100).toFixed(0)}%)
Content: ${item.content.slice(0, 600)}`;
  } else {
    return `[${i + 1}] PAST CHECK-IN (${item.created_at || "unknown"}, similarity: ${(item.similarity * 100).toFixed(0)}%)
Category: ${item.battle_category || "?"}, Feeling: ${item.feeling || "?"}, Emotions: [${(item.emotion_tags || []).join(",")}]${item.self_reported_victory ? " ✓ VICTORY" : ""}
Text: ${item.content.slice(0, 400)}`;
  }
}).join("\n\n")}

PATTERN FREQUENCY:
${patternFrequency.length > 0 ? patternFrequency.map(p => `- ${p.pattern}: ${p.count}x`).join("\n") : "No recurring patterns yet"}

CURRENT INPUT: "${input}"${battleCategory ? ` (Category: ${battleCategory})` : ""}

Return ONLY valid JSON:
{
  "theme_summary": "...",
  "tone_summary": "...",
  "pattern_summary": "...",
  "emphasis_points": [],
  "user_specific_patterns": [],
  "scripture_themes": [],
  "influence_items": [{"id":"","source_table":"","category":"","weight":"","insight":""}],
  "conflict_resolution": "",
  "pattern_frequency": [{"pattern":"","count":0,"first_seen":"","last_seen":""}]
}`;

      const interpreted = await callAI(lovableKey, interpreterPrompt, "Interpret the victory context. Return ONLY valid JSON.", MODEL_INTERPRET);

      let victoryContext: ContextSummary;
      try {
        victoryContext = JSON.parse(interpreted);
      } catch {
        victoryContext = {
          theme_summary: "", tone_summary: "", pattern_summary: "",
          emphasis_points: [], user_specific_patterns: [], scripture_themes: [],
          influence_items: [], conflict_resolution: "No data",
          pattern_frequency: patternFrequency.map(p => ({ ...p, first_seen: "unknown", last_seen: "unknown" })),
        };
      }

      return new Response(JSON.stringify({ context_summary: victoryContext }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    throw new Error(`Unknown action: ${action}`);
  } catch (error: any) {
    console.error("Context interpreter error:", error);
    const status = error.message === "Unauthorized" ? 401
      : error.message?.includes("Rate limited") ? 429
      : error.message?.includes("Usage limit") ? 402
      : 400;
    return new Response(JSON.stringify({ error: error.message }), {
      status,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
