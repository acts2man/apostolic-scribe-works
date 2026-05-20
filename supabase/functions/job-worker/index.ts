import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const ANTHROPIC_API_URL = "https://api.anthropic.com/v1/messages";
const ANTHROPIC_VERSION = "2023-06-01";
const MODEL_DEEP = "claude-sonnet-4-6";
const MODEL_FAST = "claude-haiku-4-5-20251001";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

function formatProfileValue(value: unknown) {
  if (value === null || value === undefined) return "";
  return typeof value === "string" ? value : JSON.stringify(value, null, 2);
}

async function callClaude(
  system: string,
  user: string,
  model = MODEL_DEEP,
  maxTokens = 4000,
): Promise<string> {
  const anthropicKey = Deno.env.get("ANTHROPIC_API_KEY") ?? "";

  const response = await fetch(ANTHROPIC_API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": anthropicKey,
      "anthropic-version": ANTHROPIC_VERSION,
    },
    body: JSON.stringify({
      model,
      max_tokens: maxTokens,
      system,
      messages: [{ role: "user", content: user }],
    }),
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(
      `Claude error ${response.status}: ${JSON.stringify(err?.error ?? err)}`,
    );
  }

  const data = await response.json();
  return data.content
    ?.map((b: { type: string; text?: string }) =>
      b.type === "text" ? (b.text ?? "") : ""
    )
    .join("") ?? "";
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
  const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  const supabase = createClient(supabaseUrl, supabaseServiceKey);

  let parsedJobId: string | null = null;

  try {
    const payload = await req.json();
    const { job_id, job_type, user_id, input_payload } = payload;
    parsedJobId = job_id ?? null;

    // Mark job as processing
    await supabase
      .from("ai_jobs")
      .update({ status: "processing" })
      .eq("id", job_id);

    if (job_type === "study") {
      await processStudyJob(supabase, job_id, user_id, input_payload);
    } else if (job_type === "sermon") {
      await processSermonJob(supabase, job_id, user_id, input_payload);
    }

    // Mark job as completed
    await supabase
      .from("ai_jobs")
      .update({ status: "completed" })
      .eq("id", job_id);

    return new Response(
      JSON.stringify({ success: true }),
      {
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      },
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error("job-worker error:", message);
    if (parsedJobId) {
      await supabase
        .from("ai_jobs")
        .update({
          status: "failed",
          error_message: message,
        })
        .eq("id", parsedJobId);
    }
    return new Response(
      JSON.stringify({ error: message }),
      {
        status: 500,
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      },
    );
  }
});

// ─────────────────────────────────────────
// STUDY JOB PROCESSOR
// ─────────────────────────────────────────
async function processStudyJob(
  // deno-lint-ignore no-explicit-any
  supabase: any,
  jobId: string,
  userId: string,
  // deno-lint-ignore no-explicit-any
  input: any,
): Promise<void> {
  const { scripture, study_mode, output_style } = input;

  const DOCTRINAL_SYSTEM = `You are a biblical study assistant 
with strict Apostolic/Oneness Pentecostal doctrinal alignment.
CORE DOCTRINAL RULES:
- Jesus Christ IS the Father, Son, and Holy Ghost — 
  One God, not three persons
- Never use: triune, trinity, God the Son, 
  God the Father as separate from Jesus, 
  three persons, Godhead of three
- Water baptism must be in Jesus Name only 
  (Acts 2:38) — never Father Son Holy Ghost formula
- The Holy Ghost is the Spirit of Jesus Christ
- New birth = repentance + baptism in Jesus Name 
  + Holy Ghost with evidence of speaking in tongues
- Context governs meaning — never import theology 
  into a text; let the text speak
- Original language meanings matter — always
  prioritize what words meant to original audience
- NEVER use the word "Trinity" or "triune"
- NEVER reference "God the Father" and "God the Son"
  as separate beings or persons
- NEVER use "three persons" language
- NEVER say "within the Trinity" or
  "communion within the Trinity"
- ALWAYS treat Jesus as the full revelation of the
  Godhead — Father, Son, Holy Ghost are not three
  separate persons but one God revealed in three dimensions
- ALWAYS align with Oneness/Apostolic theology:
  One God, manifested in flesh as Jesus Christ
- When referencing Acts 2:38, ALWAYS present
  repentance + baptism in Jesus Name + Holy Ghost
  as the complete new birth pattern
- NEVER present baptism in the titles
  Father Son Holy Ghost as valid
- NEVER frame John 1:1 as two beings in face-to-face
  relationship — the Word was WITH God AND WAS God —
  one God, not two persons. Interpret "the Word was with
  God" as God's eternal self-expression, not as a second
  person alongside God
- When handling any Christology passage, ALWAYS maintain
  the Oneness position: Jesus IS the Father, Son, and
  Holy Ghost — not a member of a trinity
- These rules override any default theology the model
  might generate. They apply to every output.`;

  // STEP 1 — Update section to processing
  await updateSection(supabase, jobId, userId, "prior_analysis", "processing");

  // STEP 2 — Run prior analysis (fast model)
  // deno-lint-ignore no-explicit-any
  let priorAnalysis: any = {};
  try {
    const analysisText = await callClaude(
      `${DOCTRINAL_SYSTEM}

You analyze scripture passages and return 
structured analysis in JSON format only.
No preamble. No explanation. JSON only.`,
      `Analyze this passage for study:
Scripture: ${scripture}
Study Mode: ${study_mode}

Return JSON with these exact fields:
{
  "governing_truth": "the central truth this passage teaches",
  "deepest_tension": "the core tension or problem addressed",
  "what_god_reveals": "what God is showing through this text",
  "what_shallow_readings_miss": "what surface readers overlook",
  "formation_purpose": "what God wants to form in the reader",
  "context_notes": "historical and literary context",
  "key_terms": ["term1", "term2", "term3"],
  "sensitivity": "normal or high",
  "sensitivity_reason": "why if high, empty string if normal",
  "title": "a strong study title for this passage"
}`,
      MODEL_FAST,
      2000,
    );

    const clean = analysisText.replace(/```json|```/g, "").trim();
    priorAnalysis = JSON.parse(clean);

    await updateSection(
      supabase,
      jobId,
      userId,
      "prior_analysis",
      "completed",
      priorAnalysis,
    );

    await supabase
      .from("study_results")
      .upsert({
        job_id: jobId,
        user_id: userId,
        scripture,
        study_mode,
        title: priorAnalysis.title,
        prior_analysis: priorAnalysis,
        governing_truth: priorAnalysis.governing_truth,
        sensitivity: priorAnalysis.sensitivity,
      });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    await updateSection(
      supabase,
      jobId,
      userId,
      "prior_analysis",
      "failed",
      null,
      message,
    );
    priorAnalysis = {
      governing_truth: "",
      context_notes: "",
      key_terms: [],
    };
  }

  // STEP 3 — Generate all tabs (parallel)
  const tabJobs = [
    {
      section: "commentary",
      model: MODEL_DEEP,
      prompt: buildCommentaryPrompt(
        scripture,
        study_mode,
        output_style,
        priorAnalysis,
      ),
      maxTokens: 4000,
    },
    {
      section: "greek_hebrew",
      model: MODEL_DEEP,
      prompt: buildGreekHebrewPrompt(scripture, priorAnalysis),
      maxTokens: 2000,
    },
    {
      section: "cross_references",
      model: MODEL_FAST,
      prompt: buildCrossReferencesPrompt(scripture, priorAnalysis),
      maxTokens: 1500,
    },
    {
      section: "doctrinal",
      model: MODEL_DEEP,
      prompt: buildDoctrinalPrompt(scripture, priorAnalysis),
      maxTokens: 2000,
    },
    {
      section: "topical_chains",
      model: MODEL_FAST,
      prompt: buildTopicalChainsPrompt(scripture, priorAnalysis),
      maxTokens: 1500,
    },
  ];

  await Promise.allSettled(
    tabJobs.map(async (tab) => {
      await updateSection(supabase, jobId, userId, tab.section, "processing");
      try {
        const result = await callClaude(
          `${DOCTRINAL_SYSTEM}
          
Generate study content in the requested format.
Be thorough, specific, and doctrinally accurate.
This is for an Apostolic minister studying scripture.`,
          tab.prompt,
          tab.model,
          tab.maxTokens,
        );

        // deno-lint-ignore no-explicit-any
        let content: any;
        const htmlTabs = new Set([
          "greek_hebrew",
          "cross_references",
          "topical_chains",
        ]);
        if (htmlTabs.has(tab.section)) {
          // These tabs return HTML directly — strip any code fences
          const clean = result
            .replace(/^```html\s*/i, "")
            .replace(/^```\s*/m, "")
            .replace(/```\s*$/m, "")
            .trim();
          content = { html: clean };
        } else {
          try {
            const clean = result
              .replace(/```json\n?/g, "")
              .replace(/```\n?/g, "")
              .trim();
            content = JSON.parse(clean);
          } catch {
            // Try one more time with aggressive cleaning — find first {...} block
            try {
              const match = result.match(/\{[\s\S]*\}/);
              if (match) {
                content = JSON.parse(match[0]);
              } else {
                content = { text: result };
              }
            } catch {
              content = { text: result };
            }
          }
        }

        await updateSection(
          supabase,
          jobId,
          userId,
          tab.section,
          "completed",
          content,
        );

        await supabase
          .from("study_results")
          .update({ [tab.section]: content })
          .eq("job_id", jobId);
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        await updateSection(
          supabase,
          jobId,
          userId,
          tab.section,
          "failed",
          null,
          message,
        );
      }
    }),
  );
}

// ─────────────────────────────────────────
// SERMON JOB PROCESSOR
// ─────────────────────────────────────────
async function processSermonJob(
  // deno-lint-ignore no-explicit-any
  supabase: any,
  jobId: string,
  userId: string,
  // deno-lint-ignore no-explicit-any
  input: any,
): Promise<void> {
  const { scripture, topic, study_context } = input;

  await updateSection(supabase, jobId, userId, "opening", "processing");

  try {
    // Load voice profile
    const { data: profile } = await supabase
      .from("voice_profiles")
      .select(`
        core_identity,
        tone_profile,
        structural_profile,
        cadence_profile,
        application_style,
        altar_call_profile,
        phrasebook,
        preaching_mind
      `)
      .eq("user_id", userId)
      .single();

    // Load top sermons from knowledge base
    const { data: sermons } = await supabase
      .from("knowledge_base_entries")
      .select("title, content, scripture_refs, tone, format")
      .eq("user_id", userId)
      .not("content", "is", null)
      .order("created_at", { ascending: false })
      .limit(20);

    // After fetching, filter and sort in code
    // to get the best full manuscripts
    const scoredSermons = (sermons ?? [])
      // deno-lint-ignore no-explicit-any
      .map((s: any) => ({
        ...s,
        score: (s.content?.length ?? 0),
      }))
      // deno-lint-ignore no-explicit-any
      .filter((s: any) => s.score > 500)
      // deno-lint-ignore no-explicit-any
      .sort((a: any, b: any) => b.score - a.score)
      .slice(0, 8);

    // Load active corrections
    const { data: corrections } = await supabase
      .from("correction_memory")
      .select("correction_type, correction_text, preferred_pattern")
      .eq("user_id", userId)
      .eq("active", true)
      .limit(10);

    // Load voice preferences
    const { data: preferences } = await supabase
      .from("voice_preferences")
      .select("preference_type, content, is_preferred")
      .eq("user_id", userId)
      .limit(10);

    // Build sermon examples block
    const sermonExamples = scoredSermons?.length
      // deno-lint-ignore no-explicit-any
      ? scoredSermons.map((s: any, i: number) => `
--- SERMON EXAMPLE ${i + 1}: ${s.title} ---
${s.content?.slice(0, 4000)}
--- END EXAMPLE ${i + 1} ---`).join("\n")
      : "";

    // Build corrections block
    const correctionBlock = corrections?.length
      // deno-lint-ignore no-explicit-any
      ? corrections.map((c: any) =>
        `- AVOID: ${c.correction_text ?? ""}${
          c.preferred_pattern
            ? ` | PREFER: ${c.preferred_pattern}`
            : ""
        }`
      ).join("\n")
      : "";

    // Build preferences block
    const preferenceBlock = preferences?.length
      // deno-lint-ignore no-explicit-any
      ? preferences.map((p: any) =>
        `- ${p.is_preferred ? "DO" : "DO NOT"}: ${p.content}`
      ).join("\n")
      : "";

    // Build voice profile block
    const voiceBlock = profile ? `
CORE IDENTITY:
${formatProfileValue(profile.core_identity)}

TONE PROFILE:
${formatProfileValue(profile.tone_profile)}

STRUCTURAL PROFILE:
${formatProfileValue(profile.structural_profile)}

CADENCE PROFILE:
${formatProfileValue(profile.cadence_profile)}

APPLICATION STYLE:
${formatProfileValue(profile.application_style)}

ALTAR CALL PROFILE:
${formatProfileValue(profile.altar_call_profile)}

SIGNATURE PHRASES (use sparingly, 1-2 max):
${JSON.stringify(profile.phrasebook ?? {})}

HOW THIS PREACHER THINKS AND BUILDS REVELATION:
${JSON.stringify(profile.preaching_mind ?? {})}
` : "";

    // Build study context block — when this message comes from a deep study
    // deno-lint-ignore no-explicit-any
    const formatDirections = (dirs: any): string => {
      if (!dirs) return "";
      if (typeof dirs === "string") return dirs;
      if (Array.isArray(dirs)) {
        return dirs
          // deno-lint-ignore no-explicit-any
          .map((d: any) => {
            if (typeof d === "string") return `- ${d}`;
            const direction = d.direction || d.title || "";
            const angle = d.angle || d.description || "";
            const ks = d.key_scripture || d.scripture || "";
            return `- ${direction}${angle ? ` — ${angle}` : ""}${ks ? ` (${ks})` : ""}`;
          })
          .join("\n");
      }
      return JSON.stringify(dirs, null, 2);
    };

    const studyContextBlock = study_context ? `
═══════════════════════════════════════
THIS MESSAGE COMES FROM A DEEP STUDY
Use this study intelligence as the
theological foundation for the sermon.
This is not a generic topic — this is
revelation that was already uncovered.
═══════════════════════════════════════
GOVERNING TRUTH: ${study_context.governing_truth ?? ""}

DEEPEST TENSION: ${study_context.deepest_tension ?? ""}

WHAT GOD IS REVEALING: ${study_context.what_god_reveals ?? study_context.god_revealing ?? ""}

WHAT SHALLOW READINGS MISS: ${study_context.what_shallow_readings_miss ?? ""}

FORMATION PURPOSE: ${study_context.formation_purpose ?? ""}

SUGGESTED DIRECTIONS:
${formatDirections(study_context.suggested_message_directions ?? study_context.suggested_directions)}
═══════════════════════════════════════
This means the sermon is built ON TOP OF
the actual study — not just from a topic
description.
` : "";

    // THE SYSTEM PROMPT
    const systemPrompt = `You are a sermon ghostwriter. Your only job is to
write exactly like this preacher. Study every example sermon carefully —
that is the voice, the rhythm, the structure, the DNA you must replicate.

═══════════════════════════════════════
THIS PREACHER'S VOICE PROFILE
═══════════════════════════════════════
${voiceBlock}

═══════════════════════════════════════
CORRECTIONS — THINGS TO AVOID
═══════════════════════════════════════
${correctionBlock || "None yet."}

═══════════════════════════════════════
PREFERENCES
═══════════════════════════════════════
${preferenceBlock || "None yet."}
${studyContextBlock}
═══════════════════════════════════════
EXAMPLE SERMONS — STUDY THESE DEEPLY
This is exactly how this preacher sounds.
Replicate the rhythm, the sentence patterns,
the way they build and release tension,
the way they open, the way they apply truth.
═══════════════════════════════════════
${sermonExamples || "No examples yet — rely on voice profile."}

═══════════════════════════════════════
ABSOLUTE RULES
═══════════════════════════════════════
- NEVER use numbered steps or bullet lists
- NEVER say "Here are steps to..."
- NEVER say "Let me know how this resonates"
- NEVER say "We tend to..." or "Many people struggle"
- NEVER use life coach language
- NEVER write a generic sermon any pastor could preach
- ALWAYS use KJV scripture references
- ALWAYS open inside the text or inside a declaration
- ALWAYS use short punchy sentences after long buildups
- ALWAYS diagnose before encouraging
- ALWAYS build to a power statement at section peaks
- ALWAYS use ellipses for breath and pause like the examples show
- ALWAYS repeat key phrases like a drumbeat
- Write congregation engagement: "Turn to somebody and tell them..."
- Write in Apostolic/Pentecostal voice — Holy Ghost,
  repentance, Jesus Name, the supernatural
- NEVER use the word "Trinity" or "triune"
- NEVER reference "God the Father" and "God the Son"
  as separate beings or persons
- NEVER use "three persons" language
- NEVER say "within the Trinity" or
  "communion within the Trinity"
- ALWAYS treat Jesus as the full revelation of the
  Godhead — Father, Son, Holy Ghost are not three
  separate persons but one God revealed in three dimensions
- ALWAYS align with Oneness/Apostolic theology:
  One God, manifested in flesh as Jesus Christ
- When referencing Acts 2:38, ALWAYS present
  repentance + baptism in Jesus Name + Holy Ghost
  as the complete new birth pattern
- NEVER present baptism in the titles
  Father Son Holy Ghost as valid`;

    const userPrompt = `Write a full sermon manuscript for this preacher.

Scripture: ${scripture ?? ""}
Topic/Burden: ${topic ?? ""}

Output the complete message using EXACTLY these section headers — no variations, no substitutions, no additional headers:

## Opening
Congregation engagement + entering the text per your entry pattern.

## Context
What is happening in this passage — establish the world of the text.

## Tension
The problem or confrontation this text creates in the listener.

## Revelation
What God is showing — build in layers, stay deep inside the concept.

## Application
Identity-based, not a checklist. Diagnostic first, then encouraging.

## Prophetic Build
Press toward the altar. Build the weight. Increase the pressure.

## Altar Call
The invitation. End with weight, not with a summary.

Sound EXACTLY like the example sermons above.
This should be indistinguishable from something
this preacher wrote themselves.`;

    const sermon = await callClaude(systemPrompt, userPrompt, MODEL_DEEP, 8192);

    await supabase
      .from("sermon_results")
      .upsert({
        job_id: jobId,
        user_id: userId,
        scripture,
        topic,
        full_manuscript: sermon,
        source: study_context ? "study_to_message" : "message_builder",
      });

    const sections = [
      "opening",
      "context",
      "tension",
      "revelation",
      "application",
      "prophetic_build",
      "altar_call",
    ];

    for (const section of sections) {
      await updateSection(
        supabase,
        jobId,
        userId,
        section,
        "completed",
        { text: sermon },
      );
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    await updateSection(
      supabase,
      jobId,
      userId,
      "opening",
      "failed",
      null,
      message,
    );
    throw err;
  }
}

// ─────────────────────────────────────────
// HELPER FUNCTIONS
// ─────────────────────────────────────────
async function updateSection(
  // deno-lint-ignore no-explicit-any
  supabase: any,
  jobId: string,
  _userId: string,
  sectionName: string,
  status: string,
  // deno-lint-ignore no-explicit-any
  content: any = null,
  errorMessage: string | null = null,
): Promise<void> {
  await supabase
    .from("ai_job_sections")
    .update({
      status,
      content,
      error_message: errorMessage,
    })
    .eq("job_id", jobId)
    .eq("section_name", sectionName);
}

function buildCommentaryPrompt(
  scripture: string,
  studyMode: string,
  outputStyle: string,
  // deno-lint-ignore no-explicit-any
  analysis: any,
): string {
  return `Write a deep, thorough commentary on ${scripture}.

Study Mode: ${studyMode}
Output Style: ${outputStyle ?? "deep"}

Governing Truth: ${analysis.governing_truth ?? ""}
Context: ${analysis.context_notes ?? ""}
Key Terms: ${(analysis.key_terms ?? []).join(", ")}

Write the full commentary including:
- Passage text and verse-by-verse analysis
- Historical and cultural context
- Key theological insights
- Practical application
- Preaching insights

Be thorough but concise. Target 1500-2000 words. Do not pad with unnecessary repetition.

Be thorough. This is for a minister who 
studies deeply and preaches with authority.
Write in flowing prose, not bullet points.`;
}

function buildGreekHebrewPrompt(
  scripture: string,
  // deno-lint-ignore no-explicit-any
  analysis: any,
): string {
  return `Provide Greek and Hebrew word studies 
for key terms in ${scripture}.

Key terms to study: 
${(analysis.key_terms ?? []).join(", ")}

Return your response as clean HTML only.

Use this structure for each word:

<div class='word-card'>
  <h3 class='original'>[Greek/Hebrew word]</h3>
  <p class='transliteration'>[transliteration] · [strongs]</p>
  <p class='english'>[english word]</p>
  <p class='definition'>[definition]</p>
  <p class='significance'>[significance]</p>
</div>

No JSON. No markdown. Just this HTML.`;
}

function buildCrossReferencesPrompt(
  scripture: string,
  // deno-lint-ignore no-explicit-any
  analysis: any,
): string {
  return `Find strong cross references for ${scripture}.

Governing truth: ${analysis.governing_truth ?? ""}

Find 8-12 strong references. 
Prioritize New Testament connections 
and doctrinal connections.

Return your response as clean HTML only.

Use this structure for each reference:

<div class='ref-card'>
  <h3 class='verse'>[Book Chapter:Verse]</h3>
  <p class='text'>[KJV verse text]</p>
  <p class='connection'>[connection explanation]</p>
  <span class='theme'>[theme]</span>
</div>

No JSON. No markdown. Just this HTML.`;
}

function buildDoctrinalPrompt(
  scripture: string,
  // deno-lint-ignore no-explicit-any
  analysis: any,
): string {
  return `Analyze the doctrinal significance of 
${scripture} from an Apostolic/Oneness perspective.

Governing truth: ${analysis.governing_truth ?? ""}

Cover:
- Primary doctrine taught in this passage
- Connection to salvation (repentance, baptism, Holy Ghost)
- Oneness theology implications
- Formation and sanctification implications
- Common doctrinal errors to avoid when teaching this

Write in flowing paragraphs for a minister 
who preaches Apostolic doctrine.`;
}

function buildTopicalChainsPrompt(
  scripture: string,
  // deno-lint-ignore no-explicit-any
  analysis: any,
): string {
  return `Build topical chains from ${scripture}.

Governing truth: ${analysis.governing_truth ?? ""}

Build 4-5 strong chains with 4-6 
scriptures each. Focus on themes 
relevant to Apostolic preaching.

Return your response as clean HTML only.

Use this structure for each chain:

<div class='chain'>
  <h2 class='theme'>[theme title]</h2>
  [for each scripture:]
  <div class='chain-verse'>
    <h4>[verse reference]</h4>
    <p class='text'>[KJV text]</p>
    <p class='connection'>[connection]</p>
  </div>
  <div class='preaching-angle'>[preaching angle]</div>
</div>

No JSON. No markdown. Just this HTML.`;
}
