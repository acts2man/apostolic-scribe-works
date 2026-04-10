import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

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
    if (response.status === 429) throw new Error("Rate limited — please try again in a moment");
    if (response.status === 402) throw new Error("Usage limit reached");
    throw new Error("Failed to get AI response");
  }

  const result = await response.json();
  let text = result.choices?.[0]?.message?.content || "";
  text = text.trim();
  if (text.startsWith("```")) {
    text = text.replace(/^```(?:json)?\s*/, "").replace(/\s*```$/, "");
  }
  return text;
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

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

    // Fetch spiritual profile & recent check-ins for context
    const [profileRes, checkinsRes, battlesRes] = await Promise.all([
      supabase.from("spiritual_profiles").select("*").eq("user_id", user.id).maybeSingle(),
      supabase.from("victory_checkins").select("*").eq("user_id", user.id).order("created_at", { ascending: false }).limit(10),
      supabase.from("victory_battles").select("*").eq("user_id", user.id).eq("status", "active").limit(20),
    ]);

    const profile = profileRes.data;
    const recentCheckins = checkinsRes.data || [];
    const activeBattles = battlesRes.data || [];

    const profileContext = profile ? `
USER SPIRITUAL PROFILE:
- Battle areas: ${(profile.battle_areas || []).join(", ") || "none recorded"}
- Strengths: ${(profile.strengths || []).join(", ") || "none recorded"}
- Growth areas: ${(profile.growth_areas || []).join(", ") || "none recorded"}
- Identity themes: ${(profile.identity_themes || []).join(", ") || "none recorded"}
- Pain points: ${(profile.pain_points || []).join(", ") || "none recorded"}
- Disciplines: ${(profile.disciplines || []).join(", ") || "none recorded"}
- Recurring patterns: ${JSON.stringify(profile.recurring_patterns || [])}
` : "No spiritual profile yet.";

    const checkinContext = recentCheckins.length > 0 ? `
RECENT CHECK-INS (most recent first):
${recentCheckins.map((c: any) => `- ${c.created_at}: Battle=${c.battle_category || "unspecified"}, Feeling=${c.feeling || "unspecified"}, Emotions=[${(c.emotion_tags || []).join(",")}], Triggers=[${(c.trigger_tags || []).join(",")}], Victory=${c.self_reported_victory}, Text="${(c.freeform_text || "").slice(0, 200)}"`).join("\n")}
` : "No check-ins recorded yet.";

    const battleContext = activeBattles.length > 0 ? `
ACTIVE BATTLES:
${activeBattles.map((b: any) => `- ${b.category} (intensity: ${b.intensity}/10, since ${b.started_at})`).join("\n")}
` : "No active battles tracked.";

    if (action === "victory-response") {
      const { input, battleCategory } = body;
      if (!input || typeof input !== "string" || input.length > 5000) {
        throw new Error("Invalid input");
      }

      const systemPrompt = `You are a scripture-first Victory Assistant — a discipleship companion that helps believers identify struggles, understand them through God's Word, and walk in spiritual victory.

CORE RULES:
1. Scripture governs EVERY response. Use direct scripture references (KJV preferred).
2. You are NOT a therapist, life coach, or motivational speaker. You are a scriptural discipleship guide.
3. Never present opinion as divine truth. Distinguish between biblical command, scriptural principle, and application suggestion.
4. Be compassionate, clear, spiritually serious, hopeful, and honest.
5. Keep Christ central. Point to obedience, prayer, surrender, holiness, and identity in Him.
6. Never reduce victory to positive thinking. True victory comes through the Word, prayer, obedience, and the power of the Holy Spirit.
7. Phrase pattern insights humbly: "It appears…", "A recurring pattern may be…", "Based on what you've shared…"

${profileContext}
${checkinContext}
${battleContext}

RESPONSE FORMAT — You MUST return valid JSON with these exact fields:
{
  "facing": "A brief, compassionate naming of the struggle (2-3 sentences max)",
  "scriptureReveals": {
    "verses": [{"reference": "Book Chapter:Verse", "text": "exact verse text"}],
    "explanation": "What these scriptures reveal about this situation (3-5 sentences)"
  },
  "beneathSurface": "A scriptural diagnosis of what may be happening at a deeper spiritual level (3-5 sentences)",
  "victoryLooksLike": "What obedience, faith, prayer, surrender, or identity look like in this specific area (3-5 sentences)",
  "nextSteps": ["Practical, scriptural action step 1", "Step 2", "Step 3"],
  "prayerFocus": "How to pray specifically about this (2-4 sentences)",
  "identityReminder": "Who the person is in Christ relative to this struggle (2-3 sentences with scripture)"
}`;

      const userPrompt = `The user is seeking victory in this area${battleCategory ? ` (category: ${battleCategory})` : ""}:

"${input}"

Provide a deeply scriptural, personalized victory response. Use their spiritual profile and history to make it personal. Return ONLY valid JSON.`;

      const raw = await callAI(apiKey, systemPrompt, userPrompt);
      let parsed;
      try {
        parsed = JSON.parse(raw);
      } catch {
        parsed = {
          facing: "Let me help you with what you're going through.",
          scriptureReveals: { verses: [], explanation: raw.slice(0, 500) },
          beneathSurface: "",
          victoryLooksLike: "",
          nextSteps: [],
          prayerFocus: "",
          identityReminder: "",
        };
      }

      return new Response(JSON.stringify(parsed), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "generate-prayer") {
      const { prayerType, battleCategory, context } = body;
      if (!prayerType || typeof prayerType !== "string") throw new Error("Invalid prayer type");

      const systemPrompt = `You are a scripture-first prayer builder. Generate a deeply scriptural prayer rooted in God's Word.

RULES:
1. Every prayer must reference specific scriptures.
2. The prayer should feel like a real believer praying — not a religious template.
3. Match the prayer type: ${prayerType}
4. Prayer types: surrender (yielding to God), faith (standing on promises), warfare (spiritual battle), repentance (turning from sin), thanksgiving (gratitude), healing (physical/emotional), identity (declaring who you are in Christ), endurance (strength to continue).
5. Keep it under 250 words.
6. Use KJV or NKJV language style.

${profileContext}

Return valid JSON:
{
  "title": "Prayer title",
  "prayerText": "The full prayer text",
  "scriptureBasis": ["Reference 1", "Reference 2"]
}`;

      const userPrompt = `Generate a ${prayerType} prayer${battleCategory ? ` for someone battling ${battleCategory}` : ""}${context ? `. Context: ${context}` : ""}. Return ONLY valid JSON.`;

      const raw = await callAI(apiKey, systemPrompt, userPrompt);
      let parsed;
      try {
        parsed = JSON.parse(raw);
      } catch {
        parsed = { title: `${prayerType} Prayer`, prayerText: raw, scriptureBasis: [] };
      }

      return new Response(JSON.stringify(parsed), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "scripture-search") {
      const { query, battleCategory } = body;
      if (!query || typeof query !== "string" || query.length > 2000) throw new Error("Invalid query");

      const systemPrompt = `You are a scripture-first guide. The user needs scriptures for a specific situation or struggle.

RULES:
1. Provide 5-8 directly relevant scriptures (KJV).
2. For each scripture, provide the reference, the text, and a brief explanation of how it applies.
3. Group them by theme if applicable.
4. Do not give opinion — let scripture speak.

Return valid JSON:
{
  "scriptures": [
    {
      "reference": "Book Chapter:Verse",
      "text": "The verse text",
      "application": "How this applies to the situation (1-2 sentences)"
    }
  ],
  "summary": "A brief scriptural summary of God's perspective on this (2-3 sentences)"
}`;

      const userPrompt = `Find scriptures for: "${query}"${battleCategory ? ` (battle category: ${battleCategory})` : ""}. Return ONLY valid JSON.`;

      const raw = await callAI(apiKey, systemPrompt, userPrompt);
      let parsed;
      try {
        parsed = JSON.parse(raw);
      } catch {
        parsed = { scriptures: [], summary: raw.slice(0, 500) };
      }

      return new Response(JSON.stringify(parsed), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "detect-patterns") {
      const systemPrompt = `You are a pattern detection engine for spiritual growth. Analyze the user's check-in history and battle data to identify recurring patterns.

RULES:
1. Be humble and careful — never be accusatory.
2. Use phrases like "It appears…", "A recurring pattern may be…", "Based on what you've shared…"
3. Ground all insights in scriptural principle.
4. Identify: recurring struggles, recurring triggers, emotional patterns, growth indicators, areas needing attention.
5. Suggest scriptures that address each pattern.

${profileContext}
${checkinContext}
${battleContext}

Return valid JSON:
{
  "patterns": [
    {
      "title": "Pattern name",
      "description": "What the pattern looks like",
      "confidence": "emerging|moderate|strong",
      "supportingSignals": ["signal 1", "signal 2"],
      "suggestedScriptures": [{"reference": "Ref", "text": "verse"}],
      "suggestedActions": ["action 1", "action 2"]
    }
  ],
  "growthIndicators": ["positive indicator 1"],
  "areasNeedingAttention": ["area 1"]
}`;

      const raw = await callAI(apiKey, systemPrompt, "Analyze all available data and detect patterns. Return ONLY valid JSON.");
      let parsed;
      try {
        parsed = JSON.parse(raw);
      } catch {
        parsed = { patterns: [], growthIndicators: [], areasNeedingAttention: [] };
      }

      return new Response(JSON.stringify(parsed), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "identity-builder") {
      const { struggle, context: ctx } = body;

      const systemPrompt = `You are a scripture-first Identity Builder. Help the user identify lies they may be believing and replace them with scriptural truth about who they are in Christ.

RULES:
1. Use direct scripture (KJV preferred).
2. Be compassionate, not accusatory.
3. Frame lies as common deceptions the enemy uses — not personal failures.
4. Declarations should be bold, scriptural, and personal ("I am…", "God says I am…").
5. Memory verses should be directly tied to the identity truth.

${profileContext}
${checkinContext}

Return valid JSON:
{
  "possibleLies": [
    {"lie": "The lie statement", "whyItFeelsTrue": "Why this feels real (1 sentence)"}
  ],
  "scripturalTruths": [
    {"truth": "The scriptural truth", "reference": "Book Chapter:Verse", "verseText": "exact verse"}
  ],
  "identityDeclarations": ["I am declaration 1", "I am declaration 2"],
  "mindsetShifts": ["Shift needed 1", "Shift needed 2"],
  "memoryVerses": [{"reference": "Ref", "text": "verse text"}],
  "prayerOfIdentity": "A short prayer declaring identity in Christ"
}`;

      const userPrompt = `The user is struggling with: "${struggle || "identity and knowing who they are in Christ"}"${ctx ? `. Additional context: ${ctx}` : ""}. Return ONLY valid JSON.`;

      const raw = await callAI(apiKey, systemPrompt, userPrompt);
      let parsed;
      try { parsed = JSON.parse(raw); } catch { parsed = { possibleLies: [], scripturalTruths: [], identityDeclarations: [], mindsetShifts: [], memoryVerses: [], prayerOfIdentity: raw.slice(0, 500) }; }

      return new Response(JSON.stringify(parsed), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "generate-pathway") {
      const { category } = body;
      if (!category || typeof category !== "string") throw new Error("Category required");

      const systemPrompt = `You are a scripture-first Victory Pathway builder. Create a structured biblical growth track for overcoming a specific struggle.

RULES:
1. Every element must be rooted in scripture (KJV preferred).
2. Be practical, not abstract.
3. Progress should feel achievable — small steps leading to transformation.
4. Common lies should be specific to this struggle.
5. Replacement truths should be direct scripture or scriptural principle.
6. Include 5-7 milestones that mark real progress.

${profileContext}

Return valid JSON:
{
  "title": "Pathway title (e.g., 'Overcoming Fear')",
  "description": "Brief description of this pathway (2-3 sentences)",
  "themeScripture": {"reference": "Ref", "text": "verse text"},
  "issueExplanation": "What this struggle really is (3-4 sentences)",
  "scripturalDiagnosis": "What scripture reveals about the root of this (3-4 sentences)",
  "commonLies": ["Lie 1", "Lie 2", "Lie 3"],
  "replacementTruths": [{"truth": "Truth statement", "reference": "Ref"}],
  "obedienceSteps": ["Step 1", "Step 2", "Step 3", "Step 4", "Step 5"],
  "prayerPrompts": ["Prayer focus 1", "Prayer focus 2", "Prayer focus 3"],
  "reflectionPrompts": ["Question 1?", "Question 2?", "Question 3?"],
  "memoryVerses": [{"reference": "Ref", "text": "verse text"}],
  "milestones": [
    {"title": "Milestone name", "description": "What this looks like", "order": 1}
  ]
}`;

      const userPrompt = `Create a Victory Pathway for overcoming: "${category}". Return ONLY valid JSON.`;

      const raw = await callAI(apiKey, systemPrompt, userPrompt);
      let parsed;
      try { parsed = JSON.parse(raw); } catch { parsed = { title: category, description: raw.slice(0, 300), themeScripture: {}, issueExplanation: "", scripturalDiagnosis: "", commonLies: [], replacementTruths: [], obedienceSteps: [], prayerPrompts: [], reflectionPrompts: [], memoryVerses: [], milestones: [] }; }

      return new Response(JSON.stringify(parsed), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    throw new Error(`Unknown action: ${action}`);
  } catch (error: any) {
    console.error("Victory assist error:", error);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
