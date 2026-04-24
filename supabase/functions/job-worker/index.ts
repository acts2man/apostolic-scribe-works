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
  prioritize what words meant to original audience`;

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
      maxTokens: 6000,
    },
    {
      section: "greek_hebrew",
      model: MODEL_DEEP,
      prompt: buildGreekHebrewPrompt(scripture, priorAnalysis),
      maxTokens: 3000,
    },
    {
      section: "cross_references",
      model: MODEL_FAST,
      prompt: buildCrossReferencesPrompt(scripture, priorAnalysis),
      maxTokens: 2000,
    },
    {
      section: "doctrinal",
      model: MODEL_DEEP,
      prompt: buildDoctrinalPrompt(scripture, priorAnalysis),
      maxTokens: 3000,
    },
    {
      section: "topical_chains",
      model: MODEL_FAST,
      prompt: buildTopicalChainsPrompt(scripture, priorAnalysis),
      maxTokens: 2000,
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
        try {
          const clean = result.replace(/```json|```/g, "").trim();
          content = JSON.parse(clean);
        } catch {
          content = { text: result };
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
    const { data: profile } = await supabase
      .from("voice_profiles")
      .select(
        `core_identity, tone_profile, structural_profile, cadence_profile, application_style, altar_call_profile, phrasebook, preaching_mind`,
      )
      .eq("user_id", userId)
      .single();

    const { data: sermons } = await supabase
      .from("knowledge_base_entries")
      .select("title, content, scripture_refs, tone")
      .eq("user_id", userId)
      .not("content", "is", null)
      .order("created_at", { ascending: false })
      .limit(20);

    const scoredSermons = (sermons ?? [])
      // deno-lint-ignore no-explicit-any
      .map((s: any) => ({ ...s, score: (s.content?.length ?? 0) }))
      // deno-lint-ignore no-explicit-any
      .filter((s: any) => s.score > 500)
      // deno-lint-ignore no-explicit-any
      .sort((a: any, b: any) => b.score - a.score)
      .slice(0, 8);

    const { data: corrections } = await supabase
      .from("correction_memory")
      .select("correction_type, correction_text, preferred_pattern")
      .eq("user_id", userId)
      .eq("active", true)
      .limit(10);

    const sermonExamples = scoredSermons?.length
      ? scoredSermons
        // deno-lint-ignore no-explicit-any
        .map((s: any, i: number) =>
          `\n--- SERMON EXAMPLE ${i + 1}: ${s.title} ---\n${
            s.content?.slice(0, 4000)
          }\n--- END EXAMPLE ${i + 1} ---`
        )
        .join("\n")
      : "";

    const correctionBlock = corrections?.length
      ? corrections
        // deno-lint-ignore no-explicit-any
        .map((c: any) =>
          `- AVOID: ${c.correction_text ?? ""}${
            c.preferred_pattern ? ` | PREFER: ${c.preferred_pattern}` : ""
          }`
        )
        .join("\n")
      : "";

    const voiceBlock = profile
      ? `
CORE IDENTITY: ${profile.core_identity ?? ""}
TONE: ${profile.tone_profile ?? ""}
STRUCTURE: ${profile.structural_profile ?? ""}
CADENCE: ${profile.cadence_profile ?? ""}
APPLICATION STYLE: ${profile.application_style ?? ""}
ALTAR CALL: ${profile.altar_call_profile ?? ""}
HOW THIS PREACHER THINKS: 
${JSON.stringify(profile.preaching_mind ?? {})}
`
      : "";

    const studyContextBlock = study_context
      ? `
═══════════════════════════════════════
THIS MESSAGE COMES FROM A DEEP STUDY
═══════════════════════════════════════
GOVERNING TRUTH: ${study_context.governing_truth ?? ""}
DEEPEST TENSION: ${study_context.deepest_tension ?? ""}
WHAT GOD IS REVEALING: ${study_context.what_god_reveals ?? ""}
WHAT SHALLOW READINGS MISS: 
${study_context.what_shallow_readings_miss ?? ""}
FORMATION PURPOSE: ${study_context.formation_purpose ?? ""}
═══════════════════════════════════════
`
      : "";

    const systemPrompt = `You are a sermon ghostwriter. 
Write exactly like this preacher. 
Study every example sermon — that is the voice to replicate.

${studyContextBlock}

VOICE PROFILE:
${voiceBlock}

CORRECTIONS — AVOID THESE:
${correctionBlock || "None yet."}

EXAMPLE SERMONS — STUDY THESE:
${sermonExamples || "Rely on voice profile."}

ABSOLUTE RULES:
- NEVER use numbered steps or bullet lists
- NEVER say "Here are steps to..."
- NEVER use life coach language
- ALWAYS use KJV scripture references
- ALWAYS open inside the text or a declaration
- ALWAYS use short punchy sentences after buildups
- ALWAYS diagnose before encouraging
- ALWAYS build to a power statement at peaks
- ALWAYS use ellipses for breath and pause
- ALWAYS repeat key phrases like a drumbeat
- Write congregation engagement lines
- Write in Apostolic/Pentecostal voice`;

    const userPrompt = `Write a full sermon manuscript.

Scripture: ${scripture ?? ""}
Topic/Burden: ${topic ?? ""}

Include all sections:
- Opening (congregation engagement + entering text)
- Context
- Tension  
- Revelation (layered, deep)
- Application (identity-based)
- Prophetic Build
- Altar Call

Sound EXACTLY like the example sermons.`;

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

Return JSON with this structure:
{
  "words": [
    {
      "english": "English word",
      "original": "Greek or Hebrew word",
      "transliteration": "phonetic spelling",
      "strongs": "Strong's number",
      "definition": "full definition",
      "usage": "how it's used in this context",
      "significance": "why this matters for understanding"
    }
  ]
}`;
}

function buildCrossReferencesPrompt(
  scripture: string,
  // deno-lint-ignore no-explicit-any
  analysis: any,
): string {
  return `Find strong cross references for ${scripture}.

Governing truth: ${analysis.governing_truth ?? ""}

Return JSON:
{
  "references": [
    {
      "verse": "Book Chapter:Verse",
      "text": "KJV text of the verse",
      "connection": "how it connects to the passage",
      "theme": "shared theme"
    }
  ]
}

Find 8-12 strong references. 
Prioritize New Testament connections 
and doctrinal connections.`;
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

Return JSON:
{
  "chains": [
    {
      "theme": "specific theme title",
      "scriptures": [
        {
          "verse": "Book Chapter:Verse",
          "text": "KJV text",
          "connection": "how it builds the chain"
        }
      ],
      "preaching_angle": "how to use this chain in a sermon"
    }
  ]
}

Build 4-5 strong chains with 4-6 
scriptures each. Focus on themes 
relevant to Apostolic preaching.`;
}
