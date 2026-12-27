// "My bold & highlight" in the Message Builder: chooses which of the preacher's words to mark, the way
// he marks his own manuscripts. Only accounts whose own marking has been learned
// (voice_profiles.emphasis_style) can use it. It costs no credits; a full message costs us about 8 cents.
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { withCredits } from "../_shared/credits.ts";
import { callAnthropicCached } from "../_shared/corpus.ts";
import { MODEL_DEEP } from "../_shared/doctrinal-voice.ts";
import { chunksOf, promptFor, readMarks, systemPrompt, words, type InSection, type Mark } from "./marks.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
const MAX_WORDS = 15_000;
const FAILED = "Your bold and highlight could not be added. Your message is unchanged. Please try again.";

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

function readSections(body: unknown): InSection[] | null {
  const raw = (body as { sections?: unknown } | null)?.sections;
  if (!Array.isArray(raw) || !raw.length || raw.length > 60) return null;
  const sections: InSection[] = [];
  for (const s of raw) {
    if (typeof s?.id !== "string" || !Array.isArray(s.lines) || !s.lines.every((l: unknown) => typeof l === "string")) return null;
    sections.push({ id: s.id, label: String(s.label ?? "Section").slice(0, 120), lines: s.lines });
  }
  return sections;
}

serve(withCredits(corsHeaders, "sermon_style", async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  try {
    const url = Deno.env.get("SUPABASE_URL")!;
    const authorization = req.headers.get("Authorization") ?? "";
    const caller = createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!, {
      global: { headers: { Authorization: authorization } },
      auth: { persistSession: false },
    });
    const { data: { user } } = await caller.auth.getUser(authorization.replace(/^Bearer\s+/i, ""));
    if (!user) return json(401, { error: "Please sign in to use this." });

    const sections = readSections(await req.json().catch(() => null));
    if (!sections) return json(400, { error: "There is nothing to mark yet." });
    const total = sections.reduce((n, s) => n + s.lines.reduce((t, l) => t + words(l), 0), 0);
    if (!total) return json(400, { error: "There is nothing to mark yet." });
    if (total > MAX_WORDS) return json(400, { error: "This message is too long to mark in one go. Try one section at a time." });

    const { data: profiles, error } = await caller
      .from("voice_profiles")
      .select("emphasis_style")
      .eq("user_id", user.id)
      .not("emphasis_style", "is", null)
      .limit(1);
    if (error) throw error;
    const examples = profiles?.[0]?.emphasis_style?.examples;
    if (typeof examples !== "string" || !examples.trim()) {
      return json(403, { error: "Your own bold and highlight style has not been learned yet." });
    }

    const system = systemPrompt(examples);
    const chunks = chunksOf(sections);
    const marks: Mark[][] = sections.map(() => []);
    const answers = await Promise.all(chunks.map((chunk) =>
      callAnthropicCached({
        apiKey: Deno.env.get("ANTHROPIC_API_KEY")!,
        model: MODEL_DEEP,
        maxTokens: 12_000,
        system,
        userText: promptFor(chunk, sections),
        label: "apply_emphasis",
        logPrefix: "apply-emphasis",
        timeoutMs: 120_000,
        effort: "low",
        userId: user.id,
      })));
    for (let i = 0; i < chunks.length; i++) {
      // A cut-off answer would leave the end of the message plain, as if that were the choice.
      if (answers[i].stop_reason === "max_tokens") throw new Error("the marks were cut off");
      const read = readMarks(answers[i].text, chunks[i], marks);
      const size = chunks[i].reduce((n, l) => n + words(l.text), 0);
      if (!read && size > 60) throw new Error("no marks came back");
    }
    return json(200, { sections: sections.map((s, i) => ({ id: s.id, marks: marks[i] })) });
  } catch (e) {
    console.error("[apply-emphasis]", e instanceof Error ? e.message : e);
    return json(500, { error: FAILED });
  }
}));
