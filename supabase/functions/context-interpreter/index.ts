import { withMeter } from "../_shared/meter.ts";
import { onlyFromOurServer } from "../_shared/credits.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const ANTHROPIC_API_URL = "https://api.anthropic.com/v1/messages";
const ANTHROPIC_VERSION = "2023-06-01";
const MODEL_INTERPRET = "claude-haiku-5-5";
const MODEL_DEEP = "claude-sonnet-5-5";

// ═══════════════════════════════════════════════════════════
// DOCTRINAL INTEGRITY FILTER — SERVICE 9
// ═══════════════════════════════════════════════════════════

const DOCTRINAL_INTEGRITY_FILTER = `
═══ DOCTRINAL INTEGRITY FILTER (SERVICE 9 — HIDDEN FINAL REVIEW) ═══
Before returning ANY output, silently scan and correct:
1. Is the explanation text-driven? Is context governing meaning? If importing outside assumptions not required by the text → REVISE.
2. Is the output preserving the full revelation of God in Christ (Col 2:9, 1 Tim 3:16, John 14:9)? If separating God into persons → REVISE.
3. Is the output avoiding generic commentary drift? If surface-level → DEEPEN.
4. PROHIBITED PHRASE SCAN — revise if found: "distinct persons," "co-equal," "co-eternal," "second person," "alongside God as another," "distinct yet fully identified," "eternal self-expression," "the eternal Logos" (as second category), any Trinitarian person-distinction or philosophical eternality language.
5. Has scripture been flattened into life tips or comfort quotes? → RESTORE revelatory depth.
6. For sensitive verses (John 1:1, Col 2:9, 1 Tim 3:16, Acts 2:38, Isa 9:6, Deut 6:4, Heb 1:1-3): apply MAXIMUM SCRUTINY. Interpret from God's oneness.
If ANY check fails, REVISE before returning. Keep corrections scriptural, clear, non-combative.
`;

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

async function callAI(apiKey: string, system: string, user: string, model = MODEL_INTERPRET, maxTokens = 8192): Promise<string> {
  const response = await fetch(ANTHROPIC_API_URL, {
    method: "POST",
    headers: {
      "x-api-key": apiKey,
      "anthropic-version": ANTHROPIC_VERSION,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      max_tokens: Math.min(maxTokens, 8192),
      system,
      messages: [{ role: "user", content: user }],
    }),
  });
  if (!response.ok) {
    const t = await response.text();
    console.error("Claude error:", response.status, t);
    if (response.status === 429 || response.status === 529) throw new Error("Rate limited — please try again");
    if (response.status === 402) throw new Error("Usage limit reached — please add credits");
    throw new Error(`Claude call failed: ${response.status}`);
  }
  const result = await response.json();
  let text = (result.content?.map((b: { type: string; text?: string }) => b.type === "text" ? (b.text ?? "") : "").join("") || "").trim();
  if (text.startsWith("```")) text = text.replace(/^```(?:json)?\s*/, "").replace(/\s*```$/, "");
  return text;
}



async function generateEmbedding(apiKey: string, text: string): Promise<number[]> {
  const response = await fetch("https://api.openai.com/v1/embeddings", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({ model: "text-embedding-3-small", input: text.slice(0, 8000), dimensions: 768 }),
  });
  if (!response.ok) throw new Error("Embedding generation failed");
  const result = await response.json();
  return result.data[0].embedding;
}

interface RetrievedItem {
  id: string;
  content: string;
  title?: string;
  similarity: number;
  source_table: string;
  category?: string;
  tags?: string[];
  battle_category?: string;
  emotion_tags?: string[];
  trigger_tags?: string[];
  feeling?: string;
  self_reported_victory?: boolean;
  created_at?: string;
}

serve(withMeter(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  // Only our own functions call this (after charging the member, or with the service
  // key). Called directly with a member's token it would run the model for free.
  const refused = onlyFromOurServer(req, corsHeaders);
  if (refused) return refused;

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) throw new Error("Missing authorization");

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const openaiKey = Deno.env.get("OPENAI_API_KEY")!;
    const anthropicKey = Deno.env.get("ANTHROPIC_API_KEY")!;
    if (!openaiKey) throw new Error("OPENAI_API_KEY is not configured");
    if (!anthropicKey) throw new Error("ANTHROPIC_API_KEY is not configured");

    const supabase = createClient(supabaseUrl, supabaseKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const body = await req.json();
    const { action } = body;

    // ═══════════════════════════════════════════
    // ACTION: interpret-for-victory (Victory Assistant only)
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

DOCTRINAL CONSISTENCY ENGINE:
- Interpret patterns through what God is revealing and forming — not just emotional trends or coping strategies.
- Keep God central, Christ central, scripture as authority. Move toward transformation, not information.
- Scripture themes should reflect God's transformative purpose: what He is confronting, producing, and forming.
- Preserve truth, repentance, faith, holiness, obedience. Avoid vague spiritual language or motivational reductionism.
- Identify what God may be forming through this person's journey — not just what they are experiencing.
- GOD IS ONE. Do NOT use Trinitarian person-distinction language. Use: God's self-expression, manifestation, fullness, divine nature revealed.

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
- These rules override any default theology the model might generate.

${DOCTRINAL_INTEGRITY_FILTER}

YOUR RULES:
1. NEVER pass raw content through. Convert to structured insights about THIS PERSON.
2. Extract PATTERNS — emotional, trigger, battle, growth patterns.
3. Identify relevant scripture themes based on their history — themes that reveal what God is doing.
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

      const interpreted = await callAI(anthropicKey, interpreterPrompt, "Interpret the victory context. Return ONLY valid JSON.");

      let victoryContext;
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
      status, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
}));
