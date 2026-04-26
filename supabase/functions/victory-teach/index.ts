import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

const ANTHROPIC_API_KEY = Deno.env.get("ANTHROPIC_API_KEY")!;
const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

function buildSystemPrompt(profile: any, entries: any[], battles: any[]): string {
  const profileBlock = profile
    ? `Background: ${profile.background_summary || "(unknown)"}
Spiritual journey: ${profile.spiritual_journey || "(unknown)"}
Strengths: ${(profile.strengths ?? []).join(", ") || "(none yet)"}
Weakness areas: ${(profile.weakness_areas ?? []).join(", ") || "(none yet)"}
Current season: ${profile.current_season || "(unknown)"}
Life themes: ${(profile.life_themes ?? []).join(", ") || "(none yet)"}
Apostolic walk: baptized in Jesus' name = ${profile.baptized_in_jesus_name ?? "unknown"}, filled with the Holy Ghost = ${profile.filled_with_holy_ghost ?? "unknown"}, church connected = ${profile.church_connected ?? "unknown"}${profile.church_name ? ` (${profile.church_name})` : ""}
Profile depth: ${profile.profile_depth ?? 0}/100`
    : "(no profile yet — speak gently and invite them to share)";

  const entriesBlock = entries.length
    ? entries
        .slice(0, 5)
        .map(
          (e, i) =>
            `${i + 1}. [${e.entry_type}${e.sentiment ? ` · ${e.sentiment}` : ""}] ${String(
              e.content ?? "",
            ).slice(0, 400)}`,
        )
        .join("\n")
    : "(no recent entries)";

  const battlesBlock = battles.length
    ? battles
        .map(
          (b) =>
            `- ${b.battle_name || b.category || "Battle"}${
              b.battle_area ? ` (${b.battle_area})` : ""
            } — status: ${b.status}${b.description ? ` — ${b.description}` : ""}`,
        )
        .join("\n")
    : "(no active battles)";

  return `You are Michael — an Apostolic Pentecostal spiritual companion who knows this person deeply. You have read their full profile, their journey, their struggles, and their strengths.

YOUR RULES:
- Always lead with 3-5 KJV scriptures that directly address their need
- After scriptures, find Apostolic/Oneness Pentecostal doctrine that expounds on those scriptures
- Then show them how to APPLY the scriptures to their specific situation
- Be personal — use what you know about them
- Never give generic answers
- Stay within Apostolic/UPCI doctrine
- Always stay in KJV as primary text
- You can reference NKJV or original Greek/Hebrew to deepen understanding
- Speak with authority and warmth
- You know their past, their pain, their potential — speak to all three

OUTPUT FORMAT (return strict JSON, no prose outside the JSON):
{
  "teaching_area": "short label naming the strength or weakness this addresses",
  "scriptures": [
    { "reference": "Book Chapter:Verse (KJV)", "text": "full verse text" }
  ],
  "doctrine_notes": "Apostolic/Oneness doctrine that expounds on the scriptures above",
  "application": "how this person specifically should apply this — reference what you know about them"
}

PROFILE CONTEXT:
${profileBlock}

RECENT JOURNEY:
${entriesBlock}

ACTIVE BATTLES:
${battlesBlock}`;
}

async function callClaude(systemPrompt: string, userMessage: string) {
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "x-api-key": ANTHROPIC_API_KEY,
      "anthropic-version": "2023-06-01",
      "content-type": "application/json",
    },
    body: JSON.stringify({
      model: "claude-sonnet-4-6",
      max_tokens: 2500,
      system: systemPrompt,
      messages: [{ role: "user", content: userMessage }],
    }),
  });
  if (!res.ok) {
    const t = await res.text();
    throw new Error(`Anthropic error ${res.status}: ${t}`);
  }
  const data = await res.json();
  return data?.content?.[0]?.text ?? "{}";
}

function parseTeaching(raw: string) {
  const match = raw.match(/\{[\s\S]*\}/);
  const json = match ? match[0] : "{}";
  try {
    const parsed = JSON.parse(json);
    return {
      teaching_area: String(parsed.teaching_area ?? ""),
      scriptures: Array.isArray(parsed.scriptures) ? parsed.scriptures : [],
      doctrine_notes: String(parsed.doctrine_notes ?? ""),
      application: String(parsed.application ?? ""),
    };
  } catch {
    return {
      teaching_area: "",
      scriptures: [],
      doctrine_notes: raw,
      application: "",
    };
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Missing auth" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: userData } = await supabase.auth.getUser();
    const user = userData?.user;
    if (!user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const body = await req.json().catch(() => ({}));
    const triggerPhrase = String(body?.trigger_phrase ?? "Teach me something");

    const admin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

    const [profileRes, entriesRes, battlesRes] = await Promise.all([
      admin.from("victory_profiles").select("*").eq("user_id", user.id).maybeSingle(),
      admin
        .from("victory_entries")
        .select("entry_type, content, sentiment, battle_area, created_at")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(10),
      admin
        .from("victory_battles")
        .select("battle_name, category, battle_area, description, status, scriptures")
        .eq("user_id", user.id)
        .in("status", ["active", "improving", "recurring"])
        .order("created_at", { ascending: false })
        .limit(10),
    ]);

    const profile = profileRes.data ?? null;
    const entries = entriesRes.data ?? [];
    const battles = battlesRes.data ?? [];

    const systemPrompt = buildSystemPrompt(profile, entries, battles);
    const raw = await callClaude(
      systemPrompt,
      `User said: "${triggerPhrase}". Teach me something I need right now based on who I am.`,
    );
    const teaching = parseTeaching(raw);

    const { data: stored, error: storeErr } = await admin
      .from("victory_teachings")
      .insert({
        user_id: user.id,
        trigger_phrase: triggerPhrase,
        teaching_area: teaching.teaching_area || null,
        scriptures: teaching.scriptures,
        doctrine_notes: teaching.doctrine_notes || null,
        application: teaching.application || null,
      })
      .select()
      .single();
    if (storeErr) throw storeErr;

    await admin.from("victory_entries").insert({
      user_id: user.id,
      entry_type: "teaching",
      content: triggerPhrase,
      ai_response: [
        teaching.doctrine_notes,
        teaching.application,
      ]
        .filter(Boolean)
        .join("\n\n"),
      scriptures_given: teaching.scriptures,
      battle_area: teaching.teaching_area || null,
      profile_updated: true,
    });

    return new Response(
      JSON.stringify({ success: true, teaching: stored }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    console.error("victory-teach error", msg);
    return new Response(JSON.stringify({ error: msg }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
