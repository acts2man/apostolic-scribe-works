// Study Builder: plans a study. Each week is written afterwards by job-worker (job_type study_lesson).
//
//   { action: "outline", ...setup, church_name?, teacher_name? }   → a new study with its weeks planned
//   { action: "outline", study_id, ...setup }                      → plans the same study again, while nothing in it is written
//
// Charged as study_outline (withCredits); any error answer gives the credits back.

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";
import { withCredits } from "../_shared/credits.ts";
import { DoctrineError } from "../_shared/doctrine-gate.ts";
import { readSetup } from "../_shared/study-lesson.ts";
import { NothingToBuildFrom, writeOutline } from "../_shared/study-writer.ts";

const MODEL = { deep: "claude-sonnet-5-5", fast: "claude-haiku-5-5" } as const;

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

async function ask(system: string, user: string, tier: "fast" | "deep"): Promise<string> {
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": Deno.env.get("ANTHROPIC_API_KEY") ?? "",
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: MODEL[tier],
      max_tokens: 8000,
      system,
      messages: [{ role: "user", content: user }],
      output_config: { effort: tier === "deep" ? "medium" : "low" },
    }),
  });
  if (!res.ok) throw new Error(`Claude error ${res.status}: ${(await res.text()).slice(0, 500)}`);
  const data = await res.json();
  if (data.stop_reason === "max_tokens") throw new Error("The reply ran out of room");
  return (data.content ?? []).map((b: { type: string; text?: string }) => (b.type === "text" ? b.text ?? "" : "")).join("");
}

serve(withCredits(corsHeaders, "study_outline", async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  const db = createClient(Deno.env.get("SUPABASE_URL") ?? "", Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "", {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  // The service key bypasses RLS, so everything below is scoped to this id.
  const { data: { user } } = await db.auth.getUser((req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, ""));
  if (!user) return json({ error: "Please sign in to use this." }, 401);

  const body = await req.json().catch(() => ({}));
  if (body?.action !== "outline") return json({ error: "Unknown request." }, 400);
  const read = readSetup(body);
  if ("error" in read) return json({ error: read.error, code: "nothing_entered" }, 400);
  const { setup } = read;

  let studyId: string | null = null;
  if (body.study_id) {
    const { data: study } = await db.from("bible_studies").select("id, bible_study_lessons(status, content)")
      .eq("id", String(body.study_id)).eq("user_id", user.id).maybeSingle();
    if (!study) return json({ error: "That study could not be found." }, 404);
    if ((study.bible_study_lessons ?? []).some((l: { status: string; content: unknown }) => l.content || l.status === "writing")) {
      return json({ error: "Part of this study is already written, so its outline can only be changed by hand." }, 409);
    }
    studyId = study.id;
  }

  try {
    const outline = await writeOutline(db, ask, setup);
    const name = (v: unknown) => String(v ?? "").trim().slice(0, 120);
    const row = { ...setup, title: outline.title, subtitle: outline.subtitle };
    if (studyId) {
      const { error } = await db.from("bible_studies").update(row).eq("id", studyId).eq("user_id", user.id);
      if (error) throw new Error(`The study could not be saved: ${error.message}`);
      const { error: gone } = await db.from("bible_study_lessons").delete().eq("study_id", studyId).eq("user_id", user.id);
      if (gone) throw new Error(`The old outline could not be replaced: ${gone.message}`);
    } else {
      const { data, error } = await db.from("bible_studies")
        .insert({ ...row, user_id: user.id, church_name: name(body.church_name), teacher_name: name(body.teacher_name) })
        .select("id").single();
      if (error || !data) throw new Error(`The study could not be saved: ${error?.message}`);
      studyId = data.id;
    }
    const { error: weeksError } = await db.from("bible_study_lessons")
      .insert(outline.weeks.map((w, i) => ({ ...w, study_id: studyId, user_id: user.id, position: i + 1 })));
    if (weeksError) {
      if (!body.study_id) await db.from("bible_studies").delete().eq("id", studyId).eq("user_id", user.id);
      throw new Error(`The weeks could not be saved: ${weeksError.message}`);
    }
    return json({ study_id: studyId });
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    if (e instanceof NothingToBuildFrom) return json({ error: message, code: "not_found" }, 422);
    console.error("[study-builder]", message);
    if (e instanceof DoctrineError) {
      return json({ error: "This outline did not pass the doctrine check, so it was not kept. Your credits were returned. Please try again." }, 422);
    }
    return json({
      error: /429|529|overloaded/i.test(message)
        ? "The system is busy right now. Please try again in a moment."
        : "The outline could not be finished. Your credits were returned. Please try again.",
    }, 500);
  }
}));
