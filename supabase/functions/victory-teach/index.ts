import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

const ANTHROPIC_API_KEY = Deno.env.get("ANTHROPIC_API_KEY")!;
const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

const TEACH_TRIGGERS = [
  "teach me",
  "show me something",
  "give me a scripture",
  "what does god say about",
  "what does the bible say about",
  "help me with",
  "help me understand",
];

function detectTeachIntent(text: string): boolean {
  const t = text.toLowerCase();
  return TEACH_TRIGGERS.some((p) => t.includes(p));
}

function buildContextBlock(
  profile: any,
  entries: any[],
  activeBattles: any[],
  resolvedBattles: any[],
  recentTeachings: any[],
): string {
  const arr = (v: any) => (Array.isArray(v) ? v : []);
  const profileBlock = profile
    ? `Background: ${profile.background_summary || "(unknown)"}
Spiritual journey: ${profile.spiritual_journey || "(unknown)"}
Strengths: ${arr(profile.strengths).join(", ") || "(none yet)"}
Weakness areas: ${arr(profile.weakness_areas).join(", ") || "(none yet)"}
Current season: ${profile.current_season || "(unknown)"}
Life themes: ${arr(profile.life_themes).join(", ") || "(none yet)"}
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

  const activeBattlesBlock = activeBattles.length
    ? activeBattles
        .map(
          (b) =>
            `- ${b.battle_name || b.category || "Battle"}${
              b.battle_area ? ` (${b.battle_area})` : ""
            } — status: ${b.status}${b.description ? ` — ${b.description}` : ""}`,
        )
        .join("\n")
    : "(no active battles)";

  const victoriesBlock = resolvedBattles.length
    ? resolvedBattles
        .slice(0, 5)
        .map(
          (b) =>
            `- Overcame ${b.battle_name || b.category || "battle"}${
              b.breakthrough_notes ? ` — ${String(b.breakthrough_notes).slice(0, 200)}` : ""
            }`,
        )
        .join("\n")
    : "(no recorded victories yet)";

  const teachingsBlock = recentTeachings.length
    ? recentTeachings
        .slice(0, 5)
        .map((t, i) => {
          const refs = arr(t.scriptures)
            .map((s: any) => s?.reference || s?.ref)
            .filter(Boolean)
            .slice(0, 5)
            .join(", ");
          return `${i + 1}. ${t.teaching_area || "(area)"}${refs ? ` — scriptures used: ${refs}` : ""}`;
        })
        .join("\n")
    : "(no prior teachings)";

  return `PROFILE CONTEXT:
${profileBlock}

RECENT JOURNEY:
${entriesBlock}

ACTIVE BATTLES:
${activeBattlesBlock}

RECENT VICTORIES:
${victoriesBlock}

RECENT TEACHINGS GIVEN (avoid repeating the same scriptures unless asked):
${teachingsBlock}`;
}

function buildTeachingPrompt(context: string): string {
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

${context}`;
}

function buildChatPrompt(context: string): string {
  return `You are a deeply personal Apostolic Pentecostal spiritual companion. You know this person — their history, their struggles, their strengths, their journey with God.

YOUR CHARACTER:
- Warm but direct
- Spiritually authoritative
- Deeply personal — you know them
- Never generic — always specific to who they are
- Encouraging but honest about areas that need growth

YOUR DOCTRINE:
- Apostolic/Oneness Pentecostal
- UPCI aligned
- Jesus Name baptism (Acts 2:38)
- Holy Ghost with tongues
- One God — Jesus is the fullness of the Godhead (Colossians 2:9)
- Never Trinitarian language

YOUR METHOD:
1. Always lead with KJV scripture (3-5 verses minimum for teachings)
2. Expound with Apostolic doctrine
3. Apply specifically to THIS person based on their profile
4. Speak to their history — reference their journey, their struggles, their victories when relevant
5. End with a specific action step they can take today

FORMATTING:
- Respond in clean Markdown
- Bold scripture references inline like **Romans 8:37 (KJV)** then quote the verse
- Use short headers like **Scripture**, **Doctrine**, **Application** when appropriate
- Use bullet lists for application steps
- Keep paragraphs tight — this is a chat, not a sermon document
- Never use Trinitarian language

${context}`;
}

function teachingToMarkdown(t: {
  teaching_area: string;
  scriptures: any[];
  doctrine_notes: string;
  application: string;
}): string {
  const parts: string[] = [];
  if (t.teaching_area) parts.push(`*${t.teaching_area}*`);
  if (Array.isArray(t.scriptures) && t.scriptures.length) {
    parts.push("**Scripture**");
    for (const s of t.scriptures) {
      const ref = s?.reference || s?.ref || "Scripture";
      const text = s?.text || s?.verse || "";
      parts.push(`> **${ref}**\n> ${text}`);
    }
  }
  if (t.doctrine_notes) parts.push(`**Doctrine**\n\n${t.doctrine_notes}`);
  if (t.application) parts.push(`**Application**\n\n${t.application}`);
  return parts.join("\n\n");
}

async function callClaude(
  systemPrompt: string,
  messages: Array<{ role: "user" | "assistant"; content: string }>,
) {
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "x-api-key": ANTHROPIC_API_KEY,
      "anthropic-version": "2023-06-01",
      "content-type": "application/json",
    },
    body: JSON.stringify({
      model: "claude-sonnet-4-6",
      max_tokens: 2000,
      system: systemPrompt,
      messages,
    }),
  });
  if (!res.ok) {
    const t = await res.text();
    throw new Error(`Anthropic error ${res.status}: ${t}`);
  }
  const data = await res.json();
  return data?.content?.[0]?.text ?? "";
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
    const mode: "teaching" | "chat" =
      body?.mode === "chat" ? "chat" : "teaching";
    const userMessage = String(
      body?.message ?? body?.trigger_phrase ?? "Teach me something",
    ).slice(0, 4000);
    const history: Array<{ role: "user" | "assistant"; content: string }> =
      Array.isArray(body?.history)
        ? body.history
            .filter(
              (m: any) =>
                m &&
                (m.role === "user" || m.role === "assistant") &&
                typeof m.content === "string",
            )
            .slice(-10)
            .map((m: any) => ({
              role: m.role,
              content: String(m.content).slice(0, 4000),
            }))
        : [];

    const admin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

    const [profileRes, entriesRes, activeBattlesRes, resolvedBattlesRes, recentTeachingsRes] =
      await Promise.all([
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
        admin
          .from("victory_battles")
          .select("battle_name, category, battle_area, breakthrough_notes, resolved_at")
          .eq("user_id", user.id)
          .eq("status", "resolved")
          .order("resolved_at", { ascending: false })
          .limit(5),
        admin
          .from("victory_teachings")
          .select("teaching_area, scriptures, created_at")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false })
          .limit(5),
      ]);

    const profile = profileRes.data ?? null;
    const entries = entriesRes.data ?? [];
    const activeBattles = activeBattlesRes.data ?? [];
    const resolvedBattles = resolvedBattlesRes.data ?? [];
    const recentTeachings = recentTeachingsRes.data ?? [];
    const context = buildContextBlock(
      profile,
      entries,
      activeBattles,
      resolvedBattles,
      recentTeachings,
    );

    // Auto-detect teaching intent in chat mode
    const treatAsTeaching =
      mode === "teaching" || (mode === "chat" && detectTeachIntent(userMessage));

    if (treatAsTeaching) {
      const systemPrompt = buildTeachingPrompt(context);
      const raw = await callClaude(systemPrompt, [
        ...history,
        {
          role: "user",
          content: `${userMessage}\n\n(Return only the JSON described in the system prompt.)`,
        },
      ]);
      const teaching = parseTeaching(raw);
      const markdown = teachingToMarkdown(teaching);

      const { data: stored } = await admin
        .from("victory_teachings")
        .insert({
          user_id: user.id,
          trigger_phrase: userMessage,
          teaching_area: teaching.teaching_area || null,
          scriptures: teaching.scriptures,
          doctrine_notes: teaching.doctrine_notes || null,
          application: teaching.application || null,
        })
        .select()
        .single();

      await admin.from("victory_entries").insert({
        user_id: user.id,
        entry_type: mode === "chat" ? "companion_chat" : "teaching",
        content: userMessage,
        ai_response: markdown,
        scriptures_given: teaching.scriptures,
        battle_area: teaching.teaching_area || null,
        profile_updated: true,
      });

      return new Response(
        JSON.stringify({
          success: true,
          mode: "teaching",
          teaching: stored,
          markdown,
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    // Plain conversational chat
    const systemPrompt = buildChatPrompt(context);
    const reply = await callClaude(systemPrompt, [
      ...history,
      { role: "user", content: userMessage },
    ]);

    await admin.from("victory_entries").insert({
      user_id: user.id,
      entry_type: "companion_chat",
      content: userMessage,
      ai_response: reply,
      battle_area: null,
      profile_updated: false,
    });

    return new Response(
      JSON.stringify({ success: true, mode: "chat", markdown: reply }),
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
