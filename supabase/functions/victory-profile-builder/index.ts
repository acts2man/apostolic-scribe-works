import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
import { DOCTRINAL_ENGINE } from "../_shared/doctrinal-voice.ts";
import { withCredits } from "../_shared/credits.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

// Plan check and rate limit, at 0 credits (migration 20261215100000_background_metering.sql).
const metered = (h: (req: Request) => Response | Promise<Response>) => withCredits(corsHeaders, "victory_learning", h);


const ANTHROPIC_API_KEY = Deno.env.get("ANTHROPIC_API_KEY")!;
const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

const EXTRACTION_SYSTEM_PROMPT = `You are analyzing a user's personal sharing to extract structured information about who they are spiritually.

Extract and return JSON:
{
  "strengths_mentioned": [],
  "weaknesses_mentioned": [],
  "life_themes": [],
  "spiritual_state": "",
  "background_details": "",
  "battle_areas": [],
  "sentiment": ""
}

Be precise. Only extract what is actually mentioned. Do not assume.

${DOCTRINAL_ENGINE}

The doctrinal rules above constrain ONLY the wording of any text you emit (e.g. the
spiritual_state and background_details fields); they do NOT change WHAT you extract.
Continue to extract only what is actually present — do not add, normalize, soften, or
theologically reinterpret the user's own words. You remain a pure extractor.`;

interface Extraction {
  strengths_mentioned: string[];
  weaknesses_mentioned: string[];
  life_themes: string[];
  spiritual_state: string;
  background_details: string;
  battle_areas: string[];
  sentiment: string;
}

function uniqueMerge(a: unknown, b: string[]): string[] {
  const arr = Array.isArray(a) ? (a as string[]) : [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of [...arr, ...b]) {
    if (typeof item !== "string") continue;
    const k = item.trim();
    if (!k) continue;
    const lower = k.toLowerCase();
    if (seen.has(lower)) continue;
    seen.add(lower);
    out.push(k);
  }
  return out;
}

function calcDepth(p: {
  background_summary: string | null;
  spiritual_journey: string | null;
  strengths: unknown;
  weakness_areas: unknown;
  current_season: string | null;
  life_themes: unknown;
}, entryCount: number): number {
  let s = 0;
  if (p.background_summary && p.background_summary.trim().length > 20) s += 20;
  if (p.spiritual_journey && p.spiritual_journey.trim().length > 20) s += 20;
  if (Array.isArray(p.strengths) && p.strengths.length >= 3) s += 15;
  if (Array.isArray(p.weakness_areas) && p.weakness_areas.length >= 3) s += 15;
  if (p.current_season && p.current_season.trim()) s += 10;
  if (Array.isArray(p.life_themes) && p.life_themes.length >= 5) s += 10;
  if (entryCount >= 10) s += 10;
  return Math.min(100, s);
}

async function extractWithClaude(input: string): Promise<Extraction> {
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "x-api-key": ANTHROPIC_API_KEY,
      "anthropic-version": "2023-06-01",
      "content-type": "application/json",
    },
    body: JSON.stringify({
      model: "claude-haiku-5-5",
      max_tokens: 3000,
      system: EXTRACTION_SYSTEM_PROMPT,
      messages: [
        {
          role: "user",
          content: `Analyze this sharing and return only the JSON object:\n\n${input}`,
        },
      ],
    }),
  });
  if (!res.ok) {
    const t = await res.text();
    throw new Error(`Anthropic error ${res.status}: ${t}`);
  }
  const data = await res.json();
  // Join every text block: the first block is not always text.
  const text: string = (Array.isArray(data?.content) ? data.content : [])
    .filter((b: { type?: string }) => b?.type === "text")
    .map((b: { text?: string }) => b.text ?? "").join("") || "{}";
  const match = text.match(/\{[\s\S]*\}/);
  const json = match ? match[0] : "{}";
  const parsed = JSON.parse(json);
  return {
    strengths_mentioned: parsed.strengths_mentioned ?? [],
    weaknesses_mentioned: parsed.weaknesses_mentioned ?? [],
    life_themes: parsed.life_themes ?? [],
    spiritual_state: parsed.spiritual_state ?? "",
    background_details: parsed.background_details ?? "",
    battle_areas: parsed.battle_areas ?? [],
    sentiment: parsed.sentiment ?? "",
  };
}

Deno.serve(metered(async (req) => {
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
    const input = String(body?.input ?? "").trim();
    const entryType = String(body?.entry_type ?? "profile_update");
    if (!input) {
      return new Response(JSON.stringify({ error: "input required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const extraction = await extractWithClaude(input);

    // Load existing profile
    const admin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
    const { data: existing } = await admin
      .from("victory_profiles")
      .select("*")
      .eq("user_id", user.id)
      .maybeSingle();

    const mergedStrengths = uniqueMerge(existing?.strengths, extraction.strengths_mentioned);
    const mergedWeaknesses = uniqueMerge(existing?.weakness_areas, extraction.weaknesses_mentioned);
    const mergedThemes = uniqueMerge(existing?.life_themes, extraction.life_themes);

    const newBackground = extraction.background_details
      ? [existing?.background_summary, extraction.background_details]
          .filter(Boolean)
          .join("\n\n")
          .slice(0, 8000)
      : existing?.background_summary ?? null;

    const newRaw = [existing?.raw_context, input]
      .filter(Boolean)
      .join("\n\n---\n\n")
      .slice(0, 50000);

    const newSeason = extraction.spiritual_state || existing?.current_season || null;

    // Count entries to compute depth
    const { count: entryCount } = await admin
      .from("victory_entries")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id);

    const profileForDepth = {
      background_summary: newBackground,
      spiritual_journey: existing?.spiritual_journey ?? null,
      strengths: mergedStrengths,
      weakness_areas: mergedWeaknesses,
      current_season: newSeason,
      life_themes: mergedThemes,
    };
    const depth = calcDepth(profileForDepth, entryCount ?? 0);

    const upsertPayload = {
      user_id: user.id,
      background_summary: newBackground,
      spiritual_journey: existing?.spiritual_journey ?? null,
      strengths: mergedStrengths,
      weakness_areas: mergedWeaknesses,
      current_season: newSeason,
      life_themes: mergedThemes,
      raw_context: newRaw,
      profile_depth: depth,
    };

    const { data: profile, error: upsertErr } = await admin
      .from("victory_profiles")
      .upsert(upsertPayload, { onConflict: "user_id" })
      .select()
      .single();
    if (upsertErr) throw upsertErr;

    // Log the entry
    await admin.from("victory_entries").insert({
      user_id: user.id,
      entry_type: entryType,
      content: input,
      sentiment: extraction.sentiment || null,
      battle_area: extraction.battle_areas?.[0] ?? null,
      profile_updated: true,
    });

    return new Response(
      JSON.stringify({ success: true, profile, extraction }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    console.error("victory-profile-builder error", msg);
    return new Response(JSON.stringify({ error: msg }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
}));
