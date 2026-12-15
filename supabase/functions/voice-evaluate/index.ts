import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";
import { withCredits } from "../_shared/credits.ts";

// ═══════ MODEL ROUTING — OPENAI API (DIRECT) ═══════
const ANTHROPIC_API_URL = "https://api.anthropic.com/v1/messages";
const ANTHROPIC_VERSION = "2023-06-01";
const MODEL_SERMON = "claude-sonnet-5-5";
const MODEL_DEEP = MODEL_SERMON;

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

// ═══════ ONENESS DOCTRINE — NON-NEGOTIABLE ═══════
const ONENESS_DOCTRINE = `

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
`;

function jsonResponse(payload: unknown, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function getSupabase(authHeader: string) {
  return createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_ANON_KEY")!,
    { global: { headers: { authorization: authHeader } } }
  );
}

async function callAI(apiKey: string, system: string, user: string, model = MODEL_SERMON, maxTokens = 8192): Promise<string> {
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
      system: `${system}${ONENESS_DOCTRINE}`,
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



serve(withCredits(corsHeaders, "voice_coach", async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const body = await req.json();
    const { action } = body;
    const apiKey = Deno.env.get("ANTHROPIC_API_KEY")!;
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const authHeader = req.headers.get("authorization") || req.headers.get("Authorization") || "";

    if (!authHeader.startsWith("Bearer ")) {
      return jsonResponse({ error: "Unauthorized" }, 401);
    }

    const token = authHeader.replace("Bearer ", "").trim();
    const adminSupabase = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false },
    });
    const {
      data: { user },
      error: userError,
    } = await adminSupabase.auth.getUser(token);

    if (userError || !user) {
      console.error("voice-evaluate auth error:", userError?.message || "Missing user");
      return jsonResponse({ error: "Unauthorized" }, 401);
    }

    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { authorization: authHeader } },
    });

    console.log(`[VOICE-EVALUATE] action=${action} user=${user.id}`);

    // ═══════ SCORECARD: Detailed section-level evaluation ═══════
    if (action === "scorecard") {
      const { sermon_content, sermon_id } = body;
      if (!sermon_content) throw new Error("sermon_content required");

      // Load voice profile
      const { data: vp } = await supabase.from("voice_profiles").select("*").eq("user_id", user.id).maybeSingle();
      const cc = (vp?.category_confidence || {}) as Record<string, string>;

      const system = `You are a preaching voice evaluation expert. Score this sermon against the preacher's voice profile.

DOCTRINAL CONSISTENCY CHECK: Beyond voice matching, evaluate whether the sermon:
- Keeps God central and Christ central — not man-centered or self-help-centered
- Treats scripture as revelation and authority, not mere illustration
- Moves toward transformation (holiness, divine nature, obedience), not just information or motivation
- Reveals something about God's nature and purpose
- Confronts something specific rather than staying in safe generalities
- Preserves truth, repentance, faith, holiness, and obedience — not just encouragement
- Avoids vague, generic, or diluted theological language
- Does NOT use Trinitarian person-distinction language ("distinct persons", "co-equal persons", "second person of the Trinity")
- Interprets from God's oneness and self-revelation, not plurality of persons
If the sermon is theologically shallow, generically motivational, doctrinally inconsistent, or imports Trinitarian assumptions, note this in weaknesses.

DOCTRINAL INTEGRITY FILTER: Before finalizing evaluation, scan sermon content for prohibited phrases ("distinct persons," "co-equal," "co-eternal," "second person of the Trinity," "eternal self-expression"). If found, flag as doctrinal weakness. Verify all scripture interpretation aligns with God's oneness and self-revelation in Christ.

REVELATION ENGINE CHECK: Evaluate whether the sermon:
- Is built around a GOVERNING TRUTH — a central revealed insight, not just good content
- Contains a real DEEPEST TENSION that drives the message forward
- Moves beyond explanation into revelation — what is God ultimately after?
- Identifies and expresses the revelatory center of the passage, not just its surface meaning
- Surfaces the kind of insight that ordinary tools would miss
If the sermon stays at the level of explanation without reaching revelation, note this as a growth area.

═══ VOICE MATCHING PHILOSOPHY (CRITICAL — READ FIRST) ═══
The speaker's voice is NOT defined by repeated phrases or signature expressions.
It is defined by: HOW truth is built, HOW tension develops, HOW revelation is introduced, HOW application becomes personal, HOW intensity rises toward response.

A sermon with ZERO signature phrases but perfect structure, revelation flow, and application should score 95%+.
A sermon that repeats known phrases but has weak structure, shallow revelation, or generic application should score LOW.

═══ EVALUATION WEIGHTS (MANDATORY) ═══
- Structural movement & progression: 30%
- Revelation logic & clarity of truth: 25%
- Application style & directness: 15%
- Scripture handling: 10%
- Intensity curve & pacing: 10%
- Spoken naturalness: 5%
- Signature language / phrase usage: 5% MAX (CAPPED — phrase matching must NEVER inflate scores)

═══ PHRASE RULES ═══
- Phrase similarity is a MINOR signal — at most 5% of overall score
- Repeating known expressions does NOT increase authenticity — it may decrease it if overused
- Non-native phrases (AI-sounding, generic seminary language) should REDUCE the score
- Max 1-2 verified phrases per entire sermon, only at peak moments — more than that = phrase stacking penalty

${vp ? `Voice profile: ${vp.confidence_stage}, ${vp.overall_confidence}% confidence, ${vp.total_uploads_analyzed} sermons analyzed.
Tone: ${JSON.stringify(vp.tone_profile || {})}
Structure: ${JSON.stringify(vp.structural_profile || {})}
Application: ${JSON.stringify(vp.application_style || {})}
Altar: ${JSON.stringify(vp.altar_call_profile || {})}
Phrases (5% weight ONLY): ${JSON.stringify((vp.phrasebook as any)?.verified_signatures?.slice(0, 5) || [])}` : "No voice profile available — evaluate against general spoken preaching standards."}

PRIORITY ORDER FOR overall_authenticity:
1. Does truth build progressively? (not announced, discovered)
2. Is application direct and personal? (not generic)
3. Does structure move tension→revelation→application→response?
4. Does intensity build in waves, not all at once?
5. Does it sound spoken, not written?
6. Are phrases natural and sparse? (LOW priority)

Return ONLY valid JSON:
{
  "overall": {
    "structure_match": <0-100 — 30% weight>,
    "revelation_clarity": <0-100 — 25% weight>,
    "application_match": <0-100 — 15% weight>,
    "scripture_handling": <0-100 — 10% weight>,
    "intensity_curve": <0-100 — 10% weight>,
    "spoken_naturalness": <0-100 — 5% weight>,
    "phrase_authenticity": <0-100 — 5% weight MAX, capped>,
    "non_native_risk": <0-100 — higher = more non-native phrases detected>,
    "overall_authenticity": <weighted average using exact weights above>
  },
  "sections": {
    "opening": {"score": <0-100>, "notes": "..."},
    "context": {"score": <0-100>, "notes": "..."},
    "tension": {"score": <0-100>, "notes": "..."},
    "revelation": {"score": <0-100>, "notes": "..."},
    "anchor": {"score": <0-100>, "notes": "..."},
    "application": {"score": <0-100>, "notes": "..."},
    "build": {"score": <0-100>, "notes": "..."},
    "altar": {"score": <0-100>, "notes": "..."}
  },
  "non_native_phrases": ["phrases that don't match this voice"],
  "spoken_issues": ["lines that sound written not spoken"],
  "strengths": ["what's working well — focus on structure, revelation, application"],
  "weaknesses": ["what needs improvement — never list 'not enough signature phrases' as a weakness"],
  "human_review_answers": {
    "sounds_like_me": <true|false>,
    "would_say_aloud": <true|false>,
    "started_too_intense": <true|false>,
    "moved_too_fast": <true|false>,
    "unfolded_naturally": <true|false>,
    "connected_before_pressed": <true|false>,
    "too_polished": <true|false>,
    "too_generic": <true|false>,
    "altar_preserved_voice": <true|false>,
    "least_authentic_section": "section name"
  }
}`;

      const raw = await callAI(apiKey, system, `Evaluate this sermon:\n${JSON.stringify(sermon_content).slice(0, 12000)}`);
      let result;
      try { result = JSON.parse(raw); } catch { throw new Error("Evaluation failed — please retry"); }

      // ═══ SELF-CHALLENGE for Preview My Voice evaluation ═══
      // Challenge the evaluation itself: is it too generous? Did it miss doctrinal issues?
      let self_challenge_applied = false;
      try {
        const challengeSystem = `You are a quality-check layer for voice evaluation results. Challenge this evaluation.

Ask:
1. Is the overall score inflated? Voice evaluation should be STRICT.
2. Did it miss any doctrinal drift in the sermon content?
3. Are phrase scores properly capped at 5% weight?
4. Is "sounds_like_me" justified by structural evidence, not just style?
5. Did it properly identify non-native (AI-sounding) phrases?

Return ONLY valid JSON:
{
  "score_adjustment": 0 (or negative number if inflated),
  "missed_issues": ["any issues the evaluation missed"],
  "inflated_categories": ["categories that are scored too high"],
  "additional_non_native": ["AI phrases the eval missed"]
}`;

        const challengeRaw = await callAI(apiKey, challengeSystem, `EVALUATION:\n${JSON.stringify(result).slice(0, 3000)}\n\nSERMON EXCERPT:\n${JSON.stringify(sermon_content).slice(0, 2000)}`, "claude-haiku-5-5");
        const challenge = JSON.parse(challengeRaw);

        // Apply score adjustment if evaluation was inflated
        if (challenge.score_adjustment && challenge.score_adjustment < 0 && result.overall) {
          result.overall.overall_authenticity = Math.max(0, (result.overall.overall_authenticity || 0) + challenge.score_adjustment);
          self_challenge_applied = true;
          console.log(`[VOICE-EVALUATE] Self-challenge adjusted score by ${challenge.score_adjustment}`);
        }

        // Add any missed non-native phrases
        if (challenge.additional_non_native?.length) {
          result.non_native_phrases = [...(result.non_native_phrases || []), ...challenge.additional_non_native];
        }

        // Add missed issues to weaknesses
        if (challenge.missed_issues?.length) {
          result.weaknesses = [...(result.weaknesses || []), ...challenge.missed_issues];
        }

        result._self_challenge = { applied: true, adjustment: challenge.score_adjustment || 0, inflated: challenge.inflated_categories || [] };
      } catch (e) {
        console.error("Voice-evaluate self-challenge failed:", e);
      }

      // Build confidence warnings
      const warnings: string[] = [];
      for (const [cat, level] of Object.entries(cc)) {
        if (level === "insufficient_evidence" || level === "uncertain") {
          warnings.push(`${cat.replace(/_/g, " ")} confidence is ${(level as string).replace(/_/g, " ")} — scores may be unreliable`);
        }
      }

      // Save evaluation
      await supabase.from("voice_evaluations").insert({
        user_id: user.id,
        sermon_id: sermon_id || null,
        evaluation_type: "scorecard",
        overall_scores: result.overall,
        section_scores: result.sections,
        non_native_phrases: result.non_native_phrases || [],
        confidence_warnings: warnings,
        traits_used: result.strengths || [],
        traits_missing: result.weaknesses || [],
        metadata: {
          human_review: result.human_review_answers,
          spoken_issues: result.spoken_issues,
          self_challenge_applied,
        },
      });

      return new Response(JSON.stringify({ ...result, confidence_warnings: warnings }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // ═══════ BENCHMARK: Compare against real uploaded sermons ═══════
    if (action === "benchmark") {
      const { sermon_content } = body;
      if (!sermon_content) throw new Error("sermon_content required");

      const { data: kbEntries } = await supabase.from("knowledge_base_entries")
        .select("title, content, tone, scripture_refs")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false }).limit(5);

      if (!kbEntries?.length) {
        return jsonResponse({ error: "No uploaded sermons to benchmark against. Upload sermon transcripts first." }, 400);
      }

      const realSermons = kbEntries.map(e => `"${e.title}": ${(e.content || "").slice(0, 2000)}`).join("\n---\n");

      const system = `You compare a GENERATED sermon against REAL uploaded sermons from the same preacher. Do not check for content overlap — check for STYLE similarity.

═══ EVALUATION WEIGHTS (MANDATORY) ═══
- Structure & progression: 30%
- Revelation development & truth clarity: 25%
- Application directness & style: 15%
- Emotional movement / intensity curve: 10%
- Tone similarity: 10%
- Spoken cadence: 5%
- Phrase similarity: 5% MAX (CAPPED — phrase overlap must NEVER dominate the score)

A sermon that matches structure, revelation, and application perfectly but uses zero known phrases should score 95%+.
Phrase repetition does NOT equal voice match. Structural and revelatory alignment does.

Return ONLY valid JSON:
{
  "structure_similarity": <0-100 — 30% weight>,
  "revelation_development": <0-100 — 25% weight>,
  "application_similarity": <0-100 — 15% weight>,
  "emotional_movement_similarity": <0-100 — 10% weight>,
  "tone_similarity": <0-100 — 10% weight>,
  "cadence_similarity": <0-100 — 5% weight>,
  "phrase_similarity": <0-100 — 5% weight MAX>,
  "overall_similarity": <weighted average using exact weights above>,
  "what_matches": ["focus on structure, revelation, application"],
  "what_differs": ["..."],
  "improvement_suggestions": ["never suggest adding more signature phrases"]
}`;

      const raw = await callAI(apiKey, system,
        `GENERATED SERMON:\n${JSON.stringify(sermon_content).slice(0, 6000)}\n\nREAL SERMONS:\n${realSermons}`);
      let result;
      try { result = JSON.parse(raw); } catch { throw new Error("Benchmark failed — retry"); }

      return jsonResponse(result);
    }

    // ═══════ COMPARE: A/B comparison of two versions ═══════
    if (action === "compare") {
      const { version_a, version_b } = body;
      if (!version_a || !version_b) throw new Error("Both version_a and version_b required");

      const { data: vp } = await supabase.from("voice_profiles").select("tone_profile, structural_profile, application_style, cadence_profile, phrasebook").eq("user_id", user.id).maybeSingle();

      const system = `You compare two sermon versions to determine which better matches a preacher's voice.

═══ EVALUATION PRIORITY ═══
Voice match = structure + revelation + application + intensity, NOT phrase repetition.
Phrase similarity is 5% weight MAX. Structure and revelation flow dominate.

${vp ? `Preacher structure: ${JSON.stringify(vp.structural_profile)}\nTone: ${JSON.stringify(vp.tone_profile)}\nApplication: ${JSON.stringify(vp.application_style)}` : ""}

Return ONLY valid JSON:
{
  "preferred": "A" or "B",
  "a_score": <0-100>,
  "b_score": <0-100>,
  "comparison": {
    "structure": {"a": <0-100>, "b": <0-100>, "winner": "A|B", "reason": "..."},
    "revelation": {"a": <0-100>, "b": <0-100>, "winner": "A|B", "reason": "..."},
    "application": {"a": <0-100>, "b": <0-100>, "winner": "A|B", "reason": "..."},
    "spoken_quality": {"a": <0-100>, "b": <0-100>, "winner": "A|B", "reason": "..."},
    "intensity_curve": {"a": <0-100>, "b": <0-100>, "winner": "A|B", "reason": "..."},
    "altar": {"a": <0-100>, "b": <0-100>, "winner": "A|B", "reason": "..."}
  },
  "why_preferred": "...",
  "what_a_did_better": ["..."],
  "what_b_did_better": ["..."]
}`;

      const raw = await callAI(apiKey, system,
        `VERSION A:\n${JSON.stringify(version_a).slice(0, 5000)}\n\nVERSION B:\n${JSON.stringify(version_b).slice(0, 5000)}`);
      let result;
      try { result = JSON.parse(raw); } catch { throw new Error("Comparison failed — retry"); }

      return jsonResponse(result);
    }

    // ═══════ TRENDS: Improvement over time ═══════
    if (action === "trends") {
      const { data: evals } = await supabase.from("voice_evaluations")
        .select("overall_scores, section_scores, non_native_phrases, created_at, evaluation_type")
        .eq("evaluation_type", "scorecard")
        .order("created_at", { ascending: true })
        .limit(50);

      if (!evals?.length) {
        return jsonResponse({ datapoints: [], summary: "No evaluations yet. Generate and evaluate sermons to start tracking improvement." });
      }

      const datapoints = evals.map((ev: any) => ({
        date: ev.created_at,
        overall: ev.overall_scores?.overall_authenticity || 0,
        structure: ev.overall_scores?.structure_match || 0,
        revelation: ev.overall_scores?.revelation_clarity || 0,
        application: ev.overall_scores?.application_match || 0,
        scripture: ev.overall_scores?.scripture_handling || 0,
        intensity: ev.overall_scores?.intensity_curve || 0,
        spoken: ev.overall_scores?.spoken_naturalness || 0,
        phrase: ev.overall_scores?.phrase_authenticity || 0,
        non_native_count: ev.non_native_phrases?.length || 0,
      }));

      const latest = datapoints[datapoints.length - 1];
      const earliest = datapoints[0];
      const delta = (key: string) => ((latest as any)[key] || 0) - ((earliest as any)[key] || 0);

      const summary = datapoints.length < 2
        ? "Only one evaluation so far. Generate more sermons and evaluate them to see trends."
        : `Over ${datapoints.length} evaluations: authenticity ${delta("overall") >= 0 ? "+" : ""}${delta("overall")}%, tone ${delta("tone") >= 0 ? "+" : ""}${delta("tone")}%, spoken quality ${delta("spoken") >= 0 ? "+" : ""}${delta("spoken")}%, non-native phrases ${delta("non_native_count") <= 0 ? "decreased" : "increased"}.`;

      return jsonResponse({ datapoints, summary });
    }

    throw new Error("Invalid action");
  } catch (e) {
    console.error("voice-evaluate error:", e);
    return jsonResponse({ error: e instanceof Error ? e.message : "Unknown error" }, 500);
  }
}));
